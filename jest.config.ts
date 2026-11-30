import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  // Só transpila (rápido). A checagem de tipos fica no npm run typecheck.
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: 'tsconfig.jest.json' }],
  },
  roots: ['<rootDir>/tests'],
  // .spec.ts = unitário, .test.ts = integração
  testMatch: ['**/*.spec.ts', '**/*.test.ts'],
  clearMocks: true,
  setupFiles: ['<rootDir>/tests/setup-env.ts'],

  // Mesmos aliases do tsconfig.json
  moduleNameMapper: {
    '^@domain/(.*)$': '<rootDir>/src/domain/$1',
    '^@application/(.*)$': '<rootDir>/src/application/$1',
    '^@infrastructure/(.*)$': '<rootDir>/src/infrastructure/$1',
    '^@main/(.*)$': '<rootDir>/src/main/$1',
    '^@tests/(.*)$': '<rootDir>/tests/$1',
  },

  collectCoverageFrom: [
    'src/domain/**/*.ts',
    'src/application/use-cases/**/*.ts',
    '!src/**/*.d.ts',
    '!src/**/index.ts',
    // só interfaces, não tem código pra cobrir
    '!src/domain/repositories/**',
    '!src/domain/gateways/**',
    '!src/domain/providers/**',
    // validação antiga da etapa 1, não é mais usada pelas rotas
    '!src/application/use-cases/trainerValidation.ts',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'text-summary', 'lcov', 'html'],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
};

export default config;
