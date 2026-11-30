import { Request, Response } from 'express';
import { AuthenticateTrainer } from '@application/use-cases/AuthenticateTrainer';
import { CreateTrainer } from '@application/use-cases/CreateTrainer';

export class AuthController {
  constructor(
    private readonly createTrainer: CreateTrainer,
    private readonly authenticateTrainer: AuthenticateTrainer,
  ) {}

  async register(_req: Request, res: Response): Promise<Response> {
    const trainer = await this.createTrainer.execute(res.locals.validated.body);
    return res.status(201).json({
      message: 'Treinador cadastrado com sucesso!',
      data: trainer,
    });
  }

  async login(_req: Request, res: Response): Promise<Response> {
    return res.status(200).json(await this.authenticateTrainer.execute(res.locals.validated.body));
  }
}
