import { env } from '@infrastructure/config/env';
import { PrismaTokenRepository } from '@infrastructure/database/prisma/repositories/prisma-token.repository';
import { makeEnsureAuthenticated } from '@infrastructure/http/middlewares/ensure-authenticated';
import { BcryptHashProvider } from '@infrastructure/providers/bcrypt-hash-provider';
import { JwtTokenProvider } from '@infrastructure/providers/jwt-token-provider';

// Uma instância só de cada, usada nas outras factories.
export const hashProvider = new BcryptHashProvider();
export const tokenProvider = new JwtTokenProvider();
export const tokenRepository = new PrismaTokenRepository();
export const accessTokenExpiresIn = env.JWT_EXPIRES_IN;

export const ensureAuthenticated = makeEnsureAuthenticated(tokenProvider, tokenRepository);
