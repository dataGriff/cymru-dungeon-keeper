/** How hard a hall is, and exactly what that does to it. */
export const years = {
  quiet: {
    name: 'A quiet year',
    'name:within': 'a quiet year',
    harpers: 'Start with {gold} gold. {grace} seconds of peace after a wave. Every wave but the first is short of a Harper, or of a Knight if it has no Harper.',
    knights: 'Start with {gold} gold. {grace} seconds of peace after a wave. Every wave but the first is a Knight short.',
  },
  common: {
    name: 'A common year',
    'name:within': 'a common year',
    does: 'Start with {gold} gold. {grace} seconds of peace after a wave. The waves as they were written.',
  },
  bad: {
    name: 'A bad year',
    'name:within': 'a bad year',
    one: 'Start with {gold} gold. {grace} seconds of peace after a wave. Waves come a fifth sooner, and every one but the first has another {one}.',
    two: 'Start with {gold} gold. {grace} seconds of peace after a wave. Waves come a fifth sooner, and every one but the first has another {one} and another {two}.',
  },
};

export const date = '{d} {month} {y}';
export const months = {
  1: 'January',
  2: 'February',
  3: 'March',
  4: 'April',
  5: 'May',
  6: 'June',
  7: 'July',
  8: 'August',
  9: 'September',
  10: 'October',
  11: 'November',
  12: 'December',
};
