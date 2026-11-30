import { Request, Response, Router } from 'express';
import { prisma } from '@infrastructure/database/prisma/client';

const healthRoutes = Router();

// Usado pelo Docker e pelo Render pra saber se a API e o banco estão de pé.
healthRoutes.get('/health', async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.status(200).json({
      status: 'healthy',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      database: 'connected',
    });
  } catch {
    return res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      database: 'disconnected',
    });
  }
});

export { healthRoutes };
