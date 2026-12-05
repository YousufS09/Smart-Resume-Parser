const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

const BCRYPT_ROUNDS = 10;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72; // bcrypt ignores bytes after 72
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Without JWT_SECRET outside production, a random secret is used: tokens stop working when the server restarts.
let generatedSecret = null;

const getJwtSecret = () => {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }

  if (!generatedSecret) {
    generatedSecret = crypto.randomBytes(32).toString('hex');
  }

  return generatedSecret;
};

/** Stops the server from starting in production without a real signing secret. */
exports.assertAuthConfigured = () => {
  if (process.env.JWT_SECRET) {
    if (process.env.JWT_SECRET.length < 32) {
      console.error('JWT_SECRET must be at least 32 characters long.');
      process.exit(1);
    }
    return;
  }

  if (process.env.NODE_ENV === 'production') {
    console.error('JWT_SECRET is not set. Refusing to start in production without it.');
    process.exit(1);
  }

  console.warn('JWT_SECRET is not set; using a random secret. Users must log in again after every restart.');
};

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

let dummyHash = null;
const getDummyHash = () => {
  if (!dummyHash) {
    dummyHash = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);
  }
  return dummyHash;
};

const normalizeEmail = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : '');

const toPublicUser = (row) => ({
  id: Number(row.user_id),
  email: row.email,
  fullName: row.full_name,
});

exports.signToken = (user) =>
  jwt.sign({ email: user.email }, getJwtSecret(), {
    subject: String(user.id),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

/** Returns { id, email } for a valid token, or null for a missing, expired, or forged one. */
exports.verifyToken = (token) => {
  try {
    const payload = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
    const id = Number(payload.sub);
    return Number.isInteger(id) && id > 0 ? { id, email: payload.email } : null;
  } catch {
    return null;
  }
};

const validateCredentials = (email, password) => {
  if (!EMAIL_PATTERN.test(email) || email.length > 255) {
    throw createHttpError(400, 'Enter a valid email address.');
  }

  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw createHttpError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  }

  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_LENGTH) {
    throw createHttpError(400, `Password must be at most ${MAX_PASSWORD_LENGTH} characters.`);
  }
};

exports.register = async ({ email, password, fullName }) => {
  if (process.env.ALLOW_REGISTRATION === 'false') {
    throw createHttpError(403, 'Registration is disabled.');
  }

  const normalizedEmail = normalizeEmail(email);
  validateCredentials(normalizedEmail, password);

  const name = typeof fullName === 'string' ? fullName.trim().slice(0, 255) || null : null;
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const result = await pool.query(
    `
      INSERT INTO app_user (email, full_name, password_hash)
      VALUES ($1, $2, $3)
      ON CONFLICT (email) DO NOTHING
      RETURNING user_id, email, full_name
    `,
    [normalizedEmail, name, passwordHash]
  );

  if (result.rows.length === 0) {
    throw createHttpError(409, 'An account with this email already exists.');
  }

  const user = toPublicUser(result.rows[0]);
  return { user, token: exports.signToken(user) };
};

exports.login = async ({ email, password }) => {
  const normalizedEmail = normalizeEmail(email);
  const invalid = () => createHttpError(401, 'Incorrect email or password.');

  if (!normalizedEmail || typeof password !== 'string' || !password) {
    throw invalid();
  }

  const result = await pool.query(
    'SELECT user_id, email, full_name, password_hash FROM app_user WHERE email = $1',
    [normalizedEmail]
  );
  const row = result.rows[0];

  // Compare against a dummy hash when the user does not exist, so timing does not reveal registered emails
  const matches = await bcrypt.compare(password, row?.password_hash || getDummyHash());

  if (!row || !matches) {
    throw invalid();
  }

  const user = toPublicUser(row);
  return { user, token: exports.signToken(user) };
};

