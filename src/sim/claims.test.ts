/**
 * M11: the manual keeps its promises. Every sentence of the field notes is
 * listed here with the test that shows it is true, or marked as advice; so is
 * every promise made in passing on the pages themselves. Change a sentence
 * and this file asks for the claim to be looked at again.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BESTIARY, type BeastKind, HERO_DROP, PWCA } from '../data/bestiary';
import { DOORS } from '../data/doors';
import { ENGINES, type EngineKind } from '../data/engines';
import { CAMPAIGN, THE_CAIRN } from '../data/levels';
import { ROOM_PAGES } from '../data/room-pages';
import { MEANS } from '../data/steward';
import { collectLights } from '../render/lighting';
import { bayLoudness } from '../ui/bay';
import { TUNNEL_SPEED, setPath } from './ai';
import { hangDoors } from './doors';
import { type Entity, unseen } from './entities';
import { type GameState, createGame, damage, dropGold, looseGold, spawn } from './game';
import { Tile, isRock, setMarked, setTile, tileAt, tilesOf } from './grid';
import { tick } from './index';

const DT = 1 / 30;
/** The Cairn's chamber, a corridor to the Gate along y = 8, no waves and nobody about. */
function hall(): GameState {
  const s = createGame(90, undefined, { ...THE_CAIRN, without: [], schedule: { name: 'none', waves: [{ at: 1e6, gate: 0, heroes: ['knight'] }] } });
  s.entities = [];
  s.arrivalTimer = s.payTimer = 1e6;
  for (let y = 0; y < s.grid.h; y++) for (let x = 6; x < s.grid.w - 1; x++) setTile(s.grid, x, y, y === 8 ? Tile.Floor : Tile.Rock);
  return s;
}
const run = (s: GameState, seconds: number, until: () => boolean = () => false): void => {
  for (let i = 0; i < Math.round(seconds / DT) && !until(); i++) tick(s, DT);
};
const put = (s: GameState, kind: BeastKind, x: number, y = 8, more: Partial<Entity> = {}): Entity => Object.assign(spawn(s, kind, { x, y }), more);
/** Stands there, whatever happens, and can take it. */
const STUCK: Partial<Entity> = { dazed: 1e6 };
const STOUT: Partial<Entity> = { hp: 1e5, maxHp: 1e5 };
const engine = (s: GameState, kind: EngineKind, x: number, y = 8): void => {
  s.traps.push({ ...trapLike, id: s.nextId++, kind, x, y });
};
const trapLike = { built: true, spent: false, progress: 1, until: 0, fooled: [] };
const speed = (k: BeastKind): number => BESTIARY[k].stats.speed;
const waves = CAMPAIGN.flatMap((l) => l.schedule.waves.map((w, i) => ({ i, heroes: w.heroes })));
/** Who is standing when two of them have had it out in the open. */
const duel = (a: BeastKind, b: BeastKind): BeastKind | undefined => {
  const s = hall();
  const two = [put(s, a, 2, 7), put(s, b, 4, 7, { morale: 100 })];
  run(s, 60, () => two.some((e) => e.hp <= 0 || !s.entities.includes(e)));
  return two.find((e) => e.hp > 0 && s.entities.includes(e))?.kind;
};

// ---------- the proofs that are nowhere else ----------

