import { Router } from 'express';
import { sendSuccess } from '../utils/apiResponse';

export function createHealthRouter(): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    sendSuccess(res, 200, {
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
