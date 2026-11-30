import rateLimit from 'express-rate-limit';

// Limite geral da API
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  limit: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Muitas requisições originadas deste IP. Tente novamente em 15 minutos.',
  },
});

// Login, cadastro e refresh
export const authRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 min
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Muitas tentativas de autenticação. Tente novamente em 5 minutos.',
  },
});
