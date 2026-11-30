import { randomUUID } from 'node:crypto';
import { ITokenRepository, StoredRefreshToken } from '@domain/repositories/ITokenRepository';

interface RefreshTokenRecord extends StoredRefreshToken {
  token: string;
}

export class InMemoryTokenRepository implements ITokenRepository {
  public refreshTokens: RefreshTokenRecord[] = [];
  public blacklist = new Map<string, number>();

  async createRefreshToken(userId: string, token: string, expiresIn: Date): Promise<void> {
    this.refreshTokens.push({ id: randomUUID(), userId, token, expiresIn, createdAt: new Date() });
  }

  async findRefreshToken(token: string): Promise<StoredRefreshToken | undefined> {
    return this.refreshTokens.find((item) => item.token === token);
  }

  async deleteRefreshToken(token: string): Promise<boolean> {
    const before = this.refreshTokens.length;
    this.refreshTokens = this.refreshTokens.filter((item) => item.token !== token);
    return this.refreshTokens.length < before;
  }

  async deleteRefreshTokenByUserId(userId: string): Promise<void> {
    this.refreshTokens = this.refreshTokens.filter((item) => item.userId !== userId);
  }

  // guarda o ttl só pra dar pra conferir no teste
  async invalidateToken(token: string, ttlInSeconds: number): Promise<void> {
    this.blacklist.set(token, ttlInSeconds);
  }

  async isTokenInvalidated(token: string): Promise<boolean> {
    return this.blacklist.has(token);
  }
}
