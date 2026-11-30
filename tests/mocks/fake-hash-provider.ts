import { HashProvider } from '@domain/providers/HashProvider';

// bcrypt é lento de propósito; nos testes unitários basta um "hash" previsível.
export class FakeHashProvider implements HashProvider {
  async generateHash(payload: string): Promise<string> {
    return `hashed_${payload}`;
  }

  async compareHash(payload: string, hashed: string): Promise<boolean> {
    return `hashed_${payload}` === hashed;
  }
}