function coblynFlees(): void {
  const s = hall();
  const [c, k] = [put(s, 'coblyn', 12), put(s, 'knight', 14, 8, STUCK)];
  run(s, 3);
  expect(c.x).toBeLessThan(11);
  expect(k.hp).toBe(k.maxHp);
}
function coblynBeds(): void {
  const s = hall();
  for (const x of [2, 3, 4]) setTile(s.grid, x, 9, Tile.Lair);
  const c = put(s, 'coblyn', 3, 8, { sleep: 100 });
  const did = new Set<string>();
  run(s, 20, () => (did.add(c.task), false));
  expect([did.has('toBed'), did.has('sleep')]).toEqual([false, false]);
}
function cwnRushes(): void {
  const s = hall();
  const dog = put(s, 'cwn', 8);
  const [near] = [put(s, 'levy', 12, 8, STUCK), put(s, 'knight', 14, 8, STUCK)];
  run(s, 0.1);
  expect([dog.task, dog.targetId]).toEqual(['chase', near!.id]);
}
function bayFades(): void {
  expect([8, 6, 4, 2].map(bayLoudness)).toEqual([...[8, 6, 4, 2].map(bayLoudness)].sort((a, b) => b - a));
  expect(bayLoudness(2)).toBeLessThan(bayLoudness(8) / 4);
}
function pwcaFrail(): void {
  const hall = (['cwn', 'pwca', 'gwyllgi', 'afanc'] as const).filter((k) => k !== 'pwca');
  for (const k of hall) {
    expect(speed('pwca')).toBeGreaterThan(speed(k));
    expect(BESTIARY.pwca.stats.hp).toBeLessThan(BESTIARY[k].stats.hp);
  }
}
function pwcaShuts(): void {
  const s = hall();
  const p = put(s, 'pwca', 10, 8, { hp: 500, maxHp: 500 });
  const k = put(s, 'knight', 11, 8, STOUT);
  run(s, 5, () => p.hp < 500);
  expect(unseen(s, p)).toBe(true);
  const after = p.hp;
  run(s, 0.1);
  expect(k.targetId === p.id && k.task === 'chase').toBe(false); // he has lost it
  run(s, PWCA.shut - 0.2);
  expect(p.hp).toBeGreaterThanOrEqual(after); // and nothing touched it
  run(s, 0.2);
  expect(unseen(s, p)).toBe(false);
  damage(s, p, 1);
  expect(unseen(s, p)).toBe(false); // not again so soon
  s.time += PWCA.again;
  damage(s, p, 1);
  expect(unseen(s, p)).toBe(true);
}
function pwcaSkims(): void {
  const s = hall();
  s.gold = s.purse = 50;
  put(s, 'pwca', 3);
  run(s, 60);
  expect(s.gold).toBeLessThan(50);
  expect(s.gold).toBeGreaterThan(35);
}
function afancSlow(): void {
  for (const k of ['cwn', 'pwca', 'gwyllgi', 'ceffyl', 'coblyn'] as const) expect(speed('afanc')).toBeLessThan(speed(k));
}
function locks(): void {
  const goes = (kind: BeastKind): boolean => {
    const s = hall();
    const d = { id: s.nextId++, kind: 'oak' as const, x: 9, y: 8, hp: 20, progress: 1, built: true, locked: true, across: true };
    s.doors.push(d);
    hangDoors(s);
    const e = put(s, kind, 7);
    expect(setPath(s, e, { x: 12, y: 8 }, 'floor')).toBe(kind === 'afanc');
    const k = put(s, 'levy', 11, 8, { ...STUCK, ...STOUT });
    run(s, 6);
    return k.hp < k.maxHp;
  };
  expect([goes('afanc'), goes('cwn'), goes('gwyllgi')]).toEqual([true, false, false]);
}
function ceffylSulks(): void {
  const temper = (together: boolean): number => {
    const s = hall();
    for (const x of [1, 2, 4, 5]) setTile(s.grid, x, 10, Tile.Pool);
    if (together) setTile(s.grid, 3, 10, Tile.Pool);
    const c = put(s, 'ceffyl', 1, 10, STUCK);
    put(s, 'afanc', 5, 10, STUCK);
    // Standing in it is enough; they need not be awake.
    c.dazed = 0;
    Object.assign(c, { task: 'sleep', timer: 1e6 });
    run(s, 4);
    return c.temper;
  };
  expect(temper(true)).toBeGreaterThan(0);
  expect(temper(false)).toBe(0);
}
function knightTunnels(): void {
  const s = hall();
  for (let x = 6; x < 22; x++) setTile(s.grid, x, 8, Tile.Rock);
  const k = put(s, 'knight', 20);
  setTile(s.grid, 20, 8, Tile.Floor);
  run(s, 60, () => k.x <= 16);
  // Four tiles of rock at a quarter of his pace, give or take a step.
  expect(4 / speed('knight') / s.time).toBeCloseTo(TUNNEL_SPEED, 1);
}
function priestWeak(): void {
  expect(duel('cwn', 'priest')).toBe('cwn');
}
function priestCompany(): void {
  const with_ = waves.filter((w) => w.heroes.includes('priest'));
  expect(with_.length).toBeGreaterThan(5);
  expect(with_.every((w) => w.i >= 1 && w.heroes.some((h) => h !== 'priest'))).toBe(true);
}
function priestHeals(): void {
  const s = hall();
  const k = put(s, 'knight', 12, 8, { ...STUCK, hp: 10 });
  put(s, 'priest', 14);
  run(s, 2);
  expect(k.hp).toBeGreaterThan(10);
  expect(k.hp).toBeLessThan(14);
}
function priestAfanc(): void {
  const s = hall();
  const a = put(s, 'afanc', 9, 8, STUCK);
  const p = put(s, 'priest', 14, 8, { morale: 100 });
  let near = Infinity;
  run(s, 15, () => ((near = Math.min(near, Math.abs(p.x - a.x))), false));
  expect(near).toBeGreaterThan(2);
}
function lordHeavy(): void {
  for (const k of ['knight', 'priest', 'levy'] as const) {
    expect(speed('lord')).toBeLessThan(speed(k));
    expect(BESTIARY.lord.stats.hp).toBeGreaterThan(BESTIARY[k].stats.hp);
  }
}
function lordAndCoblyn(): void {
  const s = hall();
  const c = put(s, 'coblyn', 11, 8, STUCK);
  const lord = put(s, 'lord', 12);
  run(s, 5);
  expect(c.hp).toBe(c.maxHp);
  expect(lord.x).toBeLessThan(11); // he has walked past it
}
function lordWaits(): void {
  const s = hall();
  const dog = put(s, 'cwn', 9, 8, { ...STOUT, ...STUCK, task: 'sleep', timer: 1e6 });
  const lord = put(s, 'lord', 14, 8, { ...STOUT, morale: 1e6 });
  run(s, 8);
  expect([dog.hp === dog.maxHp, Math.abs(lord.x - dog.x) <= 2.1]).toEqual([true, true]);
  dog.task = 'idle';
  dog.dazed = 0;
  run(s, 5);
  expect(dog.hp).toBeLessThan(dog.maxHp);
}
function purses(): void {
  expect([HERO_DROP.lord, HERO_DROP.levy, HERO_DROP.relic]).toEqual([60, 6, 20]);
  const s = hall();
  damage(s, put(s, 'lord', 12), 1e6);
  expect(looseGold(s)).toBe(60);
}
function levyMany(): void {
  for (const k of ['hp', 'attack'] as const) for (const o of ['knight', 'priest', 'lord'] as const) expect(BESTIARY.levy.stats[k]).toBeLessThan(BESTIARY[o].stats[k]);
  const with_ = waves.filter((w) => w.heroes.includes('levy'));
  expect(with_.length).toBeGreaterThan(5);
  const alone = with_.filter((w) => w.heroes.filter((h) => h === 'levy').length === 1);
  expect(alone.length / with_.length).toBeLessThan(0.25);
}
function relicEngine(): void {
  for (const kind of ['boulder', 'pit'] as const) {
    const s = hall();
    engine(s, kind, 8);
    const r = put(s, 'relic', 13);
    run(s, 12, () => r.hp < r.maxHp);
    expect(r.hp).toBeLessThan(r.maxHp);
  }
}
function robberHoard(): void {
  const s = hall(); // no vault
  engine(s, 'hoard', 12);
  const r = put(s, 'robber', 16);
  run(s, 4, () => r.held > 0 || s.traps[0]!.until > 0);
  expect(r.held > 0 || s.traps[0]!.until > 0).toBe(true);
}
function sapperTunnel(): void {
  const s = hall();
  for (let x = 6; x < 20; x++) setTile(s.grid, x, 8, Tile.Rock);
  const sapper = put(s, 'sapper', 21);
  run(s, 30, () => sapper.x <= 6);
  for (let x = 7; x < 20; x++) expect(isRock(tileAt(s.grid, x, 8))).toBe(false);
}
function amaethonNoBlow(): void {
  expect(BESTIARY.amaethon.stats.attack).toBe(0);
}
function boulderRolls(): void {
  const stops = (length: number): number => {
    const s = hall();
    for (let x = 8 + length + 1; x < 22; x++) setTile(s.grid, x, 8, Tile.Rock);
    engine(s, 'boulder', 8);
    put(s, 'knight', 11, 8, { ...STUCK, ...STOUT });
    let far = 0;
    run(s, 6, () => ((far = Math.max(far, ...s.boulders.map((b) => b.x))), false));
    expect(s.boulders).toHaveLength(0);
    return far - 8;
  };
  expect(stops(13)).toBeGreaterThan(7);
  expect(stops(13)).toBeLessThanOrEqual(8.2);
  expect(stops(4)).toBeLessThanOrEqual(5);
}
function hoardAbove(): void {
  for (const kind of ['priest', 'relic'] as const) {
    const s = hall();
    engine(s, 'hoard', 12);
    const e = put(s, kind, 15);
    run(s, 5);
    expect(e.x).toBeLessThan(11);
    expect(s.traps[0]!.until).toBe(0);
  }
}
function ironRound(): void {
  const s = hall();
  for (let x = 8; x <= 18; x++) setTile(s.grid, x, 10, Tile.Floor);
  for (const x of [8, 18]) setTile(s.grid, x, 9, Tile.Floor);
  const way = (): number[] => {
    const k = put(s, 'knight', 20);
    setPath(s, k, { x: 6, y: 8 }, 'hero');
    return k.path.map((p) => p.y);
  };
  expect(way().includes(10)).toBe(false);
  const d = { id: s.nextId++, kind: 'iron' as const, x: 13, y: 8, hp: DOORS.iron.stats.hp, progress: 1, built: true, locked: false, across: true };
  s.doors.push(d);
  hangDoors(s);
  expect(way().includes(10)).toBe(true);
}
function darkNoHarm(): void {
  const s = hall();
  const k = put(s, 'knight', 12, 8, STUCK);
  const before = k.morale;
  s.darks.push({ x: 12, y: 8, until: s.time + 8 });
  run(s, 3);
  expect(k.hp).toBe(k.maxHp);
  expect(k.morale).toBeLessThan(before);
}
function heartLight(): void {
  const s = hall();
  const [heart] = tilesOf(s.grid, Tile.Heart);
  const lit = (dark: boolean): number => collectLights(s.grid, [put(s, 'coblyn', heart!.x + 1, heart!.y)], dark ? [{ ...heart!, until: 1e6 }] : []).length;
  expect(lit(false) - lit(true)).toBeGreaterThan(0);
  expect(lit(true)).toBeGreaterThan(0);
  expect(collectLights(s.grid, [], [{ ...heart!, until: 1e6 }])[0]).toEqual(collectLights(s.grid, [])[0]);
}
function hasteFlee(): void {
  const ran = (haste: boolean): number => {
    const s = hall();
    if (haste) s.hasteUntil = 1e6;
    const c = put(s, 'coblyn', 16);
    const k = put(s, 'knight', 17, 8, STUCK);
    run(s, 0.4);
    return k.x - 1 - c.x;
  };
  expect(ran(true) / ran(false)).toBeGreaterThan(1.7);
}
function fallDigs(): void {
  const s = hall();
  setTile(s.grid, 8, 8, Tile.Rock); // as a Fall leaves it
  setMarked(s.grid, 8, 8, true);
  put(s, 'coblyn', 6);
  run(s, 10);
  expect(isRock(tileAt(s.grid, 8, 8))).toBe(false);
}
function cauldronLast(): void {
  const s = hall();
  for (const [x, y] of [[1, 9], [2, 9], [1, 10], [2, 10]] as const) setTile(s.grid, x, y, Tile.Cauldron);
  setTile(s.grid, 5, 6, Tile.Treasury);
  s.gold = s.purse = 50;
  const c = put(s, 'coblyn', 6);
  damage(s, put(s, 'cwn', 8), 1000);
  s.drops = [];
  dropGold(s, { x: 12, y: 8 }, 5);
  s.traps.push({ ...trapLike, id: s.nextId++, kind: 'pit', x: 15, y: 8, built: false, progress: 0 });
  const order: string[] = [];
  run(s, 40, () => {
    if (order.at(-1) !== c.task && ['build', 'gather', 'toFallen'].includes(c.task)) order.push(c.task);
    return s.brews.length > 0;
  });
  expect(order).toEqual(['build', 'gather', 'toFallen']);
}

