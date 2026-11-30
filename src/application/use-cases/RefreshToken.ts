import { AuthTokensDTO } from '@application/dtos/trainer';
import { issueSessionTokens } from '@application/services/issueSessionTokens';
import { UnauthorizedError } from '@domain/errors/UnauthorizedError';
import { TokenProvider } from '@domain/providers/TokenProvider';
import { ITokenRepository } from '@domain/repositories/ITokenRepository';
import { ITrainerRepository } from '@domain/repositories/ITrainerRepository';

// Cada refresh token só pode ser usado uma vez.
export class RefreshToken {
  constructor(
    private readonly trainerRepository: ITrainerRepository,
    private readonly tokenProvider: TokenProvider,
    private readonly tokenRepository: ITokenRepository,
    private readonly accessTokenExpiresIn: string,
  ) {}

  async execute(refreshToken: string): Promise<AuthTokensDTO> {
    const stored = await this.tokenRepository.findRefreshToken(refreshToken);
    if (!stored) {
      throw new UnauthorizedError('Refresh token inválido.');
    }

    // Apaga o token usado. Se já tinha sido apagado, alguém usou antes.
    if (!(await this.tokenRepository.deleteRefreshToken(refreshToken))) {
      throw new UnauthorizedError('Refresh token inválido.');
    }

    if (stored.expiresIn <= new Date()) {
      throw new UnauthorizedError('Refresh token expirado. Faça login novamente.');
    }

    // Busca o papel no banco, caso tenha mudado.
    const trainer = await this.trainerRepository.findById(stored.userId);
    if (!trainer) {
      throw new UnauthorizedError('Refresh token inválido.');
    }

    return issueSessionTokens(
      trainer,
      this.tokenProvider,
      this.tokenRepository,
      this.accessTokenExpiresIn,
    );
  }
}
