import nodemailer, { Transporter } from 'nodemailer';
import { logger } from '../config/logger';

export interface PasswordResetEmailPayload {
  to: string;
  name?: string;
  resetUrl: string;
  expiresMinutes?: number;
}

export interface IMailer {
  sendPasswordResetEmail(payload: PasswordResetEmailPayload): Promise<void>;
}

export interface NodemailerConfig {
  host: string;
  port: number;
  secure?: boolean;
  user: string;
  pass: string;
  fromAddress?: string;
  transporter?: Pick<Transporter, 'sendMail'>;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export class NodemailerMailer implements IMailer {
  private readonly transporter: Pick<Transporter, 'sendMail'>;
  private readonly fromAddress: string;

  constructor(config: NodemailerConfig) {
    const secure = config.secure ?? config.port === 465;
    this.fromAddress = config.fromAddress ?? `Incubyte Event Booking <${config.user}>`;
    this.transporter =
      config.transporter ??
      nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure,
        auth: {
          user: config.user,
          pass: config.pass,
        },
      });
  }

  async sendPasswordResetEmail(payload: PasswordResetEmailPayload): Promise<void> {
    const minutes = payload.expiresMinutes ?? 15;
    const recipientName = escapeHtml(payload.name?.trim() || 'there');
    const safeUrl = escapeHtml(payload.resetUrl);

    try {
      await this.transporter.sendMail({
        from: this.fromAddress,
        to: payload.to,
        subject: 'Reset your INCUBYTE Event Booking password',
        text: [
          `Hi ${payload.name?.trim() || 'there'},`,
          '',
          'We received a request to reset your INCUBYTE Event Booking password.',
          `Open this single-use link (valid for ${String(minutes)} minutes):`,
          payload.resetUrl,
          '',
          'If you did not request a password reset, you can safely ignore this email.',
        ].join('\n'),
        html: `
          <div style="font-family: Inter, Arial, sans-serif; max-width: 540px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #EAE2E5; border-radius: 16px; overflow: hidden;">
            <div style="background: linear-gradient(135deg, #701C35, #4A1024); padding: 24px 28px; color: #FFFFFF;">
              <p style="margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #F8EDF1;">INCUBYTE EVENT BOOKING</p>
              <h1 style="margin: 8px 0 0; font-size: 20px; font-weight: 700; color: #FFFFFF;">Password Reset Request</h1>
            </div>
            <div style="padding: 28px; color: #241A1E;">
              <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6;">
                Hi ${recipientName}, we received a request to reset the password for your INCUBYTE Event Booking account.
              </p>
              <p style="margin: 24px 0;">
                <a href="${safeUrl}" style="display: inline-block; background-color: #701C35; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 700; padding: 12px 22px; border-radius: 10px;">
                  Reset Password
                </a>
              </p>
              <p style="margin: 0 0 10px; font-size: 12px; color: #766A70; line-height: 1.5;">
                This link expires in ${String(minutes)} minutes and can only be used once. If the button does not open cleanly, copy this URL into your browser:
              </p>
              <p style="margin: 0 0 16px; font-size: 12px; color: #701C35; word-break: break-all;">
                ${safeUrl}
              </p>
              <p style="margin: 0; font-size: 12px; color: #766A70; border-top: 1px solid #EAE2E5; padding-top: 14px;">
                If you did not request this password reset, you can safely ignore this email.
              </p>
            </div>
          </div>
        `,
      });
    } catch (error) {
      logger.error('Failed to deliver password reset email via Nodemailer SMTP', {
        error: error instanceof Error ? error.message : 'Unknown SMTP error',
        toDomain: payload.to.split('@')[1] ?? 'unknown',
      });
    }
  }
}

export class LoggingMailer implements IMailer {
  private readonly includeResetUrlInLogs: boolean;

  constructor(includeResetUrlInLogs: boolean) {
    this.includeResetUrlInLogs = includeResetUrlInLogs;
  }

  async sendPasswordResetEmail(payload: PasswordResetEmailPayload): Promise<void> {
    if (this.includeResetUrlInLogs) {
      logger.info('Password reset link generated (local development preview)', {
        to: payload.to,
        resetUrl: payload.resetUrl,
      });
    } else {
      logger.warn('Password reset requested without SMTP credentials configured; email skipped', {
        toDomain: payload.to.split('@')[1] ?? 'unknown',
      });
    }
    await Promise.resolve();
  }
}