// ---------- the list ----------

/** Advice needs no proof. Otherwise a test in another file, by name, or one of those above. */
type Proof = 'advice' | readonly [file: string, test: string] | (() => void);

/** Every sentence of every page's field notes. */
const NOTES: Record<string, readonly (readonly [claim: string, Proof])[]> = {
  coblyn: [
    ['Digs any rock you mark.', ['economy', 'marks and unmarks only rock']],
    ['Gold seams pay 25 a tile.', ['economy', 'digging a gold seam leaves a 25 gold pile; plain rock leaves nothing; both become floor']],
    ['Flees heroes rather than fight.', coblynFlees],
    ['Replaced from the portal only when fewer than three remain.', ['arrivals', 'starts with three Coblynau and replaces them only below three']],
    ['Will not use a Lair.', coblynBeds],
    ['Sleeps standing, in the rock.', coblynBeds],
  ],
  cwn: [
    ['Arrives once you have a Lair of 4 tiles and a Hatchery of 2.', ['arrivals', 'Cŵn Annwn needs Lair ≥ 4 and Hatchery ≥ 2, three to every two tiles of Hatchery']],
    ['Eats often.', ['hunger', 'appetite scales how fast hunger climbs']],
    ['A starving hound will leave for the hunt and not return.', ['hunger', 'a creature with no Hatchery leaves once past the threshold']],
    ['Rushes the nearest mortal on sight.', cwnRushes],
    ['Keep your Lair between the Gate and the Heart.', 'advice'],
  ],
  pwca: [
    ['Arrives once you have a Lair of 2 and a Treasury of 2.', ['arrivals', 'Pwca needs Lair ≥ 2 and Treasury ≥ 2, one to every two tiles of Treasury']],
    ['Fast and fragile.', pwcaFrail],
    ['Struck, it shuts its eyes, and no mortal can find it for two and a half seconds.', pwcaShuts],
    ['Then it must keep them open for eight.', pwcaShuts],
    ['Skims a coin from the Treasury now and then.', pwcaSkims],
    ['The manual recommends you do not count.', 'advice'],
  ],
  afanc: [
    ['Arrives once you have a Lair of 9 tiles, a Treasury of 4, and 300 gold on hand.', ['arrivals', 'Afanc needs Lair ≥ 9, Treasury ≥ 4 and 300 gold, only one ever']],
    ['Slow.', afancSlow],
    ['Position it near the Heart and let the mortals come to it.', 'advice'],
    ['Eats eight eggs at a sitting, which is a small Hatchery bare.', ['hatchery', 'is eaten bare by the Afanc in one sitting, if it is a small one']],
    ['Build two.', 'advice'],
  ],
  gwyllgi: [
    ['Arrives once you have a Lair of 6 and a Treasury of 3.', ['denizens', 'Gwyllgi wants a Lair of 6 and a Treasury of 3, two at most']],
    ['Holds the road: takes half damage standing in a corridor.', ['denizens', 'takes half damage in a corridor and full damage in the open']],
    ['Give it one.', 'advice'],
    ['Slow to anger.', ['denizens', 'is slow to anger: ignores a mortal more than four tiles off']],
    ['It will not leave its post for a mortal more than four tiles off.', ['denizens', 'is slow to anger: ignores a mortal more than four tiles off']],
  ],
  ceffyl: [
    ['Arrives once you have a Pool of 3 and a Lair of 4.', ['denizens', 'Ceffyl Dŵr wants a Pool of 3 and a Lair of 4, one only']],
    ['Charges, strikes, breaks off.', ['denizens', 'breaks off after landing a blow, then comes round again']],
    ['Long corridors suit it; so does a second Pool.', 'advice'],
    ['Dislikes the Afanc.', ceffylSulks],
    ['Two Pools, or one of them sulks.', ceffylSulks],
  ],
  teg: [
    ['Arrives when the vault holds 150 gold, and stays about a minute.', ['denizens', 'bows out when its minute is up']],
    ['Trades gold for healing or a ward on the Gate.', ['denizens', 'sells a ward that holds the Gate shut for thirty seconds']],
    ['The card in the manual has the terms.', 'advice'],
    ['Leaves offended if struck, or if anything is lifted from its sleeve.', ['denizens', 'leaves offended when struck, and when the Pwca robs it']],
    ['Keep the Pwca elsewhere.', 'advice'],
  ],
  knight: [
    ['Enters at the Gate each wave.', ['waves', 'heroes step through the Gate']],
    ['Walks to the Heart and strikes it.', ['waves', 'heroes reach the Heart through solid rock and strike it']],
    ['Tunnels through rock at a quarter speed.', knightTunnels],
    ['A long open corridor is a gift to him; a maze is not.', 'advice'],
    ['Drops gold on death, which your Coblynau will gather.', ['economy', 'dead heroes drop gold which a Coblyn carries to the Treasury']],
  ],
  priest: [
    ['Weak alone, dangerous in company.', priestWeak],
    ['He comes with the second wave, and never by himself.', priestCompany],
    ['Heals a nearby knight a little each second.', priestHeals],
    ['Kill the priest first.', 'advice'],
    ['Frightened by the Afanc; will not approach it.', priestAfanc],
  ],
  lord: [
    ['Goes for your strongest creature, not the nearest.', ['mortals', 'the Cantref Lord goes for the strongest creature, not the nearest']],
    ['Let the hounds soften him first.', 'advice'],
    ['Heavily armoured and slow.', lordHeavy],
    ['Pits and snares were made for him.', 'advice'],
    ["Drops a lord's purse: 60 gold.", purses],
    ['Worth the trouble.', 'advice'],
  ],
  levy: [
    ['Weak, cheap, and many.', levyMany],
    ['Few waves bring only one.', levyMany],
    ['Panics when the first levy falls; the rest run for the Gate.', ['mortals', 'the levy breaks when the first of them falls']],
    ['Kill one loudly.', 'advice'],
    ['Drops six gold and a billhook nobody wants.', purses],
  ],
  relic: [
    ['No creature within two and a half tiles of him will fight.', ['mortals', 'nothing within the relic hush will fight; outside it, they do']],
    ['An engine is not a creature.', relicEngine],
    ['If he reaches the Heart he prays there for fifteen seconds, which costs it fifteen, and goes home satisfied.', ['business', 'prays for fifteen seconds, which costs the Heart fifteen, and goes home, so the hall is never stuck with him']],
    ['Stop him with something that does not bite: a boulder, or a pit on his way.', relicEngine],
    ['He carries 20 gold.', purses],
  ],
  robber: [
    ['Goes for the Treasury and not the Heart.', ['business', 'goes to the vault, takes a sackful and leaves by the Gate, and never touches the Heart']],
    ['Takes up to 60 gold and runs for the Gate.', ['business', 'goes to the vault, takes a sackful and leaves by the Gate, and never touches the Heart']],
    ['He does not stop to fight.', ['business', 'does not stop to fight on the way']],
    ['Kill him and everything he took falls where he does.', ['business', 'gives it all back when he is killed']],
    ['With nothing in the vault he makes do with the Heart.', ['business', 'is content with loose gold if it fills the sack, and with nothing to steal goes for the Heart']],
    ['A false hoard fools him too.', robberHoard],
  ],
  sapper: [
    ['Walks through rock as fast as floor, straight for the Heart.', ['business', 'goes through rock at the speed he walks']],
    ['He leaves a tunnel, and the others will use it.', sapperTunnel],
    ['Goes out of his way to break any door or engine within three tiles.', ['business', 'takes an engine to pieces without setting it off, and it can be set again']],
    ['A broken engine must be set again.', ['business', 'takes an engine to pieces without setting it off, and it can be set again']],
    ['He is a poor fighter with his back turned.', 'advice'],
    ['Keep something by the Heart.', 'advice'],
  ],
  harper: [
    ['No mortal within four tiles of him loses his nerve, and one who has lost it finds it again.', ['business', 'holds the nerve of those near him, and brings back one who has lost it']],
    ['Your creatures within four tiles fall asleep if they are tired.', ['business', 'sends tired creatures to sleep and leaves rested ones alone; a blow wakes a sleeper for good']],
    ['One that has had its nap does not hear him; a blow wakes one that has not.', ['business', 'sends tired creatures to sleep and leaves rested ones alone; a blow wakes a sleeper for good']],
    ['Keeps to the back of the crowd.', ['business', 'keeps behind the others, and goes home when there are none']],
    ['Alone, he goes home.', ['business', 'keeps behind the others, and goes home when there are none']],
  ],
  amaethon: [
    ['He is here for one of your creatures, dogs first.', ['raiders', 'wants a dog if there is one, further off']],
    ['He puts it under his arm and runs for the Gate.', ['raiders', 'takes a creature that is alone and is gone through the Gate with it']],
    ['He will only take one that is alone, with none of its fellows within two tiles.', ['raiders', 'will not reach into a company']],
    ['Keep them together: a horn will do it.', 'advice'],
    ['He never strikes a blow.', amaethonNoBlow],
    ['Kill him before the Gate and he drops what he took, unhurt.', ['raiders', 'drops it unhurt when he is killed, also after a save']],
  ],
  gwydion: [
    ['Three of the four are not there.', ['raiders', 'makes three images of himself, and only he leaves footprints']],
    ['The real one is the one that leaves footprints.', ['raiders', 'makes three images of himself, and only he leaves footprints']],
    ['Strike the real one and the others go out.', ['raiders', 'puts the images out when he is struck, and does it again later']],
    ['In fifteen seconds he does it again.', ['raiders', 'puts the images out when he is struck, and does it again later']],
    ['A creature needs three blows to see through an image.', ['raiders', 'an image takes three blows, teaches nothing, harms nothing and springs nothing']],
    ['Images do no harm, and no engine is fooled by them.', ['raiders', 'an image takes three blows, teaches nothing, harms nothing and springs nothing']],
  ],
  hafgan: [
    ['When he falls, leave him alone for six seconds and he dies.', ['raiders', 'goes down at the first mortal blow, and dies if he is let alone']],
    ['Strike him again and he gets up whole.', ['raiders', 'gets up whole if anything strikes him while he is down']],
    ['Whoever fells him knows better.', ['raiders', 'is beaten by one creature on its own, which knows to stop']],
    ['The others do not, so get them away: lift them, or plant the horn somewhere else.', ['raiders', 'is beaten without the hand, by planting the horn away from where he fell']],
    ['A creature that has raised him once does not do it twice.', ['raiders', 'is raised by a second creature that does not know, once']],
    ['It is the slow way to learn.', 'advice'],
  ],
  pit: [
    ['Hurts and slows.', ['engines', 'a pit hurts and slows the first mortal to step in, and none of your own']],
    ['A slowed mortal takes 50% more from every blow.', ['engines', 'every blow is worth half as much again on a mortal who is held or slowed, and on nobody else']],
    ['A boulder knocks mortals into any pit further along its run, even a broken one.', ['engines', 'a boulder knocks everyone it hits into a pit further along that is %s']],
    ['Your own creatures know where it is.', ['engines', 'a pit hurts and slows the first mortal to step in, and none of your own']],
    ['Mortals do not.', ['engines', 'a pit hurts and slows the first mortal to step in, and none of your own']],
  ],
  boulder: [
    ['Needs a straight run of floor; it rolls up to 8 tiles.', boulderRolls],
    ['Hits everything mortal in its path once.', ['engines', 'a boulder rolls at the first mortal in line, hits each in its way once, and passes your own']],
    ['Your creatures step aside; the mortals do not.', ['engines', 'a boulder rolls at the first mortal in line, hits each in its way once, and passes your own']],
    ['Dig a pit five or six tiles down the run, and it will put them in it.', ['engines', 'a boulder knocks everyone it hits into a pit further along that is %s']],
  ],
  snare: [
    ['Holds one mortal fast.', ['engines', 'a snare holds one mortal, does him no harm, and sends the emissary away']],
    ['A held mortal takes 50% more from every blow.', ['engines', 'every blow is worth half as much again on a mortal who is held or slowed, and on nobody else']],
    ['It does no harm by itself.', ['engines', 'a snare holds one mortal, does him no harm, and sends the emissary away']],
    ['It wants company.', 'advice'],
    ['The emissary will not forgive one.', ['engines', 'a snare holds one mortal, does him no harm, and sends the emissary away']],
  ],
  bell: [
    ['Wakes every creature within 14 tiles and brings it running.', ['engines', 'wakes the hall and brings it running, the hungry and the angry too, and frightens whoever hears it']],
    ['It is rung for the dying.', 'advice'],
    ['Mortals within 7 tiles lose some of their nerve.', ['engines', 'wakes the hall and brings it running, the hungry and the angry too, and frightens whoever hears it']],
    ['Unlike the horn, nobody refuses it: the hungry and the angry come too.', ['engines', 'wakes the hall and brings it running, the hungry and the angry too, and frightens whoever hears it']],
  ],
  hoard: [
    ['Draws knights, lords and levies who pass within 6 tiles and holds them there with their hands full.', ['engines', 'draws knights, lords and levies out of their way and holds them there, once each']],
    ['Priests are above such things, and the bearer has his hands full already.', hoardAbove],
    ['Nobody falls for it twice.', ['engines', 'draws knights, lords and levies out of their way and holds them there, once each']],
    ['Put it at the end of a boulder’s run.', 'advice'],
  ],
  oak: [
    ['Goes in a gap one tile wide, with rock on both sides.', ['doors', 'goes only in a one-tile gap, on bare floor, and is paid for at once']],
    ['Mortals break it unless there is a shorter way.', ['doors', 'stand and break it, each blow for what he hits with, and then walk through']],
    ['It buys a few seconds, and they stand still for them.', ['doors', 'stand and break it, each blow for what he hits with, and then walk through']],
    ['Coblynau mend it for a little gold when no mortal is near.', ['doors', 'a Coblyn mends a battered door for a share of its price, from his own side if it is locked, when it is quiet']],
  ],
  iron: [
    ['Mortals go round by another corridor if there is one, so it chooses where they walk.', ironRound],
    ['With no other way and rock beside it, they will tunnel past, and the hole stays.', ['doors', 'weigh it against the rock beside it, at what rock costs today']],
    ['Lock a door with another click and the hall’s creatures stop at it too, all but the Afanc.', locks],
    ['One locked away from the Hatchery will not wait for ever.', ['doors', 'a creature locked away from its food fights on for a while, then leaves']],
  ],
  hand: [
    ['Holds three.', ['steward', 'holds three, refuses a fourth, and never a mortal']],
    ['The last one lifted is the first set down; right-click sets them all down together.', ['steward', 'sets down the last lifted first, or everyone at once']],
    ['Only onto floor or a room the hall can walk to, and never within two tiles of a mortal.', ['steward', 'only onto floor or a room the hall can reach, more than two tiles from a mortal']],
    ['A creature in the hand does not eat, heal or draw pay, and cannot be hit.', ['steward', 'a held creature does not hunger, heal, draw pay or get hurt, and the Portal does not replace it']],
    ['Set down, it is dazed for a second and will not be lifted again for four.', ['steward', 'leaves it dazed for a second, and not to be lifted again for four']],
  ],
  horn: [
    ['3 gold for every 5 seconds it stands.', ['steward', 'wants gold every few seconds, and stops when there is none']],
    ['Take it up when the stair is quiet.', 'advice'],
    ['A creature on its way to the horn will not stop to fight.', ['steward', 'calls a creature away from a fight']],
    ['That makes it a way out as well as a way in.', 'advice'],
    ['The Gwyllgi will stand in a corridor if there is one near.', ['steward', 'temperament: the Gwyllgi takes the corridor, the Pwca is late, the hungry and the angry do not come']],
    ['The Pwca comes when it is ready.', ['steward', 'temperament: the Gwyllgi takes the corridor, the Pwca is late, the hungry and the angry do not come']],
    ['The hungry eat first, and the angry do not come at all.', ['steward', 'temperament: the Gwyllgi takes the corridor, the Pwca is late, the hungry and the angry do not come']],
  ],
  mend: [
    ['Gives one creature back a third of its full vigour, in a fight or out of it.', ['steward', 'Mend finds the worst hurt nearby, in proportion, and never a mortal']],
    ['Speak it near a crowd and it finds the worst hurt.', ['steward', 'Mend finds the worst hurt nearby, in proportion, and never a mortal']],
  ],
  dark: [
    ['Shakes every mortal within 3 tiles at once, and goes on shaking any who stay in it for 8 seconds.', ['steward', 'Dark shakes the mortals in it at once and while it lasts, and no others']],
    ['It breaks nerve, not bones.', darkNoHarm],
    ['Use it when their friends have already begun to fall.', 'advice'],
    ['The Heart keeps its own light.', heartLight],
  ],
  haste: [
    ['Coblynau walk, dig and build at twice the pace for 12 seconds.', ['steward', 'Haste digs a tile in half the time, and wears off']],
    ['It needs no aiming.', 'advice'],
    ['They also run away twice as fast.', hasteFlee],
  ],
  fall: [
    ['Turns one tile of open floor back into rock.', ['steward', 'Fall makes floor rock again, and is refused on anything but empty floor']],
    ['Dig it out again whenever you like.', fallDigs],
    ['It will not fall on anything: not a creature, a mortal, a room, an engine, gold or the horn.', ['steward', 'Fall makes floor rock again, and is refused on anything but empty floor']],
    ['Mortals tunnel at a quarter pace, and weigh the digging against the walk.', ['path', 'heroes prefer a corridor to tunnelling when one exists']],
  ],
  cells: [
    ['Four cells together do everything in two thirds of the time.', ['cells', 'four cells together do it in two thirds of the time']],
    ['Lords and the bearers of relics will not be persuaded.', ['cells', 'a lord and a man of God will not be talked round']],
    ['The raiders with names cannot be held.', ['cells', 'a raider with a name cannot be held']],
    ['A persuaded mortal stays with this hall.', ['cells', 'persuade: he serves the hall, with a name, a bed, a wage and an appetite']],
    ['He will not follow you to the next.', ['cells', 'persuade: he serves the hall, with a name, a bed, a wage and an appetite']],
  ],
  cauldron: [
    ['A body is no use after 60 seconds.', ['cauldron', 'without a Cauldron, or too late, the dead stay dead']],
    ['The Coblynau see to the engines and the gold first.', cauldronLast],
    ['The returned keep the rank they died with and never earn another.', ['cauldron', 'a Coblyn carries a hound to it, and it comes back whole, at its old rank, for awen']],
    ['They do not bay, complain or draw pay, and they stay when you go.', ['cauldron', 'do not bay, learn, draw pay or follow']],
    ['Give them a Lair of their own.', 'advice'],
    ['It works once: nobody comes back twice.', ['cauldron', 'nobody comes back twice']],
  ],
};

