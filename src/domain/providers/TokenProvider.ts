import { Role } from '@domain/entities/Role';

export interface AccessTokenPayload {
  sub: string;
  role: Role;
  exp: number;
}

export interface TokenProvider {
  generateAccessToken(subject: string, role: Role): string;
  verifyAccessToken(token: string): AccessTokenPayload;
  generateRefreshToken(): { token: string; expiresIn: Date };
}
