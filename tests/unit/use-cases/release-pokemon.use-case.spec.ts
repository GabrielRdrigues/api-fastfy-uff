import { ReleasePokemon } from '@application/use-cases/ReleasePokemon';
import { AppError } from '@domain/errors/AppError';
import { NotFoundError } from '@domain/errors/NotFoundError';
import { InMemoryPokemonRepository } from '@tests/mocks/in-memory-pokemon-repository';

describe('ReleasePokemon (DELETE /me/team/:captureId)', () => {
  let pokemonRepository: InMemoryPokemonRepository;
  let sut: ReleasePokemon;

  beforeEach(() => {
    pokemonRepository = new InMemoryPokemonRepository();
    sut = new ReleasePokemon(pokemonRepository);
  });

  it('o dono solta o próprio Pokémon e ele continua cadastrado', async () => {
    const pokemon = await pokemonRepository.create({ name: 'pikachu', trainerId: 'ash' });

    const released = await sut.execute({
      pokemonId: pokemon.id,
      currentUserId: 'ash',
      currentUserRole: 'USER',
    });

    expect(released.trainerId).toBeNull();
    expect(pokemonRepository.items).toHaveLength(1);
  });

  it('USER não solta Pokémon de outro treinador (403)', async () => {
    const pokemon = await pokemonRepository.create({ name: 'staryu', trainerId: 'misty' });

    const promise = sut.execute({
      pokemonId: pokemon.id,
      currentUserId: 'ash',
      currentUserRole: 'USER',
    });

    await expect(promise).rejects.toMatchObject({
      statusCode: 403,
      message: 'Você não tem permissão para alterar Pokémons de outro treinador',
    });
    expect(pokemon.trainerId).toBe('misty');
  });

  it('ADMIN solta Pokémon de qualquer treinador', async () => {
    const pokemon = await pokemonRepository.create({ name: 'onix', trainerId: 'brock' });

    const released = await sut.execute({
      pokemonId: pokemon.id,
      currentUserId: 'oak',
      currentUserRole: 'ADMIN',
    });

    expect(released.trainerId).toBeNull();
  });

  it('retorna 409 se o Pokémon já está sem treinador', async () => {
    const pokemon = await pokemonRepository.create({ name: 'mew' });

    await expect(
      sut.execute({ pokemonId: pokemon.id, currentUserId: 'oak', currentUserRole: 'ADMIN' }),
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('lança NotFoundError para Pokémon inexistente', async () => {
    await expect(
      sut.execute({ pokemonId: 'nao-existe', currentUserId: 'ash', currentUserRole: 'USER' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('lança NotFoundError se o Pokémon sumir durante a atualização', async () => {
    const pokemon = await pokemonRepository.create({ name: 'pikachu', trainerId: 'ash' });
    jest.spyOn(pokemonRepository, 'update').mockResolvedValueOnce(undefined);

    await expect(
      sut.execute({ pokemonId: pokemon.id, currentUserId: 'ash', currentUserRole: 'USER' }),
    ).rejects.toBeInstanceOf(AppError);
  });
});
