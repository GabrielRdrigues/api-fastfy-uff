import { compare, hash } from 'bcryptjs';
import { HashProvider } from '@domain/providers/HashProvider';

export class BcryptHashProvider implements HashProvider {
  constructor(private readonly saltRounds = 10) {}

  async generateHash(payload: string): Promise<string> {
    return hash(payload, this.saltRounds);
  }

  async compareHash(payload: string, hashed: string): Promise<boolean> {
    return compare(payload, hashed);
  }
}
