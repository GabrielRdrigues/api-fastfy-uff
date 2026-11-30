import request from 'supertest';
import { app } from '@main/app';
import { prisma } from '@infrastructure/database/prisma/client';
import { createTrainer, tokenFor } from '@tests/helpers/auth';
import { resetDatabase } from '@tests/helpers/reset-db';

describe('Segurança de borda e RBAC (integração)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  it('remove XSS do nome antes de salvar', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({
      name: '<script>alert("xss")</script>Red Trainer',
      email: 'red@kanto.com',
      city: 'Pallet',
      password: 'charizard123',
    });

    expect(response.status).toBe(201);
    expect(response.body.data.name).toBe('Red Trainer');
    const saved = await prisma.trainer.findUnique({ where: { email: 'red@kanto.com' } });
    expect(saved?.name).toBe('Red Trainer');
  });

  it('retorna 400 com detalhes para e-mail inválido e senha curta', async () => {
    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'A', email: 'email-invalido', city: 'X', password: '123' });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Dados de entrada inválidos');
    expect(response.body.details.map((item: { field: string }) => item.field)).toEqual(
      expect.arrayContaining(['name', 'email', 'password']),
    );
  });

  it('RBAC: rota de ADMIN dá 403 para USER e 200 para ADMIN', async () => {
    const user = await createTrainer('Comum');
    const admin = await createTrainer('Oak', 'ADMIN');
    const target = await createTrainer('Misty');
    const route = `/api/v1/trainers/${target.id}/role`;

    await request(app)
      .patch(route)
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ role: 'GYM_LEADER' })
      .expect(403);

    const allowed = await request(app)
      .patch(route)
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ role: 'GYM_LEADER' });
    expect(allowed.status).toBe(200);
    expect(allowed.body.data.role).toBe('GYM_LEADER');
  });
});
