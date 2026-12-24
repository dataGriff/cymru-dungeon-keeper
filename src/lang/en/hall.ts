/** What the hall can tell about itself when it is asked. */

/** What the Portal says: after "Portal", or in the middle of a sentence. */
export const portal = {
  coblyn: 'a Coblyn is on its way',
  next: 'next: {who}',
  noBeds: 'nobody will come without a bed. Lay more Lair',
  nobody: 'nobody else is coming',
  room: '{who} wants a {one} of {n}',
  rooms: '{who} wants a {one} of {n} and a {two} of {m}',
  gold: '{who} wants {gold} gold in hand',
  only: '{who} is here already, and there is only one',
  larger: '{who} wants a larger {room}',
  beds: { by: 'n', one: '{who} wants a bed', other: '{who} wants {n} beds free' },
};

/** What somebody is doing, on its card. */
export const doing = {
  inHand: 'In your hand',
  dazed: 'Finding its feet',
  held: 'Held fast',
  idle: 'Standing about',
  wander: 'Having a look round',
  dig: 'Digging',
  gather: 'Going to pick up gold',
  carry: 'Carrying gold to the Treasury',
  flee: 'Running away',
  toFood: 'Going to eat',
  eat: 'Eating',
  toBed: 'Going to lie down',
  sleep: 'Asleep',
  chase: 'Fighting',
  toHeart: 'Making for the Heart',
  toHoard: 'Making for a hoard',
  toBell: 'Answering the bell',
  toVault: 'Making for the Treasury',
  rob: 'Robbing the Treasury',
  escape: 'Running for the Gate',
  smash: 'Breaking something',
  lulled: 'Asleep, to a harp',
  felled: 'Down, and asking to be finished',
  downed: 'Beaten, and waiting to be carried',
  toFallen: 'Going to fetch the dead',
  toCauldron: 'Carrying the dead to the Cauldron',
  toDowned: 'Going to fetch a prisoner',
  toCell: 'Carrying a prisoner to a cell',
  toPrisoner: 'Making for the cells',
  unlock: 'Breaking open a cell',
  toQuarry: 'After somebody in particular',
  snatch: 'Taking somebody away',
  strike: 'Striking the Heart',
  hold: 'Keeping its distance',
  rally: 'Answering the horn',
  retreat: 'Circling, to come in again',
  leave: 'Leaving',
  toSpar: 'Going to practise',
  spar: 'Practising',
  build: 'Building',
};

export const pay = {
  none: 'Draws no wage',
  due: '{gold} gold in {n}s',
  missed: { by: 'missed', one: '{gold} gold in {n}s. Missed one payday', other: '{gold} gold in {n}s. Missed {missed} paydays' },
};

/** What would do a creature good. */
export const mend = {
  noHatchery: 'Lay a Hatchery, at {gold} gold a tile.',
  noEggs: 'The eggs are all eaten. Lay more Hatchery, or wait for them.',
  noWayToFood: 'It cannot get to the Hatchery. Unlock a door, or dig it a way.',
  food: 'It is hungry, and there is food for it.',
  noLair: 'Lay a Lair, at {gold} gold a tile.',
  noWayToBed: 'It cannot get to its bed. Unlock a door, or dig it a way.',
  bed: 'It is tired, and there is a bed for it.',
  fewBeds: 'There are not beds enough for everybody. Lay more Lair.',
  afraid: 'It is hurt, and there is a mortal by it. Lift it out with the Hand, or send help.',
  unpaid: 'It was not paid. Have {gold} gold in the hall by payday, or it goes.',
  company: 'It cannot abide {who}. Build them separate rooms.',
  temper: 'A meal or a sleep will settle its temper.',
  hurt: 'It is hurt. A meal, a sleep or time will mend it.',
};

/** Said when a hall is about to be lost for want of something. */
export const advice = {
  sell: 'Gold wants a vault, and there is not the {vault} for one. Right-click a room to sell it for half, lay a Treasury, and dig the seams.',
  call: 'Gold wants a vault, and there is not the {vault} for one. Call the next wave early, and Arawn will pay you {gold}.',
  restart: 'Gold wants a vault, and there is not the {vault} for one. Start again with R, and lay the Treasury first.',
  nobody: 'There is nobody to fight for this hall. The Portal says: {says}.',
};

/** The account of a hall at its end. */
export const account = {
  kept: 'The hall was kept for',
  slain: 'Mortals slain',
  fled: 'Mortals who fled',
  taken: 'Mortals taken alive',
  earned: 'Gold earned',
  stolen: 'Gold stolen',
  lost: 'Creatures lost',
  lostCoblynau: { by: 'coblynau', one: '{n}, and 1 Coblyn', other: '{n}, and {coblynau} Coblynau' },
};
/** Everybody lost, and how. */
export const fates = {
  slain: '{who}, slain',
  unpaid: '{who}, left unpaid',
  unfed: '{who}, left hungry',
  homeless: '{who}, left for want of a bed',
  taken: '{who}, carried off',
};
export const lasted = {
  seconds: { by: 'n', one: '{n} second', other: '{n} seconds' },
  minutes: '{m} min {s} s',
};

/** What an endless hall is worth. */
export const score = {
  waves: { by: 'n', one: '{n} wave weathered', other: '{n} waves weathered' },
  time: '{time} kept',
  clean: '{n} with the Heart untouched',
  whole: '{n} with nobody lost',
};
/** To be pasted anywhere. */
export const share = {
  text: 'Steward of Annwn · {hall}\n{points} points · {waves} waves · {time}\nSeed {seed}',
  day: 'Hall of the day, {day}',
  sandbox: 'Sandbox',
};
