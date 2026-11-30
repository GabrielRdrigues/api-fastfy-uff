import { TrainerResponseDTO, UpdateTrainerDTO, toTrainerResponse } from '@application/dtos/trainer';
import { NotFoundError } from '@domain/errors/NotFoundError';
import { ITrainerRepository } from '@domain/repositories/ITrainerRepository';

export class UpdateTrainer {
  constructor(private readonly trainerRepository: ITrainerRepository) {}

  async execute(id: string, data: UpdateTrainerDTO): Promise<TrainerResponseDTO> {
    const trainer = await this.trainerRepository.update(id, {
      name: data.name?.trim(),
      email: data.email?.trim().toLowerCase(),
      city: data.city?.trim(),
    });

    if (!trainer) {
      throw new NotFoundError('Treinador');
    }

    return toTrainerResponse(trainer);
  }
}
