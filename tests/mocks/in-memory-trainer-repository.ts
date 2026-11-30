import { CreateTrainerDTO, UpdateTrainerDTO } from '@application/dtos/trainer';
import { Role } from '@domain/entities/Role';
import { Trainer } from '@domain/entities/Trainer';
import { ITrainerRepository } from '@domain/repositories/ITrainerRepository';

export class InMemoryTrainerRepository implements ITrainerRepository {
  public items: Trainer[] = [];

  async create(data: CreateTrainerDTO): Promise<Trainer> {
    const trainer = new Trainer(data);
    this.items.push(trainer);
    return trainer;
  }

  async findAll(): Promise<Trainer[]> {
    return this.items;
  }

  async findById(id: string): Promise<Trainer | undefined> {
    return this.items.find((item) => item.id === id);
  }

  async findByEmail(email: string): Promise<Trainer | undefined> {
    return this.items.find((item) => item.email === email.trim().toLowerCase());
  }

  async update(id: string, data: UpdateTrainerDTO): Promise<Trainer | undefined> {
    const trainer = await this.findById(id);
    if (!trainer) return undefined;
    trainer.name = data.name ?? trainer.name;
    trainer.email = data.email ?? trainer.email;
    trainer.city = data.city ?? trainer.city;
    return trainer;
  }

  async updateRole(id: string, role: Role): Promise<Trainer | undefined> {
    const trainer = await this.findById(id);
    trainer?.changeRole(role);
    return trainer;
  }

  async delete(id: string): Promise<void> {
    this.items = this.items.filter((item) => item.id !== id);
  }
}
