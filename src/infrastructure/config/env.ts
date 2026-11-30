import 'dotenv/config';
import { z } from 'zod';

// Valida o .env quando a API sobe. Se tiver algo errado, nem inicia.
const port = z.coerce
  .number()
  .int()
  .min(1, 'A porta deve estar entre 1 e 65535')
  .max(65535, 'A porta deve estar entre 1 e 65535');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: port.default(3333),

  // Se não tiver DATABASE_URL, monta com as POSTGRES_*
  DATABASE_URL: z.string().url('DATABASE_URL deve ser uma URL válida de conexão').optional(),
  POSTGRES_HOST: z.string().min(1).default('localhost'),
  POSTGRES_PORT: port.default(5433),
  POSTGRES_USER: z.string().min(1).default('manager-api'),
  POSTGRES_PASSWORD: z.string().default(''),
  POSTGRES_DB: z.string().min(1).default('pokemon-manager'),

  // JWT
  JWT_SECRET: z
    .string({ required_error: 'JWT_SECRET é obrigatório' })
    .min(32, 'JWT_SECRET deve ter no mínimo 32 caracteres para segurança adequada'),
  JWT_EXPIRES_IN: z
    .string()
    .regex(/^\d+[smhd]$/, 'JWT_EXPIRES_IN deve seguir o formato 15m, 1h, 1d...')
    .default('15m'),
  REFRESH_TOKEN_EXPIRES_IN_DAYS: z.coerce.number().int().min(1).default(7),

  POKEAPI_BASE_URL: z.string().url().default('https://pokeapi.co/api/v2'),
  USE_EXTERNAL_API: z
    .enum(['true', 'false'])
    .default('true')
    .transform((value) => value === 'true'),
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Variáveis de ambiente inválidas ou ausentes:');
  console.error(JSON.stringify(parsed.error.format(), null, 2));
  process.exit(1);
}

const data = parsed.data;

export const env = {
  ...data,
  DATABASE_URL:
    data.DATABASE_URL ??
    `postgresql://${encodeURIComponent(data.POSTGRES_USER)}:${encodeURIComponent(data.POSTGRES_PASSWORD)}@${data.POSTGRES_HOST}:${data.POSTGRES_PORT}/${encodeURIComponent(data.POSTGRES_DB)}?schema=public`,
};
