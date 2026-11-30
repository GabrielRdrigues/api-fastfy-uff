import { prisma } from '@infrastructure/database/prisma/client';

export async function resetDatabase(): Promise<void> {
  // trava de segurança: nunca limpar o banco de desenvolvimento por engano
  if (process.env.NODE_ENV !== 'test' || !process.env.DATABASE_URL?.includes('test')) {
    throw new Error('resetDatabase só roda com NODE_ENV=test e um banco de testes.');
  }
  await prisma.$transaction([
    prisma.refreshToken.deleteMany(),
    prisma.revokedToken.deleteMany(),
    prisma.trainerAchievement.deleteMany(),
    prisma.pokemon.deleteMany(),
    prisma.trainer.deleteMany(),
  ]);
}
