import { NextFunction, Request, Response } from 'express';
import mongoSanitize from 'express-mongo-sanitize';

// Não mexo na senha, senão ela muda sem o usuário saber.
const SKIPPED_KEYS = new Set(['password', 'refreshToken']);

// Tira tags HTML, javascript: e onclick= etc.
export function sanitizeString(value: string): string {
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '');
}

export function deepSanitize(target: unknown): unknown {
  if (typeof target === 'string') return sanitizeString(target);
  if (Array.isArray(target)) return target.map(deepSanitize);
  if (target !== null && typeof target === 'object') {
    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(target)) {
      sanitized[key] = SKIPPED_KEYS.has(key) ? value : deepSanitize(value);
    }
    return sanitized;
  }
  return target;
}

const clean = (target: unknown): unknown =>
  deepSanitize(
    // troca chaves com $ ou . (ex.: $where)
    mongoSanitize.sanitize(target as Record<string, unknown>, {
      replaceWith: '_',
    }),
  );

// O mongoSanitize() da aula dá erro no Express 5 (req.query não pode ser
// reatribuído), então uso a função sanitize() dele e o defineProperty.
export const sanitizeRequest = (req: Request, _res: Response, next: NextFunction): void => {
  if (req.body && typeof req.body === 'object') {
    req.body = clean(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    Object.defineProperty(req, 'query', {
      value: clean({ ...req.query }),
      writable: true,
      configurable: true,
      enumerable: true,
    });
  }
  if (req.params && typeof req.params === 'object') {
    req.params = clean(req.params) as typeof req.params;
  }
  next();
};
