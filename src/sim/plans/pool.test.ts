import { playLevel } from './level';

playLevel('pool', {
  opening: [0, 0.15],
  neither: [0, 0.55],
  rooms: [0.65, 1],
  engines: [0, 0.5],
  mixed: [0.6, 1],
  person: [0.9, 1],
  hasty: [0.9, 1],
}, {
  quiet: { opening: [0, 0.2], rooms: [0.8, 1], person: [0.9, 1] },
  bad: { opening: [0, 0.1], rooms: [0.1, 0.8], person: [0.6, 1] },
});