/** Promises made in passing, in the body of a page. */
const IN_PASSING: Record<string, readonly (readonly [claim: string, Proof])[]> = {
  coblyn: [['they are the only creatures here who will carry gold without pocketing it', pwcaSkims]],
  cwn: [['Their cry grows quieter as they close', bayFades]],
  pwca: [['which it closes when it wishes not to be seen, and then it is simply not seen', pwcaShuts]],
  afanc: [['Locked doors in its path become suggestions', locks]],
  teg: [['its wards hold until exactly when it said they would', ['denizens', 'sells a ward that holds the Gate shut for thirty seconds']]],
  knight: [['he will walk through solid rock, slowly, if the steward is foolish enough to give him no other road', ['path', 'lets heroes route through rock when no corridor exists, but not floor-walkers']]],
  lord: [
    ['He does not waste himself on Coblynau', lordAndCoblyn],
    ["if the hall's best creature is sleeping he will wait politely until it wakes", lordWaits],
  ],
  levy: [['until the first of them dies, at which point the arithmetic reverses', ['mortals', 'the levy breaks when the first of them falls']]],
  boulder: [
    ['It does not stop for anyone', ['engines', 'a boulder rolls at the first mortal in line, hits each in its way once, and passes your own']],
    ['It also does not turn corners', ['engines', 'a boulder does not roll for a mortal around a corner']],
  ],
  pit: [['The lattice only fools people once. The hole goes on being a hole', ['engines', 'a sprung engine stays as a spent frame until a Coblyn sets it again, for the fee']]],
  snare: [['The snare holds for a count of six', ['engines', 'a snare holds one mortal, does him no harm, and sends the emissary away']]],
  cauldron: [['it takes awen, and it takes them one at a time', ['cauldron', 'it waits for awen, and takes them one at a time']]],
};

