import { AuthenticateTrainer } from '@application/use-cases/AuthenticateTrainer';
import { UnauthorizedError } from '@domain/errors/UnauthorizedError';
import { FakeHashProvider } from '@tests/mocks/fake-hash-provider';
import { FakeTokenProvider } from '@tests/mocks/fake-token-provider';
import { InMemoryTokenRepository } from '@tests/mocks/in-memory-token-repository';
import { InMemoryTrainerRepository } from '@tests/mocks/in-memory-trainer-repository';

describe('AuthenticateTrainer (login)', () => {
  let trainerRepository: InMemoryTrainerRepository;
  let tokenRepository: InMemoryTokenRepository;
  let hashProvider: FakeHashProvider;
  let sut: AuthenticateTrainer;

  beforeEach(async () => {
    trainerRepository = new InMemoryTrainerRepository();
    tokenRepository = new InMemoryTokenRepository();
    hashProvider = new FakeHashProvider();
    sut = new AuthenticateTrainer(
      trainerRepository,
      hashProvider,
      new FakeTokenProvider(),
      tokenRepository,
      '15m',
    );

    await trainerRepository.create({
      name: 'Ash Ketchum',
      email: 'ash@kanto.com',
      city: 'Pallet',
      password: await hashProvider.generateHash('pikachu123'),
      role: 'USER',
    });
  });

  it('retorna o access token, o refresh token e o usuário sem senha', async () => {
    const result = await sut.execute({ email: 'ash@kanto.com', password: 'pikachu123' });

    expect(result.accessToken).toBeDefined();
    expect(result.refreshToken).toBeDefined();
    expect(result.tokenType).toBe('Bearer');
    expect(result.expiresIn).toBe('15m');
    expect(result.user.email).toBe('ash@kanto.com');
    expect(result.user).not.toHaveProperty('password');
    // o refresh token fica salvo pra poder renovar depois
    expect(tokenRepository.refreshTokens[0].token).toBe(result.refreshToken);
  });

  it('lança UnauthorizedError quando o e-mail não existe', async () => {
    await expect(
      sut.execute({ email: 'desconhecido@kanto.com', password: 'pikachu123' }),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('lança UnauthorizedError quando a senha está errada', async () => {
    await expect(sut.execute({ email: 'ash@kanto.com', password: 'senhaErrada' })).rejects.toThrow(
      'Credenciais inválidas.',
    );
    expect(tokenRepository.refreshTokens).toHaveLength(0);
  });
});
