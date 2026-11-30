import { AuthTokensDTO, TrainerResponseDTO, toTrainerResponse } from '@application/dtos/trainer';
import { issueSessionTokens } from '@application/services/issueSessionTokens';
import { UnauthorizedError } from '@domain/errors/UnauthorizedError';
import { HashProvider } from '@domain/providers/HashProvider';
import { TokenProvider } from '@domain/providers/TokenProvider';
import { ITokenRepository } from '@domain/repositories/ITokenRepository';
import { ITrainerRepository } from '@domain/repositories/ITrainerRepository';

interface AuthenticateRequest {
  email: string;
  password: string;
}

export interface AuthenticateResponse extends AuthTokensDTO {
  user: TrainerResponseDTO;
}

// Se o e-mail não existir, comparo com esse hash qualquer pra resposta
// demorar o mesmo tanto (senão dá pra descobrir quais e-mails existem).
const DUMMY_HASH = '$2b$10$Zk7FqImG1bjBcf4TcnMngO7Dimb7BswOMTlWtk5nA0e9OMaLX6uYa';

export class AuthenticateTrainer {
  constructor(
    private readonly trainerRepository: ITrainerRepository,
    private readonly hashProvider: HashProvider,
    private readonly tokenProvider: TokenProvider,
    private readonly tokenRepository: ITokenRepository,
    private readonly accessTokenExpiresIn: string,
  ) {}

  async execute({ email, password }: AuthenticateRequest): Promise<AuthenticateResponse> {
    const trainer = await this.trainerRepository.findByEmail(email);
    const passwordMatched = await this.hashProvider.compareHash(
      password,
      trainer?.password ?? DUMMY_HASH,
    );

    // Mesma mensagem pros dois casos de propósito.
    if (!trainer?.password || !passwordMatched) {
      throw new UnauthorizedError('Credenciais inválidas.');
    }

    const tokens = await issueSessionTokens(
      trainer,
      this.tokenProvider,
      this.tokenRepository,
      this.accessTokenExpiresIn,
    );
    return { user: toTrainerResponse(trainer), ...tokens };
  }
}
