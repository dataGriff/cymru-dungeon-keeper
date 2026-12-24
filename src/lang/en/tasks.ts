/** Things a hall can be asked for besides being kept. `{n:Word}` is a number in words, with a capital. */
export const tasks = {
  heart: { by: 'n', '=100': 'The Heart is never struck.', other: 'The Heart keeps {n} of its 100.' },
  losses: { by: 'n', '=0': 'No creature of the hall is lost.', other: 'No more than {n} of the hall’s creatures are lost.' },
  hoard: 'There are {n} gold in hand at the end.',
  taken: { by: 'n', one: 'One mortal is taken alive.', other: '{n:Word} mortals are taken alive.' },
  called: { by: 'n', one: 'One wave is called early.', other: '{n:Word} waves are called early.' },
  company: { by: 'n', one: 'One sort of creature is in the hall at once.', other: '{n:Word} sorts of creature are in the hall at once.' },
  vault: 'Nobody gets a hand into the Treasury.',
  hounds: 'A Cantref Lord is brought down by the hounds alone.',
  terms: 'The emissary is traded with, and never offended.',
  bare: 'No engine is built.',
  king: 'Hafgan is killed, and does not get up.',
  shrine: 'The Reliquary bearer never reaches the Heart.',
};

/** What the campaign's tasks are worth. */
export const honours = {
  lower: { title: 'Steward of the Lower Hall', text: 'You are Steward of the Lower Hall. It is written on the title screen.' },
  light: { text: 'The Hunt’s own light can be had in any hall. It is under Theme, in Settings.' },
  warden: { title: 'Warden of the Stair', text: 'You are Warden of the Stair.' },
  pen: { title: 'Pen Annwn', text: 'You are Pen Annwn, the Head of Annwn, which has been said of one other mortal, and he had a year of it.' },
};

/** A number in words. Past the last of them it is said in figures. */
export const numbers = {
  Word: { 0: 'No', 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine', 10: 'Ten' },
};
