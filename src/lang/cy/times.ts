import type { Part } from '../words.ts';

/** Pa mor anodd yw neuadd, a beth yn union y mae hynny’n ei wneud iddi. */
const start = 'Dechreuwch â {gold} aur. {grace} eiliad o heddwch ar ôl ton.';
export const years: Part<'years'> = {
  quiet: {
    name: 'Blwyddyn dawel',
    'name:within': 'blwyddyn dawel',
    harpers: `${start} Mae pob ton ond y gyntaf un Telynor yn brin, neu un Marchog os nad oes Telynor ynddi.`,
    knights: `${start} Mae pob ton ond y gyntaf un Marchog yn brin.`,
  },
  common: {
    name: 'Blwyddyn gyffredin',
    'name:within': 'blwyddyn gyffredin',
    does: `${start} Y tonnau fel yr ysgrifennwyd nhw.`,
  },
  bad: {
    name: 'Blwyddyn ddrwg',
    'name:within': 'blwyddyn ddrwg',
    one: `${start} Mae’r tonnau’n dod bumed ran yn gynt, ac ym mhob un ond y gyntaf mae un yn rhagor: {one}.`,
    two: `${start} Mae’r tonnau’n dod bumed ran yn gynt, ac ym mhob un ond y gyntaf mae dau yn rhagor: {one} a hefyd {two}.`,
  },
};

export const date: Part<'date'> = '{d} {month} {y}';
export const months: Part<'months'> = { 1: 'Ionawr', 2: 'Chwefror', 3: 'Mawrth', 4: 'Ebrill', 5: 'Mai', 6: 'Mehefin', 7: 'Gorffennaf', 8: 'Awst', 9: 'Medi', 10: 'Hydref', 11: 'Tachwedd', 12: 'Rhagfyr' };
