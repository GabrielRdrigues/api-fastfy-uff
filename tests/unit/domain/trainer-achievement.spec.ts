import {
  achievementDefinitions,
  getAchievementProgress,
} from '@domain/entities/TrainerAchievement';

describe('Conquistas (regras de progresso)', () => {
  it('LEVEL_10 usa o maior nível do time', () => {
    expect(getAchievementProgress('LEVEL_10', [{ level: 3 }, { level: 12 }, { level: 7 }])).toBe(
      12,
    );
  });

  it('LEVEL_10 com time vazio é zero', () => {
    expect(getAchievementProgress('LEVEL_10', [])).toBe(0);
  });

  it('as outras conquistas contam o tamanho do time', () => {
    expect(getAchievementProgress('FULL_TEAM', [{ level: 1 }, { level: 1 }])).toBe(2);
    expect(getAchievementProgress('FIRST_CAPTURE', [])).toBe(0);
  });

  it('tem as três conquistas com meta definida', () => {
    expect(achievementDefinitions.map((item) => [item.code, item.target])).toEqual([
      ['FIRST_CAPTURE', 1],
      ['FULL_TEAM', 6],
      ['LEVEL_10', 10],
    ]);
  });
});
