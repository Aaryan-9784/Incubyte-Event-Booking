import { Prisma, PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

function daysFromNow(days: number, hour = 18): Date {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hour, 0, 0, 0);
  return date;
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run development seed script in production environment');
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const userEmail = process.env.SEED_USER_EMAIL;
  const userPassword = process.env.SEED_USER_PASSWORD;

  if (!adminEmail || !adminPassword || !userEmail || !userPassword) {
    throw new Error(
      'SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, SEED_USER_EMAIL, and SEED_USER_PASSWORD must be set in backend/.env before seeding.',
    );
  }

  const adminHash = await bcrypt.hash(adminPassword, 12);
  const userHash = await bcrypt.hash(userPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail.trim().toLowerCase() },
    update: {},
    create: {
      name: 'Platform Administrator',
      email: adminEmail.trim().toLowerCase(),
      passwordHash: adminHash,
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: userEmail.trim().toLowerCase() },
    update: {},
    create: {
      name: 'Demo Attendee',
      email: userEmail.trim().toLowerCase(),
      passwordHash: userHash,
      role: 'USER',
    },
  });

  const sampleEvents = [
    {
      eventCode: 'CRAFT-CONF-2027',
      name: 'Software Craftsmanship Conference 2027',
      description:
        'Full-day engineering conference covering Test-Driven Development, clean architecture, and resilient distributed systems.',
      venue: 'Bengaluru International Convention Centre',
      category: 'CONFERENCE' as const,
      eventDateTime: daysFromNow(14, 9),
      ticketPrice: new Prisma.Decimal('1499.00'),
      totalSeats: 200,
      availableSeats: 200,
    },
    {
      eventCode: 'TDD-WORKSHOP-01',
      name: 'Hands-On TypeScript & PostgreSQL Concurrency Workshop',
      description:
        'Deep-dive practical workshop on building zero-oversell transactional booking systems with Prisma and PostgreSQL.',
      venue: 'Pune Tech Hub, Hall B',
      category: 'WORKSHOP' as const,
      eventDateTime: daysFromNow(21, 10),
      ticketPrice: new Prisma.Decimal('799.00'),
      totalSeats: 45,
      availableSeats: 45,
    },
    {
      eventCode: 'INDIE-SYMPHONY-27',
      name: 'Midnight Acoustic & Symphony Live',
      description:
        'An evening of contemporary orchestral and indie acoustic performances under the stars.',
      venue: 'Mumbai Amphitheatre',
      category: 'CONCERT' as const,
      eventDateTime: daysFromNow(30, 19),
      ticketPrice: new Prisma.Decimal('1250.00'),
      totalSeats: 350,
      availableSeats: 350,
    },
    {
      eventCode: 'CLOUD-SEMINAR-09',
      name: 'Modern Web Security & Zero-Trust Seminar',
      description:
        'Interactive technical seminar on HttpOnly cookie auth, CSRF defense, and API rate limiting.',
      venue: 'Hyderabad Innovation Arena',
      category: 'SEMINAR' as const,
      eventDateTime: daysFromNow(40, 14),
      ticketPrice: new Prisma.Decimal('499.00'),
      totalSeats: 120,
      availableSeats: 120,
    },
    {
      eventCode: 'CITY-OPEN-FINALS',
      name: 'Premier Badminton Open Finals',
      description: 'Championship singles and doubles finals featuring top national contenders.',
      venue: 'New Delhi Indoor Stadium',
      category: 'SPORTS' as const,
      eventDateTime: daysFromNow(48, 17),
      ticketPrice: new Prisma.Decimal('950.00'),
      totalSeats: 500,
      availableSeats: 500,
    },
    {
      eventCode: 'FOUNDERS-NET-04',
      name: 'Engineering Leaders & Craftsperson Mixer',
      description:
        'Curated evening networking session for software craftspersons, architects, and product builders.',
      venue: 'Chennai Waterfront Loft',
      category: 'NETWORKING' as const,
      eventDateTime: daysFromNow(55, 18),
      ticketPrice: new Prisma.Decimal('350.00'),
      totalSeats: 80,
      availableSeats: 80,
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log('Seeded development users and sample upcoming events successfully.');
}

main()
  .catch((error: unknown) => {
    console.error('Seed script failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
