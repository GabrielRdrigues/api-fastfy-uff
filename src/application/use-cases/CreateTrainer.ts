import {
  RegisterTrainerDTO,
  TrainerResponseDTO,
  toTrainerResponse,
} from '@application/dtos/trainer';
import { ConflictError } from '@domain/errors/ConflictError';
import { HashProvider } from '@domain/providers/HashProvider';
import { ITrainerRepository } from '@domain/repositories/ITrainerRepository';

export class CreateTrainer {
  constructor(
    private readonly trainerRepository: ITrainerRepository,
    private readonly hashProvider: HashProvider,
  ) {}

  async execute(data: RegisterTrainerDTO): Promise<TrainerResponseDTO> {
    // E-mail vai em minúsculas: trocar só a caixa não libera uma conta duplicada.
    const email = data.email.trim().toLowerCase();
    if (await this.trainerRepository.findByEmail(email)) {
      throw new ConflictError('Este e-mail já está cadastrado.');
    }

    // O UNIQUE do banco continua valendo se dois cadastros chegarem juntos.
    const trainer = await this.trainerRepository.create({
      name: data.name.trim(),
      email,
      city: data.city.trim(),
      password: await this.hashProvider.generateHash(data.password),
      // Todo mundo começa como USER, mesmo que mande "role" no corpo.
      role: 'USER',
    });
    return toTrainerResponse(trainer);
  }
}
