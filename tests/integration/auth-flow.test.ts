import request from 'supertest';
import { app } from '@main/app';
import { prisma } from '@infrastructure/database/prisma/client';
import { resetDatabase } from '@tests/helpers/reset-db';

describe('Fluxo de autenticação (integração)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  it('cadastra, faz login, acessa /me, renova e encerra a sessão', async () => {
    // 1. Cadastro
    const register = await request(app).post('/api/v1/auth/register').send({
      name: 'Cynthia Champion',
      email: 'cynthia@sinnoh.com',
      city: 'Celestic',
      password: 'garchomp123',
      role: 'ADMIN',
    });
    expect(register.status).toBe(201);
    expect(register.body.data).toHaveProperty('id');
    expect(register.body.data.role).toBe('USER');
    expect(register.body.data).not.toHaveProperty('password');
    const saved = await prisma.trainer.findUnique({ where: { email: 'cynthia@sinnoh.com' } });
    expect(saved?.password).toMatch(/^\$2[aby]\$/);

    // 2. Login
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'cynthia@sinnoh.com', password: 'garchomp123' });
    expect(login.status).toBe(200);
    const { accessToken, refreshToken } = login.body;
    expect(accessToken).toBeDefined();
    expect(refreshToken).toBeDefined();
    expect(login.body.user).not.toHaveProperty('password');

    // 3. Rota protegida
    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.email).toBe('cynthia@sinnoh.com');

    // 4. Refresh com rotação: o antigo não vale mais
    const refreshed = await request(app).post('/api/v1/auth/refresh-token').send({ refreshToken });
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.refreshToken).not.toBe(refreshToken);
    const reused = await request(app).post('/api/v1/auth/refresh-token').send({ refreshToken });
    expect(reused.status).toBe(401);
    // no banco fica só o hash
    const stored = await prisma.refreshToken.findMany();
    expect(stored.every((item) => item.token !== refreshed.body.refreshToken)).toBe(true);

    // 5. Logout: o token entra na blacklist
    const newToken = refreshed.body.accessToken;
    const logout = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${newToken}`);
    expect(logout.status).toBe(204);
    const blocked = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${newToken}`);
    expect(blocked.status).toBe(401);
    expect(blocked.body.message).toMatch(/Sessão encerrada/);
    expect(await prisma.refreshToken.count()).toBe(0);
  });
});
