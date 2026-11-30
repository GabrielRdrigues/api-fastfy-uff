import { TrainerAchievement } from '@domain/entities/TrainerAchievement';
import { ITrainerAchievementRepository } from '@domain/repositories/ITrainerAchievementRepository';

export class InMemoryAchievementRepository implements ITrainerAchievementRepository {
  public items: TrainerAchievement[] = [];

  async findByTrainerId(trainerId: string): Promise<TrainerAchievement[]> {
    return this.items.filter((item) => item.trainerId === trainerId);
  }
}
