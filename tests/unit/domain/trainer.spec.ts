import { Trainer } from '@domain/entities/Trainer';

describe('Trainer (entidade)', () => {
  it('usa papel USER e gera id e datas quando não são informados', () => {
    const trainer = new Trainer({ name: 'Professor Oak', email: 'oak@pallet.com', city: 'Pallet' });

    expect(trainer.role).toBe('USER');
    expect(trainer.id).toEqual(expect.any(String));
    expect(trainer.createdAt).toBeInstanceOf(Date);
    expect(trainer.updatedAt).toBeInstanceOf(Date);
    expect(trainer.password).toBeNull();
  });

  it('atualiza a senha e renova o updatedAt', () => {
    const pastDate = new Date('2025-01-01T10:00:00Z');
    const trainer = new Trainer({
      name: 'Blue',
      email: 'blue@viridian.com',
      city: 'Viridian',
      password: 'old_hash',
      updatedAt: pastDate,
    });

    trainer.updatePassword('new_hash');

    expect(trainer.password).toBe('new_hash');
    expect(trainer.updatedAt.getTime()).toBeGreaterThan(pastDate.getTime());
  });
});
