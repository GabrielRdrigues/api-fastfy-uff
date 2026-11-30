import { DeleteTrainer } from '@application/use-cases/DeleteTrainer';
import { GetTrainerById } from '@application/use-cases/GetTrainerById';
import { GetTrainerTeam } from '@application/use-cases/GetTrainerTeam';
import { ListTrainers } from '@application/use-cases/ListTrainers';
import { UpdateTrainer } from '@application/use-cases/UpdateTrainer';
import { NotFoundError } from '@domain/errors/NotFoundError';
import { InMemoryPokemonRepository } from '@tests/mocks/in-memory-pokemon-repository';
import { InMemoryTrainerRepository } from '@tests/mocks/in-memory-trainer-repository';

describe('Casos de uso de treinador', () => {
  let trainers: InMemoryTrainerRepository;
  let pokemons: InMemoryPokemonRepository;
  let ashId: string;

  beforeEach(async () => {
    trainers = new InMemoryTrainerRepository();
    pokemons = new InMemoryPokemonRepository();
    ashId = (
      await trainers.create({
        name: 'Ash',
        email: 'ash@k.com',
        city: 'Pallet',
        password: 'hash',
        role: 'USER',
      })
    ).id;
  });

  it('ListTrainers e GetTrainerById não devolvem a senha', async () => {
    const list = await new ListTrainers(trainers).execute();
    const one = await new GetTrainerById(trainers).execute(ashId);

    expect(list).toHaveLength(1);
    expect(list[0]).not.toHaveProperty('password');
    expect(one).not.toHaveProperty('password');
  });

  it('GetTrainerById lança 404', async () => {
    await expect(new GetTrainerById(trainers).execute('nada')).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('UpdateTrainer limpa espaços e baixa a caixa do e-mail', async () => {
    const updated = await new UpdateTrainer(trainers).execute(ashId, {
      name: ' Ash K ',
      email: 'ASH2@K.com',
    });

    expect(updated).toMatchObject({ name: 'Ash K', email: 'ash2@k.com', city: 'Pallet' });
    expect(updated).not.toHaveProperty('password');
  });

  it('UpdateTrainer lança 404', async () => {
    await expect(new UpdateTrainer(trainers).execute('nada', { city: 'X' })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('DeleteTrainer remove o treinador', async () => {
    await new DeleteTrainer(trainers).execute(ashId);
    expect(trainers.items).toHaveLength(0);
  });

  it('GetTrainerTeam lista o time e lança 404 para treinador inexistente', async () => {
    await pokemons.create({ name: 'pikachu', trainerId: ashId });
    await pokemons.create({ name: 'mew' });
    const sut = new GetTrainerTeam(trainers, pokemons);

    expect(await sut.execute(ashId)).toHaveLength(1);
    await expect(sut.execute('nada')).rejects.toBeInstanceOf(NotFoundError);
  });
});
