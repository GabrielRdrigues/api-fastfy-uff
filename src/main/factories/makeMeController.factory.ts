import { CapturePokemon } from '@application/use-cases/CapturePokemon';
import { GetTrainerTeam } from '@application/use-cases/GetTrainerTeam';
import { ReleasePokemon } from '@application/use-cases/ReleasePokemon';
import { PrismaPokemonRepository } from '@infrastructure/database/prisma/PrismaPokemonRepository';
import { PrismaTrainerRepository } from '@infrastructure/database/prisma/PrismaTrainerRepository';
import { MeController } from '@infrastructure/http/controllers/MeController';
import { makePokemonExternalGateway } from '@main/factories/makePokemonExternalGateway.factory';

export function makeMeController(): MeController {
  const trainerRepository = new PrismaTrainerRepository();
  const pokemonRepository = new PrismaPokemonRepository();
  return new MeController(
    new CapturePokemon(trainerRepository, pokemonRepository, makePokemonExternalGateway()),
    new ReleasePokemon(pokemonRepository),
    new GetTrainerTeam(trainerRepository, pokemonRepository),
  );
}
