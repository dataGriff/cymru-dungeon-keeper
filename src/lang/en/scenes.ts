/** What is told in pictures: a line under each, and what the picture shows for whoever cannot see it. */

export const scene = {
  next: 'Next',
  skip: 'Skip (Esc)',
  goOn: 'Go down',
  account: 'The account',
  back: 'Close',
};

/** Before the first hall. */
export const opening = {
  label: 'The opening',
  hall: {
    line: 'Under the hills of Dyfed there is another country, and in it there is a hall. Arawn is king there. He is seldom at home.',
    shown: 'A stone hall lit by torches. The Heart glows red on its dais, and Arawn sits a dapple-grey horse among white hounds with red ears.',
  },
  hunt: {
    line: 'When the nights draw in he rides out with the Hunt, and takes every hound that can keep up.',
    shown: 'Night, and a moon over the hills. Arawn and his hounds gallop along a ridge.',
  },
  keys: {
    line: 'He has left the keys on the Heart. They are yours until he is back. There was not a great deal of choice.',
    shown: 'The Heart on its dais, close to, with a ring of keys hung over it.',
  },
  quiet: {
    line: 'A hall without its king is very quiet. It is the sort of quiet that carries.',
    shown: 'The same hall with nobody in it. The torches go out, and the Heart is the only light.',
  },
  stair: {
    line: 'Somebody up the hill has heard it. Those are boots on the stair.',
    shown: 'A long stone stair with cold daylight at the top. A knight and three others are coming down it.',
  },
};

/** The map between the halls. `way` is told on the stair down to each, when it is gone down to from the hall above. */
export const map = {
  label: 'The way down',
  halls: 'The halls',
  go: 'Make ready',
  back: 'Back to the map',
  way: {
    cairn: 'The door is under the third stone. It has been under the third stone for a very long time.',
    seam: 'Below the cairn the stair goes on, and gets meaner. The Coblynau who cut it were paid by the yard.',
    pool: 'The next stair is wet from the seventh step down. Nobody had mentioned it.',
    court: 'Past the water there is music, and the stair is suddenly very clean. This is not a good sign.',
    hunt: 'The last stair is wide enough for horses. It was cut for a king to come home by.',
  },
};

/** After the last hall. What he says at the end of it is his verdict, and what he sees of the Heart and the gold is with the verdicts too. */
export const home = {
  label: 'Arawn comes home',
  horns: {
    line: 'Those are horns on the stair, and for once they are ours. Arawn is home, with every hound that could keep up.',
    shown: 'The dark hall fills with white light from the stair. Hounds run in, then Arawn on his horse, and the torches light one by one as he passes them.',
  },
  heart: {
    well: 'The Heart, close to, glowing, with the ring of keys still hung over it.',
    ill: 'The Heart, close to, still glowing, with the marks of blades across it and the ring of keys hung over it.',
  },
  /** `{who}` is one of the hall's creatures. */
  came: '{who} came down the last stair with you, and stands a little straighter.',
  /** `{names}` is one name, or several. */
  fell: 'Arawn asks after the ones who are not here, by name: {names}. You tell him. He takes his time over each of them.',
  /** When there are too many to say. */
  more: '{names}; and {n} more',
  hall: {
    came: 'Arawn sits his horse in the torchlight, with the creatures who came down with you drawn up in front of him.',
    fell: 'Arawn sits his horse in the torchlight. A small pale light burns on the floor for each creature that fell.',
    both: 'Arawn sits his horse in the torchlight, with the creatures who came down with you drawn up in front of him. A small pale light burns on the floor for each one that fell.',
  },
  verdict: {
    still: 'The keys are gone from the Heart. The hounds lie down around Arawn, and your lantern stands by itself.',
    fair: 'The keys are still on the Heart. Most of the hounds lie down around Arawn, and one comes over to your lantern.',
    keeper: 'The keys are still on the Heart. The hounds get up from around Arawn and come over to your lantern.',
  },
};

/** After the last hall is lost. */
export const dark = {
  label: 'Arawn comes home',
  horns: {
    line: 'The horns come down the stair, a little late, to a hall with no light in it. Nobody says anything. The hounds do not either.',
    shown: 'The hall is dark, and the Heart is grey. White light comes in from the stair, with Arawn on his horse and his hounds walking behind him.',
  },
  again: {
    line: '“It has been out before,” says Arawn, and gets down, and breathes on it. “It was out when I got it.” He hangs the keys back where they were.',
    shown: 'The Heart, close to, grey and cold. A red light comes up in it, slowly, until it glows again. Then the ring of keys is hung over it.',
  },
};
