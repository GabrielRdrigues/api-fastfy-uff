import { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { AppError } from '@domain/errors/AppError';
import { ValidationError } from '@domain/errors/ValidationError';
import { logger } from '@infrastructure/observability/logger';
import { PrismaErrorMapper } from '@infrastructure/database/prisma/PrismaErrorMapper';

interface BodyParserError {
  type: string;
  status: number;
}

function isBodyParserError(error: unknown): error is BodyParserError {
  const candidate = error as Partial<BodyParserError> | null;
  return (
    typeof candidate?.type === 'string' &&
    typeof candidate.status === 'number' &&
    candidate.status >= 400 &&
    candidate.status < 500
  );
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  // Uma resposta iniciada não pode receber outro JSON; delegue ao Express.
  if (res.headersSent) {
    next(error);
    return;
  }

  let operationalError: AppError | undefined;
  if (error instanceof AppError) {
    operationalError = error;
  } else if (error instanceof ZodError) {
    operationalError = new ValidationError(
      'Dados de entrada inválidos',
      error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    );
  } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
    operationalError = PrismaErrorMapper.toAppError(error);
  } else if (error instanceof SyntaxError && 'body' in error) {
    operationalError = new ValidationError('O corpo da requisição deve ser um JSON válido.');
  } else if (isBodyParserError(error)) {
    // Erros do express.json, ex.: corpo maior que 10kb.
    operationalError = new AppError(
      error.type === 'entity.too.large'
        ? 'O corpo da requisição excede o limite de 10kb.'
        : 'Não foi possível processar o corpo da requisição.',
      error.status,
    );
  }

  if (operationalError && operationalError.statusCode !== 500) {
    // 4xx são esperados. Uma falha externa 503 mantém mensagem pública segura,
    // mas sua causa é registrada no servidor, nunca no JSON da resposta.
    if (operationalError.statusCode >= 500) {
      logger.error({ err: error }, 'Falha de infraestrutura');
    }
    res.status(operationalError.statusCode).json({
      status: 'error',
      message: operationalError.message,
      ...(operationalError.statusCode < 500 && operationalError.details != null
        ? { details: operationalError.details }
        : {}),
    });
    return;
  }

  // Inclui erros Prisma não mapeados e AppError 500: log da causa original,
  // preservada também quando um repositório já tiver traduzido a exceção.
  logger.error({ err: error }, 'Erro inesperado');
  res.status(500).json({
    status: 'error',
    message: 'Erro interno do servidor.',
  });
};
