/*
  Sends email through any SMTP server (Gmail, Brevo, Mailgun, SendGrid, Amazon SES, ...).

  Settings:
    SMTP_HOST     e.g. smtp-relay.brevo.com
    SMTP_PORT     587 (STARTTLS, default) or 465 (TLS)
    SMTP_USER     SMTP login
    SMTP_PASS     SMTP password or API key
    MAIL_FROM     sender, e.g. "Smart Resume Parser <no-reply@example.com>" (default: SMTP_USER)

  Without SMTP_HOST, email is not sent. Outside production the message is printed to the
  server log instead, so password reset can be tried locally. In production nothing is printed,
  because a reset link in a log would let anyone who can read the log take over the account.
*/

let transporter = null;

exports.isMailConfigured = () => Boolean(process.env.SMTP_HOST);

const getTransporter = () => {
  if (!transporter) {
    const nodemailer = require('nodemailer');
    const port = Number(process.env.SMTP_PORT || 587);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  }
  return transporter;
};

/** Sends { to, subject, text, html }. Resolves to true when sent, false when email is not configured. */
exports.sendMail = async ({ to, subject, text, html }) => {
  if (!exports.isMailConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      console.error('SMTP_HOST is not set; an email could not be sent.');
    } else if (process.env.NODE_ENV !== 'test') {
      console.log(`[mail not configured] To: ${to}\nSubject: ${subject}\n\n${text}\n`);
    }
    return false;
  }

  await getTransporter().sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
    html,
  });
  return true;
};
