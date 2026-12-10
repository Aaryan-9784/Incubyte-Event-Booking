import express from 'express';
import request from 'supertest';
import { createApp } from '../../src/app';
import { AuthController } from '../../src/controllers/auth.controller';
import { EventController } from '../../src/controllers/event.controller';
import { createAuthMiddleware } from '../../src/middleware/auth.middleware';
import { AuthService } from '../../src/services/auth.service';
import { EventService } from '../../src/services/event.service';
import { AuthResult } from '../../src/types/auth.types';
import { EventRecord, EventStats, PaginatedResult } from '../../src/types/event.types';
import { JwtTokenService } from '../../src/utils/jwt';
import { BcryptPasswordHasher } from '../../src/utils/password';
import { ADMIN_USER_FIXTURE, VALID_USER_INPUT } from '../fixtures/auth.fixtures';
import { buildCreateEventInput } from '../fixtures/event.fixtures';
import { asErrorBody, asSuccessBody } from '../helpers/httpTypes';
import { InMemoryEventRepository } from '../helpers/inMemoryEventRepository';
import { InMemoryUserRepository } from '../helpers/inMemoryUserRepository';

const TEST_JWT_SECRET = 'unit-test-jwt-secret-key-at-least-32-characters';

describe('Event Management HTTP Endpoints', () => {
  let app: express.Express;
  let eventRepository: InMemoryEventRepository;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    const userRepository = new InMemoryUserRepository();
    eventRepository = new InMemoryEventRepository();
    const passwordHasher = new BcryptPasswordHasher(4);
    const tokenService = new JwtTokenService(TEST_JWT_SECRET, '1h');
    const authService = new AuthService(userRepository, passwordHasher, tokenService);
    const eventService = new EventService(eventRepository);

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
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: ADMIN_USER_FIXTURE.email,
      password: ADMIN_USER_FIXTURE.password,
    });
    adminToken = asSuccessBody<AuthResult>(adminLogin).data.accessToken;

    const userRegister = await request(app).post('/api/auth/register').send(VALID_USER_INPUT);
    userToken = asSuccessBody<AuthResult>(userRegister).data.accessToken;
  });

  it('allows ADMIN to create, update, add seats, view stats, and delete an unbooked event', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildCreateEventInput());

    expect(createRes.status).toBe(201);
    const created = asSuccessBody<EventRecord>(createRes).data;
    expect(created.availableSeats).toBe(100);

    const addSeatsRes = await request(app)
      .post(`/api/events/${created.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 25 });

    expect(addSeatsRes.status).toBe(200);
    expect(asSuccessBody<EventRecord>(addSeatsRes).data.totalSeats).toBe(125);
    expect(asSuccessBody<EventRecord>(addSeatsRes).data.availableSeats).toBe(125);

    const statsRes = await request(app)
      .get('/api/events/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(statsRes.status).toBe(200);
    expect(asSuccessBody<EventStats>(statsRes).data.totalEvents).toBe(1);

    const updateRes = await request(app)
      .put(`/api/events/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated Summit 2027' });
    expect(updateRes.status).toBe(200);
    expect(asSuccessBody<EventRecord>(updateRes).data.name).toBe('Updated Summit 2027');

    const deleteRes = await request(app)
      .delete(`/api/events/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleteRes.status).toBe(200);
  });

  it('forbids USER role from creating, updating, adding seats, or deleting events', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(buildCreateEventInput());
    expect(createRes.status).toBe(403);
    expect(asErrorBody(createRes).error.code).toBe('FORBIDDEN');

    const adminCreate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildCreateEventInput());
    const eventId = asSuccessBody<EventRecord>(adminCreate).data.id;

    const userUpdate = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Hack' });
    expect(userUpdate.status).toBe(403);

    const userAddSeats = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 10 });
    expect(userAddSeats.status).toBe(403);

    const userDelete = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(userDelete.status).toBe(403);
  });

  it('supports public upcoming listing, search filters, and event detail lookup', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(
        buildCreateEventInput({
          eventCode: 'CONC-01',
          name: 'Acoustic Night Live',
          category: 'CONCERT',
          ticketPrice: '299.00',
        }),
      );

    const listRes = await request(app).get('/api/events?page=1&limit=10');
    expect(listRes.status).toBe(200);
    expect(asSuccessBody<PaginatedResult<EventRecord>>(listRes).data.items).toHaveLength(1);

    const searchRes = await request(app).get(
      '/api/events/search?name=acoustic&category=CONCERT&minPrice=100&maxPrice=500',
    );
    expect(searchRes.status).toBe(200);
    const items = asSuccessBody<PaginatedResult<EventRecord>>(searchRes).data.items;
    expect(items).toHaveLength(1);

    const detailRes = await request(app).get(`/api/events/${items[0].id}`);
    expect(detailRes.status).toBe(200);
    expect(asSuccessBody<EventRecord>(detailRes).data.eventCode).toBe('CONC-01');
  });

  it('rejects negative search price filters with 400', async () => {
    const res = await request(app).get('/api/events/search?minPrice=-5');
    expect(res.status).toBe(400);
    expect(asErrorBody(res).error.code).toBe('VALIDATION_ERROR');
  });
});