interface Page {
  flavour: string;
  notes: readonly string[];
}
const PAGES: Record<string, Page> = { ...BESTIARY, ...ENGINES, ...DOORS, ...MEANS, ...ROOM_PAGES };
const sentences = (note: string): string[] => (note.match(/[^.]+\.(?:\s|$)|.+$/g) ?? []).map((x) => x.trim());

describe('the list is whole', () => {
  it('has every page', () => {
    expect(Object.keys(NOTES).sort()).toEqual(Object.keys(PAGES).sort());
  });

  it.each(Object.keys(PAGES))('%s: every sentence of the notes is on it, as printed', (k) => {
    expect((NOTES[k] ?? []).map(([claim]) => claim)).toEqual((PAGES[k] as Page).notes.flatMap(sentences));
  });

  it.each(Object.entries(IN_PASSING).flatMap(([k, list]) => list.map(([claim]) => [k, claim])))('%s says "%s"', (k, claim) => {
    expect((PAGES[k as string] as Page).flavour).toContain(claim);
  });

  it('every test it names is there', () => {
    const read = new Map<string, string>();
    for (const [, proof] of [...Object.values(NOTES), ...Object.values(IN_PASSING)].flat()) {
      if (typeof proof === 'string' || typeof proof === 'function') continue;
      const [file, name] = proof;
      if (!read.has(file)) read.set(file, readFileSync(new URL(`./${file}.test.ts`, import.meta.url), 'utf8'));
      expect(read.get(file), `${file}: ${name}`).toContain(`('${name}'`);
    }
  });
});

describe('and true', () => {
  // One test for each proof, named after everything it proves.
  const proofs = new Map<() => void, string[]>();
  for (const [k, list] of [...Object.entries(NOTES), ...Object.entries(IN_PASSING)])
    for (const [claim, proof] of list) if (typeof proof === 'function') proofs.set(proof, [...(proofs.get(proof) ?? []), `${(PAGES[k] as Page & { name: string }).name}: ${claim}`]);
  for (const [proof, claims] of proofs) it(claims.join(' / '), proof);
});
