import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/database';
import { AuthResult } from '../../src/types/auth.types';
import { BookingResponseDto } from '../../src/types/booking.types';
import { EventRecord, PaginatedResult } from '../../src/types/event.types';
import { ADMIN_USER_FIXTURE, SECOND_USER_INPUT, VALID_USER_INPUT } from '../fixtures/auth.fixtures';
import { buildCreateEventInput, futureIsoDate } from '../fixtures/event.fixtures';
import { asSuccessBody } from '../helpers/httpTypes';
import { assertSafeTestDatabase } from '../helpers/testDbGuard';

jest.setTimeout(60000);

describe('Event & Booking Concurrency Integration Tests (PostgreSQL)', () => {
  beforeAll(async () => {
    assertSafeTestDatabase();
    await prisma.$connect();
  });

  beforeEach(async () => {
    assertSafeTestDatabase();
    await prisma.passwordResetToken.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('guarantees zero overselling under simultaneous PostgreSQL booking requests', async () => {
    const app = createApp();
    const adminHash = await bcrypt.hash(ADMIN_USER_FIXTURE.password, 4);

    await prisma.user.create({
      data: {
        name: ADMIN_USER_FIXTURE.name,
        email: ADMIN_USER_FIXTURE.email,
        passwordHash: adminHash,
        role: 'ADMIN',
      },
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: ADMIN_USER_FIXTURE.email,
      password: ADMIN_USER_FIXTURE.password,
    });
    const adminToken = asSuccessBody<AuthResult>(adminLogin).data.accessToken;

    const regA = await request(app).post('/api/auth/register').send(VALID_USER_INPUT);
    const tokenA = asSuccessBody<AuthResult>(regA).data.accessToken;

    const regB = await request(app).post('/api/auth/register').send(SECOND_USER_INPUT);
    const tokenB = asSuccessBody<AuthResult>(regB).data.accessToken;

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(
        buildCreateEventInput({
          eventCode: 'RACE-PG-01',
          totalSeats: 2,
          ticketPrice: '500.00',
          eventDateTime: futureIsoDate(10),
        }),
      );
    const eventId = asSuccessBody<EventRecord>(eventRes).data.id;

    // Two concurrent requests each trying to book the only 2 seats
    const [resA, resB] = await Promise.all([
      request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ tickets: 2 }),
      request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ tickets: 2 }),
    ]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const dbEvent = await prisma.event.findUnique({ where: { id: eventId } });
    expect(dbEvent?.availableSeats).toBe(0);

    const bookings = await prisma.booking.findMany({ where: { eventId } });
    expect(bookings).toHaveLength(1);
    expect(bookings[0].tickets).toBe(2);

    // Also test concurrent cancellation cannot restore seats twice
    const bookingId = bookings[0].id;
    const winnerToken = resA.status === 201 ? tokenA : tokenB;
    const [cancel1, cancel2] = await Promise.all([
      request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${winnerToken}`),
      request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${winnerToken}`),
    ]);

    const cancelStatuses = [cancel1.status, cancel2.status].sort((a, b) => a - b);
    expect(cancelStatuses).toEqual([200, 409]);

    const restoredEvent = await prisma.event.findUnique({ where: { id: eventId } });
    expect(restoredEvent?.availableSeats).toBe(2);

    const cancelledBooking = asSuccessBody<BookingResponseDto>(
      cancel1.status === 200 ? cancel1 : cancel2,
    ).data;
    expect(cancelledBooking.status).toBe('CANCELLED');
  });

  it('rolls back seat decrement in PostgreSQL if booking record creation fails inside transaction', async () => {
    const app = createApp();
    const adminHash = await bcrypt.hash(ADMIN_USER_FIXTURE.password, 4);

    await prisma.user.create({
      data: {
        name: ADMIN_USER_FIXTURE.name,
        email: ADMIN_USER_FIXTURE.email,
        passwordHash: adminHash,
        role: 'ADMIN',
      },
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: ADMIN_USER_FIXTURE.email,
      password: ADMIN_USER_FIXTURE.password,
    });
    const adminToken = asSuccessBody<AuthResult>(adminLogin).data.accessToken;

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(
        buildCreateEventInput({
          eventCode: 'ROLLBACK-PG-01',
          totalSeats: 15,
          ticketPrice: '400.00',
          eventDateTime: futureIsoDate(12),
        }),
      );
    const eventId = asSuccessBody<EventRecord>(eventRes).data.id;

    // Directly invoke BookingService with a non-existent userId to trigger FK failure
    // after the atomic seat decrement inside the same PostgreSQL transaction.
    const { PrismaBookingRepository } = await import('../../src/repositories/booking.repository');
    const bookingRepo = new PrismaBookingRepository(prisma);

    await expect(
      bookingRepo.bookTicketsAtomically(
        '99999999-9999-4999-8999-999999999999',
        eventId,
        4,
        new Date(),
      ),
    ).rejects.toThrow();

    const dbEvent = await prisma.event.findUnique({ where: { id: eventId } });
    expect(dbEvent?.availableSeats).toBe(15);
    expect(await prisma.booking.count({ where: { eventId } })).toBe(0);
  });

  it('enforces PostgreSQL event update seat bounds, add-seats, and booking-history delete guard', async () => {
    const app = createApp();
    const adminHash = await bcrypt.hash(ADMIN_USER_FIXTURE.password, 4);

    await prisma.user.create({
      data: {
        name: ADMIN_USER_FIXTURE.name,
        email: ADMIN_USER_FIXTURE.email,
        passwordHash: adminHash,
        role: 'ADMIN',
      },
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: ADMIN_USER_FIXTURE.email,
      password: ADMIN_USER_FIXTURE.password,
    });
    const adminToken = asSuccessBody<AuthResult>(adminLogin).data.accessToken;

    const regUser = await request(app).post('/api/auth/register').send(VALID_USER_INPUT);
    const userToken = asSuccessBody<AuthResult>(regUser).data.accessToken;

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(
        buildCreateEventInput({
          eventCode: 'PG-ADMIN-01',
          totalSeats: 10,
          ticketPrice: '250.00',
          eventDateTime: futureIsoDate(15),
        }),
      );
    const eventId = asSuccessBody<EventRecord>(eventRes).data.id;

    // Book 6 tickets (4 remaining)
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 6 });
    expect(bookRes.status).toBe(201);

    // Reducing totalSeats below 6 booked seats must fail with 409
    const invalidUpdate = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ totalSeats: 5 });
    expect(invalidUpdate.status).toBe(409);

    // Increasing totalSeats to 20 must leave availableSeats at 14 (20 - 6)
    const validUpdate = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ totalSeats: 20 });
    expect(validUpdate.status).toBe(200);
    expect(asSuccessBody<EventRecord>(validUpdate).data.availableSeats).toBe(14);

    // Adding 10 seats must result in 30 total / 24 available
    const addSeatsRes = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 10 });
    expect(addSeatsRes.status).toBe(200);
    expect(asSuccessBody<EventRecord>(addSeatsRes).data.totalSeats).toBe(30);
    expect(asSuccessBody<EventRecord>(addSeatsRes).data.availableSeats).toBe(24);

    // Deleting an event with booking history must fail with 409
    const delRes = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).toBe(409);

    // Insufficient-seat booking (> 24 available) must be rejected with 409
    const oversellRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 25 });
    expect(oversellRes.status).toBe(409);

    // Listing upcoming events returns the created event from PostgreSQL
    const listRes = await request(app).get('/api/events?page=1&limit=10');
    expect(listRes.status).toBe(200);
    expect(asSuccessBody<PaginatedResult<EventRecord>>(listRes).data.items).toHaveLength(1);

    // GET /api/bookings/me returns the user's booking
    const myBookingsRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(myBookingsRes.status).toBe(200);
    expect(
      asSuccessBody<PaginatedResult<BookingResponseDto>>(myBookingsRes).data.items,
    ).toHaveLength(1);

    // Deleting an unbooked event succeeds with 200
    const unbookedEventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(
        buildCreateEventInput({
          eventCode: 'PG-DEL-OK',
          totalSeats: 20,
          eventDateTime: futureIsoDate(20),
        }),
      );
    const unbookedId = asSuccessBody<EventRecord>(unbookedEventRes).data.id;
    const delUnbookedRes = await request(app)
      .delete(`/api/events/${unbookedId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delUnbookedRes.status).toBe(200);
  });

  it('persists verified Razorpay payment metadata atomically in PostgreSQL without double deduction', async () => {
    const { createHmac } = await import('node:crypto');
    const { AuthController } = await import('../../src/controllers/auth.controller');
    const { BookingController } = await import('../../src/controllers/booking.controller');
    const { EventController } = await import('../../src/controllers/event.controller');
    const { createAuthMiddleware } = await import('../../src/middleware/auth.middleware');
    const { PrismaBookingRepository } = await import('../../src/repositories/booking.repository');
    const { PrismaEventRepository } = await import('../../src/repositories/event.repository');
    const { PrismaUserRepository } = await import('../../src/repositories/user.repository');
    const { AuthService } = await import('../../src/services/auth.service');
    const { BookingService } = await import('../../src/services/booking.service');
    const { EventService } = await import('../../src/services/event.service');
    const { JwtTokenService } = await import('../../src/utils/jwt');
    const { BcryptPasswordHasher } = await import('../../src/utils/password');
    const { RazorpayGateway } = await import('../../src/utils/razorpay');
    const { env } = await import('../../src/config/env');

    const userRepo = new PrismaUserRepository(prisma);
    const eventRepo = new PrismaEventRepository(prisma);
    const bookingRepo = new PrismaBookingRepository(prisma);
    const hasher = new BcryptPasswordHasher(4);
    const tokenService = new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);
    const keySecret = 'pg_test_rzp_secret_key_987654';
    const gateway = new RazorpayGateway({
      keyId: 'rzp_test_pg_123',
      keySecret,
    });
    const bookingService = new BookingService(bookingRepo, gateway);

    const rzpApp = createApp({
      authController: new AuthController(new AuthService(userRepo, hasher, tokenService)),
      authMiddleware: createAuthMiddleware({ tokenService, userRepository: userRepo }),
      eventController: new EventController(new EventService(eventRepo)),
      bookingController: new BookingController(bookingService),
    });

    const adminHash = await bcrypt.hash(ADMIN_USER_FIXTURE.password, 4);
    await prisma.user.create({
      data: {
        name: ADMIN_USER_FIXTURE.name,
        email: ADMIN_USER_FIXTURE.email,
        passwordHash: adminHash,
        role: 'ADMIN',
      },
    });
    const adminLogin = await request(rzpApp).post('/api/auth/login').send({
      email: ADMIN_USER_FIXTURE.email,
      password: ADMIN_USER_FIXTURE.password,
    });
    const adminToken = asSuccessBody<AuthResult>(adminLogin).data.accessToken;

    const regUser = await request(rzpApp).post('/api/auth/register').send(VALID_USER_INPUT);
    const userToken = asSuccessBody<AuthResult>(regUser).data.accessToken;

    const eventRes = await request(rzpApp)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(
        buildCreateEventInput({
          eventCode: 'PG-RZP-01',
          totalSeats: 10,
          ticketPrice: '750.00',
          eventDateTime: futureIsoDate(12),
        }),
      );
    const eventId = asSuccessBody<EventRecord>(eventRes).data.id;

    const sig = createHmac('sha256', keySecret).update('order_pg_101|pay_pg_101').digest('hex');

    const verifyRes = await request(rzpApp)
      .post(`/api/events/${eventId}/book/razorpay-verify`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        tickets: 4,
        razorpayOrderId: 'order_pg_101',
        razorpayPaymentId: 'pay_pg_101',
        razorpaySignature: sig,
      });

    expect(verifyRes.status).toBe(201);
    const booked = asSuccessBody<BookingResponseDto>(verifyRes).data;
    expect(booked.paymentProvider).toBe('RAZORPAY');
    expect(booked.paymentStatus).toBe('PAID');
    expect(booked.razorpayOrderId).toBe('order_pg_101');
    expect(booked.razorpayPaymentId).toBe('pay_pg_101');
    expect(booked.totalPrice).toBe('3000.00');
    expect(booked.event.availableSeats).toBe(6);

    const dbRow = await prisma.booking.findUnique({ where: { id: booked.id } });
    expect(dbRow?.razorpayPaymentId).toBe('pay_pg_101');
    expect(dbRow?.paymentProvider).toBe('RAZORPAY');
  });
});
