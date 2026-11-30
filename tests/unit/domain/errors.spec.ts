import { AppError } from '@domain/errors/AppError';
import { ConflictError } from '@domain/errors/ConflictError';
import { ForbiddenError } from '@domain/errors/ForbiddenError';
import { NotFoundError } from '@domain/errors/NotFoundError';
import { UnauthorizedError } from '@domain/errors/UnauthorizedError';
import { ValidationError } from '@domain/errors/ValidationError';

describe('Erros de domínio', () => {
  it.each([
    [new ValidationError(), 400, 'ValidationError'],
    [new UnauthorizedError(), 401, 'UnauthorizedError'],
    [new ForbiddenError(), 403, 'ForbiddenError'],
    [new NotFoundError('Pokémon'), 404, 'NotFoundError'],
    [new ConflictError('Duplicado'), 409, 'ConflictError'],
  ])('%s tem status %i', (error, status, name) => {
    expect(error).toBeInstanceOf(AppError);
    expect(error.statusCode).toBe(status);
    expect(error.name).toBe(name);
  });

  it('AppError usa 400 por padrão e guarda detalhes e causa', () => {
    const cause = new Error('original');
    const error = new AppError('Falhou', undefined, { campo: 'x' }, { cause });

    expect(error.statusCode).toBe(400);
    expect(error.details).toEqual({ campo: 'x' });
    expect(error.cause).toBe(cause);
  });

  it('NotFoundError monta a mensagem com a entidade', () => {
    expect(new NotFoundError('Treinador').message).toBe('Treinador não encontrado.');
  });
});
