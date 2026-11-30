import { TrainerResponseDTO, toTrainerResponse } from '@application/dtos/trainer';
import { Role } from '@domain/entities/Role';
import { ForbiddenError } from '@domain/errors/ForbiddenError';
import { NotFoundError } from '@domain/errors/NotFoundError';
import { ITokenRepository } from '@domain/repositories/ITokenRepository';
import { ITrainerRepository } from '@domain/repositories/ITrainerRepository';

interface UpdateTrainerRoleRequest {
  currentUserId: string;
  currentUserRole: Role;
  targetId: string;
  role: Role;
}

// A rota já barra quem não é GYM_LEADER ou ADMIN.
export class UpdateTrainerRole {
  constructor(
    private readonly trainerRepository: ITrainerRepository,
    private readonly tokenRepository: ITokenRepository,
  ) {}

  async execute({
    currentUserId,
    currentUserRole,
    targetId,
    role,
  }: UpdateTrainerRoleRequest): Promise<TrainerResponseDTO> {
    if (currentUserId === targetId) {
      throw new ForbiddenError('Você não pode alterar o seu próprio papel.');
    }

    const target = await this.trainerRepository.findById(targetId);
    if (!target) throw new NotFoundError('Treinador');

    // GYM_LEADER não pode criar ADMIN nem mexer em um.
    if (currentUserRole !== 'ADMIN' && (role === 'ADMIN' || target.role === 'ADMIN')) {
      throw new ForbiddenError('Apenas um ADMIN pode conceder ou remover o papel ADMIN.');
    }

    const updated = await this.trainerRepository.updateRole(targetId, role);
    if (!updated) throw new NotFoundError('Treinador');

    // Derruba as sessões pra ele logar de novo com o papel novo.
    await this.tokenRepository.deleteRefreshTokenByUserId(targetId);
    return toTrainerResponse(updated);
  }
}
