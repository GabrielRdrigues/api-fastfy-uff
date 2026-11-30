import express from 'express';
import request from 'supertest';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { AppError } from '@domain/errors/AppError';
import { ConflictError } from '@domain/errors/ConflictError';
import { ForbiddenError } from '@domain/errors/ForbiddenError';
import { UnauthorizedError } from '@domain/errors/UnauthorizedError';
import { PrismaErrorMapper } from '@infrastructure/database/prisma/PrismaErrorMapper';
import { errorHandler } from '@infrastructure/http/middlewares/errorHandler';
import { validateRequest } from '@infrastructure/http/middlewares/validateRequest';
import { logger } from '@infrastructure/observability/logger';

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('SQL privado: SELECT secret FROM internal_table', {
    code,
    clientVersion: '6.12.0',
    meta: { target: ['email'] },
  });

function buildApp() {
  const app = express();
  app.use(express.json({ limit: '1kb' }));
  app.get('/domain', async () => {
    throw new ConflictError('Equipe cheia.', [{ limit: 6 }]);
  });
  app.get('/unauthorized', () => {
    throw new UnauthorizedError();
  });
  app.get('/forbidden', () => {
    throw new ForbiddenError();
  });
  app.get('/zod', () => {
    z.object({ email: z.string().email() }).parse({ email: 'invalido' });
  });
  app.post(
    '/validated',
    validateRequest({ body: z.object({ email: z.string().email() }) }),
    (_req, res) => {
      res.json({ ok: true });
    },
  );
  for (const code of ['P2002', 'P2003', 'P2025', 'P2010']) {
    app.get(`/${code}`, async () => {
      throw prismaError(code);
    });
  }
  app.get('/bug', async () => {
    throw new Error('segredo: senha SQL /caminho/interno');
  });
  app.get('/app500', () => {
    throw new AppError('Mensagem interna secreta', 500, { secret: 'oculto' });
  });
  app.get('/external', () => {
    throw new AppError('Serviço externo indisponível.', 503, { secret: 'oculto' });
  });
  app.get('/ok', (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler);
  return app;
}

describe('Tratamento global de erros (integração)', () => {
  const app = buildApp();
  let log: jest.SpyInstance;

  beforeEach(() => {
    log = jest.spyOn(logger, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    log.mockRestore();
  });

  it('erros de domínio e de validação viram 4xx sem log de erro', async () => {
    const domain = await request(app).get('/domain').expect(409);
    expect(domain.body).toEqual({
      status: 'error',
      message: 'Equipe cheia.',
      details: [{ limit: 6 }],
    });
    await request(app).get('/unauthorized').expect(401);
    await request(app).get('/forbidden').expect(403);

    const direct = await request(app).get('/zod').expect(400);
    const validated = await request(app).post('/validated').send({ email: 'invalido' }).expect(400);
    expect(direct.body).toEqual(validated.body);
    expect(direct.body.details[0].field).toBe('email');

    await request(app)
      .post('/validated')
      .set('Content-Type', 'application/json')
      .send('{')
      .expect(400);
    await request(app)
      .post('/validated')
      .send({ email: 'x'.repeat(2000) })
      .expect(413);
    expect(log).not.toHaveBeenCalled();
  });

  it.each([
    ['P2002', 409],
    ['P2003', 400],
    ['P2025', 404],
  ])('erro %s do Prisma vira %i sem vazar SQL', async (code, status) => {
    const response = await request(app).get(`/${code}`).expect(status);
    expect(JSON.stringify(response.body)).not.toContain('SELECT');
  });

  it.each(['/P2010', '/bug', '/app500'])(
    '%s vira 500 genérico e registra o erro',
    async (route) => {
      const response = await request(app).get(route).expect(500);

      expect(response.body).toEqual({ status: 'error', message: 'Erro interno do servidor.' });
      expect(log).toHaveBeenCalledTimes(1);
    },
  );

  it('preserva a causa original do Prisma no erro mapeado', () => {
    const mapped = PrismaErrorMapper.toAppError(prismaError('P2010'));
    expect(mapped.statusCode).toBe(500);
    expect((mapped.cause as Prisma.PrismaClientKnownRequestError).code).toBe('P2010');
  });

  it('503 mantém a mensagem pública e esconde os detalhes', async () => {
    const response = await request(app).get('/external').expect(503);
    expect(response.body).toEqual({ status: 'error', message: 'Serviço externo indisponível.' });
  });

  it('o servidor continua respondendo depois de um erro', async () => {
    await request(app).get('/bug').expect(500);
    await request(app).get('/ok').expect(200);
  });

  it('se a resposta já começou, repassa para o Express', () => {
    const error = new Error('stream interrompido');
    const next = jest.fn();
    errorHandler(error, {} as express.Request, { headersSent: true } as express.Response, next);
    expect(next).toHaveBeenCalledWith(error);
  });
});
