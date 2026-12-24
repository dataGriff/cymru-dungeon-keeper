import type { Part } from '../words.ts';

/** Each is said after "Gradd:", so none of them has to agree with anybody. "Blooded" is the hardest of them. ? */
export const ranks: Part<'ranks'> = {
  newcome: { name: 'Newydd-ddyfodiad' },
  blooded: { name: 'Wedi Gwaedu' },
  proven: { name: 'Profedig' },
  veteran: { name: 'Feteran' },
  oldHand: { name: 'Hen Law' },
};

export const traits: Part<'traits'> = {
  cwn: 'Mae’n rhedeg bumed ran yn gynt na’r cnud.',
  pwca: 'Mae’n gadael llonydd i’ch aur. Peidiwch â gofyn beth a newidiodd.',
  gwyllgi: 'Mewn coridor, chwarter ergyd a deimla yn lle hanner.',
  ceffyl: 'Mae’n dod yn ôl am yr ergyd nesaf mewn hanner yr amser.',
  afanc: 'Mae’r meidrolion wedi clywed amdano wrth ei enw, ac yn colli hanner cymaint eto o blwc.',
};
