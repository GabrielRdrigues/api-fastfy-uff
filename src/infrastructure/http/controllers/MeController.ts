import { Request, Response } from 'express';
import { CapturePokemon } from '@application/use-cases/CapturePokemon';
import { GetTrainerTeam } from '@application/use-cases/GetTrainerTeam';
import { ReleasePokemon } from '@application/use-cases/ReleasePokemon';
import { UnauthorizedError } from '@domain/errors/UnauthorizedError';

// Nas rotas /me o ID do treinador vem do token, não da URL.
export class MeController {
  constructor(
    private readonly capturePokemon: CapturePokemon,
    private readonly releasePokemon: ReleasePokemon,
    private readonly getTrainerTeam: GetTrainerTeam,
  ) {}

  async team(req: Request, res: Response): Promise<Response> {
    return res.status(200).json(await this.getTrainerTeam.execute(this.user(req).id));
  }

  async catch(req: Request, res: Response): Promise<Response> {
    const { name, level } = res.locals.validated.body as {
      name: string;
      level: number;
    };
    const pokemon = await this.capturePokemon.execute(this.user(req).id, name, level);
    return res.status(201).json({
      message: 'Pokémon capturado com sucesso!',
      data: pokemon,
    });
  }

  async release(req: Request, res: Response): Promise<Response> {
    const user = this.user(req);
    const { captureId } = res.locals.validated.params as { captureId: string };
    const pokemon = await this.releasePokemon.execute({
      pokemonId: captureId,
      currentUserId: user.id,
      currentUserRole: user.role,
    });
    return res.status(200).json({
      message: 'Pokémon solto com sucesso!',
      data: pokemon,
    });
  }

  private user(req: Request): NonNullable<Request['user']> {
    if (!req.user) throw new UnauthorizedError('Usuário não autenticado.');
    return req.user;
  }
}
