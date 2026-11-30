import { Logout } from '@application/use-cases/Logout';
import { InMemoryTokenRepository } from '@tests/mocks/in-memory-token-repository';

describe('Logout', () => {
  it('coloca o access token na blacklist pelo tempo que falta e apaga os refresh tokens', async () => {
    const tokenRepository = new InMemoryTokenRepository();
    const now = new Date('2026-11-29T12:00:00Z');
    const sut = new Logout(tokenRepository, () => now);
    await tokenRepository.createRefreshToken('ash', 'r1', new Date('2026-12-06T12:00:00Z'));
    await tokenRepository.createRefreshToken('misty', 'r2', new Date('2026-12-06T12:00:00Z'));

    await sut.execute({
      userId: 'ash',
      accessToken: 'token-do-ash',
      accessTokenExpiresAt: now.getTime() / 1000 + 600,
    });

    expect(await tokenRepository.isTokenInvalidated('token-do-ash')).toBe(true);
    expect(tokenRepository.blacklist.get('token-do-ash')).toBe(600);
    expect(tokenRepository.refreshTokens.map((item) => item.userId)).toEqual(['misty']);
  });
});

describe('Logout com o relógio de verdade', () => {
  it('calcula o ttl a partir da hora atual', async () => {
    const tokenRepository = new InMemoryTokenRepository();
    const expiresAt = Math.floor(Date.now() / 1000) + 900;

    await new Logout(tokenRepository).execute({
      userId: 'ash',
      accessToken: 't',
      accessTokenExpiresAt: expiresAt,
    });

    expect(tokenRepository.blacklist.get('t')).toBeGreaterThan(890);
  });
});
