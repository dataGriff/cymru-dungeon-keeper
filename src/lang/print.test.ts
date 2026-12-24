/** The manual and the card can be printed in a language that is not English. */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..', '..');

describe('the printed manual', () => {
  /** The script stops if a letter is missing, a page runs off the paper or the card will not go on one side. */
  it.each([
    ['en', ''],
    ['cy', '.cy'],
    ['long', '.long'],
  ])('is printed in %s, on whole folded sheets, with the card beside it', (lang, as) => {
    const out = mkdtempSync(join(tmpdir(), 'annwn-print-'));
    try {
      execFileSync(process.execPath, ['--experimental-strip-types', '--no-warnings', join(ROOT, 'scripts/build-manual.mjs'), '--lang', lang, '--out', out]);
      expect(readdirSync(out).sort()).toEqual([`manual${as}.pdf`, `reference-card${as}.pdf`]);
      const pages = (name: string): number => readFileSync(join(out, name), 'latin1').match(/\/Type \/Page /g)?.length ?? 0;
      expect(pages(`manual${as}.pdf`)).toBeGreaterThan(30);
      expect(pages(`manual${as}.pdf`) % 4).toBe(0);
      expect(pages(`reference-card${as}.pdf`)).toBe(1);
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });
});
