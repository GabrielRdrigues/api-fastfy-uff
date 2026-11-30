import { TrainerResponseDTO, toTrainerResponse } from '@application/dtos/trainer';
import { ITrainerRepository } from '@domain/repositories/ITrainerRepository';

export class ListTrainers {
  constructor(private readonly trainerRepository: ITrainerRepository) {}

  async execute(): Promise<TrainerResponseDTO[]> {
    return (await this.trainerRepository.findAll()).map(toTrainerResponse);
  }
}
