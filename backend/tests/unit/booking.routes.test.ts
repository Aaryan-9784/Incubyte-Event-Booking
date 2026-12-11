import express from 'express';
import request from 'supertest';
import { createApp } from '../../src/app';
import { AuthController } from '../../src/controllers/auth.controller';
import { BookingController } from '../../src/controllers/booking.controller';
import { EventController } from '../../src/controllers/event.controller';
import { createAuthMiddleware } from '../../src/middleware/auth.middleware';
import { AuthService } from '../../src/services/auth.service';
import { BookingService } from '../../src/services/booking.service';
import { EventService } from '../../src/services/event.service';
import { AuthResult } from '../../src/types/auth.types';
import { BookingResponseDto } from '../../src/types/booking.types';
import { EventRecord, PaginatedResult } from '../../src/types/event.types';
import { JwtTokenService } from '../../src/utils/jwt';
import { BcryptPasswordHasher } from '../../src/utils/password';
import { ADMIN_USER_FIXTURE, SECOND_USER_INPUT, VALID_USER_INPUT } from '../fixtures/auth.fixtures';
import { buildCreateEventInput } from '../fixtures/event.fixtures';
import { asErrorBody, asSuccessBody } from '../helpers/httpTypes';
import { InMemoryBookingRepository } from '../helpers/inMemoryBookingRepository';
import { InMemoryEventRepository } from '../helpers/inMemoryEventRepository';
import { InMemoryUserRepository } from '../helpers/inMemoryUserRepository';

const TEST_JWT_SECRET = 'unit-test-jwt-secret-key-at-least-32-characters';

