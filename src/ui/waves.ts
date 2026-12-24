/** The editor's waves: ones that do not stop, or a list of the steward's own. */
import { onLang, say } from '../lang/say';
import { BESTIARY, type HeroKind } from '../data/bestiary';
import { endlessSchedule } from '../data/endless';
import { FIRST_WAVE_AT, HERO_ROLES, WAVE_INTERVAL, type WaveSchedule, type WaveSpec } from '../data/waves';
import { el } from './dom';

export interface WavesEditor {
  root: HTMLElement;
  schedule(): WaveSchedule;
  load(schedule: WaveSchedule): void;
}

const FIRST: WaveSpec[] = [
  { at: FIRST_WAVE_AT, gate: 0, heroes: ['knight', 'levy', 'levy'] },
  { at: FIRST_WAVE_AT + WAVE_INTERVAL, gate: 0, heroes: ['knight', 'priest', 'levy', 'levy'] },
  { at: FIRST_WAVE_AT + WAVE_INTERVAL * 2, gate: 0, heroes: ['lord', 'knight', 'priest', 'levy', 'levy'] },
];
const MOST_GATES = 4;
const HERO_ORDER = Object.keys(HERO_ROLES) as HeroKind[];

export function createWavesEditor(): WavesEditor {
  let waves: WaveSpec[] = structuredClone(FIRST);
  let seed = 1 + Math.floor(Math.random() * 99999);
  const kind = el('select', { label: () => say('editor.waves') }, [el('option', { text: () => say('editor.endless') }), el('option', { text: () => say('editor.own') })]);
  const seedInput = el('input');
  seedInput.type = 'number';
  seedInput.min = '0';
  const seedRow = el('label', { text: () => say('editor.seed') }, [seedInput]);
  const rows = el('ol', { className: 'wave-rows' });
  const add = el('button', { className: 'btn btn--small', text: () => say('editor.add') });
  const own = el('div', {}, [rows, add]);

  const number = (label: string, value: number, min: number, set: (n: number) => void): HTMLInputElement => {
    const i = el('input');
    i.type = 'number';
    i.min = String(min);
    i.value = String(value);
    i.setAttribute('aria-label', label);
    i.addEventListener('change', () => set(Math.max(min, Math.round(Number(i.value)) || min)));
    return i;
  };
  const show = (): void => {
    const endless = kind.selectedIndex === 0;
    seedRow.classList.toggle('hidden', !endless);
    own.classList.toggle('hidden', endless);
    seedInput.value = String(seed);
    rows.replaceChildren(
      ...waves.map((w, i) => {
        const n = i + 1;
        const gate = el('select', {}, Array.from({ length: MOST_GATES }, (_, g) => el('option', { text: say('editor.gateN', { n: g + 1 }) })));
        gate.selectedIndex = Math.min(w.gate, MOST_GATES - 1);
        gate.setAttribute('aria-label', say('editor.gateLabel', { n }));
        gate.addEventListener('change', () => {
          w.gate = gate.selectedIndex;
        });
        const who = [...new Set(w.heroes)].map((k) => {
          const b = el('button', { className: 'btn btn--small', text: say('editor.count', { n: w.heroes.filter((h) => h === k).length, who: BESTIARY[k].name }), title: say('editor.fewerTip') });
          b.setAttribute('aria-label', say('editor.fewer', { n, who: BESTIARY[k].name, of: w.heroes.filter((h) => h === k).length }));
          b.addEventListener('click', () => {
            w.heroes.splice(w.heroes.indexOf(k), 1);
            show();
          });
          return b;
        });
        const more = el('select', {}, [el('option', { text: say('editor.addWho') }), ...HERO_ORDER.map((k) => el('option', { text: BESTIARY[k].name }))]);
        more.setAttribute('aria-label', say('editor.addLabel', { n }));
        more.addEventListener('change', () => {
          const k: HeroKind | undefined = HERO_ORDER[more.selectedIndex - 1];
          if (k) w.heroes.push(k);
          show();
        });
        const drop = el('button', { className: 'btn btn--ghost btn--small', text: say('editor.remove') });
        drop.setAttribute('aria-label', say('editor.removeLabel', { n }));
        drop.addEventListener('click', () => {
          waves.splice(i, 1);
          show();
        });
        return el('li', { className: 'wave-row' }, [
          el('label', {}, [say('editor.at'), number(say('editor.secondsLabel', { n }), w.at, 1, (v) => { w.at = v; }), say('editor.seconds')]),
          gate,
          ...who,
          more,
          drop,
        ]);
      }),
    );
  };
  kind.addEventListener('change', show);
  seedInput.addEventListener('change', () => {
    seed = Math.max(0, Math.trunc(Number(seedInput.value)) || 0);
    show();
  });
  add.addEventListener('click', () => {
    waves.push({ at: (waves.at(-1)?.at ?? FIRST_WAVE_AT - WAVE_INTERVAL) + WAVE_INTERVAL, gate: 0, heroes: ['knight'] });
    show();
  });
  show();
  onLang(show);
  return {
    root: el('fieldset', { className: 'editor-waves' }, [el('legend', { text: () => say('editor.waves') }), el('div', { className: 'editor-row' }, [kind, seedRow]), own]),
    schedule: () => (kind.selectedIndex === 0 ? endlessSchedule(seed) : { name: 'own', waves: structuredClone(waves) }),
    load(schedule) {
      kind.selectedIndex = schedule.endless === undefined ? 1 : 0;
      seed = schedule.endless ?? seed;
      waves = schedule.waves.length > 0 ? structuredClone(schedule.waves) : structuredClone(FIRST);
      show();
    },
  };
}
