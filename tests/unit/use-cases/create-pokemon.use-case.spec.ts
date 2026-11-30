import { CreatePokemon } from '@application/use-cases/CreatePokemon';
import { ConflictError } from '@domain/errors/ConflictError';
import { NotFoundError } from '@domain/errors/NotFoundError';
import { FakePokeApiGateway } from '@tests/mocks/fake-pokeapi-gateway';
import { InMemoryPokemonRepository } from '@tests/mocks/in-memory-pokemon-repository';

describe('CreatePokemon', () => {
  let pokemonRepository: InMemoryPokemonRepository;
  let sut: CreatePokemon;

  beforeEach(() => {
    pokemonRepository = new InMemoryPokemonRepository();
    sut = new CreatePokemon(pokemonRepository, new FakePokeApiGateway());
  });

  it('cadastra com os atributos do catálogo, mesmo se mandarem outro HP', async () => {
    const pokemon = await sut.execute({ name: 'pikachu', hp: 999, level: 7 });

    expect(pokemon).toMatchObject({ hp: 35, type: 'ELECTRIC', level: 7, trainerId: null });
  });

  it('não deixa repetir o ID', async () => {
    await sut.execute({ id: 'pika-1', name: 'pikachu' });
    await expect(sut.execute({ id: 'pika-1', name: 'pikachu' })).rejects.toBeInstanceOf(
      ConflictError,
    );
  });

  it('não coloca num time que já tem seis', async () => {
    for (let i = 0; i < 6; i++) await sut.execute({ name: 'pikachu', trainerId: 'ash' });
    await expect(sut.execute({ name: 'pikachu', trainerId: 'ash' })).rejects.toBeInstanceOf(
      ConflictError,
    );
  });

  it('lança NotFoundError para espécie desconhecida', async () => {
    await expect(sut.execute({ name: 'digimon' })).rejects.toBeInstanceOf(NotFoundError);
  });
});
