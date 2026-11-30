import { z } from 'zod';
import { ROLES } from '@domain/entities/Role';
import { trainerFields } from './trainerSchemas';

export const passwordField = z
  .string({ required_error: 'A senha é obrigatória' })
  .min(8, 'A senha deve ter no mínimo 8 caracteres')
  // o bcrypt ignora o que passa de 72 bytes
  .max(72, 'A senha deve ter no máximo 72 caracteres')
  .regex(/[A-Za-z]/, 'A senha deve conter ao menos uma letra')
  .regex(/\d/, 'A senha deve conter ao menos um número');

// Sem .strict() de propósito: se mandarem "role", o Zod só descarta.
export const registerSchema = z.object({
  ...trainerFields,
  password: passwordField,
});

export const loginSchema = z.object({
  email: trainerFields.email,
  password: z.string({ required_error: 'A senha é obrigatória' }).min(1).max(72),
});

export const refreshTokenSchema = z
  .object({
    refreshToken: z.string({ required_error: 'O refreshToken é obrigatório' }).min(1).max(200),
  })
  .strict('O payload contém campos não permitidos');

export const updateRoleSchema = z
  .object({
    role: z.enum(ROLES, {
      errorMap: () => ({ message: `Papel inválido. Use: ${ROLES.join(', ')}` }),
    }),
  })
  .strict('O payload contém campos não permitidos');

export const captureIdParamsSchema = z.object({
  captureId: z.string().trim().min(1).max(100),
});
