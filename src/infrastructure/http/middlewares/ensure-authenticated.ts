import { NextFunction, Request, RequestHandler, Response } from 'express';
import { UnauthorizedError } from '@domain/errors/UnauthorizedError';
import { TokenProvider } from '@domain/providers/TokenProvider';
import { ITokenRepository } from '@domain/repositories/ITokenRepository';

export const makeEnsureAuthenticated = (
  tokenProvider: TokenProvider,
  tokenRepository: Pick<ITokenRepository, 'isTokenInvalidated'>,
): RequestHandler => {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      throw new UnauthorizedError('Token JWT não fornecido.');
    }

    const [scheme, token, ...rest] = authHeader.trim().split(/\s+/);
    if (!/^Bearer$/i.test(scheme) || !token || rest.length > 0) {
      throw new UnauthorizedError('Formato do token inválido. Use: Authorization: Bearer <token>.');
    }

    // Token de quem fez logout ainda é válido, por isso a blacklist.
    if (await tokenRepository.isTokenInvalidated(token)) {
      throw new UnauthorizedError('Sessão encerrada. Faça login novamente.');
    }

    const payload = tokenProvider.verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      role: payload.role,
      token,
      tokenExpiresAt: payload.exp,
    };
    next();
  };
};
