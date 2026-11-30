import { ITokenRepository } from '@domain/repositories/ITokenRepository';

interface LogoutRequest {
  userId: string;
  accessToken: string;
  // campo exp do JWT (em segundos)
  accessTokenExpiresAt: number;
}

export class Logout {
  constructor(
    private readonly tokenRepository: ITokenRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute({ userId, accessToken, accessTokenExpiresAt }: LogoutRequest): Promise<void> {
    // Só precisa ficar na blacklist até o token expirar.
    const ttl = accessTokenExpiresAt - Math.floor(this.now().getTime() / 1000);
    await this.tokenRepository.invalidateToken(accessToken, ttl);
    await this.tokenRepository.deleteRefreshTokenByUserId(userId);
  }
}
