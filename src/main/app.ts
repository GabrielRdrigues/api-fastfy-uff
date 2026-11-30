import express from 'express';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import cors from 'cors';
import pokemonRoutes from '@infrastructure/http/routes/pokemonRoutes';
import trainerRoutes from '@infrastructure/http/routes/trainerRoutes';
import pokedexRoutes from '@infrastructure/http/routes/pokedexRoutes';
import authRoutes from '@infrastructure/http/routes/auth-routes';
import meRoutes from '@infrastructure/http/routes/me-routes';
import { errorHandler } from '@infrastructure/http/middlewares/errorHandler';
import { helmetOptions } from '@infrastructure/http/config/helmet-options';
import { corsOptions } from '@infrastructure/http/config/cors-options';
import { apiRateLimiter, authRateLimiter } from '@infrastructure/http/middlewares/rate-limiter';
import { sanitizeRequest } from '@infrastructure/http/middlewares/sanitize-request';
import { healthRoutes } from '@infrastructure/http/routes/health-routes';
import { logger } from '@infrastructure/observability/logger';
import { setupSwagger } from '@main/config/swagger';

export const app = express();

// A ordem dos middlewares importa (segue a aula de segurança).
app.use(helmet(helmetOptions));

// Log de cada requisição (método, rota, status, tempo). O /health não entra pra não poluir.
app.use(
  pinoHttp({
    logger,
    autoLogging: { ignore: (req) => req.url === '/health' },
  }),
);

app.use(cors(corsOptions));

// Antes do rate limit: o healthcheck do Render nunca pode tomar 429.
app.use(healthRoutes);

// Limite geral antes de ler o body.
app.use('/api', apiRateLimiter);

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

app.use(sanitizeRequest);

app.get('/', (_req, res) => {
  res.json({ message: 'PokéManager API', docs: '/api/docs' });
});

setupSwagger(app);
app.get('/swagger', (_req, res) => {
  res.redirect('/api/docs');
});

// Limite mais apertado nas rotas de login pra evitar força bruta.
app.use('/api/v1/auth/login', authRateLimiter);
app.use('/api/v1/auth/register', authRateLimiter);
app.use('/api/v1/auth/refresh-token', authRateLimiter);

// O caminho do pedido: rota -> validação -> controller -> caso de uso -> repositório.
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/me', meRoutes);
app.use('/api/v1/pokemons', pokemonRoutes);
app.use('/api/v1/trainers', trainerRoutes);
app.use('/api/v1/pokedex', pokedexRoutes);
app.use((_req, res) => {
  res.status(404).json({ status: 'error', message: 'Rota não encontrada.' });
});

// Fica por último para receber os erros que vierem das rotas e middlewares.
app.use(errorHandler);
