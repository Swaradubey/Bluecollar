const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function sendPasswordResetEmail(toEmail, resetUrl) {
  const mailOptions = {
    from: `"WorkerBook Admin" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to: toEmail,
    subject: 'Reset your admin password',
    text: `Reset your WorkerBook admin password using this link: ${resetUrl}\n\nThis link expires in 1 hour.\n\nIf you didn't request this, please ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background-color: #FFFCF5; border: 1px solid rgba(212,160,23,0.25); border-radius: 16px;">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="display: inline-block; width: 56px; height: 56px; border-radius: 14px; background: linear-gradient(135deg, #D4A017, #F4C542); line-height: 56px; text-align: center; font-size: 24px; margin-bottom: 12px;">🔒</div>
          <h1 style="color: #1F2937; font-size: 22px; margin: 0;">Admin Password Reset</h1>
        </div>
        <p style="color: #4B5563; font-size: 14px; line-height: 1.6;">You requested a password reset for your WorkerBook admin account. Click the button below to set a new password. This link expires in 1 hour.</p>
        <div style="text-align: center; margin: 28px 0;">
          <a href="${resetUrl}" style="display: inline-block; padding: 14px 32px; border-radius: 12px; background: linear-gradient(135deg, #D4A017, #F4C542); color: #fff; text-decoration: none; font-size: 15px; font-weight: 600;">Reset Password</a>
        </div>
        <p style="color: #6B7280; font-size: 12px;">If you didn't request this, please ignore this email.</p>
        <hr style="border: none; border-top: 1px solid rgba(212,160,23,0.15); margin: 20px 0;" />
        <p style="color: #9CA3AF; font-size: 11px; text-align: center;">WorkerBook Admin Panel</p>
      </div>
    `,
  };

  try {
    await transporter.verify();
    console.log(`[MailService] SMTP connection verified successfully`);
    const info = await transporter.sendMail(mailOptions);
    console.log(`[MailService] Password reset email sent to ${toEmail}: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error(`[MailService] Failed to send password reset email to ${toEmail}:`, error.message);
    throw error;
  }
}

async function sendUserPasswordResetEmail(toEmail, resetUrl) {
  const mailOptions = {
    from: `"WorkerBook" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to: toEmail,
    subject: 'Reset your WorkerBook password',
    text: `You requested a password reset for your WorkerBook account. Click the link below to set a new password. This link expires in 1 hour.\n\n${resetUrl}\n\nIf you didn't request this, please ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background-color: #FFFCF5; border: 1px solid rgba(212,160,23,0.25); border-radius: 16px;">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="display: inline-block; width: 56px; height: 56px; border-radius: 14px; background: linear-gradient(135deg, #D4A017, #F4C542); line-height: 56px; text-align: center; font-size: 28px; margin-bottom: 12px;">🔑</div>
          <h1 style="color: #1F2937; font-size: 22px; margin: 0;">Reset Your Password</h1>
        </div>
        <p style="color: #4B5563; font-size: 14px; line-height: 1.6;">You requested a password reset for your WorkerBook account. Click the button below to set a new password. This link expires in 1 hour.</p>
        <div style="text-align: center; margin: 28px 0;">
          <a href="${resetUrl}" style="display: inline-block; padding: 14px 32px; border-radius: 12px; background: linear-gradient(135deg, #D4A017, #F4C542); color: #fff; text-decoration: none; font-size: 15px; font-weight: 600;">Reset Password</a>
        </div>
        <p style="color: #6B7280; font-size: 12px;">If you didn't request this, please ignore this email.</p>
        <hr style="border: none; border-top: 1px solid rgba(212,160,23,0.15); margin: 20px 0;" />
        <p style="color: #9CA3AF; font-size: 11px; text-align: center;">WorkerBook</p>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`[MailService] Password reset email sent to ${toEmail}: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error(`[MailService] Failed to send password reset email to ${toEmail}:`, error.message);
    throw error;
  }
}

module.exports = { sendPasswordResetEmail, sendUserPasswordResetEmail };
