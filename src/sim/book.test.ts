/** M12: what is written down as a hall is kept, and what is said about it at the end. */
import { describe, expect, it } from 'vitest';
import { BLAME, NOTICED, PLAIN, VERDICTS } from '../data/endings';
import { CAMPAIGN, type Level, THE_CAIRN, THE_HUNT_RETURNS, THE_SEAM } from '../data/levels';
import { blameFor, homecomingOf, inWords, readHomecoming, reportOn, verdictOn } from './book';
import { callPay, callWave } from './calling';
import { type GameState, createGame, depositGold, heroFlees, offendEmissary, paintRoom, slay, spawn, strikeHeart } from './game';
import { Tile, setTile } from './grid';
import { tick } from './index';
import { fromJSON, toJSON } from './save';

const DT = 1 / 30;
const run = (s: GameState, seconds: number, until: () => boolean = () => false): void => {
  for (let i = 0; i < Math.round(seconds / DT) && s.status === 'playing' && !until(); i++) tick(s, DT);
};
const hall = (level = THE_CAIRN): GameState => createGame(4, undefined, level);

describe('the book', () => {
  it('has everybody the hall has lost, by name, and how', () => {
    const s = hall();
    const at = { x: 2, y: 9 };
    for (const [x, y] of [[1, 10], [2, 10], [3, 10]] as const) setTile(s.grid, x, y, Tile.Lair);
    const [slain, hungry, unpaid] = [spawn(s, 'cwn', at), spawn(s, 'cwn', at), spawn(s, 'gwyllgi', at)];
    slay(s, slain);
    hungry.hunger = 1e6;
    run(s, 1);
    s.gold = s.purse = 0;
    s.nextWaveAt = Infinity;
    Object.assign(unpaid, { unpaid: 1, hunger: -1e6 }); // nobody else has a reason to go
    run(s, 100, () => !s.entities.includes(unpaid));
    expect(s.book.gone.map((g) => [g.name, g.how])).toEqual([[slain.name, 'slain'], [hungry.name, 'unfed'], [unpaid.name, 'unpaid']]);
    slay(s, s.entities.find((e) => e.kind === 'coblyn')!);
    expect([s.book.coblynau, s.book.gone.length, s.book.most]).toEqual([1, 3, 2]);
  });

  it('one carried up the stair is gone, and one who climbs out of the Cauldron is not', () => {
    const s = hall();
    const plough = spawn(s, 'amaethon', { x: 5, y: 9 });
    const who = spawn(s, 'cwn', { x: 2, y: 9 });
    s.entities = s.entities.filter((e) => e !== who);
    plough.captive = who;
    heroFlees(s, plough);
    expect(s.book.gone).toMatchObject([{ name: who.name, how: 'taken' }]);
    const t = hall(CAMPAIGN[3]);
    const hound = spawn(t, 'cwn', { x: 2, y: 5 });
    slay(t, hound);
    expect(t.book.gone).toHaveLength(1);
    for (const [x, y] of [[1, 6], [2, 6], [1, 7], [2, 7]] as const) setTile(t.grid, x, y, Tile.Cauldron);
    t.brews = [{ who: hound, left: 0.01, lit: true }];
    tick(t, DT);
    expect([t.entities.includes(hound), t.book.gone]).toEqual([true, []]);
  });

  it('counts gold once, however often it is picked up, and what goes up the stair', () => {
    const s = hall();
    paintRoom(s, 2, 9, Tile.Treasury);
    depositGold(s, 40);
    paintRoom(s, 2, 9, Tile.Treasury); // sold: it is on the floor again
    expect(s.book.earned).toBe(0);
    s.drops = [];
    paintRoom(s, 2, 9, Tile.Treasury);
    depositGold(s, 40);
    const pay = callPay(s);
    expect(callWave(s)).toBeNull();
    expect(s.book.earned).toBe(40 + pay);
    const thief = spawn(s, 'robber', { x: 5, y: 9 });
    thief.carrying = 25;
    heroFlees(s, thief);
    expect(s.book.stolen).toBe(25);
  });

  it('is kept in a save, and an old save starts a new one', () => {
    const s = hall();
    slay(s, spawn(s, 'cwn', { x: 2, y: 9 }));
    expect(fromJSON(toJSON(s)).book).toEqual(s.book);
    const old = JSON.parse(toJSON(s)) as { state: { book?: unknown } };
    delete old.state.book;
    expect(fromJSON(JSON.stringify(old)).book.gone).toEqual([]);
  });
});

