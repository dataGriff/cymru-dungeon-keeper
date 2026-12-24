import { lang, line, onLang, say } from '../lang/say';
import { BESTIARY, type HeroKind } from '../data/bestiary';
import { dayOfSeed } from '../data/endless';
import { AWEN } from '../data/steward';
import { HERO_AFTER } from '../data/waves';
import { yearOf } from '../data/years';
import { crispSize } from '../render/scale';
import { drawBeast } from '../render/sprites';
import { wordsOf } from '../sim/awen';
import { callBlock, callPay, waveToCome } from '../sim/calling';
import { isCreature } from '../sim/entities';
import { heldBack } from '../sim/lesson';
import { bedsOf, wageBill } from '../sim/arrivals';
import { type GameState, finalWave, heroCount, huntAt, looseGold, nextWave, treasuryCapacity, vaultGold } from '../sim/game';
import { el } from './dom';
import { type IconName, iconCanvas } from './icons';

export interface Hud {
  root: HTMLElement;
  update(s: GameState, paused: boolean, speed: number): void;
}

export function createHud(onCall: () => void): Hud {
  /** A readout: a pixel icon and its text. */
  const cell = (icon: IconName, cls = ''): { box: HTMLElement; text: HTMLElement } => {
    const text = el('span', { className: 'hud-text' });
    const box = el('span', { className: `hud-item hud-cell ${cls}` }, [iconCanvas(icon, 2), text]);
    return { box, text };
  };
  const goldCell = cell('coin');
  const gold = goldCell.text;
  const heartCell = cell('heart', 'hud-heart');
  const heart = heartCell.text;
  const heartBar = el('span', { className: 'hud-bar' }, [el('span', { className: 'hud-bar-fill' })]);
  heartCell.box.append(heartBar);
  const awenCell = cell('awen', 'hud-awen');
  const awen = awenCell.text;
  const awenBar = el('span', { className: 'hud-bar' }, [el('span', { className: 'hud-bar-fill' })]);
  awenCell.box.append(awenBar);
  const waveCell = cell('wave');
  const wave = waveCell.text;
  const creaturesCell = cell('paw');
  const creatures = creaturesCell.text;
  const clock = el('span', { className: 'hud-item hud-clock' });
  const status = el('span', { className: 'hud-item hud-status', label: () => say('hud.statusLabel') });
  // Call the next wave down early, for gold.
  const callText = el('span');
  const call = el('button', { className: 'btn btn--ghost btn--small hud-call' }, [callText]);
  call.type = 'button';
  call.setAttribute('aria-keyshortcuts', 'Y');
  call.addEventListener('click', onCall);
  const showCall = (s: GameState): void => {
    const block = callBlock(s);
    call.classList.toggle('hidden', block === 'none' || block === 'busy');
    call.disabled = block !== null;
    const said = block === 'breath' || block === 'soon' ? say(`hud.${block}`) : say('hud.call', { gold: callPay(s) });
    if (said === callText.textContent) return;
    callText.textContent = said;
    call.title = block === 'breath' ? say('hud.breathTip', { n: yearOf(s.year).grace }) : say('hud.callTip', { gold: callPay(s) });
    call.setAttribute('aria-label', block ? said : say('hud.callLabel', { gold: callPay(s) }));
  };
  const tally = el('span', { className: 'hud-item hud-tally' });
  const preview = el('span', { className: 'hud-preview' });
  preview.setAttribute('role', 'img');
  const root = el('div', { className: 'hud', label: () => say('hud.label') }, [goldCell.box, heartCell.box, awenCell.box, waveCell.box, creaturesCell.box, tally, clock, status, el('div', { className: 'hud-next' }, [preview, call])]);
  root.setAttribute('role', 'group');
  // A quiet live region a screen reader hears every few seconds, not every frame.
  const live = el('div', { className: 'sr-only' });
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  root.append(live);
  let lastLive = -Infinity;
  let lastHall: GameState | null = null;
  onLang(() => {
    lastHall = null; // say it all again
  });
  let previewKey = '';
  const comer = (kind: HeroKind, n: number): HTMLElement => {
    const c = el('canvas', { className: 'hud-icon' });
    c.width = 32;
    c.height = 32;
    c.style.width = c.style.height = `${crispSize(32, 2, 32, window.devicePixelRatio || 1)}px`;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      drawBeast(ctx, kind, 16, 32, 2, { facing: -1 });
    }
    const sign = iconCanvas(HERO_AFTER[kind].sign, 2);
    return el('span', { className: 'hud-comer', title: say('hud.comer', { n, who: BESTIARY[kind].name, after: HERO_AFTER[kind].text }) }, [c, el('span', { className: 'hud-comer-n', text: `×${n}` }), sign]);
  };
  const byKind = (heroes: readonly HeroKind[]): { kind: HeroKind; n: number }[] => [...new Set(heroes)].map((kind) => ({ kind, n: heroes.filter((k) => k === kind).length }));
  const inWords = (heroes: readonly HeroKind[]): string => byKind(heroes).map(({ kind, n }) => say('hud.comers', { n, who: BESTIARY[kind].name, after: HERO_AFTER[kind].text })).join('; ');
  const renderPreview = (s: GameState): void => {
    // The next wave, and whatever a prisoner has told of the ones after it.
    const waves = waveToCome(s) ? [nextWave(s), ...s.schedule.waves.slice(s.wave + 1, s.known).map((w) => w.heroes)] : [];
    const spec = waves.length > 0 ? s.schedule.waves[s.wave] : undefined;
    const notes = [...(spec?.both ? [say('hud.bothGates')] : []), ...(spec?.hardy ? [say('hud.hardy', { n: Math.round((spec.hardy - 1) * 100) })] : [])];
    const key = waves.map((w) => w.join(',')).join('|') + notes.join() + lang();
    if (key === previewKey) return;
    previewKey = key;
    preview.replaceChildren(
      ...waves.flatMap((heroes, i) => [
        ...(i > 0 ? [el('span', { className: 'hud-later', text: say('hud.wave', { n: s.wave + 1 + i }) })] : []),
        ...byKind(heroes).map(({ kind, n }) => comer(kind, n)),
        ...(i === 0 ? notes.map((text) => el('span', { className: 'hud-later', text })) : []),
      ]),
    );
    const said = waves.map((heroes, i) => (i === 0 ? say('hud.nextIs', { who: [inWords(heroes), notes.join(', ')].filter(Boolean).join('; ') }) : say('hud.waveIs', { n: s.wave + 1 + i, who: inWords(heroes) }))).join('. ');
    preview.setAttribute('aria-label', said || say('hud.next'));
  };
  return {
    root,
    update(s, paused, speed) {
      renderPreview(s);
      showCall(s);
      awenCell.box.classList.toggle('hidden', wordsOf(s.level).length === 0);
      awen.textContent = say('hud.awen', { n: Math.floor(s.awen) });
      (awenBar.firstElementChild as HTMLElement).style.width = `${(100 * s.awen) / AWEN.cap}%`;
      const loose = looseGold(s);
      const cap = treasuryCapacity(s.grid);
      const banked = vaultGold(s);
      gold.textContent = [String(s.gold), cap > 0 ? say('hud.vault', { banked, cap }) : '', loose > 0 ? say('hud.loose', { n: loose }) : ''].filter(Boolean).join(' · ');
      gold.setAttribute('aria-label', say('hud.gold', { n: s.gold }));
      heart.textContent = say('hud.heart', { n: Math.ceil(s.heartHp) });
      heartCell.box.classList.toggle('hud-danger', s.heartHp < 35);
      (heartBar.firstElementChild as HTMLElement).style.width = `${Math.max(0, s.heartHp)}%`;
      wave.textContent = s.schedule.endless === undefined ? say('hud.waveOf', { n: s.wave, of: finalWave(s) }) : say('hud.wave', { n: s.wave });
      const kept = [...s.entities, ...s.hand].filter(isCreature).length;
      const beds = bedsOf(s);
      creatures.textContent = `${beds.used}/${beds.all}`;
      creaturesCell.box.classList.toggle('hud-danger', beds.freeDry < 0);
      creaturesCell.box.title = say('hud.beds', { kept, used: beds.used, all: beds.all, bill: wageBill(s) });
      creatures.setAttribute('aria-label', say('hud.creatures', { kept, used: beds.used, all: beds.all }));
      tally.textContent = s.slain + s.fled + s.taken > 0 ? [say('hud.slain', { n: s.slain }), say('hud.fled', { n: s.fled }), ...(s.taken > 0 ? [say('hud.taken', { n: s.taken })] : [])].join(' · ') : '';
      clock.textContent = (paused ? `${say('hud.paused')} ` : speed === 1 ? '' : `${speed}× `) + `· ${s.level.id.startsWith('sandbox') ? dayOfSeed(s.seed) ?? say('hud.seed', { n: String(s.seed) }) : s.year === 'common' ? s.level.name : say('hud.place', { hall: s.level.name, year: line(`years.${s.year}.name`) })}`;
      const mortals = heroCount(s) + s.pendingHeroes.length;
      if (mortals > 0) {
        status.textContent = say('hud.mortals', { n: mortals });
        status.classList.add('hud-danger');
      } else if (s.level.win.kind === 'hunt' && !waveToCome(s)) {
        status.textContent = s.hunt ? say('hud.hunt') : say('hud.huntIn', { n: Math.max(0, Math.ceil(huntAt(s) - s.time)) });
        status.classList.remove('hud-danger');
      } else if (s.wave < finalWave(s)) {
        status.textContent = heldBack(s) ? say('hud.waits') : say('hud.nextIn', { n: Math.max(0, Math.ceil(s.nextWaveAt - s.time)) });
        status.classList.remove('hud-danger');
      } else {
        status.textContent = say('hud.quiet');
        status.classList.remove('hud-danger');
      }
      if (s !== lastHall || s.time - lastLive >= 8) {
        lastHall = s;
        lastLive = s.time;
        live.textContent = `${say('hud.gold', { n: s.gold })}. ${heart.textContent}. ${wave.textContent}. ${status.textContent}.`;
      }
    },
  };
}
