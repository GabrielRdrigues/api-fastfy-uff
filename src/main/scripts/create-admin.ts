import { PrismaTrainerRepository } from '@infrastructure/database/prisma/PrismaTrainerRepository';
import { prisma } from '@infrastructure/database/prisma/client';
import { BcryptHashProvider } from '@infrastructure/providers/bcrypt-hash-provider';
import { logger } from '@infrastructure/observability/logger';
import { passwordField } from '@infrastructure/http/schemas/authSchemas';

// Pela API só um ADMIN cria outro ADMIN, então o primeiro é criado por aqui.
// Se o e-mail já existir, só promove.
// Uso: npm run admin:create -- <email> <senha> [nome] [cidade]
async function main(): Promise<void> {
  const [email, password, name = 'Administrador', city = 'Indigo Plateau'] = process.argv.slice(2);
  if (!email) {
    throw new Error('Uso: npm run admin:create -- <email> <senha> [nome] [cidade]');
  }

  const repository = new PrismaTrainerRepository();
  const existing = await repository.findByEmail(email);
  if (existing) {
    await repository.updateRole(existing.id, 'ADMIN');
    logger.info(`${existing.email} agora é ADMIN.`);
    return;
  }

  const validPassword = passwordField.parse(password);
  const trainer = await repository.create({
    name,
    city,
    email: email.trim().toLowerCase(),
    password: await new BcryptHashProvider().generateHash(validPassword),
    role: 'ADMIN',
  });
  logger.info(`ADMIN criado: ${trainer.email} (${trainer.id})`);
}

main()
  .catch((error: unknown) => {
    console.error('Erro:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
