import { randomUUID } from 'node:crypto';
import { Role } from './Role';

export interface TrainerProps {
  id?: string;
  name: string;
  email: string;
  city: string;
  password?: string | null;
  role?: Role;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Trainer {
  readonly id: string;
  name: string;
  email: string;
  city: string;
  // hash do bcrypt (null nos treinadores criados antes da etapa 3)
  password: string | null;
  role: Role;
  readonly createdAt: Date;
  updatedAt: Date;

  constructor(props: TrainerProps) {
    this.id = props.id ?? randomUUID();
    this.name = props.name;
    this.email = props.email.trim().toLowerCase();
    this.city = props.city;
    this.password = props.password ?? null;
    // quem não informa papel é treinador comum
    this.role = props.role ?? 'USER';
    this.createdAt = props.createdAt ?? new Date();
    this.updatedAt = props.updatedAt ?? this.createdAt;
  }

  updatePassword(hashedPassword: string): void {
    this.password = hashedPassword;
    this.updatedAt = new Date();
  }

  changeRole(role: Role): void {
    this.role = role;
    this.updatedAt = new Date();
  }
}
