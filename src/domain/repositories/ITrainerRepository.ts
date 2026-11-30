import { CreateTrainerDTO, UpdateTrainerDTO } from '@application/dtos/trainer';
import { Role } from '@domain/entities/Role';
import { Trainer } from '@domain/entities/Trainer';

export interface ITrainerRepository {
  create(data: CreateTrainerDTO): Promise<Trainer>;
  findAll(): Promise<Trainer[]>;
  findById(id: string): Promise<Trainer | undefined>;
  findByEmail(email: string): Promise<Trainer | undefined>;
  update(id: string, data: UpdateTrainerDTO): Promise<Trainer | undefined>;
  updateRole(id: string, role: Role): Promise<Trainer | undefined>;
  delete(id: string): Promise<void>;
}
