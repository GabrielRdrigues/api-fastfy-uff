import { hash } from 'bcryptjs';
import { Role } from '@domain/entities/Role';
import { prisma } from '@infrastructure/database/prisma/client';
import { JwtTokenProvider } from '@infrastructure/providers/jwt-token-provider';

const jwt = new JwtTokenProvider();

// Cria o treinador direto no banco (não gasta o rate limit de login).
export async function createTrainer(
  name: string,
  role: Role = 'USER',
  password = 'senhaSegura123',
) {
  return prisma.trainer.create({
    data: {
      name,
      email: `${name.toLowerCase().replace(/\s/g, '')}@poke.com`,
      city: 'Kanto',
      role,
      password: await hash(password, 4),
    },
  });
}

export function tokenFor(trainer: { id: string; role: Role }): string {
  return jwt.generateAccessToken(trainer.id, trainer.role);
}
