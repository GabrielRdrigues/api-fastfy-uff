import { Role } from '@domain/entities/Role';
import { AccessTokenPayload, TokenProvider } from '@domain/providers/TokenProvider';

const DAY_MS = 24 * 60 * 60 * 1000;

// Gera tokens fáceis de conferir no teste, sem depender do JWT_SECRET.
export class FakeTokenProvider implements TokenProvider {
  private counter = 0;

  generateAccessToken(subject: string, role: Role): string {
    this.counter++;
    return `access.${subject}.${role}.${this.counter}`;
  }

  verifyAccessToken(token: string): AccessTokenPayload {
    const [, sub, role] = token.split('.');
    return { sub, role: role as Role, exp: Math.floor(Date.now() / 1000) + 900 };
  }

  generateRefreshToken(): { token: string; expiresIn: Date } {
    this.counter++;
    return { token: `refresh-${this.counter}`, expiresIn: new Date(Date.now() + 7 * DAY_MS) };
  }
}
