import { GetCurrentTrainer } from '@application/use-cases/GetCurrentTrainer';
import { Logout } from '@application/use-cases/Logout';
import { RefreshToken } from '@application/use-cases/RefreshToken';
import { PrismaTrainerRepository } from '@infrastructure/database/prisma/PrismaTrainerRepository';
import { AuthAdvancedController } from '@infrastructure/http/controllers/AuthAdvancedController';
import {
  accessTokenExpiresIn,
  tokenProvider,
  tokenRepository,
} from '@main/factories/makeSecurityProviders.factory';

export function makeAuthAdvancedController(): AuthAdvancedController {
  const trainerRepository = new PrismaTrainerRepository();
  return new AuthAdvancedController(
    new GetCurrentTrainer(trainerRepository),
    new RefreshToken(trainerRepository, tokenProvider, tokenRepository, accessTokenExpiresIn),
    new Logout(tokenRepository),
  );
}
