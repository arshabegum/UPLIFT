import nodemailer from 'nodemailer';
import { env } from '../config/env';

export function isSmtpConfigured(): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}

export async function sendPasswordResetEmail(
  toEmail: string,
  employeeName: string,
  resetToken: string
): Promise<boolean> {
  if (!isSmtpConfigured()) {
    return false;
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });

  const resetUrl = `${env.CLIENT_URL}/forgot-password?email=${encodeURIComponent(
    toEmail
  )}&token=${encodeURIComponent(resetToken)}`;

  await transporter.sendMail({
    from: env.SMTP_FROM,
    to: toEmail,
    subject: 'UPLIFT Password Reset Request',
    text: `Hello ${employeeName},\n\nUse this verification token to reset your UPLIFT password (valid for 15 minutes):\n\n${resetToken}\n\nOr open: ${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
    html: `<p>Hello <strong>${employeeName}</strong>,</p>
      <p>Use the verification token below to reset your UPLIFT password (valid for 15 minutes):</p>
      <p style="font-size:18px;font-weight:bold;letter-spacing:1px;background:#f1f5f9;padding:12px 16px;border-radius:8px;display:inline-block;">${resetToken}</p>
      <p>Or <a href="${resetUrl}">click here to reset your password</a>.</p>
      <p>If you did not request this, you can safely ignore this email.</p>`,
  });

  return true;
}
