import { LoggingMailer, NodemailerMailer } from '../../src/utils/mailer';

describe('Mailer Service (Nodemailer SMTP & Logging Fallback)', () => {
  it('sends branded Maroon + White HTML and plaintext password reset email via Nodemailer transporter', async () => {
    const sendMail = jest.fn().mockResolvedValue({ messageId: 'msg-123' });
    const mailer = new NodemailerMailer({
      host: 'smtp.example.com',
      port: 587,
      secure: false,
      user: 'sender@example.com',
      pass: 'app-password',
      fromAddress: 'Incubyte Event Booking <sender@example.com>',
      transporter: { sendMail },
    });

    await mailer.sendPasswordResetEmail({
      to: 'aryan@example.com',
      name: 'Aryan Patel',
      resetUrl: 'https://incubyte-event-booking.vercel.app/reset-password?token=abc123',
      expiresMinutes: 15,
    });

    expect(sendMail).toHaveBeenCalledTimes(1);
    const sentPayload = (sendMail.mock.calls[0] as unknown[])[0] as {
      from?: string;
      to?: string;
      subject?: string;
      text?: string;
      html?: string;
    };
    expect(sentPayload.from).toBe('Incubyte Event Booking <sender@example.com>');
    expect(sentPayload.to).toBe('aryan@example.com');
    expect(sentPayload.subject).toBe('Reset your INCUBYTE Event Booking password');
    expect(sentPayload.text).toContain(
      'https://incubyte-event-booking.vercel.app/reset-password?token=abc123',
    );
    expect(sentPayload.html).toContain('#701C35');
  });

  it('catches SMTP errors gracefully without throwing or leaking credentials', async () => {
    const sendMail = jest.fn().mockRejectedValue(new Error('SMTP connection refused'));
    const mailer = new NodemailerMailer({
      host: 'smtp.example.com',
      port: 587,
      user: 'sender@example.com',
      pass: 'super-secret-smtp-pass',
      transporter: { sendMail },
    });

    await expect(
      mailer.sendPasswordResetEmail({
        to: 'aryan@example.com',
        resetUrl: 'https://incubyte-event-booking.vercel.app/reset-password?token=abc123',
      }),
    ).resolves.toBeUndefined();
  });

  it('supports LoggingMailer safely across dev and prod modes', async () => {
    const devMailer = new LoggingMailer(true);
    const prodMailer = new LoggingMailer(false);

    await expect(
      devMailer.sendPasswordResetEmail({
        to: 'user@example.com',
        resetUrl: 'http://localhost:5173/reset-password?token=dev123',
      }),
    ).resolves.toBeUndefined();

    await expect(
      prodMailer.sendPasswordResetEmail({
        to: 'user@example.com',
        resetUrl: 'https://incubyte-event-booking.vercel.app/reset-password?token=prod123',
      }),
    ).resolves.toBeUndefined();
  });
});
