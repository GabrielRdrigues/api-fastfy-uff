import { CreateTrainer } from '@application/use-cases/CreateTrainer';
import { ConflictError } from '@domain/errors/ConflictError';
import { FakeHashProvider } from '@tests/mocks/fake-hash-provider';
import { InMemoryTrainerRepository } from '@tests/mocks/in-memory-trainer-repository';

describe('CreateTrainer (cadastro)', () => {
  let trainerRepository: InMemoryTrainerRepository;
  let sut: CreateTrainer;

  beforeEach(() => {
    trainerRepository = new InMemoryTrainerRepository();
    sut = new CreateTrainer(trainerRepository, new FakeHashProvider());
  });

  it('cadastra o treinador com senha hasheada e papel USER', async () => {
    // Arrange
    const input = {
      name: ' Ash Ketchum ',
      email: 'ASH@Pallet.com',
      city: 'Pallet',
      password: 'pikachu123',
    };

    // Act
    const trainer = await sut.execute(input);

    // Assert
    expect(trainer).toHaveProperty('id');
    expect(trainer.name).toBe('Ash Ketchum');
    expect(trainer.email).toBe('ash@pallet.com');
    expect(trainer.role).toBe('USER');
    expect(trainer).not.toHaveProperty('password');
    expect(trainerRepository.items).toHaveLength(1);
    expect(trainerRepository.items[0].password).toBe('hashed_pikachu123');
  });

  it('lança ConflictError quando o e-mail já existe, mesmo com outra caixa', async () => {
    await sut.execute({
      name: 'Gary Oak',
      email: 'gary@pallet.com',
      city: 'Pallet',
      password: 'blastoise1',
    });

    await expect(
      sut.execute({
        name: 'Gary Clone',
        email: 'GARY@pallet.com',
        city: 'Pallet',
        password: 'outra123',
      }),
    ).rejects.toBeInstanceOf(ConflictError);

    expect(trainerRepository.items).toHaveLength(1);
  });
});
