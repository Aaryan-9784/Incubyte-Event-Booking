import { createHmac } from 'node:crypto';
import { AppError } from '../../src/errors/AppError';
import { RazorpayGateway } from '../../src/utils/razorpay';

describe('RazorpayGateway', () => {
  it('reports disabled public config when credentials are missing', async () => {
    const gateway = new RazorpayGateway({ keyId: undefined, keySecret: undefined });

    expect(gateway.isEnabled()).toBe(false);
    expect(gateway.getPublicConfig()).toEqual({
      enabled: false,
      provider: 'RAZORPAY',
      keyId: null,
      currency: 'INR',
    });

    await expect(
      gateway.createOrder({
        amountInPaise: 50000,
        currency: 'INR',
        receipt: 'rcpt_1',
      }),
    ).rejects.toThrow(AppError);
  });

  it('verifies authentic HMAC-SHA256 payment signatures and rejects tampered signatures', () => {
    const keySecret = 'rzp_test_secret_1234567890';
    const gateway = new RazorpayGateway({ keyId: 'rzp_test_key_123', keySecret });
    const orderId = 'order_test_001';
    const paymentId = 'pay_test_001';
    const validSignature = createHmac('sha256', keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    expect(gateway.isEnabled()).toBe(true);
    expect(gateway.getPublicConfig()).toEqual({
      enabled: true,
      provider: 'RAZORPAY',
      keyId: 'rzp_test_key_123',
      currency: 'INR',
    });
    expect(
      gateway.verifyPaymentSignature({
        orderId,
        paymentId,
        signature: validSignature,
      }),
    ).toBe(true);
    expect(
      gateway.verifyPaymentSignature({
        orderId,
        paymentId,
        signature: 'tampered_signature',
      }),
    ).toBe(false);
    expect(
      gateway.verifyPaymentSignature({
        orderId,
        paymentId,
        signature: '0'.repeat(validSignature.length),
      }),
    ).toBe(false);
  });

  it('creates Razorpay order via REST API using Basic authentication', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          id: 'order_RzpLive123',
          amount: 100000,
          currency: 'INR',
          receipt: 'rcpt_evt_1',
          status: 'created',
        }),
    });

    const gateway = new RazorpayGateway({
      keyId: 'rzp_test_key_123',
      keySecret: 'rzp_test_secret_123',
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    const order = await gateway.createOrder({
      amountInPaise: 100000,
      currency: 'INR',
      receipt: 'rcpt_evt_1',
      notes: { eventId: 'evt-1', userId: 'usr-1' },
    });

    expect(order.id).toBe('order_RzpLive123');
    expect(order.amount).toBe(100000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.razorpay.com/v1/orders');
    expect(options.method).toBe('POST');
    expect((options.headers as Record<string, string>).Authorization).toMatch(/^Basic /);
  });
});
