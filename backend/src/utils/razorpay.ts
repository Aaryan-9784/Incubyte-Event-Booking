import { createHmac, timingSafeEqual } from 'node:crypto';
import { AppError } from '../errors/AppError';
import { RazorpayPublicConfig } from '../types/booking.types';

export interface CreateGatewayOrderInput {
  amountInPaise: number;
  currency: 'INR';
  receipt: string;
  notes?: Record<string, string>;
}

export interface GatewayOrderResult {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}

export interface VerifyGatewaySignatureInput {
  orderId: string;
  paymentId: string;
  signature: string;
}

export interface IPaymentGateway {
  isEnabled(): boolean;
  getPublicConfig(): RazorpayPublicConfig;
  createOrder(input: CreateGatewayOrderInput): Promise<GatewayOrderResult>;
  verifyPaymentSignature(input: VerifyGatewaySignatureInput): boolean;
}

export interface RazorpayGatewayOptions {
  keyId?: string;
  keySecret?: string;
  fetchFn?: typeof fetch;
}

export class RazorpayGateway implements IPaymentGateway {
  private readonly keyId: string | null;
  private readonly keySecret: string | null;
  private readonly fetchFn: typeof fetch;

  constructor(options: RazorpayGatewayOptions = {}) {
    const trimmedKeyId = options.keyId?.trim();
    const trimmedKeySecret = options.keySecret?.trim();
    this.keyId = trimmedKeyId && trimmedKeyId.length > 0 ? trimmedKeyId : null;
    this.keySecret = trimmedKeySecret && trimmedKeySecret.length > 0 ? trimmedKeySecret : null;
    this.fetchFn = options.fetchFn ?? fetch;
  }

  isEnabled(): boolean {
    return this.keyId !== null && this.keySecret !== null;
  }

  getPublicConfig(): RazorpayPublicConfig {
    return {
      enabled: this.isEnabled(),
      provider: 'RAZORPAY',
      keyId: this.isEnabled() ? this.keyId : null,
      currency: 'INR',
    };
  }

  async createOrder(input: CreateGatewayOrderInput): Promise<GatewayOrderResult> {
    if (!this.keyId || !this.keySecret) {
      throw new AppError(
        'Razorpay payment gateway is not configured on this server',
        503,
        'PAYMENT_GATEWAY_NOT_CONFIGURED',
      );
    }

    const credentials = Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64');
    const response = await this.fetchFn('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: input.amountInPaise,
        currency: input.currency,
        receipt: input.receipt,
        notes: input.notes ?? {},
      }),
    });

    const data = (await response.json()) as {
      id?: string;
      amount?: number;
      currency?: string;
      receipt?: string;
      status?: string;
      error?: { description?: string; code?: string };
    };

    if (!response.ok || !data.id) {
      throw new AppError(
        data.error?.description ?? 'Failed to initialize Razorpay payment order',
        502,
        'PAYMENT_GATEWAY_ERROR',
      );
    }

    return {
      id: data.id,
      amount: data.amount ?? input.amountInPaise,
      currency: data.currency ?? input.currency,
      receipt: data.receipt ?? input.receipt,
      status: data.status ?? 'created',
    };
  }

  verifyPaymentSignature(input: VerifyGatewaySignatureInput): boolean {
    if (!this.keySecret) {
      return false;
    }

    const expectedSignature = createHmac('sha256', this.keySecret)
      .update(`${input.orderId}|${input.paymentId}`)
      .digest('hex');

    const providedBuffer = Buffer.from(input.signature.trim(), 'utf8');
    const expectedBuffer = Buffer.from(expectedSignature, 'utf8');

    if (providedBuffer.length !== expectedBuffer.length) {
      return false;
    }

    return timingSafeEqual(providedBuffer, expectedBuffer);
  }
}
