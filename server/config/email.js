// ─── Email Service (Nodemailer + Gmail) ───
// Free replacement for Fast2SMS. Nodemailer itself is free/open-source;
// Gmail's SMTP is free to use for testing/college-project volumes.
//
// Setup:
//   1. Use a Gmail account (create a fresh one for the project if you like).
//   2. Turn on 2-Step Verification: https://myaccount.google.com/security
//   3. Create an "App Password": https://myaccount.google.com/apppasswords
//      (choose "Mail" as the app) — Google gives you a 16-character code.
//   4. Put that code (no spaces) in GMAIL_APP_PASSWORD in server/.env
//      Your normal Gmail login password will NOT work here.

const nodemailer = require('nodemailer');

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true, // true for 465, false for 587
    auth: { user, pass },
    // Force IPv4 — some networks/DNS resolvers time out on the IPv6 (AAAA)
    // lookup for smtp.gmail.com before ever trying the IPv4 (A) record.
    family: 4,
    connectionTimeout: 10000, // fail fast instead of hanging
    greetingTimeout: 10000,
    socketTimeout: 10000,
  });

  return transporter;
};

/**
 * Send an email. Resolves with { success, message } — never throws, so
 * callers can treat email as a best-effort side-effect (same pattern the
 * old Fast2SMS code used).
 */
const sendEmail = ({ to, subject, text, html }) => {
  return new Promise((resolve) => {
    const t = getTransporter();
    if (!t) {
      console.warn('⚠️  GMAIL_USER / GMAIL_APP_PASSWORD not set — skipping email send.');
      return resolve({ success: false, message: 'Email credentials not configured' });
    }

    if (!to) {
      console.warn('⚠️  Skipping email — no recipient address.');
      return resolve({ success: false, message: 'Invalid email address' });
    }

    const mailOptions = {
      from: `"BloodLink" <${process.env.GMAIL_USER}>`,
      to,
      subject,
      text,
      html: html || `<p>${text}</p>`,
    };

    t.sendMail(mailOptions, (err, info) => {
      if (err) {
        console.warn('⚠️  Email send error:', err.message);
        if (err.code === 'ETIMEOUT' || err.code === 'EDNS' || err.code === 'ENOTFOUND') {
          console.warn(
            '   ↳ This looks like a DNS/network problem reaching smtp.gmail.com, ' +
            'not a login problem. Check the server\'s internet connection, DNS, ' +
            'firewall, or whether outbound SMTP ports (465/587) are blocked ' +
            '(common on college/office networks and some cloud VMs).'
          );
        }
        return resolve({ success: false, message: err.message });
      }
      console.log(`📧 Email sent to ${to} (messageId: ${info.messageId})`);
      resolve({ success: true, message: 'Email sent', data: info });
    });
  });
};

/**
 * Send the same email to multiple recipients in parallel. Never throws —
 * failures are logged and simply excluded from the "sent" count.
 */
const sendBulkEmail = async (recipients, subject, text, html) => {
  const results = await Promise.all(
    recipients.map((to) => sendEmail({ to, subject, text, html }))
  );
  return results;
};

module.exports = { sendEmail, sendBulkEmail };
