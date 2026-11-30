import { TrainerResponseDTO, toTrainerResponse } from '@application/dtos/trainer';
import { NotFoundError } from '@domain/errors/NotFoundError';
import { ITrainerRepository } from '@domain/repositories/ITrainerRepository';

export class GetCurrentTrainer {
  constructor(private readonly trainerRepository: ITrainerRepository) {}

  async execute(trainerId: string): Promise<TrainerResponseDTO> {
    const trainer = await this.trainerRepository.findById(trainerId);
    if (!trainer) throw new NotFoundError('Treinador');
    return toTrainerResponse(trainer);
  }
}
