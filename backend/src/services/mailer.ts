/**
 * ARISE Mailer — Nodemailer with any SMTP provider
 * Supports: Gmail, Resend, SendGrid, Mailgun, custom SMTP
 *
 * .env config:
 *   SMTP_HOST=smtp.gmail.com
 *   SMTP_PORT=587
 *   SMTP_USER=your@gmail.com
 *   SMTP_PASS=your-app-password
 *   SMTP_FROM=ARISE <your@gmail.com>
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

const FROM = process.env.SMTP_FROM ?? "ARISE <noreply@arise.app>";
const APP_URL = process.env.APP_URL ?? "http://localhost:3000";

export async function sendPasswordReset(email: string, resetToken: string) {
  const resetUrl = `${APP_URL}/reset-password?token=${resetToken}`;

  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: "Reset your ARISE password",
    html: `
      <!DOCTYPE html>
      <html>
      <body style="background:#0b1628;color:#fff;font-family:sans-serif;padding:40px;max-width:480px;margin:0 auto;">
        <div style="text-align:center;margin-bottom:32px;">
          <h1 style="color:#67e8f9;font-size:28px;letter-spacing:3px;margin:0;">⚡ ARISE</h1>
          <p style="color:#4a7a9b;font-size:13px;margin-top:6px;">The System never forgets</p>
        </div>
        <div style="background:#0f2040;border-radius:16px;padding:28px;border:1px solid #1e3a5f;">
          <h2 style="color:#fff;font-size:18px;margin-top:0;">Reset your password</h2>
          <p style="color:#87a7c7;font-size:14px;line-height:1.6;">
            A password reset was requested for your ARISE account. 
            Tap the button below to set a new password.
          </p>
          <div style="text-align:center;margin:28px 0;">
            <a href="${resetUrl}" style="background:#0ea5e9;color:#fff;padding:14px 32px;border-radius:12px;text-decoration:none;font-weight:900;font-size:15px;display:inline-block;">
              Reset Password →
            </a>
          </div>
          <p style="color:#4a7a9b;font-size:12px;text-align:center;">
            This link expires in <strong style="color:#67e8f9;">1 hour</strong>.<br/>
            If you didn't request this, you can safely ignore it.
          </p>
        </div>
        <p style="color:#2a4a6a;font-size:11px;text-align:center;margin-top:24px;">
          © ARISE · The System is watching.
        </p>
      </body>
      </html>
    `,
    text: `Reset your ARISE password:\n\n${resetUrl}\n\nThis link expires in 1 hour. If you didn't request this, ignore this email.`,
  });
}

export async function sendWelcome(email: string, displayName: string) {
  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: "Welcome to ARISE, Hunter",
    html: `
      <!DOCTYPE html>
      <html>
      <body style="background:#0b1628;color:#fff;font-family:sans-serif;padding:40px;max-width:480px;margin:0 auto;">
        <div style="text-align:center;margin-bottom:32px;">
          <h1 style="color:#67e8f9;font-size:28px;letter-spacing:3px;margin:0;">⚡ ARISE</h1>
        </div>
        <div style="background:#0f2040;border-radius:16px;padding:28px;border:1px solid #1e3a5f;">
          <h2 style="color:#fff;font-size:20px;margin-top:0;">The System has recognised you, ${displayName}.</h2>
          <p style="color:#87a7c7;font-size:14px;line-height:1.6;">
            Your hunter profile is active. Complete daily challenges, build your goals, 
            and level up your aura. Connect with friends and share your journey.
          </p>
          <p style="color:#67e8f9;font-size:13px;font-weight:700;margin-top:20px;">
            The System is watching. Rise.
          </p>
        </div>
      </body>
      </html>
    `,
  });
}

// Check if email is configured
export function isEmailConfigured(): boolean {
  return !!(process.env.SMTP_USER && process.env.SMTP_PASS);
}
