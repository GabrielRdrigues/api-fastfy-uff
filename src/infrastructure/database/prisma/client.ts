import { PrismaClient } from '@prisma/client';
import { env } from '@infrastructure/config/env';

export const prisma = new PrismaClient({
  datasources: { db: { url: env.DATABASE_URL } },
  log:
    env.NODE_ENV === 'test' ? [] : env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
});
