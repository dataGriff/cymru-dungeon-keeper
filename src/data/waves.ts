/**
 * Waves are data: when, through which Gate, and who. A level carries one of
 * these; the sim reads nothing else to decide what comes down the stair.
 */
import type { HeroKind } from './bestiary';
import { worded } from '../lang/say.ts';

export interface WaveSpec {
  /** Sim seconds at which the wave is announced. */
  at: number;
  /** Index into the level's Gates. */
  gate: number;
  heroes: HeroKind[];
  /** What their vigour is multiplied by. */
  hardy?: number;
  /** Half of them come through the next Gate along. */
  both?: true;
}

export interface WaveSchedule {
  /** For whoever is reading the file; the player is not shown it. */
  name: string;
  waves: WaveSpec[];
  /** The seed of waves that do not stop (see endless.ts). They follow any that are written out. */
  endless?: number;
}

/** The time between waves, in seconds. */
export const BREATH = {
  /** The least there is between the hall going quiet and the next wave. */
  grace: 20,
  /** How long a wave that is due will wait on the stair for the one before it. */
  patience: 45,
  /** Gold for each second a wave is called early. */
  call: 0.5,
} as const;

export const FIRST_WAVE_AT = 40;
export const WAVE_INTERVAL = 55;

/** The classic shape: wave n brings 1+n mortals; from wave 2 every second one is a Hedge-Priest. */
export function waveComposition(n: number): HeroKind[] {
  const out: HeroKind[] = [];
  for (let i = 0; i < 1 + n; i++) out.push(n >= 2 && i % 2 === 1 ? 'priest' : 'knight');
  return out;
}

export const waveTime = (n: number): number => FIRST_WAVE_AT + (n - 1) * WAVE_INTERVAL;

/**
 * The Cairn: three waves, each a little more than the last, and a crowd of
 * levies in all of them so that the steward sees one run. The lord and the
 * reliquary bearer wait for the later halls.
 */
export const CAIRN: WaveSchedule = {
  name: 'cairn',
  waves: [
    { at: waveTime(1), gate: 0, heroes: ['knight', 'levy', 'levy'] },
    { at: waveTime(2), gate: 0, heroes: ['knight', 'priest', 'levy'] },
    { at: waveTime(3), gate: 0, heroes: ['knight', 'knight', 'levy', 'levy', 'levy'] },
  ],
};

/**
 * The Siege: for larger maps with two Gates. The Cantref Lord comes on the
 * last two waves, with his levies, through whichever Gate you forgot.
 */
export const SIEGE: WaveSchedule = {
  name: 'siege',
  waves: [
    { at: 40, gate: 0, heroes: ['knight', 'knight', 'levy', 'levy'] },
    { at: 95, gate: 1, heroes: ['knight', 'priest', 'knight', 'levy', 'levy', 'levy'] },
    { at: 150, gate: 0, heroes: ['lord', 'levy', 'levy', 'levy', 'priest'] },
    { at: 205, gate: 1, heroes: ['lord', 'knight', 'priest', 'relic', 'levy', 'levy'] },
  ],
};

/** Every hero kind and the role it plays, for the manual and the wave designer. */
export const HERO_ROLES: Record<HeroKind, string> = worded('roles', {});

/** What each is after, in the wave preview: a sign beside the figure and the words for it. */
export const HERO_AFTER: Record<HeroKind, { sign: 'heart' | 'coin' | 'paw' | 'dig' | 'song'; text: string }> = {
  knight: worded('after.knight', { sign: 'heart' }),
  priest: worded('after.priest', { sign: 'heart' }),
  lord: worded('after.lord', { sign: 'paw' }),
  levy: worded('after.levy', { sign: 'heart' }),
  relic: worded('after.relic', { sign: 'heart' }),
  robber: worded('after.robber', { sign: 'coin' }),
  sapper: worded('after.sapper', { sign: 'dig' }),
  harper: worded('after.harper', { sign: 'song' }),
  amaethon: worded('after.amaethon', { sign: 'paw' }),
  gwydion: worded('after.gwydion', { sign: 'heart' }),
  hafgan: worded('after.hafgan', { sign: 'heart' }),
};
