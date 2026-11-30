import { randomUUID } from 'node:crypto';
import {
  CreatePokemonDTO,
  PaginatedPokemons,
  PokemonListFilters,
  UpdatePokemonDTO,
} from '@application/dtos/pokemon';
import { Pokemon } from '@domain/entities/Pokemon';
import { IPokemonRepository } from '@domain/repositories/IPokemonRepository';

export class InMemoryPokemonRepository implements IPokemonRepository {
  public items: Pokemon[] = [];

  async findAll(filters: PokemonListFilters): Promise<PaginatedPokemons> {
    const filtered = this.items.filter(
      (item) =>
        item.level >= filters.minLevel &&
        item.level <= filters.maxLevel &&
        (!filters.type || item.types.includes(filters.type.toUpperCase())),
    );
    const start = (filters.page - 1) * filters.limit;
    return {
      data: filtered.slice(start, start + filters.limit),
      meta: { page: filters.page, limit: filters.limit, total: filtered.length },
    };
  }

  async findById(id: string): Promise<Pokemon | undefined> {
    return this.items.find((item) => item.id === id);
  }

  async create(data: CreatePokemonDTO): Promise<Pokemon> {
    const type = (data.type ?? data.types?.[0] ?? 'UNKNOWN').toUpperCase();
    const pokemon: Pokemon = {
      id: data.id ?? randomUUID(),
      pokeApiId: data.pokeApiId ?? null,
      name: data.name,
      type,
      types: data.types ?? [type],
      hp: data.hp ?? 1,
      attack: data.attack ?? 0,
      defense: data.defense ?? 0,
      speed: data.speed ?? 0,
      baseExperience: data.baseExperience ?? 0,
      height: data.height ?? 0,
      weight: data.weight ?? 0,
      level: data.level ?? 1,
      experience: 0,
      lastTrainedAt: null,
      imageUrl: data.imageUrl ?? null,
      trainerId: data.trainerId ?? null,
      createdAt: new Date(),
    };
    this.items.push(pokemon);
    return pokemon;
  }

  async update(id: string, data: UpdatePokemonDTO): Promise<Pokemon | undefined> {
    const pokemon = await this.findById(id);
    if (!pokemon) return undefined;
    Object.assign(pokemon, {
      name: data.name ?? pokemon.name,
      type: data.type ?? pokemon.type,
      hp: data.hp ?? pokemon.hp,
      level: data.level ?? pokemon.level,
      // undefined mantém o treinador; null solta
      trainerId: data.trainerId === undefined ? pokemon.trainerId : data.trainerId,
    });
    return pokemon;
  }

  async delete(id: string): Promise<Pokemon | undefined> {
    const pokemon = await this.findById(id);
    this.items = this.items.filter((item) => item.id !== id);
    return pokemon;
  }

  async saveTraining(
    id: string,
    data: Pick<Pokemon, 'level' | 'experience' | 'lastTrainedAt'>,
  ): Promise<Pokemon> {
    const pokemon = this.items.find((item) => item.id === id) as Pokemon;
    Object.assign(pokemon, data);
    return pokemon;
  }

  async updateLevel(id: string, newLevel: number): Promise<void> {
    await this.update(id, { level: newLevel });
  }

  async searchByName(term: string): Promise<Pokemon[]> {
    return this.items.filter((item) => item.name.includes(term.toLowerCase()));
  }

  async count(): Promise<number> {
    return this.items.length;
  }

  async countByTrainerId(trainerId: string): Promise<number> {
    return this.items.filter((item) => item.trainerId === trainerId).length;
  }

  async findTeamByTrainerId(trainerId: string): Promise<Pokemon[]> {
    return this.items.filter((item) => item.trainerId === trainerId);
  }
}
