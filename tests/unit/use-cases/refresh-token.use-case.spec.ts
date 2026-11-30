import { RefreshToken } from '@application/use-cases/RefreshToken';
import { UnauthorizedError } from '@domain/errors/UnauthorizedError';
import { FakeTokenProvider } from '@tests/mocks/fake-token-provider';
import { InMemoryTokenRepository } from '@tests/mocks/in-memory-token-repository';
import { InMemoryTrainerRepository } from '@tests/mocks/in-memory-trainer-repository';

const MINUTE = 60 * 1000;

describe('RefreshToken (renovação)', () => {
  let tokenRepository: InMemoryTokenRepository;
  let trainerRepository: InMemoryTrainerRepository;
  let sut: RefreshToken;
  let trainerId: string;

  beforeEach(async () => {
    tokenRepository = new InMemoryTokenRepository();
    trainerRepository = new InMemoryTrainerRepository();
    sut = new RefreshToken(trainerRepository, new FakeTokenProvider(), tokenRepository, '15m');

    const trainer = await trainerRepository.create({
      name: 'Lance',
      email: 'lance@indigo.com',
      city: 'Indigo',
      password: 'hashed',
      role: 'ADMIN',
    });
    trainerId = trainer.id;
  });

  it('emite um novo par e troca o refresh token (rotação)', async () => {
    await tokenRepository.createRefreshToken(
      trainerId,
      'valid-refresh',
      new Date(Date.now() + 7 * 24 * 60 * MINUTE),
    );

    const response = await sut.execute('valid-refresh');

    expect(response.accessToken).toContain(trainerId);
    expect(response.refreshToken).not.toBe('valid-refresh');
    expect(tokenRepository.refreshTokens).toHaveLength(1);
    expect(tokenRepository.refreshTokens[0].token).toBe(response.refreshToken);
  });

  it('lança UnauthorizedError se o refresh token não existir', async () => {
    await expect(sut.execute('nao-existe')).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('lança UnauthorizedError e apaga o token expirado', async () => {
    await tokenRepository.createRefreshToken(
      trainerId,
      'expired',
      new Date(Date.now() - 10 * MINUTE),
    );

    await expect(sut.execute('expired')).rejects.toThrow('Refresh token expirado');
    expect(tokenRepository.refreshTokens).toHaveLength(0);
  });

  it('falha se outra requisição queimou o token no meio do caminho', async () => {
    await tokenRepository.createRefreshToken(trainerId, 'race', new Date(Date.now() + MINUTE));
    jest.spyOn(tokenRepository, 'deleteRefreshToken').mockResolvedValueOnce(false);

    await expect(sut.execute('race')).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('falha se o treinador foi removido', async () => {
    await tokenRepository.createRefreshToken(
      'treinador-apagado',
      'orfao',
      new Date(Date.now() + MINUTE),
    );
    await expect(sut.execute('orfao')).rejects.toBeInstanceOf(UnauthorizedError);
  });
});
