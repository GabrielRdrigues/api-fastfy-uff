import { Role } from '@domain/entities/Role';
import { Trainer } from '@domain/entities/Trainer';

export interface CreateTrainerDTO {
  name: string;
  email: string;
  city: string;
  // aqui já chega o hash, não a senha
  password: string;
  role: Role;
}

export interface RegisterTrainerDTO {
  name: string;
  email: string;
  city: string;
  password: string;
}

export interface UpdateTrainerDTO {
  name?: string;
  email?: string;
  city?: string;
}

// O que a API devolve de um treinador (sem a senha).
export interface TrainerResponseDTO {
  id: string;
  name: string;
  email: string;
  city: string;
  role: Role;
  createdAt: Date;
}

// Copia campo por campo pra senha nunca ir junto na resposta.
export function toTrainerResponse(trainer: Trainer): TrainerResponseDTO {
  return {
    id: trainer.id,
    name: trainer.name,
    email: trainer.email,
    city: trainer.city,
    role: trainer.role,
    createdAt: trainer.createdAt,
  };
}

export interface AuthTokensDTO {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
}
