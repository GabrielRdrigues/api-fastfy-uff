import { SearchPokedex } from '@application/use-cases/SearchPokedex';
import { NotFoundError } from '@domain/errors/NotFoundError';
import { FakePokeApiGateway, pikachu } from '@tests/mocks/fake-pokeapi-gateway';

describe('SearchPokedex', () => {
  const sut = new SearchPokedex(new FakePokeApiGateway());

  it('traduz o retorno do gateway para o formato da API', async () => {
    expect(await sut.execute('pikachu')).toEqual({
      id: 25,
      name: 'pikachu',
      imageUrl: pikachu.spriteUrl,
      baseExperience: 112,
      height: 4,
      weight: 60,
      types: ['ELECTRIC'],
      stats: pikachu.stats,
    });
  });

  it('lança NotFoundError quando a espécie não existe', async () => {
    await expect(sut.execute('agumon')).rejects.toBeInstanceOf(NotFoundError);
  });
});
