import { randomBytes, randomUUID } from 'node:crypto';
import { JwtPayload, SignOptions, sign, verify } from 'jsonwebtoken';
import { ROLES, Role } from '@domain/entities/Role';
import { UnauthorizedError } from '@domain/errors/UnauthorizedError';
import { AccessTokenPayload, TokenProvider } from '@domain/providers/TokenProvider';
import { env } from '@infrastructure/config/env';

const DAY_MS = 24 * 60 * 60 * 1000;

export class JwtTokenProvider implements TokenProvider {
  constructor(
    private readonly secret = env.JWT_SECRET,
    private readonly expiresIn = env.JWT_EXPIRES_IN,
    private readonly refreshTokenDays = env.REFRESH_TOKEN_EXPIRES_IN_DAYS,
  ) {}

  generateAccessToken(subject: string, role: Role): string {
    // Só o papel no payload, já que qualquer um consegue ler o JWT.
    return sign({ role }, this.secret, {
      subject,
      expiresIn: this.expiresIn as SignOptions['expiresIn'],
      // id único, senão dois logins no mesmo segundo geram o mesmo token
      jwtid: randomUUID(),
      algorithm: 'HS256',
    });
  }

  verifyAccessToken(token: string): AccessTokenPayload {
    try {
      // fixo o algoritmo pra não aceitar token com alg: none
      const decoded = verify(token, this.secret, {
        algorithms: ['HS256'],
      }) as JwtPayload;
      if (
        typeof decoded.sub !== 'string' ||
        typeof decoded.exp !== 'number' ||
        !ROLES.includes(decoded.role)
      ) {
        throw new Error('Payload inválido');
      }
      return { sub: decoded.sub, role: decoded.role, exp: decoded.exp };
    } catch {
      throw new UnauthorizedError('Token JWT inválido ou expirado.');
    }
  }

  generateRefreshToken(): { token: string; expiresIn: Date } {
    // O refresh token é só uma string aleatória, não é JWT.
    return {
      token: randomBytes(48).toString('base64url'),
      expiresIn: new Date(Date.now() + this.refreshTokenDays * DAY_MS),
    };
  }
}
