import { CorsOptions } from 'cors';
import { ForbiddenError } from '@domain/errors/ForbiddenError';
import { env } from '@infrastructure/config/env';

// Origens que o navegador pode usar (o frontend, se tiver, e o próprio Swagger).
const allowedOrigins = [env.FRONTEND_URL, `http://localhost:${env.PORT}`];

export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // curl/Postman não mandam Origin, então passam direto
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new ForbiddenError('Origem não permitida pela política de CORS.'));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
};
