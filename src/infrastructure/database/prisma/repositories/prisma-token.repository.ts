import { createHash } from 'node:crypto';
import { ITokenRepository, StoredRefreshToken } from '@domain/repositories/ITokenRepository';
import { prisma } from '../client';

// Salvo só o hash do token, igual se faz com senha.
const digest = (token: string): string => createHash('sha256').update(token).digest('hex');

export class PrismaTokenRepository implements ITokenRepository {
  async createRefreshToken(userId: string, token: string, expiresIn: Date): Promise<void> {
    await prisma.refreshToken.create({
      data: { userId, token: digest(token), expiresIn },
    });
  }

  async findRefreshToken(token: string): Promise<StoredRefreshToken | undefined> {
    const stored = await prisma.refreshToken.findUnique({
      where: { token: digest(token) },
      select: { id: true, userId: true, expiresIn: true, createdAt: true },
    });
    return stored ?? undefined;
  }

  async deleteRefreshToken(token: string): Promise<boolean> {
    // deleteMany não dá erro se não achar, só retorna count 0
    const { count } = await prisma.refreshToken.deleteMany({
      where: { token: digest(token) },
    });
    return count === 1;
  }

  async deleteRefreshTokenByUserId(userId: string): Promise<void> {
    await prisma.refreshToken.deleteMany({ where: { userId } });
  }

  async invalidateToken(token: string, ttlInSeconds: number): Promise<void> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + Math.max(ttlInSeconds, 1) * 1000);
    await prisma.$transaction([
      // aproveita pra limpar os que já expiraram
      prisma.revokedToken.deleteMany({ where: { expiresAt: { lte: now } } }),
      prisma.revokedToken.upsert({
        where: { token: digest(token) },
        create: { token: digest(token), expiresAt },
        update: { expiresAt },
      }),
    ]);
  }

  async isTokenInvalidated(token: string): Promise<boolean> {
    const revoked = await prisma.revokedToken.findUnique({
      where: { token: digest(token) },
    });
    return Boolean(revoked && revoked.expiresAt > new Date());
  }
}
