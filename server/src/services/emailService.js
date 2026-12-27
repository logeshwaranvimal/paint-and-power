import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (!env.smtpEnabled) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT || 587,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASSWORD,
      },
    });
  }
  return transporter;
}

export async function sendEmail({ to, subject, text, html }) {
  const client = getTransporter();
  if (!client) {
    if (env.isDev) {
      console.log(`📧 [SMTP disabled] Email skipped -> to: ${to} | subject: ${subject}`);
    }
    return { sent: false, reason: 'smtp_not_configured' };
  }

  await client.sendMail({
    from: env.EMAIL_FROM || env.SMTP_USER,
    to,
    subject,
    text,
    html,
  });
  return { sent: true };
}
