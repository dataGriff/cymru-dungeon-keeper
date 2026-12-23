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
  const status = el('span', { className: 'hud-item hud-status' });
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
    const said = block === 'breath' ? 'A breath first' : block === 'soon' ? 'They are coming' : `Call them now +${callPay(s)}g`;
    if (said === callText.textContent) return;
    callText.textContent = said;
    call.title = block === 'breath' ? `The hall is left in peace for ${yearOf(s.year).grace} seconds after a wave.` : `Call the next wave now for ${callPay(s)} gold. The sooner, the more. (Y)`;
    call.setAttribute('aria-label', block ? said : `Call the next wave now for ${callPay(s)} gold, key Y`);
  };
  const tally = el('span', { className: 'hud-item hud-tally' });
  const preview = el('span', { className: 'hud-preview' });
  preview.setAttribute('role', 'img');
  const root = el('div', { className: 'hud' }, [goldCell.box, heartCell.box, awenCell.box, waveCell.box, creaturesCell.box, tally, clock, status, el('div', { className: 'hud-next' }, [preview, call])]);
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'Hall status');
  status.setAttribute('aria-label', 'Next wave or mortals');
  // A quiet live region a screen reader hears every few seconds, not every frame.
  const live = el('div', { className: 'sr-only' });
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  root.append(live);
  let lastLive = -Infinity;
  let lastHall: GameState | null = null;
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
    return el('span', { className: 'hud-comer', title: `${n} × ${BESTIARY[kind].name}, after ${HERO_AFTER[kind].text}` }, [c, el('span', { className: 'hud-comer-n', text: `×${n}` }), sign]);
  };
  const byKind = (heroes: readonly HeroKind[]): { kind: HeroKind; n: number }[] => [...new Set(heroes)].map((kind) => ({ kind, n: heroes.filter((k) => k === kind).length }));
  const inWords = (heroes: readonly HeroKind[]): string => byKind(heroes).map(({ kind, n }) => `${n} ${BESTIARY[kind].name}, after ${HERO_AFTER[kind].text}`).join('; ');
  const renderPreview = (s: GameState): void => {
    // The next wave, and whatever a prisoner has told of the ones after it.
    const waves = waveToCome(s) ? [nextWave(s), ...s.schedule.waves.slice(s.wave + 1, s.known).map((w) => w.heroes)] : [];
    const spec = waves.length > 0 ? s.schedule.waves[s.wave] : undefined;
    const notes = [...(spec?.both ? ['two Gates'] : []), ...(spec?.hardy ? [`+${Math.round((spec.hardy - 1) * 100)}% vigour`] : [])];
    const key = waves.map((w) => w.join(',')).join('|') + notes.join();
    if (key === previewKey) return;
    previewKey = key;
    preview.replaceChildren(
      ...waves.flatMap((heroes, i) => [
        ...(i > 0 ? [el('span', { className: 'hud-later', text: `Wave ${s.wave + 1 + i}` })] : []),
        ...byKind(heroes).map(({ kind, n }) => comer(kind, n)),
        ...(i === 0 ? notes.map((text) => el('span', { className: 'hud-later', text })) : []),
      ]),
    );
    const said = waves.map((heroes, i) => `${i === 0 ? 'Next wave' : `Wave ${s.wave + 1 + i}`}: ${inWords(heroes)}${i === 0 && notes.length > 0 ? `; ${notes.join(', ')}` : ''}`).join('. ');
    preview.setAttribute('aria-label', said || 'Next wave');
  };
  return {
    root,
    update(s, paused, speed) {
      renderPreview(s);
      showCall(s);
      awenCell.box.classList.toggle('hidden', wordsOf(s.level).length === 0);
      awen.textContent = `Awen ${Math.floor(s.awen)}`;
      (awenBar.firstElementChild as HTMLElement).style.width = `${(100 * s.awen) / AWEN.cap}%`;
      const loose = looseGold(s);
      const cap = treasuryCapacity(s.grid);
      const banked = vaultGold(s);
      gold.textContent = `${s.gold}` + (cap > 0 ? ` · vault ${banked}/${cap}` : '') + (loose > 0 ? ` · ${loose} loose` : '');
      gold.setAttribute('aria-label', `Gold ${s.gold}`);
      heart.textContent = `Heart ${Math.ceil(s.heartHp)}/100`;
      heartCell.box.classList.toggle('hud-danger', s.heartHp < 35);
      (heartBar.firstElementChild as HTMLElement).style.width = `${Math.max(0, s.heartHp)}%`;
      wave.textContent = s.schedule.endless === undefined ? `Wave ${s.wave}/${finalWave(s)}` : `Wave ${s.wave}`;
      const kept = [...s.entities, ...s.hand].filter(isCreature).length;
      const beds = bedsOf(s);
      creatures.textContent = `${beds.used}/${beds.all}`;
      creaturesCell.box.classList.toggle('hud-danger', beds.freeDry < 0);
      creaturesCell.box.title = `${kept} ${kept === 1 ? 'creature' : 'creatures'} in ${beds.used} of ${beds.all} beds. ${wageBill(s)} gold at the next payday.`;
      creatures.setAttribute('aria-label', `Creatures ${kept}. Beds ${beds.used} of ${beds.all}`);
      tally.textContent = s.slain + s.fled + s.taken > 0 ? `Slain ${s.slain} · Fled ${s.fled}${s.taken > 0 ? ` · Taken ${s.taken}` : ''}` : '';
      clock.textContent = (paused ? 'Paused ' : speed === 1 ? '' : `${speed}× `) + (s.level.id.startsWith('sandbox') ? `· ${dayOfSeed(s.seed) ?? `seed ${s.seed}`}` : `· ${s.level.name}${s.year === 'common' ? '' : `, ${yearOf(s.year).name.toLowerCase()}`}`);
      const mortals = heroCount(s) + s.pendingHeroes.length;
      if (mortals > 0) {
        status.textContent = `Mortals in the hall: ${mortals}`;
        status.classList.add('hud-danger');
      } else if (s.level.win.kind === 'hunt' && !waveToCome(s)) {
        status.textContent = s.hunt ? 'The Hunt is here.' : `The Hunt returns in ${Math.max(0, Math.ceil(huntAt(s) - s.time))}s`;
        status.classList.remove('hud-danger');
      } else if (s.wave < finalWave(s)) {
        status.textContent = heldBack(s) ? 'The next wave waits' : `Next wave ${Math.max(0, Math.ceil(s.nextWaveAt - s.time))}s`;
        status.classList.remove('hud-danger');
      } else {
        status.textContent = 'The stair is quiet.';
        status.classList.remove('hud-danger');
      }
      if (s !== lastHall || s.time - lastLive >= 8) {
        lastHall = s;
        lastLive = s.time;
        live.textContent = `Gold ${s.gold}. ${heart.textContent}. ${wave.textContent}. ${status.textContent}.`;
      }
    },
  };
}
