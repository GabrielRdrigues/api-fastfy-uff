import { Pool } from 'pg';
import { env } from '@infrastructure/config/env';

export const postgresPool = new Pool({
  connectionString: env.DATABASE_URL,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
});

postgresPool.on('error', (error: Error) => {
  console.error('Erro em uma conexão ociosa do PostgreSQL:', error.message);
});
