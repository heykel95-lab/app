/**
 * Questwell Mailer — Nodemailer with any SMTP provider
 * Supports: Gmail, Resend, SendGrid, Mailgun, custom SMTP
 *
 * .env config:
 *   SMTP_HOST=smtp.gmail.com
 *   SMTP_PORT=587
 *   SMTP_USER=your@gmail.com
 *   SMTP_PASS=your-app-password
 *   SMTP_FROM=Questwell <your@gmail.com>
 *
 * For Gmail: enable 2FA → generate App Password
 * For Resend: SMTP_HOST=smtp.resend.com SMTP_PORT=587 SMTP_USER=resend SMTP_PASS=re_xxxxx
 */
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST ?? "smtp.gmail.com",
  port: parseInt(process.env.SMTP_PORT ?? "587"),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER ?? "",
    pass: process.env.SMTP_PASS ?? "",
  },
});

const FROM = process.env.SMTP_FROM ?? "Questwell <noreply@example.com>";
const APP_URL = process.env.APP_URL ?? "http://localhost:3000";

function layout(title: string, body: string) {
  return `
      <!DOCTYPE html>
      <html>
      <body style="background:#f5f6fa;color:#1a1c26;font-family:-apple-system,Segoe UI,Roboto,sans-serif;padding:32px 16px;max-width:480px;margin:0 auto;">
        <p style="font-size:20px;font-weight:700;color:#6352e8;margin:0 0 24px;">Questwell</p>
        <div style="background:#ffffff;border-radius:16px;padding:28px;border:1px solid #e3e5ee;">
          <h2 style="font-size:18px;margin:0 0 12px;">${title}</h2>
          ${body}
        </div>
        <p style="color:#8a8fa3;font-size:12px;text-align:center;margin-top:20px;">Questwell</p>
      </body>
      </html>
    `;
}

export async function sendPasswordReset(email: string, resetToken: string) {
  const resetUrl = `${APP_URL}/reset-password?token=${resetToken}`;

  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: "Reset your Questwell password",
    html: layout("Reset your password", `
          <p style="color:#4b5064;font-size:14px;line-height:1.6;">Someone asked to reset the password for your Questwell account. Use the button below to choose a new one.</p>
          <p style="text-align:center;margin:28px 0;">
            <a href="${resetUrl}" style="background:#6352e8;color:#fff;padding:13px 28px;border-radius:12px;text-decoration:none;font-weight:600;font-size:15px;display:inline-block;">Reset password</a>
          </p>
          <p style="color:#8a8fa3;font-size:12px;">The link expires in 1 hour. If you did not ask for this, you can ignore this email.</p>`),
    text: `Reset your Questwell password:\n\n${resetUrl}\n\nThis link expires in 1 hour. If you did not ask for this, ignore this email.`,
  });
}

export async function sendWelcome(email: string, displayName: string) {
  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: "Welcome to Questwell",
    html: layout(`Welcome, ${displayName}`, `
          <p style="color:#4b5064;font-size:14px;line-height:1.6;">Your account is ready. You can now add friends, share tasks and goals, and save backups of your progress.</p>`),
    text: `Welcome to Questwell, ${displayName}. Your account is ready.`,
  });
}

// Check if email is configured
export function isEmailConfigured(): boolean {
  return !!(process.env.SMTP_USER && process.env.SMTP_PASS);
}
