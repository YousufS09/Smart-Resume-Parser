const request = require('supertest');

// Capture reset emails instead of sending them
jest.mock('../src/services/mailService', () => ({
    isMailConfigured: () => true,
    sendMail: jest.fn().mockResolvedValue(true),
}));

const mailService = require('../src/services/mailService');
const app = require('../src/app');
const { runMigrations } = require('../src/config/migrate');
const { pool, isTestDatabaseConfigured } = require('../src/config/db');

// Needs a dedicated test database: set TEST_DB_URL (see README). Skipped otherwise.
const describeDb = isTestDatabaseConfigured ? describe : describe.skip;

const EMAIL = 'reset-test@example.com';
const OLD_PASSWORD = 'old-password-123';
const NEW_PASSWORD = 'new-password-456';

const tokenFromLastEmail = () => {
    const { text } = mailService.sendMail.mock.calls.at(-1)[0];
    return new URL(text.match(/https?:\/\/\S+/)[0]).searchParams.get('token');
};

describeDb('Password reset', () => {

    beforeAll(async () => {
        await runMigrations();
    });

    beforeEach(async () => {
        mailService.sendMail.mockClear();
        await pool.query('DELETE FROM app_user WHERE email = $1', [EMAIL]);
        await request(app).post('/api/auth/register').send({ email: EMAIL, password: OLD_PASSWORD }).expect(201);
    });

    afterAll(async () => {
        await pool.query('DELETE FROM app_user WHERE email = $1', [EMAIL]);
        await pool.end();
    });

    test('emails a link that sets a new password once', async () => {

        const forgot = await request(app).post('/api/auth/forgot-password').send({ email: EMAIL.toUpperCase() });
        expect(forgot.statusCode).toBe(200);
        expect(mailService.sendMail).toHaveBeenCalledTimes(1);
        expect(mailService.sendMail.mock.calls[0][0].to).toBe(EMAIL);

        const token = tokenFromLastEmail();

        // The database keeps only a hash of the token
        const stored = await pool.query('SELECT token_hash FROM password_reset');
        expect(stored.rows.map((row) => row.token_hash)).not.toContain(token);

        const reset = await request(app).post('/api/auth/reset-password').send({ token, password: NEW_PASSWORD });
        expect(reset.statusCode).toBe(200);
        expect(reset.body.data.token).toEqual(expect.any(String));

        await request(app).post('/api/auth/login').send({ email: EMAIL, password: OLD_PASSWORD }).expect(401);
        await request(app).post('/api/auth/login').send({ email: EMAIL, password: NEW_PASSWORD }).expect(200);

        // A used link does not work again
        const reused = await request(app).post('/api/auth/reset-password').send({ token, password: 'another-pass-789' });
        expect(reused.statusCode).toBe(400);

    });

    test('gives the same answer for unknown emails and sends nothing', async () => {

        const response = await request(app).post('/api/auth/forgot-password').send({ email: 'nobody@example.com' });

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toMatch(/if an account exists/i);
        expect(mailService.sendMail).not.toHaveBeenCalled();

    });

    test('rejects expired, unknown, and superseded links', async () => {

        await request(app).post('/api/auth/forgot-password').send({ email: EMAIL }).expect(200);
        const firstToken = tokenFromLastEmail();

        // Asking again cancels the first link
        await request(app).post('/api/auth/forgot-password').send({ email: EMAIL }).expect(200);
        const secondToken = tokenFromLastEmail();

        await request(app).post('/api/auth/reset-password').send({ token: firstToken, password: NEW_PASSWORD }).expect(400);
        await request(app).post('/api/auth/reset-password').send({ token: 'made-up-token', password: NEW_PASSWORD }).expect(400);

        await pool.query("UPDATE password_reset SET expires_at = NOW() - interval '1 minute'");
        await request(app).post('/api/auth/reset-password').send({ token: secondToken, password: NEW_PASSWORD }).expect(400);

    });

    test('validates the new password and the email format', async () => {

        await request(app).post('/api/auth/forgot-password').send({ email: EMAIL }).expect(200);
        const token = tokenFromLastEmail();

        const short = await request(app).post('/api/auth/reset-password').send({ token, password: 'short' });
        expect(short.statusCode).toBe(400);
        expect(short.body.error.message).toMatch(/at least 8/);

        await request(app).post('/api/auth/forgot-password').send({ email: 'not-an-email' }).expect(400);

    });

});
