import { Request, Response } from 'express';
import { GetCurrentTrainer } from '@application/use-cases/GetCurrentTrainer';
import { Logout } from '@application/use-cases/Logout';
import { RefreshToken } from '@application/use-cases/RefreshToken';
import { UnauthorizedError } from '@domain/errors/UnauthorizedError';

export class AuthAdvancedController {
  constructor(
    private readonly getCurrentTrainer: GetCurrentTrainer,
    private readonly refreshTokenUseCase: RefreshToken,
    private readonly logoutUseCase: Logout,
  ) {}

  async me(req: Request, res: Response): Promise<Response> {
    return res.status(200).json(await this.getCurrentTrainer.execute(this.user(req).id));
  }

  async refreshToken(_req: Request, res: Response): Promise<Response> {
    const { refreshToken } = res.locals.validated.body as {
      refreshToken: string;
    };
    return res.status(200).json(await this.refreshTokenUseCase.execute(refreshToken));
  }

  async logout(req: Request, res: Response): Promise<Response> {
    const user = this.user(req);
    await this.logoutUseCase.execute({
      userId: user.id,
      accessToken: user.token,
      accessTokenExpiresAt: user.tokenExpiresAt,
    });
    return res.status(204).send();
  }

  private user(req: Request): NonNullable<Request['user']> {
    if (!req.user) throw new UnauthorizedError('Usuário não autenticado.');
    return req.user;
  }
}
