export const ROLES = ['USER', 'GYM_LEADER', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

// Quem pode trocar papel de outro treinador.
export const PRIVILEGED_ROLES: Role[] = ['GYM_LEADER', 'ADMIN'];
