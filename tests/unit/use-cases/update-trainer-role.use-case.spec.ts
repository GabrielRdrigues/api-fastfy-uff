import { UpdateTrainerRole } from '@application/use-cases/UpdateTrainerRole';
import { Role } from '@domain/entities/Role';
import { ForbiddenError } from '@domain/errors/ForbiddenError';
import { NotFoundError } from '@domain/errors/NotFoundError';
import { InMemoryTokenRepository } from '@tests/mocks/in-memory-token-repository';
import { InMemoryTrainerRepository } from '@tests/mocks/in-memory-trainer-repository';

describe('UpdateTrainerRole (PATCH /trainers/:id/role)', () => {
  let trainerRepository: InMemoryTrainerRepository;
  let tokenRepository: InMemoryTokenRepository;
  let sut: UpdateTrainerRole;

  const create = (name: string, role: Role) =>
    trainerRepository.create({
      name,
      email: `${name}@kanto.com`,
      city: 'Kanto',
      password: 'h',
      role,
    });

  beforeEach(() => {
    trainerRepository = new InMemoryTrainerRepository();
    tokenRepository = new InMemoryTokenRepository();
    sut = new UpdateTrainerRole(trainerRepository, tokenRepository);
  });

  it('GYM_LEADER promove um USER a GYM_LEADER e derruba as sessões dele', async () => {
    const leader = await create('brock', 'GYM_LEADER');
    const misty = await create('misty', 'USER');
    await tokenRepository.createRefreshToken(misty.id, 'sessao', new Date(Date.now() + 60000));

    const result = await sut.execute({
      currentUserId: leader.id,
      currentUserRole: 'GYM_LEADER',
      targetId: misty.id,
      role: 'GYM_LEADER',
    });

    expect(result.role).toBe('GYM_LEADER');
    expect(tokenRepository.refreshTokens).toHaveLength(0);
  });

  it('ADMIN pode conceder ADMIN', async () => {
    const admin = await create('oak', 'ADMIN');
    const ash = await create('ash', 'USER');

    const result = await sut.execute({
      currentUserId: admin.id,
      currentUserRole: 'ADMIN',
      targetId: ash.id,
      role: 'ADMIN',
    });

    expect(result.role).toBe('ADMIN');
  });

  it('GYM_LEADER não pode conceder ADMIN', async () => {
    const leader = await create('brock', 'GYM_LEADER');
    const ash = await create('ash', 'USER');

    await expect(
      sut.execute({
        currentUserId: leader.id,
        currentUserRole: 'GYM_LEADER',
        targetId: ash.id,
        role: 'ADMIN',
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('GYM_LEADER não pode rebaixar um ADMIN', async () => {
    const leader = await create('brock', 'GYM_LEADER');
    const admin = await create('oak', 'ADMIN');

    await expect(
      sut.execute({
        currentUserId: leader.id,
        currentUserRole: 'GYM_LEADER',
        targetId: admin.id,
        role: 'USER',
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(admin.role).toBe('ADMIN');
  });

  it('ninguém troca o próprio papel', async () => {
    const admin = await create('oak', 'ADMIN');

    await expect(
      sut.execute({
        currentUserId: admin.id,
        currentUserRole: 'ADMIN',
        targetId: admin.id,
        role: 'USER',
      }),
    ).rejects.toThrow('Você não pode alterar o seu próprio papel.');
  });

  it('lança NotFoundError para treinador inexistente', async () => {
    await expect(
      sut.execute({
        currentUserId: 'x',
        currentUserRole: 'ADMIN',
        targetId: 'nao-existe',
        role: 'USER',
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('lança NotFoundError se o treinador sumir durante a atualização', async () => {
    const ash = await create('ash', 'USER');
    jest.spyOn(trainerRepository, 'updateRole').mockResolvedValueOnce(undefined);

    await expect(
      sut.execute({
        currentUserId: 'x',
        currentUserRole: 'ADMIN',
        targetId: ash.id,
        role: 'GYM_LEADER',
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
