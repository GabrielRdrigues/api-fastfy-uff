import { app } from '@main/app';
import { env } from '@infrastructure/config/env';
import { prisma } from '@infrastructure/database/prisma/client';
import { logger } from '@infrastructure/observability/logger';

async function start(): Promise<void> {
  try {
    // Testa o banco antes de abrir a API.
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    logger.error({ err: error }, 'Falha ao conectar ao PostgreSQL');
    await prisma.$disconnect();
    process.exit(1);
  }

  const server = app.listen(env.PORT, '0.0.0.0', () => {
    console.log("Olá");
    logger.info(`PokéManager API rodando em modo [${env.NODE_ENV}] na porta ${env.PORT}`);
    logger.info(`Swagger: http://localhost:${env.PORT}/api/docs`);
  });

  server.on('error', async (error) => {
    logger.error({ err: error }, 'Falha ao iniciar o servidor');
    await prisma.$disconnect();
    process.exit(1);
  });

  // Graceful shutdown: para de aceitar conexões, espera as requisições em andamento
  // e fecha o banco antes de sair.
  let closing = false;
  function gracefulShutdown(signal: string): void {
    if (closing) return;
    closing = true;
    logger.warn(`Sinal ${signal} recebido. Encerrando servidor HTTP e conexões...`);

    server.close(async () => {
      await prisma.$disconnect();
      logger.info('Conexões encerradas. Processo finalizado.');
      process.exit(0);
    });

    // se alguma conexão ficar presa, sai na marra depois de 10s
    setTimeout(() => {
      logger.error('Tempo limite de encerramento excedido. Forçando saída.');
      process.exit(1);
    }, 10000).unref();
  }

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
}

void start();
