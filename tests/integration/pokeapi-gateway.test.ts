import nock from 'nock';
import request from 'supertest';
import type { Express } from 'express';
import type { PrismaClient } from '@prisma/client';

// Teste hermético: a PokéAPI de verdade nunca é chamada, o nock responde no lugar dela.
describe('Gateway da PokéAPI com nock (integração)', () => {
  const originalFlag = process.env.USE_EXTERNAL_API;
  let app: Express;
  let baseUrl: string;
  let prisma: PrismaClient;

  beforeAll(async () => {
    // a flag precisa estar ligada antes de qualquer módulo da API carregar o env
    process.env.USE_EXTERNAL_API = 'true';
    ({ app } = require('@main/app'));
    ({ prisma } = require('@infrastructure/database/prisma/client'));
    baseUrl = require('@infrastructure/config/env').env.POKEAPI_BASE_URL;
    nock.disableNetConnect();
    nock.enableNetConnect('127.0.0.1');
  });

  afterEach(() => {
    nock.cleanAll();
  });

  afterAll(async () => {
    process.env.USE_EXTERNAL_API = originalFlag;
    nock.enableNetConnect();
    nock.restore();
    await prisma.$disconnect();
  });

  it('traduz a resposta da PokéAPI (200)', async () => {
    nock(baseUrl)
      .get('/pokemon/pikachu')
      .reply(200, {
        id: 25,
        name: 'pikachu',
        base_experience: 112,
        height: 4,
        weight: 60,
        sprites: { other: { 'official-artwork': { front_default: 'https://img/25.png' } } },
        types: [{ type: { name: 'electric' } }],
        stats: [
          { base_stat: 35, stat: { name: 'hp' } },
          { base_stat: 55, stat: { name: 'attack' } },
          { base_stat: 40, stat: { name: 'defense' } },
          { base_stat: 90, stat: { name: 'speed' } },
        ],
      });

    const response = await request(app).get('/api/v1/pokedex/search?name=pikachu');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: 25,
      name: 'pikachu',
      imageUrl: 'https://img/25.png',
      types: ['ELECTRIC'],
      stats: { hp: 35, attack: 55, defense: 40, speed: 90 },
    });
  });

  it('retorna 404 quando a PokéAPI não conhece o Pokémon', async () => {
    nock(baseUrl).get('/pokemon/agumon').reply(404, 'Not Found');

    const response = await request(app).get('/api/v1/pokedex/search?name=agumon');

    expect(response.status).toBe(404);
  });
});
