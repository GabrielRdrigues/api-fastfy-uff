import request from 'supertest';
import { app } from '@main/app';
import { prisma } from '@infrastructure/database/prisma/client';

// Arquivo separado: o contador do rate limit é por processo/arquivo e
// os outros testes também fazem login.
describe('Rate limit de autenticação (integração)', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('bloqueia com 429 a 6ª tentativa de login', async () => {
    for (let i = 0; i < 5; i++) {
      const attempt = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'ataque@hacker.com', password: 'errada' });
      expect(attempt.status).toBe(401);
    }

    const blocked = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'ataque@hacker.com', password: 'errada' });

    expect(blocked.status).toBe(429);
    expect(blocked.body.status).toBe('error');
  });
});
