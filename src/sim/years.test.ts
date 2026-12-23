/** M12: three sorts of year. They change the waves, the gold and the peace between, and say so. */
import { describe, expect, it } from 'vitest';
import { CAMPAIGN, THE_CAIRN, THE_FAIR_COURT } from '../data/levels';
import { YEARS, type YearKey, wavesIn, yearOf, yearText } from '../data/years';
import { type GameState, createGame, heroCount } from './game';
import { tick } from './index';
import { fromJSON, toJSON } from './save';

/** The Cairn in that sort of year, some seconds in. */
const gameAt = (year: YearKey, seconds: number): GameState => {
  const s = createGame(3, undefined, THE_CAIRN, [], year);
  for (let i = 0; i < seconds * 30; i++) tick(s, 1 / 30);
  return s;
};

describe('the sort of year', () => {
  it('a common year is the level as it is written, and is what a hall gets unless told', () => {
    for (const level of CAMPAIGN) {
      const s = createGame(1, undefined, level);
      expect([s.year, s.gold, s.schedule]).toEqual(['common', level.startGold, level.schedule]);
    }
  });

  it('does what the menu says, on every level', () => {
    for (const level of CAMPAIGN) {
      for (const { key } of YEARS) {
        const s = createGame(1, undefined, level, [], key);
        const text = yearText(level, key);
        expect(text).toContain(`Start with ${s.gold} gold.`);
        expect(s.purse).toBe(s.gold);
        expect(text).toContain(`${yearOf(key).grace} seconds of peace`);
        s.schedule.waves.forEach((w, i) => {
          const was = level.schedule.waves[i]!;
          const where = `${level.id} ${key} wave ${i + 1}`;
          expect(w.at).toBeCloseTo(was.at * (key === 'bad' ? 0.8 : 1));
          expect(w.heroes.length - was.heroes.length, where).toBe(i === 0 || key === 'common' ? 0 : key === 'bad' ? 2 : -1);
          if (key === 'quiet' && i > 0) {
            const gone = was.heroes.includes('harper') ? 'harper' : 'knight';
            expect(w.heroes.filter((h) => h === gone).length, where).toBe(was.heroes.filter((h) => h === gone).length - 1);
          }
        });
      }
    }
    expect(yearText(THE_CAIRN, 'bad')).toContain('another Mortal Knight and another Harper');
    expect(yearText(THE_FAIR_COURT, 'bad')).toContain("another Saint's Reliquary bearer and another Harper");
  });

  it('leaves the level itself, and what everybody can do, alone', () => {
    const before = JSON.stringify(CAMPAIGN);
    for (const { key } of YEARS) for (const l of CAMPAIGN) wavesIn(l, key);
    expect(JSON.stringify(CAMPAIGN)).toBe(before);
    const stats = YEARS.map(({ key }) => {
      const s = gameAt(key, 0);
      while (heroCount(s) === 0) tick(s, 1 / 30);
      const knight = s.entities.find((e) => e.kind === 'knight')!;
      return [knight.maxHp, knight.hp, s.heartHp];
    });
    expect(stats[0]).toEqual(stats[1]);
    expect(stats[2]).toEqual(stats[1]);
  });

  it('the peace after a wave is as long as it says', () => {
    for (const { key, grace } of YEARS) {
      const s = gameAt(key, 0);
      while (s.wave === 0) tick(s, 1 / 30);
      while (s.waveActive) {
        s.entities = s.entities.filter((e) => e.kind === 'coblyn');
        tick(s, 1 / 30);
      }
      expect(s.graceUntil - s.time).toBeCloseTo(grace, 0);
    }
  });

  it('is kept in a save, and an old save is of a common year', () => {
    const s = createGame(2, undefined, THE_CAIRN, [], 'bad');
    const back = fromJSON(toJSON(s));
    expect([back.year, back.schedule, back.nextWaveAt]).toEqual(['bad', s.schedule, 32]);
    const old = JSON.parse(toJSON(createGame(2, undefined, THE_CAIRN))) as { state: { year?: string } };
    delete old.state.year;
    expect(fromJSON(JSON.stringify(old)).year).toBe('common');
  });
});
