import { CapturePokemon } from '@application/use-cases/CapturePokemon';
import { ConflictError } from '@domain/errors/ConflictError';
import { NotFoundError } from '@domain/errors/NotFoundError';
import { FakePokeApiGateway } from '@tests/mocks/fake-pokeapi-gateway';
import { InMemoryPokemonRepository } from '@tests/mocks/in-memory-pokemon-repository';
import { InMemoryTrainerRepository } from '@tests/mocks/in-memory-trainer-repository';

describe('CapturePokemon', () => {
  let trainerRepository: InMemoryTrainerRepository;
  let pokemonRepository: InMemoryPokemonRepository;
  let sut: CapturePokemon;
  let trainerId: string;

  beforeEach(async () => {
    trainerRepository = new InMemoryTrainerRepository();
    pokemonRepository = new InMemoryPokemonRepository();
    sut = new CapturePokemon(trainerRepository, pokemonRepository, new FakePokeApiGateway());
    trainerId = (
      await trainerRepository.create({
        name: 'Ash',
        email: 'ash@k.com',
        city: 'Pallet',
        password: 'h',
        role: 'USER',
      })
    ).id;
  });

  it('captura usando os dados da PokéAPI e coloca no time', async () => {
    const pokemon = await sut.execute(trainerId, 'Pikachu', 5);

    expect(pokemon).toMatchObject({ name: 'pikachu', pokeApiId: 25, hp: 35, level: 5, trainerId });
  });

  it('usa nível 1 quando não é informado', async () => {
    expect((await sut.execute(trainerId, 'pikachu')).level).toBe(1);
  });

  it('não captura o sétimo Pokémon', async () => {
    for (let i = 0; i < 6; i++) await sut.execute(trainerId, 'pikachu');

    await expect(sut.execute(trainerId, 'pikachu')).rejects.toBeInstanceOf(ConflictError);
    expect(pokemonRepository.items).toHaveLength(6);
  });

  it('lança NotFoundError para treinador inexistente', async () => {
    await expect(sut.execute('nao-existe', 'pikachu')).rejects.toThrow('Treinador não encontrado.');
  });

  it('lança NotFoundError para espécie que não existe na PokéAPI', async () => {
    await expect(sut.execute(trainerId, 'agumon')).rejects.toBeInstanceOf(NotFoundError);
  });
});
