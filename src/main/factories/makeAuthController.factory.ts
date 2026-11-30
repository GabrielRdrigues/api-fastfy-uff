import { AuthenticateTrainer } from '@application/use-cases/AuthenticateTrainer';
import { CreateTrainer } from '@application/use-cases/CreateTrainer';
import { PrismaTrainerRepository } from '@infrastructure/database/prisma/PrismaTrainerRepository';
import { AuthController } from '@infrastructure/http/controllers/AuthController';
import {
  accessTokenExpiresIn,
  hashProvider,
  tokenProvider,
  tokenRepository,
} from '@main/factories/makeSecurityProviders.factory';

export function makeAuthController(): AuthController {
  const trainerRepository = new PrismaTrainerRepository();
  return new AuthController(
    new CreateTrainer(trainerRepository, hashProvider),
    new AuthenticateTrainer(
      trainerRepository,
      hashProvider,
      tokenProvider,
      tokenRepository,
      accessTokenExpiresIn,
    ),
  );
}