describe('the end', () => {
  it('every campaign hall has its own words, and a hall without any gets the plain ones', () => {
    const words = CAMPAIGN.flatMap((l) => [l.ending!.won, l.ending!.lost]).flatMap((e) => [e.title, e.text]);
    expect(new Set(words).size).toBe(words.length);
    const plain: Level = { ...THE_CAIRN };
    delete plain.ending;
    const s = hall(plain);
    expect(reportOn(s)).toBeNull();
    s.status = 'won';
    expect(reportOn(s)).toMatchObject({ ...PLAIN.won, blame: null, verdict: null });
  });

  it('reports the hall', () => {
    const s = hall(THE_SEAM);
    const hound = spawn(s, 'cwn', { x: 2, y: 7 });
    slay(s, hound);
    Object.assign(s, { status: 'won', time: 185, slain: 7, fled: 2, taken: 1 });
    Object.assign(s.book, { earned: 310, stolen: 45 });
    const r = reportOn(s)!;
    expect(r.title).toBe(THE_SEAM.ending!.won.title);
    expect(r.lines.map((l) => l.is)).toEqual(['3 min 05 s', '7', '2', '1', '310', '45', '1']);
    expect(r.gone).toEqual([`${hound.name} the Cŵn Annwn, slain`]);
    expect(inWords(42)).toBe('42 seconds');
  });

  it('says what went wrong from what happened', () => {
    const lose = (edit: (s: GameState) => void): string => {
      const s = hall();
      s.book.most = 8;
      s.gold = 20;
      edit(s);
      s.status = 'lost';
      const key = blameFor(s).key;
      const { blame } = reportOn(s)!;
      expect(blame!.try).toBe(BLAME[key].try);
      expect(blame!.why).not.toMatch(/undefined|NaN|\{/);
      return key;
    };
    const gone = (s: GameState, how: 'slain' | 'unpaid' | 'unfed' | 'homeless', n: number): void => {
      for (let i = 0; i < n; i++) s.book.gone.push({ id: i, name: 'Nedw', kind: 'cwn', how });
    };
    expect(lose((s) => (s.book.most = 0))).toBe('nobody');
    expect(lose((s) => gone(s, 'unpaid', 2))).toBe('unpaid');
    expect(lose((s) => gone(s, 'unfed', 2))).toBe('unfed');
    expect(lose((s) => gone(s, 'homeless', 3))).toBe('homeless');
    expect(lose((s) => (s.book.stolen = 80))).toBe('robbed');
    expect(lose((s) => (s.gold = 180))).toBe('hoarded');
    expect(lose((s) => (s.book.most = 3))).toBe('few');
    expect(lose((s) => gone(s, 'slain', 5))).toBe('slain');
    expect(lose(() => undefined)).toBe('broken');
    expect(
      lose((s) => {
        strikeHeart(s, spawn(s, 'relic', { x: 4, y: 8 }), 30);
        strikeHeart(s, spawn(s, 'knight', { x: 4, y: 8 }), 10);
      }),
    ).toBe('prayed');
  });

  it('a hall nobody was drawn to loses, and is told so', () => {
    const s = hall();
    run(s, 300);
    expect([s.status, blameFor(s).key]).toEqual(['lost', 'nobody']);
  });

  it('what there is to tell of his coming home is who came down, who fell, and what he sees', () => {
    const s = createGame(1, undefined, THE_HUNT_RETURNS, [
      { kind: 'cwn', name: 'Mellt', xp: 80 },
      { kind: 'gwyllgi', name: 'Cadno', xp: 160 },
    ]);
    expect(homecomingOf(s)).toBeNull();
    slay(s, Object.assign(spawn(s, 'cwn', { x: 2, y: 7 }), { name: 'Taran' }));
    spawn(s, 'cwn', { x: 2, y: 7 }).name = 'Newydd'; // only just come
    s.book.stolen = 30;
    s.heartHp = 40;
    s.status = 'won';
    const h = homecomingOf(s)!;
    expect(h).toEqual({
      verdict: verdictOn(s)!.key,
      marked: true,
      stolen: 30,
      came: [{ kind: 'gwyllgi', name: 'Cadno' }, { kind: 'cwn', name: 'Mellt' }],
      fell: [{ kind: 'cwn', name: 'Taran' }],
    });
    expect(readHomecoming(JSON.parse(JSON.stringify(h)))).toEqual(h);
    s.status = 'lost';
    expect(homecomingOf(s)).toBeNull();
  });

  it('a homecoming that has been written by something else is read for what can be used of it', () => {
    for (const raw of [null, 3, 'x', [], {}, { verdict: 'king' }]) expect(readHomecoming(raw)).toBeNull();
    expect(readHomecoming({ verdict: 'fair', stolen: 'much', came: [null, { kind: 'dragon', name: 'Y Ddraig' }, { kind: 'cwn', name: '' }, { kind: 'cwn', name: 'Mellt' }], fell: 7 })).toEqual({
      verdict: 'fair', marked: false, stolen: 0, came: [{ kind: 'cwn', name: 'Mellt' }], fell: [],
    });
  });

  it("Arawn's verdict is only for when he comes home, and depends on how the hall was kept", () => {
    const home = (edit: (s: GameState) => void): GameState => {
      const s = hall(THE_HUNT_RETURNS);
      s.book.king = true;
      edit(s);
      s.status = 'won';
      return s;
    };
    const best = reportOn(home(() => undefined))!.verdict!;
    expect(best.rank).toBe(VERDICTS.at(-1)!.rank);
    expect(best.noticed).toEqual((['heart', 'hounds', 'gold', 'court', 'king'] as const).map((k) => NOTICED[k].well));
    const worst = reportOn(
      home((s) => {
        s.heartHp = 5;
        s.book.stolen = 60;
        s.book.king = false;
        for (let i = 0; i < 9; i++) slay(s, spawn(s, 'cwn', { x: 2, y: 7 }));
        offendEmissary(s, spawn(s, 'teg', { x: 2, y: 7 }), 'struck');
      }),
    )!.verdict!;
    expect(worst.rank).toBe(VERDICTS[0]!.rank);
    expect(worst.noticed).toContain('He asks where 60 gold has gone, and is told.');
    expect(worst.noticed.join(' ')).toContain('9 of them do not answer');
    const lost = home(() => undefined);
    lost.status = 'lost';
    expect(reportOn(lost)!.verdict).toBeNull();
    const cairn = hall();
    cairn.status = 'won';
    expect(reportOn(cairn)!.verdict).toBeNull();
  });
});
