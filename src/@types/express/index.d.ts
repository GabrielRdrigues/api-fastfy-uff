import { Role } from '@domain/entities/Role';

// req.user é preenchido pelo ensureAuthenticated.
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: Role;
        token: string;
        tokenExpiresAt: number;
      };
    }
  }
}

export {};
