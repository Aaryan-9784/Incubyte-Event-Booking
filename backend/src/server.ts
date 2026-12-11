import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/database';
import { env } from './config/env';
import { logger } from './config/logger';

function startServer(): void {
  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`Backend server listening on port ${String(env.PORT)}`, {
      environment: env.NODE_ENV,
    });
  });

  // Connect asynchronously so Render health checks never block waiting on remote PgBouncer warm-up
  void connectDatabase()
    .then(() => {
      logger.info('Connected to PostgreSQL database');
    })
    .catch((error: unknown) => {
      logger.error('Initial PostgreSQL connection failed', {
        error: error instanceof Error ? error.message : String(error),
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

startServer();
