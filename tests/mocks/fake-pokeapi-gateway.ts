import { ExternalPokemonDetails, IPokeApiGateway } from '@domain/gateways/IPokeApiGateway';

export const pikachu: ExternalPokemonDetails = {
  id: 25,
  name: 'pikachu',
  spriteUrl: 'https://example.com/25.png',
  baseExperience: 112,
  height: 4,
  weight: 60,
  types: ['ELECTRIC'],
  stats: { hp: 35, attack: 55, defense: 40, speed: 90 },
};

// Stub: só conhece o Pikachu.
export class FakePokeApiGateway implements IPokeApiGateway {
  async findByName(name: string): Promise<ExternalPokemonDetails | null> {
    return name.trim().toLowerCase() === 'pikachu' ? pikachu : null;
  }
}
