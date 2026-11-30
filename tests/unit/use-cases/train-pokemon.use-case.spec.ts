import { TrainPokemon } from '@application/use-cases/TrainPokemon';
import { Pokemon } from '@domain/entities/Pokemon';
import { ConflictError } from '@domain/errors/ConflictError';
import { ForbiddenError } from '@domain/errors/ForbiddenError';
import { NotFoundError } from '@domain/errors/NotFoundError';

// Relógio controlado: o teste não depende da hora real (F.I.R.S.T. - Repeatable).
function setup(overrides: Partial<Pokemon> = {}) {
  let state: Pokemon | undefined = {
    id: 'test',
    baseExperience: 112,
    level: 1,
    experience: 0,
    lastTrainedAt: null,
    trainerId: 'ash',
    ...overrides,
  } as Pokemon;
  let now = new Date('2026-10-12T12:00:00Z');
  const repository = {
    findById: jest.fn(async () => state && { ...state }),
    saveTraining: jest.fn(async (_id: string, data: Partial<Pokemon>) => {
      state = { ...(state as Pokemon), ...data };
      return state;
    }),
  };
  return {
    sut: new TrainPokemon(repository, () => new Date(now)),
    repository,
    state: () => state,
    setTime: (value: string) => {
      now = new Date(value);
    },
    remove: () => {
      state = undefined;
    },
  };
}

describe('TrainPokemon', () => {
  it('primeiro treino concede XP e informa o descanso', async () => {
    const { sut } = setup();

    expect(await sut.execute('test')).toEqual({
      gainedExperience: 28,
      leveledUp: false,
      level: 1,
      experience: 28,
      experienceToNextLevel: 72,
      nextTrainingAt: '2026-10-12T12:30:00.000Z',
    });
  });

  it('subida de nível preserva o XP que sobrou', async () => {
    const { sut } = setup({ experience: 90 });
    expect(await sut.execute('test')).toMatchObject({ leveledUp: true, level: 2, experience: 18 });
  });

  it('XP exato zera o saldo ao subir', async () => {
    const { sut } = setup({ experience: 72 });
    expect(await sut.execute('test')).toMatchObject({ level: 2, experience: 0 });
  });

  it('bloqueia antes do descanso acabar e libera no instante exato', async () => {
    const { sut, repository, setTime } = setup();
    await sut.execute('test');

    setTime('2026-10-12T12:29:59.999Z');
    await expect(sut.execute('test')).rejects.toBeInstanceOf(ConflictError);
    expect(repository.saveTraining).toHaveBeenCalledTimes(1);

    setTime('2026-10-12T12:30:00.000Z');
    await expect(sut.execute('test')).resolves.toHaveProperty('experience', 56);
  });

  it('chega ao nível 100 e bloqueia novos treinos', async () => {
    const { sut } = setup({ level: 99, experience: 9890, baseExperience: 400 });

    expect(await sut.execute('test')).toMatchObject({
      level: 100,
      experienceToNextLevel: null,
      nextTrainingAt: null,
    });
    await expect(sut.execute('test')).rejects.toThrow('nível máximo');
  });

  it('espécie sem experiência-base ainda ganha 1 XP', async () => {
    const { sut } = setup({ baseExperience: 0 });
    expect((await sut.execute('test')).gainedExperience).toBe(1);
  });

  it('Pokémon inexistente lança 404 sem gravar', async () => {
    const { sut, repository, remove } = setup();
    remove();

    await expect(sut.execute('test')).rejects.toBeInstanceOf(NotFoundError);
    expect(repository.saveTraining).not.toHaveBeenCalled();
  });

  it('falha ao salvar não retorna sucesso', async () => {
    const { sut, repository } = setup();
    repository.saveTraining.mockRejectedValueOnce(new Error('banco caiu'));

    await expect(sut.execute('test')).rejects.toThrow('banco caiu');
  });

  it('só o dono ou um ADMIN pode treinar', async () => {
    const { sut } = setup();

    await expect(sut.execute('test', { id: 'misty', role: 'USER' })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    await expect(sut.execute('test', { id: 'ash', role: 'USER' })).resolves.toBeDefined();
  });

  it('ADMIN treina Pokémon de outro treinador', async () => {
    const { sut } = setup();
    await expect(sut.execute('test', { id: 'oak', role: 'ADMIN' })).resolves.toBeDefined();
  });
});
