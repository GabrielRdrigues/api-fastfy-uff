import { NextFunction, Request, Response } from 'express';
import { Role } from '@domain/entities/Role';
import { ForbiddenError } from '@domain/errors/ForbiddenError';
import { UnauthorizedError } from '@domain/errors/UnauthorizedError';

// Usar sempre depois do ensureAuthenticated.
export const ensureRole = (roles: Role[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new UnauthorizedError('Usuário não autenticado.');
    }
    if (!roles.includes(req.user.role)) {
      throw new ForbiddenError('Acesso não autorizado para este recurso.');
    }
    next();
  };
};

// Deixa passar o próprio treinador da URL ou algum dos papéis.
export const ensureSelfOrRole = (param: string, roles: Role[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new UnauthorizedError('Usuário não autenticado.');
    }
    if (req.params[param] !== req.user.id && !roles.includes(req.user.role)) {
      throw new ForbiddenError('Você só pode alterar os dados do seu próprio treinador.');
    }
    next();
  };
};
