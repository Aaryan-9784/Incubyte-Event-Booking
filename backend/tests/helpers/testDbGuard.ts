const REQUIRED_TEST_SCHEMA = 'event_booking_test';

function extractSchemaParam(connectionUrl: string): string | null {
  try {
    const parsed = new URL(connectionUrl);
    return parsed.searchParams.get('schema');
  } catch {
    return null;
  }
}

/**
 * Guards destructive integration-test cleanup (deleteMany) against ever running
 * on a non-test environment or the public/production database schema.
 * Error messages intentionally omit connection strings to avoid leaking credentials.
 */
export function assertSafeTestDatabase(): void {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error(
      `Refusing destructive test cleanup: NODE_ENV must be "test" (received "${String(process.env.NODE_ENV)}").`,
    );
  }

  const databaseUrl = process.env.DATABASE_URL;
  const testDatabaseUrl = process.env.TEST_DATABASE_URL;

  if (!databaseUrl || !testDatabaseUrl) {
    throw new Error(
      'Refusing destructive test cleanup: both DATABASE_URL and TEST_DATABASE_URL must be configured.',
    );
  }

  if (databaseUrl !== testDatabaseUrl) {
    throw new Error(
      'Refusing destructive test cleanup: DATABASE_URL does not match TEST_DATABASE_URL.',
    );
  }

  const schema = extractSchemaParam(databaseUrl);
  if (schema === 'public') {
    throw new Error('Refusing destructive test cleanup: database URL targets the "public" schema.');
  }

  if (schema !== REQUIRED_TEST_SCHEMA) {
    throw new Error(
      `Refusing destructive test cleanup: database URL must target schema "${REQUIRED_TEST_SCHEMA}".`,
    );
  }
}