exports.getUserById = async (userId) => {
  const result = await pool.query('SELECT user_id, email, full_name FROM app_user WHERE user_id = $1', [userId]);
  return result.rows[0] ? toPublicUser(result.rows[0]) : null;
};

/* ---------- Password reset ---------- */

const RESET_TOKEN_TTL_MINUTES = 60;

const hashResetToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// Where the reset link points: the frontend's /reset-password page
const getAppUrl = () => {
  const configured = process.env.APP_URL || (process.env.ALLOWED_ORIGINS || '').split(',')[0].trim();
  return (configured || 'http://localhost:5173').replace(/\/+$/, '');
};

/**
 * Emails a one-time reset link when the address belongs to an account.
 * Always resolves the same way, so the response does not reveal which emails are registered.
 */
exports.requestPasswordReset = async ({ email }) => {
  const normalizedEmail = normalizeEmail(email);

  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    throw createHttpError(400, 'Enter a valid email address.');
  }

  const result = await pool.query('SELECT user_id, email, full_name FROM app_user WHERE email = $1', [normalizedEmail]);
  const user = result.rows[0];

  if (!user) {
    return;
  }

  const token = crypto.randomBytes(32).toString('base64url');

  // Only the newest link works: earlier unused links for this account are cancelled
  await pool.query('DELETE FROM password_reset WHERE user_id = $1', [user.user_id]);
  await pool.query(
    `INSERT INTO password_reset (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + make_interval(mins => $3))`,
    [user.user_id, hashResetToken(token), RESET_TOKEN_TTL_MINUTES]
  );

  const link = `${getAppUrl()}/reset-password?token=${encodeURIComponent(token)}`;
  const greeting = user.full_name ? `Hi ${user.full_name},` : 'Hi,';
  const text = [
    greeting,
    '',
    'Someone asked to reset the password for your Smart Resume Parser account.',
    `Open this link within ${RESET_TOKEN_TTL_MINUTES} minutes to choose a new password:`,
    '',
    link,
    '',
    'If you did not ask for this, ignore this email. Your password will not change.',
  ].join('\n');

  const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

  const html = `
    <p>${escapeHtml(greeting)}</p>
    <p>Someone asked to reset the password for your Smart Resume Parser account.</p>
    <p><a href="${escapeHtml(link)}">Choose a new password</a> (the link works for ${RESET_TOKEN_TTL_MINUTES} minutes, once).</p>
    <p>If you did not ask for this, ignore this email. Your password will not change.</p>
  `;

  // Not awaited: waiting for the SMTP server would make the response slower for registered emails,
  // which would reveal them. A failure is logged, not returned, for the same reason.
  const sending = require('./mailService')
    .sendMail({ to: user.email, subject: 'Reset your password', text, html })
    .catch((error) => console.error('Password reset email could not be sent:', error.message));

  return { sending };
};

/** Sets a new password using a token from a reset email. The token then stops working. */
exports.resetPassword = async ({ token, password }) => {
  const invalidLink = () => createHttpError(400, 'This reset link is invalid or has expired. Ask for a new one.');

  if (typeof token !== 'string' || !token || token.length > 200) {
    throw invalidLink();
  }

  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw createHttpError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  }

  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_LENGTH) {
    throw createHttpError(400, `Password must be at most ${MAX_PASSWORD_LENGTH} characters.`);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Marking the token used in the same statement that checks it means two requests cannot both use it
    const claimed = await client.query(
      `UPDATE password_reset
          SET used_at = NOW()
        WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW()
        RETURNING user_id`,
      [hashResetToken(token)]
    );

    if (claimed.rows.length === 0) {
      throw invalidLink();
    }

    const updated = await client.query(
      'UPDATE app_user SET password_hash = $1 WHERE user_id = $2 RETURNING user_id, email, full_name',
      [passwordHash, claimed.rows[0].user_id]
    );

    await client.query('COMMIT');

    const user = toPublicUser(updated.rows[0]);
    return { user, token: exports.signToken(user) };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};
