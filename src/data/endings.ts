/** What is said when a hall is kept, or is not. A level's own words are held with the level. */

export interface Ending {
  title: string;
  text: string;
}

/** For a hall with no words of its own: the sandbox, and halls out of the editor. */
export const PLAIN: { won: Ending; lost: Ending } = {
  won: {
    title: 'The hall stands.',
    text: 'The last of them is bones or gone, and the Heart still beats. When Arawn rides home he will find the fires lit, the hounds fed, and a steward who has learned not to count the Treasury.',
  },
  lost: {
    title: 'The Heart is struck.',
    text: 'Steel found the Heart and the long winter above ends. Below, the torches gutter one by one. The mortals will tell this as a brave tale. The manual records it as a lesson in corridors.',
  },
};

/** For a hall that could only end one way. */
export const SPENT: Ending = {
  title: 'They did not stop.',
  text: 'Nobody has ever kept a hall for ever, and nobody asked you to say how long it would be. It is written down, with the number, and the next steward can be shown it.',
};

export type BlameKey = 'nobody' | 'unpaid' | 'unfed' | 'homeless' | 'robbed' | 'prayed' | 'few' | 'hoarded' | 'slain' | 'broken';

const creatures = (n: number): string => `${n} of the hall’s creatures`;

/** What went wrong, and one thing to try. Told how many, or how much. */
export const BLAME: Record<BlameKey, { why: (n: number) => string; try: string }> = {
  nobody: { why: () => 'Nobody ever came to fight for this hall.', try: 'Before anything else, lay a Lair of 4 and a Hatchery of 2. That is what the hounds are waiting for.' },
  unpaid: { why: (n) => `${creatures(n)} left because they were not paid.`, try: 'Keep a Treasury near the seams, and leave enough in it for payday before you build.' },
  unfed: { why: (n) => `${creatures(n)} left hungry.`, try: 'Lay another tile of Hatchery for every three creatures or so.' },
  homeless: { why: (n) => `${creatures(n)} left for want of a bed.`, try: 'Lay more Lair before you sell any.' },
  robbed: { why: (n) => `${n} gold went up the stair in other people’s pockets.`, try: 'Put a door on the way to the Treasury, and set somebody down in front of it when the wave is called.' },
  prayed: { why: () => 'The Reliquary bearer prayed the Heart out, and nothing would go near him.', try: 'Kill him before he gets there, from outside the hush: a boulder down a corridor does not mind saints.' },
  few: { why: (n) => `There were only ever ${n} ${n === 1 ? 'creature' : 'creatures'} here at once to fight for the Heart.`, try: 'Lay a larger Lair, and read the line at the Portal: it says who would come, and what for.' },
  hoarded: { why: (n) => `There were ${n} gold in hand when the Heart went out.`, try: 'Gold keeps nobody out. Spend it before the next wave: an engine in the corridor, or a larger room.' },
  slain: { why: (n) => `${creatures(n)} were slain.`, try: 'Let the hurt ones sleep, and use the Hand to bring the rested ones to the fight together.' },
  broken: { why: () => 'They got past everybody.', try: 'Dig one long corridor for them to come down, and put an engine in it.' },
};

/** What Arawn remarks on. Each is well or badly done, and he says so either way. */
export type NoticeKey = 'heart' | 'hounds' | 'gold' | 'court' | 'king';
export const NOTICED: Record<NoticeKey, { well: string; ill: (n: number) => string }> = {
  heart: { well: 'The Heart is hardly marked, and he puts his hand on it for a while.', ill: () => 'He looks at the Heart for some time, and at the marks on it.' },
  hounds: { well: 'He calls the hall’s creatures by name, and nearly all of them answer.', ill: (n) => `He calls the hall’s creatures by name. ${n} of them do not answer.` },
  gold: { well: 'He does not ask about the Treasury, and there is nothing to tell him.', ill: (n) => `He asks where ${n} gold has gone, and is told.` },
  court: { well: 'The Fair Folk have sent no complaint, and he remarks on that twice.', ill: () => 'There is a letter from the Fair Folk. He reads it and puts it away.' },
  king: { well: 'He asks after Hafgan, and nods: one blow, and no more.', ill: () => 'Hafgan has got away up the stair, and will have to be met at the ford again.' },
};

/** His verdict, by how many of those were well done; the last that applies. */
export const VERDICTS: readonly { from: number; text: string; rank: string }[] = [
  { from: 0, rank: 'A hall, still', text: '“It is here,” says Arawn, “and so are you. I have come home to less.” He takes back the keys, and counts them.' },
  { from: 2, rank: 'A fair steward', text: '“This will do,” says Arawn, which in Annwn is said about twice in a century. He asks for the keys back, and then does not take them.' },
  { from: 4, rank: 'The keeper of Annwn', text: '“I was a year in another man’s hall once,” says Arawn, “and he was a year in mine, and it was better kept when I came home. I did not think to say that again.” He leaves you the keys, and the hounds go to you first.' },
];
