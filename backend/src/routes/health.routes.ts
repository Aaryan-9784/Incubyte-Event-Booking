import { Router } from 'express';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export type DatabaseHealthCheck = () => Promise<boolean>;

export function createHealthRouter(
  checkDatabaseHealth: DatabaseHealthCheck = () => Promise.resolve(true),
): Router {
  const router = Router();

  router.get('/live', (_req, res) => {
    sendSuccess(res, 200, {
      status: 'ok',
      liveness: 'up',
      timestamp: new Date().toISOString(),
    });
  });

  router.get(
    '/',
    asyncHandler(async (_req, res) => {
      const dbConnected = await checkDatabaseHealth();
      const timestamp = new Date().toISOString();

      if (!dbConnected) {
        res.status(503).json({
          success: false,
          message: 'Service degraded: database readiness check failed',
          error: {
            code: 'DATABASE_UNAVAILABLE',
            message: 'Database connection is not ready',
          },
          data: {
            status: 'degraded',
            liveness: 'up',
            database: 'disconnected',
            timestamp,
          },
        });
        return;
      }

      sendSuccess(res, 200, {
        status: 'ok',
        liveness: 'up',
        database: 'connected',
        timestamp,
      });
    }),
  );

  return router;
}
