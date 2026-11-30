import { GetCurrentTrainer } from '@application/use-cases/GetCurrentTrainer';
import { NotFoundError } from '@domain/errors/NotFoundError';
import { InMemoryTrainerRepository } from '@tests/mocks/in-memory-trainer-repository';

describe('GetCurrentTrainer (/auth/me)', () => {
  let trainerRepository: InMemoryTrainerRepository;
  let sut: GetCurrentTrainer;

  beforeEach(() => {
    trainerRepository = new InMemoryTrainerRepository();
    sut = new GetCurrentTrainer(trainerRepository);
  });

  it('retorna os dados públicos sem o campo password', async () => {
    const trainer = await trainerRepository.create({
      name: 'May',
      email: 'may@hoenn.com',
      city: 'Littleroot',
      password: 'secret_hash_value',
      role: 'USER',
    });

    const profile = await sut.execute(trainer.id);

    expect(profile.id).toBe(trainer.id);
    expect(profile.email).toBe('may@hoenn.com');
    expect(profile).not.toHaveProperty('password');
    expect(JSON.stringify(profile)).not.toContain('secret_hash_value');
  });

  it('lança NotFoundError se o treinador não existir', async () => {
    await expect(sut.execute('id-inexistente')).rejects.toBeInstanceOf(NotFoundError);
  });
});
