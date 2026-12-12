import dns from 'node:dns';
import nodemailer, { SendMailOptions, Transporter } from 'nodemailer';
import { logger } from '../config/logger';

export interface PasswordResetEmailPayload {
  to: string;
  name?: string;
  resetUrl: string;
  expiresMinutes?: number;
}

export interface BookingNotificationPayload {
  to: string;
  name?: string;
  bookingId: string;
  eventName: string;
  venue: string;
  eventDateTime: Date;
  tickets: number;
  totalPrice: string;
  paymentProvider?: string;
  razorpayPaymentId?: string | null;
}

export interface IMailer {
  sendPasswordResetEmail(payload: PasswordResetEmailPayload): Promise<void>;
  sendBookingConfirmationEmail?(payload: BookingNotificationPayload): Promise<void>;
  sendBookingCancellationEmail?(payload: BookingNotificationPayload): Promise<void>;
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
  private readonly fallbackTransporter?: Pick<Transporter, 'sendMail'>;
  private readonly fromAddress: string;

  constructor(config: NodemailerConfig) {
    dns.setDefaultResultOrder('ipv4first');
    const secure = config.secure ?? config.port === 465;
    this.fromAddress = config.fromAddress ?? `Incubyte Event Booking <${config.user}>`;
    this.transporter =
      config.transporter ??
      nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure,
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
        auth: {
          user: config.user,
          pass: config.pass,
        },
      });

    if (!config.transporter && config.port === 587 && !secure) {
      this.fallbackTransporter = nodemailer.createTransport({
        host: config.host,
        port: 465,
        secure: true,
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
        auth: {
          user: config.user,
          pass: config.pass,
        },
      });
    }
  }

  private async deliverMail(mailOptions: SendMailOptions): Promise<void> {
    try {
      await this.transporter.sendMail(mailOptions);
    } catch (primaryError) {
      if (!this.fallbackTransporter) {
        throw primaryError;
      }
      logger.warn('Primary SMTP port 587 failed; retrying via SMTPS port 465', {
        error: primaryError instanceof Error ? primaryError.message : 'Unknown SMTP error',
      });
      await this.fallbackTransporter.sendMail(mailOptions);
    }
  }

  async sendPasswordResetEmail(payload: PasswordResetEmailPayload): Promise<void> {
    const minutes = payload.expiresMinutes ?? 5;
    const recipientName = escapeHtml(payload.name?.trim() || 'there');
    const safeUrl = escapeHtml(payload.resetUrl);

    try {
      await this.deliverMail({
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

  async sendBookingConfirmationEmail(payload: BookingNotificationPayload): Promise<void> {
    const recipientName = escapeHtml(payload.name?.trim() || 'there');
    const eventName = escapeHtml(payload.eventName);
    const venue = escapeHtml(payload.venue);
    const formattedDate = payload.eventDateTime.toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    const paymentNote = payload.razorpayPaymentId
      ? `Razorpay (${escapeHtml(payload.razorpayPaymentId)})`
      : 'Standard Reservation';

    try {
      await this.deliverMail({
        from: this.fromAddress,
        to: payload.to,
        subject: `Booking Confirmed: ${payload.eventName}`,
        text: [
          `Hi ${payload.name?.trim() || 'there'},`,
          '',
          `Your booking for ${payload.eventName} is confirmed!`,
          `Booking ID: ${payload.bookingId}`,
          `Venue: ${payload.venue}`,
          `Date & Time: ${formattedDate}`,
          `Tickets: ${String(payload.tickets)}`,
          `Total Paid: INR ${payload.totalPrice}`,
          `Payment: ${payload.razorpayPaymentId ? `Razorpay (${payload.razorpayPaymentId})` : 'Standard Reservation'}`,
        ].join('\n'),
        html: `
          <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #EAE2E5; border-radius: 16px; overflow: hidden;">
            <div style="background: linear-gradient(135deg, #701C35, #4A1024); padding: 24px 28px; color: #FFFFFF;">
              <p style="margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #F8EDF1;">INCUBYTE EVENT BOOKING</p>
              <h1 style="margin: 8px 0 0; font-size: 20px; font-weight: 700; color: #FFFFFF;">Booking Confirmed</h1>
            </div>
            <div style="padding: 28px; color: #241A1E;">
              <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6;">
                Hi ${recipientName}, your tickets for <strong>${eventName}</strong> are confirmed!
              </p>
              <div style="background-color: #F8EDF1; border: 1px solid #EAE2E5; border-radius: 12px; padding: 16px; font-size: 13px; line-height: 1.8;">
                <div><strong>Venue:</strong> ${venue}</div>
                <div><strong>Date &amp; Time:</strong> ${escapeHtml(formattedDate)}</div>
                <div><strong>Tickets:</strong> ${String(payload.tickets)}</div>
                <div><strong>Total Paid:</strong> INR ${escapeHtml(payload.totalPrice)}</div>
                <div><strong>Payment:</strong> ${paymentNote}</div>
                <div><strong>Booking Ref:</strong> ${escapeHtml(payload.bookingId)}</div>
              </div>
              <p style="margin: 18px 0 0; font-size: 12px; color: #766A70;">
                You can download your PDF payment receipt anytime from the My Bookings page.
              </p>
            </div>
          </div>
        `,
      });
    } catch (error) {
      logger.error('Failed to deliver booking confirmation email via Nodemailer SMTP', {
        error: error instanceof Error ? error.message : 'Unknown SMTP error',
        toDomain: payload.to.split('@')[1] ?? 'unknown',
      });
    }
  }

  async sendBookingCancellationEmail(payload: BookingNotificationPayload): Promise<void> {
    const recipientName = escapeHtml(payload.name?.trim() || 'there');
    const eventName = escapeHtml(payload.eventName);

    try {
      await this.deliverMail({
        from: this.fromAddress,
        to: payload.to,
        subject: `Booking Cancelled: ${payload.eventName}`,
        text: [
          `Hi ${payload.name?.trim() || 'there'},`,
          '',
          `Your booking (${payload.bookingId}) for ${payload.eventName} (${String(payload.tickets)} ticket(s)) has been cancelled.`,
          'The reserved seats have been released back to the event pool.',
        ].join('\n'),
        html: `
          <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #EAE2E5; border-radius: 16px; overflow: hidden;">
            <div style="background: linear-gradient(135deg, #701C35, #4A1024); padding: 24px 28px; color: #FFFFFF;">
              <p style="margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #F8EDF1;">INCUBYTE EVENT BOOKING</p>
              <h1 style="margin: 8px 0 0; font-size: 20px; font-weight: 700; color: #FFFFFF;">Booking Cancelled</h1>
            </div>
            <div style="padding: 28px; color: #241A1E;">
              <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6;">
                Hi ${recipientName}, your booking for <strong>${eventName}</strong> (${String(payload.tickets)} ticket(s), INR ${escapeHtml(payload.totalPrice)}) has been cancelled.
              </p>
              <p style="margin: 0; font-size: 12px; color: #766A70;">
                Booking Ref: ${escapeHtml(payload.bookingId)}
              </p>
            </div>
          </div>
        `,
      });
    } catch (error) {
      logger.error('Failed to deliver booking cancellation email via Nodemailer SMTP', {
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

  async sendBookingConfirmationEmail(payload: BookingNotificationPayload): Promise<void> {
    logger.info('Booking confirmation notification logged (SMTP not configured)', {
      toDomain: payload.to.split('@')[1] ?? 'unknown',
      bookingId: payload.bookingId,
      eventName: payload.eventName,
      tickets: payload.tickets,
    });
    await Promise.resolve();
  }

  async sendBookingCancellationEmail(payload: BookingNotificationPayload): Promise<void> {
    logger.info('Booking cancellation notification logged (SMTP not configured)', {
      toDomain: payload.to.split('@')[1] ?? 'unknown',
      bookingId: payload.bookingId,
      eventName: payload.eventName,
      tickets: payload.tickets,
    });
    await Promise.resolve();
  }
}

export interface BrevoMailerConfig {
  apiKey: string;
  fromAddress: string;
}

function parseSenderAddress(rawFrom: string): { name: string; email: string } {
  const match = rawFrom.match(/^(.+?)\s*<([^>]+)>$/);
  if (match) {
    return { name: match[1].trim(), email: match[2].trim() };
  }
  return { name: 'Incubyte Event Booking', email: rawFrom.trim() };
}

export class BrevoMailer implements IMailer {
  private readonly apiKey: string;
  private readonly sender: { name: string; email: string };

  constructor(config: BrevoMailerConfig) {
    this.apiKey = config.apiKey;
    this.sender = parseSenderAddress(config.fromAddress);
  }

  private async sendViaBrevo(input: {
    toEmail: string;
    toName?: string;
    subject: string;
    htmlContent: string;
    textContent: string;
  }): Promise<void> {
    try {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        signal: AbortSignal.timeout(8000),
        headers: {
          'api-key': this.apiKey,
          'content-type': 'application/json',
          accept: 'application/json',
        },
        body: JSON.stringify({
          sender: this.sender,
          to: [{ email: input.toEmail, name: input.toName?.trim() || input.toEmail }],
          subject: input.subject,
          htmlContent: input.htmlContent,
          textContent: input.textContent,
        }),
      });

      if (!response.ok) {
        const bodyText = await response.text().catch(() => '');
        logger.error('Failed to deliver email via Brevo HTTPS API', {
          status: response.status,
          detail: bodyText.slice(0, 200),
          toDomain: input.toEmail.split('@')[1] ?? 'unknown',
        });
      }
    } catch (error) {
      logger.error('Network error while calling Brevo HTTPS API', {
        error: error instanceof Error ? error.message : 'Unknown Brevo error',
        toDomain: input.toEmail.split('@')[1] ?? 'unknown',
      });
    }
  }

  async sendPasswordResetEmail(payload: PasswordResetEmailPayload): Promise<void> {
    const minutes = payload.expiresMinutes ?? 5;
    const recipientName = escapeHtml(payload.name?.trim() || 'there');
    const safeUrl = escapeHtml(payload.resetUrl);

    await this.sendViaBrevo({
      toEmail: payload.to,
      toName: payload.name,
      subject: 'Reset your INCUBYTE Event Booking password',
      textContent: [
        `Hi ${payload.name?.trim() || 'there'},`,
        '',
        'We received a request to reset your INCUBYTE Event Booking password.',
        `Open this single-use link (valid for ${String(minutes)} minutes):`,
        payload.resetUrl,
        '',
        'If you did not request a password reset, you can safely ignore this email.',
      ].join('\n'),
      htmlContent: `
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
  }

  async sendBookingConfirmationEmail(payload: BookingNotificationPayload): Promise<void> {
    const recipientName = escapeHtml(payload.name?.trim() || 'there');
    const eventName = escapeHtml(payload.eventName);
    const venue = escapeHtml(payload.venue);
    const formattedDate = payload.eventDateTime.toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    const paymentNote = payload.razorpayPaymentId
      ? `Razorpay (${escapeHtml(payload.razorpayPaymentId)})`
      : 'Standard Reservation';

    await this.sendViaBrevo({
      toEmail: payload.to,
      toName: payload.name,
      subject: `Booking Confirmed: ${payload.eventName}`,
      textContent: [
        `Hi ${payload.name?.trim() || 'there'},`,
        '',
        `Your booking for ${payload.eventName} is confirmed!`,
        `Booking ID: ${payload.bookingId}`,
        `Venue: ${payload.venue}`,
        `Date & Time: ${formattedDate}`,
        `Tickets: ${String(payload.tickets)}`,
        `Total Paid: INR ${payload.totalPrice}`,
      ].join('\n'),
      htmlContent: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #EAE2E5; border-radius: 16px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #701C35, #4A1024); padding: 24px 28px; color: #FFFFFF;">
            <p style="margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #F8EDF1;">INCUBYTE EVENT BOOKING</p>
            <h1 style="margin: 8px 0 0; font-size: 20px; font-weight: 700; color: #FFFFFF;">Booking Confirmed</h1>
          </div>
          <div style="padding: 28px; color: #241A1E;">
            <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6;">
              Hi ${recipientName}, your tickets for <strong>${eventName}</strong> are confirmed!
            </p>
            <div style="background-color: #F8EDF1; border: 1px solid #EAE2E5; border-radius: 12px; padding: 16px; font-size: 13px; line-height: 1.8;">
              <div><strong>Venue:</strong> ${venue}</div>
              <div><strong>Date &amp; Time:</strong> ${escapeHtml(formattedDate)}</div>
              <div><strong>Tickets:</strong> ${String(payload.tickets)}</div>
              <div><strong>Total Paid:</strong> INR ${escapeHtml(payload.totalPrice)}</div>
              <div><strong>Payment:</strong> ${paymentNote}</div>
              <div><strong>Booking Ref:</strong> ${escapeHtml(payload.bookingId)}</div>
            </div>
          </div>
        </div>
      `,
    });
  }

  async sendBookingCancellationEmail(payload: BookingNotificationPayload): Promise<void> {
    const recipientName = escapeHtml(payload.name?.trim() || 'there');
    const eventName = escapeHtml(payload.eventName);

    await this.sendViaBrevo({
      toEmail: payload.to,
      toName: payload.name,
      subject: `Booking Cancelled: ${payload.eventName}`,
      textContent: [
        `Hi ${payload.name?.trim() || 'there'},`,
        '',
        `Your booking (${payload.bookingId}) for ${payload.eventName} (${String(payload.tickets)} ticket(s)) has been cancelled.`,
      ].join('\n'),
      htmlContent: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #EAE2E5; border-radius: 16px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #701C35, #4A1024); padding: 24px 28px; color: #FFFFFF;">
            <p style="margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #F8EDF1;">INCUBYTE EVENT BOOKING</p>
            <h1 style="margin: 8px 0 0; font-size: 20px; font-weight: 700; color: #FFFFFF;">Booking Cancelled</h1>
          </div>
          <div style="padding: 28px; color: #241A1E;">
            <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6;">
              Hi ${recipientName}, your booking for <strong>${eventName}</strong> (${String(payload.tickets)} ticket(s), INR ${escapeHtml(payload.totalPrice)}) has been cancelled.
            </p>
            <p style="margin: 0; font-size: 12px; color: #766A70;">
              Booking Ref: ${escapeHtml(payload.bookingId)}
            </p>
          </div>
        </div>
      `,
    });
  }
}

export interface AppsScriptMailerConfig {
  webhookUrl: string;
  secret?: string;
}

export class AppsScriptMailer implements IMailer {
  private readonly webhookUrl: string;
  private readonly secret?: string;

  constructor(config: AppsScriptMailerConfig) {
    this.webhookUrl = config.webhookUrl;
    this.secret = config.secret;
  }

  private async postEmail(input: {
    to: string;
    subject: string;
    text: string;
    html: string;
  }): Promise<void> {
    try {
      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        signal: AbortSignal.timeout(8000),
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          secret: this.secret?.trim() ?? '',
          to: input.to,
          subject: input.subject,
          text: input.text,
          html: input.html,
        }),
      });

      const responseText = await response.text().catch(() => '');
      let parsedOk: boolean | undefined;
      try {
        const parsed = JSON.parse(responseText) as { ok?: unknown };
        if (typeof parsed.ok === 'boolean') {
          parsedOk = parsed.ok;
        }
      } catch {
        // Non-JSON response from webhook
      }

      if (!response.ok || parsedOk === false) {
        logger.error('Failed to deliver email via Google Apps Script webhook', {
          status: response.status,
          ok: parsedOk ?? null,
          toDomain: input.to.split('@')[1] ?? 'unknown',
        });
      } else {
        logger.info('Email delivered via Google Apps Script webhook', {
          status: response.status,
          toDomain: input.to.split('@')[1] ?? 'unknown',
        });
      }
    } catch (error) {
      logger.error('Network error while calling Google Apps Script webhook', {
        error: error instanceof Error ? error.message : 'Unknown webhook error',
        toDomain: input.to.split('@')[1] ?? 'unknown',
      });
    }
  }

  async sendPasswordResetEmail(payload: PasswordResetEmailPayload): Promise<void> {
    const minutes = payload.expiresMinutes ?? 5;
    const recipientName = escapeHtml(payload.name?.trim() || 'there');
    const safeUrl = escapeHtml(payload.resetUrl);

    await this.postEmail({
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
  }

  async sendBookingConfirmationEmail(payload: BookingNotificationPayload): Promise<void> {
    const recipientName = escapeHtml(payload.name?.trim() || 'there');
    const eventName = escapeHtml(payload.eventName);
    const venue = escapeHtml(payload.venue);
    const formattedDate = payload.eventDateTime.toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    const paymentNote = payload.razorpayPaymentId
      ? `Razorpay (${escapeHtml(payload.razorpayPaymentId)})`
      : 'Standard Reservation';

    await this.postEmail({
      to: payload.to,
      subject: `Booking Confirmed: ${payload.eventName}`,
      text: [
        `Hi ${payload.name?.trim() || 'there'},`,
        '',
        `Your booking for ${payload.eventName} is confirmed!`,
        `Booking ID: ${payload.bookingId}`,
        `Venue: ${payload.venue}`,
        `Date & Time: ${formattedDate}`,
        `Tickets: ${String(payload.tickets)}`,
        `Total Paid: INR ${payload.totalPrice}`,
      ].join('\n'),
      html: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #EAE2E5; border-radius: 16px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #701C35, #4A1024); padding: 24px 28px; color: #FFFFFF;">
            <p style="margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #F8EDF1;">INCUBYTE EVENT BOOKING</p>
            <h1 style="margin: 8px 0 0; font-size: 20px; font-weight: 700; color: #FFFFFF;">Booking Confirmed</h1>
          </div>
          <div style="padding: 28px; color: #241A1E;">
            <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6;">
              Hi ${recipientName}, your tickets for <strong>${eventName}</strong> are confirmed!
            </p>
            <div style="background-color: #F8EDF1; border: 1px solid #EAE2E5; border-radius: 12px; padding: 16px; font-size: 13px; line-height: 1.8;">
              <div><strong>Venue:</strong> ${venue}</div>
              <div><strong>Date &amp; Time:</strong> ${escapeHtml(formattedDate)}</div>
              <div><strong>Tickets:</strong> ${String(payload.tickets)}</div>
              <div><strong>Total Paid:</strong> INR ${escapeHtml(payload.totalPrice)}</div>
              <div><strong>Payment:</strong> ${paymentNote}</div>
              <div><strong>Booking Ref:</strong> ${escapeHtml(payload.bookingId)}</div>
            </div>
          </div>
        </div>
      `,
    });
  }

  async sendBookingCancellationEmail(payload: BookingNotificationPayload): Promise<void> {
    const recipientName = escapeHtml(payload.name?.trim() || 'there');
    const eventName = escapeHtml(payload.eventName);

    await this.postEmail({
      to: payload.to,
      subject: `Booking Cancelled: ${payload.eventName}`,
      text: [
        `Hi ${payload.name?.trim() || 'there'},`,
        '',
        `Your booking (${payload.bookingId}) for ${payload.eventName} (${String(payload.tickets)} ticket(s)) has been cancelled.`,
      ].join('\n'),
      html: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #EAE2E5; border-radius: 16px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #701C35, #4A1024); padding: 24px 28px; color: #FFFFFF;">
            <p style="margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #F8EDF1;">INCUBYTE EVENT BOOKING</p>
            <h1 style="margin: 8px 0 0; font-size: 20px; font-weight: 700; color: #FFFFFF;">Booking Cancelled</h1>
          </div>
          <div style="padding: 28px; color: #241A1E;">
            <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6;">
              Hi ${recipientName}, your booking for <strong>${eventName}</strong> (${String(payload.tickets)} ticket(s), INR ${escapeHtml(payload.totalPrice)}) has been cancelled.
            </p>
            <p style="margin: 0; font-size: 12px; color: #766A70;">
              Booking Ref: ${escapeHtml(payload.bookingId)}
            </p>
          </div>
        </div>
      `,
    });
  }
}
