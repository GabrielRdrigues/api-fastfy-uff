import { Pokemon } from '@domain/entities/Pokemon';
import { Role } from '@domain/entities/Role';
import { AppError } from '@domain/errors/AppError';
import { NotFoundError } from '@domain/errors/NotFoundError';
import { IPokemonRepository } from '@domain/repositories/IPokemonRepository';

interface ReleasePokemonRequest {
  pokemonId: string;
  currentUserId: string;
  currentUserRole: Role;
}

// Soltar só tira o Pokémon do time, ele continua no banco.
export class ReleasePokemon {
  constructor(private readonly pokemonRepository: IPokemonRepository) {}

  async execute({
    pokemonId,
    currentUserId,
    currentUserRole,
  }: ReleasePokemonRequest): Promise<Pokemon> {
    const pokemon = await this.pokemonRepository.findById(pokemonId);
    if (!pokemon) throw new NotFoundError('Pokémon');

    // ADMIN solta qualquer um, os outros só os próprios.
    if (currentUserRole !== 'ADMIN' && pokemon.trainerId !== currentUserId) {
      throw new AppError('Você não tem permissão para alterar Pokémons de outro treinador', 403);
    }

    if (!pokemon.trainerId) {
      throw new AppError('Este Pokémon não pertence a nenhum time.', 409);
    }

    const released = await this.pokemonRepository.update(pokemonId, {
      trainerId: null,
    });
    if (!released) throw new NotFoundError('Pokémon');
    return released;
  }
}
