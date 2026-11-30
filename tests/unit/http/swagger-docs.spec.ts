import fs from 'node:fs';
import path from 'node:path';
import { ZodTypeAny } from 'zod';
import * as auth from '@infrastructure/http/schemas/authSchemas';
import * as pokedex from '@infrastructure/http/schemas/pokedexSchemas';
import * as pokemon from '@infrastructure/http/schemas/pokemonSchemas';
import * as trainer from '@infrastructure/http/schemas/trainerSchemas';

interface Parameter {
  name: string;
  in: string;
  required?: boolean;
  schema: { type: string; example?: unknown; minLength?: number };
}
interface Operation {
  parameters?: Parameter[];
  requestBody?: { content: { 'application/json': { example?: unknown } } };
  responses: Record<string, unknown>;
  security?: unknown[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const document: any = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../../../src/main/config/swagger-output.json'), 'utf8'),
);
const operations = Object.entries(
  document.paths as Record<string, Record<string, Operation>>,
).flatMap(([url, methods]) =>
  Object.entries(methods).map(([method, operation]) => ({ url, method, operation })),
);

describe('Documentação Swagger', () => {
  it('não expõe detalhes internos nem corpo em GET, DELETE ou treino', () => {
    expect(JSON.stringify(document)).not.toContain('parseAsync');
    for (const { url, method, operation } of operations) {
      if (['get', 'delete'].includes(method) || url.endsWith('/train')) {
        expect(operation.requestBody).toBeUndefined();
      }
      const params = operation.parameters ?? [];
      const placeholders = [...url.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]).sort();
      expect(
        params
          .filter((p) => p.in === 'path')
          .map((p) => p.name)
          .sort(),
      ).toEqual(placeholders);
      for (const param of params) {
        expect(['path', 'query']).toContain(param.in);
        expect(['string', 'integer']).toContain(param.schema.type);
        if (param.in === 'path') {
          expect(param.required).toBe(true);
          expect(param.schema.example).toBeUndefined();
        }
      }
    }
  });

  it('todas as referências apontam para schemas que existem', () => {
    const visit = (value: unknown): void => {
      if (!value || typeof value !== 'object') return;
      const ref = (value as { $ref?: string }).$ref;
      if (ref) {
        const target = ref
          .slice(2)
          .split('/')
          .reduce((obj, key) => obj?.[key], document);
        expect(target).toBeDefined();
      }
      Object.values(value).forEach(visit);
    };
    visit(document);
  });

  it('os exemplos de corpo passam nos schemas Zod de verdade', () => {
    const schemas: Record<string, ZodTypeAny> = {
      'post /api/v1/pokemons': pokemon.createPokemonSchema,
      'put /api/v1/pokemons/{id}': pokemon.updatePokemonSchema,
      'patch /api/v1/pokemons/{id}/level': pokemon.updatePokemonLevelSchema,
      'put /api/v1/trainers/{id}': trainer.updateTrainerSchema,
      'post /api/v1/trainers/{trainerId}/captures': trainer.capturePokemonSchema,
      'post /api/v1/auth/register': auth.registerSchema,
      'post /api/v1/auth/login': auth.loginSchema,
      'post /api/v1/auth/refresh-token': auth.refreshTokenSchema,
      'post /api/v1/me/team/catch': trainer.capturePokemonSchema,
      'patch /api/v1/trainers/{id}/role': auth.updateRoleSchema,
    };
    for (const { url, method, operation } of operations) {
      if (!operation.requestBody) continue;
      const schema = schemas[`${method} ${url}`];
      expect(schema).toBeDefined();
      const example = operation.requestBody.content['application/json'].example;
      expect(schema.parse(example)).toEqual(example);
    }
  });

  it('os exemplos de query são válidos', () => {
    const schemas: Record<string, ZodTypeAny> = {
      '/api/v1/pokemons': pokemon.listPokemonsQuerySchema,
      '/api/v1/pokemons/search': pokemon.searchPokemonsQuerySchema,
      '/api/v1/pokedex/search': pokedex.searchPokedexQuerySchema,
    };
    for (const { url, operation } of operations) {
      const queries = (operation.parameters ?? []).filter((p) => p.in === 'query');
      if (!queries.length) continue;
      const values = Object.fromEntries(queries.map((p) => [p.name, String(p.schema.example)]));
      expect(() => schemas[url].parse(values)).not.toThrow();
    }
  });

  it('rotas protegidas declaram bearerAuth e as respostas 401 e 429', () => {
    expect(document.components.securitySchemes.bearerAuth.scheme).toBe('bearer');
    const routes = [
      ['get', '/api/v1/auth/me'],
      ['post', '/api/v1/auth/logout'],
      ['post', '/api/v1/me/team/catch'],
      ['delete', '/api/v1/me/team/{captureId}'],
      ['patch', '/api/v1/trainers/{id}/role'],
    ];
    for (const [method, url] of routes) {
      const operation = document.paths[url][method];
      expect(operation.security).toEqual([{ bearerAuth: [] }]);
      expect(operation.responses).toHaveProperty('401');
      expect(operation.responses).toHaveProperty('429');
    }
    expect(JSON.stringify(document.components.schemas.Trainer)).not.toContain('password');
  });
});
