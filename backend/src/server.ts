import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/database';
import { env } from './config/env';
import { logger } from './config/logger';

async function startServer(): Promise<void> {
  await connectDatabase();
  logger.info('Connected to PostgreSQL database');

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`Backend server listening on port ${String(env.PORT)}`, {
      environment: env.NODE_ENV,
    });
  });

  const shutdown = (signal: string): void => {
    logger.info(`Received ${signal}, shutting down gracefully`);
    server.close(() => {
      void disconnectDatabase().finally(() => {
        process.exit(0);
      });
    });
  };

  process.on('SIGINT', () => {
    shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    shutdown('SIGTERM');
  });
}

void startServer().catch((error: unknown) => {
  logger.error('Failed to start backend server', {
    error: error instanceof Error ? error.message : String(error),
  });
  process.exit(1);
});
