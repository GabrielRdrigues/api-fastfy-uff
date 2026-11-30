import { CountPokemons } from '@application/use-cases/CountPokemons';
import { DeletePokemon } from '@application/use-cases/DeletePokemon';
import { GetPokemonById } from '@application/use-cases/GetPokemonById';
import { ListPokemons } from '@application/use-cases/ListPokemons';
import { SearchPokemons } from '@application/use-cases/SearchPokemons';
import { UpdatePokemon } from '@application/use-cases/UpdatePokemon';
import { UpdatePokemonLevel } from '@application/use-cases/UpdatePokemonLevel';
import { ConflictError } from '@domain/errors/ConflictError';
import { NotFoundError } from '@domain/errors/NotFoundError';
import { InMemoryPokemonRepository } from '@tests/mocks/in-memory-pokemon-repository';

describe('Casos de uso de Pokémon', () => {
  let repository: InMemoryPokemonRepository;

  beforeEach(async () => {
    repository = new InMemoryPokemonRepository();
    await repository.create({ id: 'p1', name: 'pikachu', types: ['ELECTRIC'], level: 5 });
    await repository.create({ id: 'p2', name: 'charmander', types: ['FIRE'], level: 20 });
  });

  it('ListPokemons aplica filtros e paginação', async () => {
    const result = await new ListPokemons(repository).execute({
      page: 1,
      limit: 10,
      type: 'fire',
      minLevel: 1,
      maxLevel: 100,
    });

    expect(result.data.map((item) => item.id)).toEqual(['p2']);
    expect(result.meta.total).toBe(1);
  });

  it('CountPokemons e SearchPokemons', async () => {
    expect(await new CountPokemons(repository).execute()).toBe(2);
    expect((await new SearchPokemons(repository).execute('char')).map((item) => item.id)).toEqual([
      'p2',
    ]);
  });

  it('GetPokemonById encontra ou lança 404', async () => {
    const sut = new GetPokemonById(repository);
    expect((await sut.execute('p1')).name).toBe('pikachu');
    await expect(sut.execute('nada')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('DeletePokemon remove ou lança 404', async () => {
    const sut = new DeletePokemon(repository);
    await sut.execute('p1');
    expect(repository.items).toHaveLength(1);
    await expect(sut.execute('p1')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('UpdatePokemonLevel muda só o nível', async () => {
    await new UpdatePokemonLevel(repository).execute('p1', 42);
    expect((await repository.findById('p1'))?.level).toBe(42);
  });

  describe('UpdatePokemon', () => {
    let sut: UpdatePokemon;
    beforeEach(() => {
      sut = new UpdatePokemon(repository);
    });

    it('atualiza os campos enviados', async () => {
      expect((await sut.execute('p1', { name: 'raichu' })).name).toBe('raichu');
    });

    it('transfere para um treinador com vaga', async () => {
      expect((await sut.execute('p1', { trainerId: 'ash' })).trainerId).toBe('ash');
    });

    it('editar quem já está no time cheio não conta como vaga nova', async () => {
      for (let i = 0; i < 5; i++) await repository.create({ name: 'pikachu', trainerId: 'ash' });
      await sut.execute('p1', { trainerId: 'ash' });

      await expect(sut.execute('p1', { trainerId: 'ash', level: 6 })).resolves.toHaveProperty(
        'level',
        6,
      );
    });

    it('não transfere para time cheio', async () => {
      for (let i = 0; i < 6; i++) await repository.create({ name: 'pikachu', trainerId: 'ash' });
      await expect(sut.execute('p1', { trainerId: 'ash' })).rejects.toBeInstanceOf(ConflictError);
    });

    it('lança 404 para Pokémon inexistente, com ou sem treinador', async () => {
      await expect(sut.execute('nada', { trainerId: 'ash' })).rejects.toBeInstanceOf(NotFoundError);
      await expect(sut.execute('nada', { name: 'x' })).rejects.toBeInstanceOf(NotFoundError);
    });
  });
});
