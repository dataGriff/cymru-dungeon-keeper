/** What is told in pictures: a line under each, and what the picture shows for whoever cannot see it. */

export const scene = {
  next: 'Next',
  skip: 'Skip (Esc)',
  goOn: 'Go down',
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