describe('Booking Engine HTTP Endpoints', () => {
  let app: express.Express;
  let adminToken: string;
  let userAToken: string;
  let userBToken: string;
  let eventId: string;

  beforeEach(async () => {
    const userRepository = new InMemoryUserRepository();
    const eventRepository = new InMemoryEventRepository();
    const bookingRepository = new InMemoryBookingRepository(eventRepository);
    const passwordHasher = new BcryptPasswordHasher(4);
    const tokenService = new JwtTokenService(TEST_JWT_SECRET, '1h');
    const authService = new AuthService(userRepository, passwordHasher, tokenService);
    const eventService = new EventService(eventRepository);
    const bookingService = new BookingService(bookingRepository);

    const adminHash = await passwordHasher.hash(ADMIN_USER_FIXTURE.password);
    userRepository.seed({
      id: ADMIN_USER_FIXTURE.id,
      name: ADMIN_USER_FIXTURE.name,
      email: ADMIN_USER_FIXTURE.email,
      passwordHash: adminHash,
      role: 'ADMIN',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    app = createApp({
      authController: new AuthController(authService),
      authMiddleware: createAuthMiddleware({ tokenService, userRepository }),
      eventController: new EventController(eventService),
      bookingController: new BookingController(bookingService),
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: ADMIN_USER_FIXTURE.email,
      password: ADMIN_USER_FIXTURE.password,
    });
    adminToken = asSuccessBody<AuthResult>(adminLogin).data.accessToken;

    const regA = await request(app).post('/api/auth/register').send(VALID_USER_INPUT);
    userAToken = asSuccessBody<AuthResult>(regA).data.accessToken;

    const regB = await request(app).post('/api/auth/register').send(SECOND_USER_INPUT);
    userBToken = asSuccessBody<AuthResult>(regB).data.accessToken;

    const createdEvent = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildCreateEventInput({ totalSeats: 10, ticketPrice: '500.00' }));
    eventId = asSuccessBody<EventRecord>(createdEvent).data.id;
  });

  it('books tickets, calculates totalPrice server-side, returns in /api/bookings/me, and cancels cleanly', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ tickets: 2 });

    expect(bookRes.status).toBe(201);
    const booked = asSuccessBody<BookingResponseDto>(bookRes).data;
    expect(booked.bookingId).toBe(booked.id);
    expect(booked.totalPrice).toBe('1000.00');
    expect(booked.status).toBe('CONFIRMED');

    const myBookingsRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(myBookingsRes.status).toBe(200);
    const page = asSuccessBody<PaginatedResult<BookingResponseDto>>(myBookingsRes).data;
    expect(page.items).toHaveLength(1);
    expect(page.items[0].event.availableSeats).toBe(8);

    // Other user cannot cancel User A's booking
    const otherCancel = await request(app)
      .post(`/api/bookings/${booked.id}/cancel`)
      .set('Authorization', `Bearer ${userBToken}`);
    expect(otherCancel.status).toBe(403);

    // Owner can cancel
    const cancelRes = await request(app)
      .post(`/api/bookings/${booked.id}/cancel`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(cancelRes.status).toBe(200);
    expect(asSuccessBody<BookingResponseDto>(cancelRes).data.status).toBe('CANCELLED');
    expect(asSuccessBody<BookingResponseDto>(cancelRes).data.event.availableSeats).toBe(10);

    // Duplicate cancel is rejected
    const secondCancel = await request(app)
      .post(`/api/bookings/${booked.id}/cancel`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(secondCancel.status).toBe(409);
    expect(asErrorBody(secondCancel).error.code).toBe('BOOKING_ALREADY_CANCELLED');
  });

  it('rejects unauthenticated booking and invalid ticket inputs', async () => {
    const unauth = await request(app).post(`/api/events/${eventId}/book`).send({ tickets: 1 });
    expect(unauth.status).toBe(401);

    const zero = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ tickets: 0 });
    expect(zero.status).toBe(400);

    const decimal = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ tickets: 1.5 });
    expect(decimal.status).toBe(400);
  });

  it('rejects deleting an event once it has bookings', async () => {
    await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ tickets: 1 });

    const delRes = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).toBe(409);
    expect(asErrorBody(delRes).error.code).toBe('EVENT_HAS_BOOKINGS');
  });

  it('returns disabled Razorpay config when gateway is not attached', async () => {
    const configRes = await request(app).get('/api/payments/razorpay/config');
    expect(configRes.status).toBe(200);
    expect(
      asSuccessBody<{ enabled: boolean; keyId: string | null; currency: string }>(configRes).data,
    ).toEqual({
      enabled: false,
      provider: 'RAZORPAY',
      keyId: null,
      currency: 'INR',
    });
  });

  it('creates Razorpay order server-side and verifies authentic payment signature cleanly', async () => {
    const { createHmac } = await import('node:crypto');
    const { RazorpayGateway } = await import('../../src/utils/razorpay');

    const userRepo = new InMemoryUserRepository();
    const eventRepo = new InMemoryEventRepository();
    const bookingRepo = new InMemoryBookingRepository(eventRepo);
    const hasher = new BcryptPasswordHasher(4);
    const tokens = new JwtTokenService(TEST_JWT_SECRET, '1h');
    const authSvc = new AuthService(userRepo, hasher, tokens);
    const eventSvc = new EventService(eventRepo);

    const keyId = 'rzp_test_incubyte_key';
    const keySecret = 'rzp_test_incubyte_secret_987654';
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          id: 'order_rzp_valid_101',
          amount: 100000,
          currency: 'INR',
          receipt: 'rcpt_test_1',
          status: 'created',
        }),
    });
    const gateway = new RazorpayGateway({
      keyId,
      keySecret,
      fetchFn: mockFetch as unknown as typeof fetch,
    });
    const bookingSvc = new BookingService(bookingRepo, gateway);

    const adminHash = await hasher.hash(ADMIN_USER_FIXTURE.password);
    userRepo.seed({
      id: ADMIN_USER_FIXTURE.id,
      name: ADMIN_USER_FIXTURE.name,
      email: ADMIN_USER_FIXTURE.email,
      passwordHash: adminHash,
      role: 'ADMIN',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const rzpApp = createApp({
      authController: new AuthController(authSvc),
      authMiddleware: createAuthMiddleware({ tokenService: tokens, userRepository: userRepo }),
      eventController: new EventController(eventSvc),
      bookingController: new BookingController(bookingSvc),
    });

    const cfgRes = await request(rzpApp).get('/api/payments/razorpay/config');
    expect(cfgRes.status).toBe(200);
    expect(asSuccessBody<{ enabled: boolean; keyId: string }>(cfgRes).data.enabled).toBe(true);
    expect(asSuccessBody<{ enabled: boolean; keyId: string }>(cfgRes).data.keyId).toBe(keyId);

    const adminRes = await request(rzpApp).post('/api/auth/login').send({
      email: ADMIN_USER_FIXTURE.email,
      password: ADMIN_USER_FIXTURE.password,
    });
    const admToken = asSuccessBody<AuthResult>(adminRes).data.accessToken;

    const regRes = await request(rzpApp).post('/api/auth/register').send(VALID_USER_INPUT);
    const usrToken = asSuccessBody<AuthResult>(regRes).data.accessToken;

    const evtRes = await request(rzpApp)
      .post('/api/events')
      .set('Authorization', `Bearer ${admToken}`)
      .send(buildCreateEventInput({ totalSeats: 5, ticketPrice: '500.00' }));
    const rzpEventId = asSuccessBody<EventRecord>(evtRes).data.id;

    // 1. Create order for 2 tickets (server computes 100000 paise)
    const orderRes = await request(rzpApp)
      .post(`/api/events/${rzpEventId}/book/razorpay-order`)
      .set('Authorization', `Bearer ${usrToken}`)
      .send({ tickets: 2 });
    expect(orderRes.status).toBe(200);
    const orderData = asSuccessBody<{ orderId: string; amount: number; totalPrice: string }>(
      orderRes,
    ).data;
    expect(orderData.orderId).toBe('order_rzp_valid_101');
    expect(orderData.amount).toBe(100000);
    expect(orderData.totalPrice).toBe('1000.00');

    // 2. Tampered signature is rejected WITHOUT deducting seats
    const badVerify = await request(rzpApp)
      .post(`/api/events/${rzpEventId}/book/razorpay-verify`)
      .set('Authorization', `Bearer ${usrToken}`)
      .send({
        tickets: 2,
        razorpayOrderId: 'order_rzp_valid_101',
        razorpayPaymentId: 'pay_rzp_valid_202',
        razorpaySignature: 'bad_signature_hex',
      });
    expect(badVerify.status).toBe(400);
    const evtAfterBad = await request(rzpApp).get(`/api/events/${rzpEventId}`);
    expect(asSuccessBody<EventRecord>(evtAfterBad).data.availableSeats).toBe(5);

    // 3. Authentic HMAC signature creates confirmed PAID booking & decrements seats once
    const validSig = createHmac('sha256', keySecret)
      .update('order_rzp_valid_101|pay_rzp_valid_202')
      .digest('hex');

    const okVerify = await request(rzpApp)
      .post(`/api/events/${rzpEventId}/book/razorpay-verify`)
      .set('Authorization', `Bearer ${usrToken}`)
      .send({
        tickets: 2,
        razorpayOrderId: 'order_rzp_valid_101',
        razorpayPaymentId: 'pay_rzp_valid_202',
        razorpaySignature: validSig,
      });
    expect(okVerify.status).toBe(201);
    const confirmed = asSuccessBody<BookingResponseDto>(okVerify).data;
    expect(confirmed.paymentProvider).toBe('RAZORPAY');
    expect(confirmed.razorpayOrderId).toBe('order_rzp_valid_101');
    expect(confirmed.razorpayPaymentId).toBe('pay_rzp_valid_202');
    expect(confirmed.paymentStatus).toBe('PAID');
    expect(confirmed.event.availableSeats).toBe(3);

    // 4. Replay of same payment verification returns same booking idempotently without deducting extra seats
    const replayVerify = await request(rzpApp)
      .post(`/api/events/${rzpEventId}/book/razorpay-verify`)
      .set('Authorization', `Bearer ${usrToken}`)
      .send({
        tickets: 2,
        razorpayOrderId: 'order_rzp_valid_101',
        razorpayPaymentId: 'pay_rzp_valid_202',
        razorpaySignature: validSig,
      });
    expect(replayVerify.status).toBe(200);
    expect(asSuccessBody<BookingResponseDto>(replayVerify).data.id).toBe(confirmed.id);
    const evtAfterReplay = await request(rzpApp).get(`/api/events/${rzpEventId}`);
    expect(asSuccessBody<EventRecord>(evtAfterReplay).data.availableSeats).toBe(3);
  });
});
