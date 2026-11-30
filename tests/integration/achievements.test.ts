import request from 'supertest';
import { app } from '@main/app';
import { prisma } from '@infrastructure/database/prisma/client';
import { PrismaPokemonRepository } from '@infrastructure/database/prisma/PrismaPokemonRepository';
import { createTrainer, tokenFor } from '@tests/helpers/auth';
import { resetDatabase } from '@tests/helpers/reset-db';

describe('Conquistas permanentes (integração)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$executeRawUnsafe(
      'ALTER TABLE trainer_achievements DROP CONSTRAINT IF EXISTS reject_level',
    );
    await resetDatabase();
    await prisma.$disconnect();
  });

  it('desbloqueia por captura, treino e time cheio, e nunca perde a conquista', async () => {
    const ash = await createTrainer('Ash');
    const admin = tokenFor(await createTrainer('Oak', 'ADMIN'));
    const token = tokenFor(ash);
    const route = `/api/v1/trainers/${ash.id}/achievements`;
    const get = async () => (await request(app).get(route).expect(200)).body.achievements;

    expect((await get()).every((a: { unlocked: boolean }) => !a.unlocked)).toBe(true);
    await request(app).get('/api/v1/trainers/invalid/achievements').expect(400);

    const capture = () =>
      request(app)
        .post(`/api/v1/trainers/${ash.id}/captures`)
        .set('Authorization', `Bearer ${token}`);
    const pokemon = (await capture().send({ name: 'pikachu', level: 9 }).expect(201)).body.data;
    const firstDate = (await get())[0].unlockedAt;
    expect(firstDate).toBeTruthy();

    // perto do nível 10 para testar o caminho real do treino
    await prisma.pokemon.update({ where: { id: pokemon.id }, data: { experience: 899 } });
    const training = await request(app)
      .post(`/api/v1/pokemons/${pokemon.id}/train`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(training.body.level).toBe(10);
    expect((await get())[2].unlocked).toBe(true);

    for (let i = 0; i < 5; i++) await capture().send({ name: 'pikachu' }).expect(201);
    expect((await get()).every((a: { unlocked: boolean }) => a.unlocked)).toBe(true);
    await capture().send({ name: 'pikachu' }).expect(409);

    // baixar nível e remover não tira a conquista
    await request(app)
      .patch(`/api/v1/pokemons/${pokemon.id}/level`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ level: 1 })
      .expect(204);
    await request(app)
      .delete(`/api/v1/pokemons/${pokemon.id}`)
      .set('Authorization', `Bearer ${admin}`)
      .expect(204);
    const after = await get();
    expect(
      after.every(
        (a: { unlocked: boolean; progress: number; target: number }) =>
          a.unlocked && a.progress === a.target,
      ),
    ).toBe(true);
    expect(after[0].unlockedAt).toBe(firstDate);
    expect(await prisma.trainerAchievement.count({ where: { trainerId: ash.id } })).toBe(3);

    // excluir o treinador apaga as conquistas (cascade)
    await request(app)
      .delete(`/api/v1/trainers/${ash.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204);
    expect(await prisma.trainerAchievement.count({ where: { trainerId: ash.id } })).toBe(0);
  });

  it('se salvar a conquista falhar, a mudança de nível é desfeita', async () => {
    const misty = await createTrainer('Misty');
    const wild = await prisma.pokemon.create({
      data: { name: 'staryu', type: 'WATER', hp: 30, trainerId: misty.id },
    });
    await prisma.$executeRawUnsafe(
      "ALTER TABLE trainer_achievements ADD CONSTRAINT reject_level CHECK (code <> 'LEVEL_10') NOT VALID",
    );

    await expect(new PrismaPokemonRepository().updateLevel(wild.id, 10)).rejects.toThrow();

    expect((await prisma.pokemon.findUnique({ where: { id: wild.id } }))?.level).toBe(1);
    await prisma.$executeRawUnsafe('ALTER TABLE trainer_achievements DROP CONSTRAINT reject_level');
  });
});
