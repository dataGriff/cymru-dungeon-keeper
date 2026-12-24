/** What is said when a hall is kept, or is not. A level's own words are held with the level. */
import { say, worded } from '../lang/say.ts';

export interface Ending {
  title: string;
  text: string;
}

/** For a hall with no words of its own: the sandbox, and halls out of the editor. */
export const PLAIN: { won: Ending; lost: Ending } = { won: worded('endings.plain.won', {}), lost: worded('endings.plain.lost', {}) };

/** For a hall that could only end one way. */
export const SPENT: Ending = worded('endings.spent', {});

const BLAMES = ['nobody', 'unpaid', 'unfed', 'homeless', 'robbed', 'prayed', 'few', 'hoarded', 'slain', 'broken'] as const;
export type BlameKey = (typeof BLAMES)[number];

/** What went wrong, and one thing to try. Told how many, or how much. */
export const BLAME = Object.fromEntries(
  BLAMES.map((k) => [k, { why: (n: number) => say(`blame.${k}.why`, { n }), get try() { return say(`blame.${k}.try`); } }]),
) as Record<BlameKey, { why: (n: number) => string; readonly try: string }>;

/** What Arawn remarks on. Each is well or badly done, and he says so either way. */
const NOTICES = ['heart', 'hounds', 'gold', 'court', 'king'] as const;
export type NoticeKey = (typeof NOTICES)[number];
export const NOTICED = Object.fromEntries(
  NOTICES.map((k) => [k, { get well() { return say(`noticed.${k}.well`); }, ill: (n: number) => say(`noticed.${k}.ill`, { n }) }]),
) as Record<NoticeKey, { readonly well: string; ill: (n: number) => string }>;

/** His verdict, by how many of those were well done; the last that applies. */
export type VerdictKey = 'still' | 'fair' | 'keeper';
export const VERDICTS: readonly { key: VerdictKey; from: number; text: string; rank: string }[] = [
  worded('verdicts.still', { key: 'still', from: 0 }),
  worded('verdicts.fair', { key: 'fair', from: 2 }),
  worded('verdicts.keeper', { key: 'keeper', from: 4 }),
];
