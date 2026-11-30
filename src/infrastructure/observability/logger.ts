import pino, { TransportSingleOptions } from 'pino';
import { env } from '@infrastructure/config/env';

// pino-pretty é devDependency: na imagem Docker ele não existe, então só uso se estiver instalado.
function prettyTransport(): TransportSingleOptions | undefined {
  if (env.NODE_ENV !== 'development') return undefined;
  try {
    require.resolve('pino-pretty');
  } catch {
    return undefined;
  }
  return {
    target: 'pino-pretty',
    options: { colorize: true, translateTime: 'SYS:standard', ignore: 'pid,hostname' },
  };
}

export const logger = pino({
  // nos testes não precisa de log
  level: env.NODE_ENV === 'production' ? 'info' : env.NODE_ENV === 'test' ? 'silent' : 'debug',
  // nunca logar senha nem token
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'body.password',
      'body.token',
      'body.refreshToken',
    ],
    censor: '[REDACTED]',
  },
  // em produção sai JSON puro no stdout (o Render indexa isso)
  transport: prettyTransport(),
});
