const nodemailer = require('nodemailer');

const sendPasswordResetEmail = async ({ to, name, code }) => {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    const err = new Error(
      'Gmail SMTP is not configured yet. Please add SMTP_USER and SMTP_PASS (Gmail App Password) in backend/.env.'
    );
    err.status = 503;
    throw err;
  }

  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT) || 587;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  const from = process.env.SMTP_FROM || `"Nibashaloy" <${user}>`;

  await transporter.sendMail({
    from,
    to,
    subject: 'Nibashaloy — Your 6-Digit Password Reset Code',
    text: `Hello ${name || 'User'},\n\nYour Nibashaloy 6-digit password reset code is: ${code}\n\nThis code expires in 10 minutes. If you did not request a password reset, please ignore this email.\n\n— Nibashaloy`,
    html: `
      <div style="font-family:Segoe UI,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;background:#ffffff">
        <h2 style="margin:0 0 8px;color:#065f46;font-size:20px;">Nibashaloy Password Reset</h2>
        <p style="margin:0 0 16px;color:#334155;font-size:14px;">Hello <strong>${name || 'User'}</strong>,</p>
        <p style="margin:0 0 16px;color:#475569;font-size:14px;line-height:1.5;">
          Use the 6-digit verification code below to reset your Nibashaloy account password:
        </p>
        <div style="margin:20px 0;padding:14px 24px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:12px;text-align:center;">
          <span style="font-family:Consolas,monospace;font-size:32px;font-weight:bold;letter-spacing:8px;color:#047857;">${code}</span>
        </div>
        <p style="margin:0;color:#64748b;font-size:12px;">
          This code expires in <strong>10 minutes</strong>. If you didn&apos;t request this reset, you can safely ignore this email.
        </p>
      </div>
    `,
  });
};

module.exports = { sendPasswordResetEmail };
