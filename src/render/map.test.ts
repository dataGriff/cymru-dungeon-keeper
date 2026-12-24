import { describe, expect, it } from 'vitest';
import { CAMPAIGN } from '../data/levels';
import { HALLS, placeOf, secondsTo, wayTo, whereabouts } from './map';

describe('the way down', () => {
  it('has a place for every hall, each below the last and none over another', () => {
    expect(HALLS).toHaveLength(CAMPAIGN.length);
    const boxes = HALLS.map((_, i) => placeOf(i));
    boxes.forEach((a, i) => {
      expect(a.left).toBeGreaterThanOrEqual(0);
      expect(a.left + a.width).toBeLessThanOrEqual(100);
      expect(a.top + a.height).toBeLessThanOrEqual(100);
      for (const b of boxes.slice(i + 1)) {
        expect(b.top).toBeGreaterThan(a.top);
        expect(a.left + a.width <= b.left || b.left + b.width <= a.left || a.top + a.height <= b.top).toBe(true);
      }
    });
  });

  it('walks from each hall to the next without leaving the way or going back up it', () => {
    HALLS.forEach((_, i) => {
      const way = wayTo(i);
      expect(whereabouts(i, 0)).toEqual(way[0]);
      expect(whereabouts(i, secondsTo(i) + 1)).toEqual(way.at(-1));
      if (i > 0) expect(way[0]).toEqual(wayTo(i - 1).at(-1));
      let last = whereabouts(i, 0);
      for (let t = 0; t <= secondsTo(i); t += 0.05) {
        const [x, y] = whereabouts(i, t);
        expect(y).toBeGreaterThanOrEqual(last[1]);
        expect(Math.hypot(x - last[0], y - last[1])).toBeLessThan(3);
        last = [x, y];
      }
    });
  });

  it('takes no longer over it than anybody will wait', () => {
    HALLS.forEach((_, i) => expect(secondsTo(i)).toBeLessThan(4));
  });
});
