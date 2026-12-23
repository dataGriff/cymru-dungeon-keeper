/**
 * Waves are data: when, through which Gate, and who. A level carries one of
 * these; the sim reads nothing else to decide what comes down the stair.
 */
import type { HeroKind } from './bestiary';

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
  name: 'The Cairn',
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
  name: 'The Siege',
  waves: [
    { at: 40, gate: 0, heroes: ['knight', 'knight', 'levy', 'levy'] },
    { at: 95, gate: 1, heroes: ['knight', 'priest', 'knight', 'levy', 'levy', 'levy'] },
    { at: 150, gate: 0, heroes: ['lord', 'levy', 'levy', 'levy', 'priest'] },
    { at: 205, gate: 1, heroes: ['lord', 'knight', 'priest', 'relic', 'levy', 'levy'] },
  ],
};

/** Every hero kind and the role it plays, for the manual and the wave designer. */
export const HERO_ROLES: Record<HeroKind, string> = {
  knight: 'The line: walks to the Heart and strikes it.',
  priest: 'The medic: heals knights, fears the Afanc.',
  lord: 'The duelist: hunts your strongest creature.',
  levy: 'The crowd: many and weak; breaks when the first dies.',
  relic: 'The hush: nothing near him will fight. Kill him first.',
  robber: 'The thief: goes for the Treasury and runs with what he takes.',
  sapper: 'The miner: straight through the rock, breaking doors and engines.',
  harper: 'The song: steadies the others, and sends tired creatures to sleep.',
  amaethon: 'The reiver: carries off one of your creatures, if he finds it alone.',
  gwydion: 'The enchanter: hides among images of himself. Look for footprints.',
  hafgan: 'The king: one blow fells him, and a second makes him whole.',
};

/** What each is after, in the wave preview: a sign beside the figure and the words for it. */
export const HERO_AFTER: Record<HeroKind, { sign: 'heart' | 'coin' | 'paw' | 'dig' | 'song'; text: string }> = {
  knight: { sign: 'heart', text: 'the Heart' },
  priest: { sign: 'heart', text: 'the Heart' },
  lord: { sign: 'paw', text: 'your strongest creature' },
  levy: { sign: 'heart', text: 'the Heart' },
  relic: { sign: 'heart', text: 'the Heart' },
  robber: { sign: 'coin', text: 'the Treasury' },
  sapper: { sign: 'dig', text: 'your doors and engines, then the Heart' },
  harper: { sign: 'song', text: 'your creatures\' sleep' },
  amaethon: { sign: 'paw', text: 'one of your creatures' },
  gwydion: { sign: 'heart', text: 'the Heart' },
  hafgan: { sign: 'heart', text: 'the Heart' },
};
