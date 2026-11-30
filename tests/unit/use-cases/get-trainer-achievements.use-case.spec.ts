import { GetTrainerAchievements } from '@application/use-cases/GetTrainerAchievements';
import { NotFoundError } from '@domain/errors/NotFoundError';
import { InMemoryAchievementRepository } from '@tests/mocks/in-memory-achievement-repository';
import { InMemoryPokemonRepository } from '@tests/mocks/in-memory-pokemon-repository';
import { InMemoryTrainerRepository } from '@tests/mocks/in-memory-trainer-repository';

describe('GetTrainerAchievements', () => {
  let trainers: InMemoryTrainerRepository;
  let pokemons: InMemoryPokemonRepository;
  let achievements: InMemoryAchievementRepository;
  let sut: GetTrainerAchievements;
  let ashId: string;

  beforeEach(async () => {
    trainers = new InMemoryTrainerRepository();
    pokemons = new InMemoryPokemonRepository();
    achievements = new InMemoryAchievementRepository();
    sut = new GetTrainerAchievements(trainers, pokemons, achievements);
    ashId = (
      await trainers.create({
        name: 'Ash',
        email: 'a@k.com',
        city: 'P',
        password: 'h',
        role: 'USER',
      })
    ).id;
  });

  it('mostra progresso das bloqueadas e meta cheia nas desbloqueadas', async () => {
    await pokemons.create({ name: 'pikachu', trainerId: ashId, level: 4 });
    const unlockedAt = new Date('2026-10-01T00:00:00Z');
    achievements.items.push({ trainerId: ashId, code: 'FIRST_CAPTURE', unlockedAt });

    const result = await sut.execute(ashId);

    expect(result.trainerId).toBe(ashId);
    expect(result.achievements).toEqual([
      expect.objectContaining({ code: 'FIRST_CAPTURE', unlocked: true, unlockedAt, progress: 1 }),
      expect.objectContaining({
        code: 'FULL_TEAM',
        unlocked: false,
        unlockedAt: null,
        progress: 1,
      }),
      expect.objectContaining({ code: 'LEVEL_10', unlocked: false, progress: 4 }),
    ]);
  });

  it('o progresso não passa da meta', async () => {
    await pokemons.create({ name: 'pikachu', trainerId: ashId, level: 50 });
    const level = (await sut.execute(ashId)).achievements.find((item) => item.code === 'LEVEL_10');
    expect(level?.progress).toBe(10);
  });

  it('lança 404 para treinador inexistente', async () => {
    await expect(sut.execute('nada')).rejects.toBeInstanceOf(NotFoundError);
  });
});
