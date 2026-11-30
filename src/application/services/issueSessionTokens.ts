import { AuthTokensDTO } from '@application/dtos/trainer';
import { Trainer } from '@domain/entities/Trainer';
import { TokenProvider } from '@domain/providers/TokenProvider';
import { ITokenRepository } from '@domain/repositories/ITokenRepository';

// Usado no login e no refresh: gera o JWT e um refresh token novo.
export async function issueSessionTokens(
  trainer: Pick<Trainer, 'id' | 'role'>,
  tokenProvider: TokenProvider,
  tokenRepository: ITokenRepository,
  accessTokenExpiresIn: string,
): Promise<AuthTokensDTO> {
  const accessToken = tokenProvider.generateAccessToken(trainer.id, trainer.role);
  const refresh = tokenProvider.generateRefreshToken();
  await tokenRepository.createRefreshToken(trainer.id, refresh.token, refresh.expiresIn);
  return {
    accessToken,
    refreshToken: refresh.token,
    tokenType: 'Bearer',
    expiresIn: accessTokenExpiresIn,
  };
}
