import { playLevel } from './level';

playLevel('hunt-returns', {
  opening: [0, 0.1],
  neither: [0, 0.45],
  rooms: [0.3, 0.9],
  engines: [0, 0.25],
  mixed: [0.25, 0.85],
  person: [0.6, 1],
  hasty: [0.5, 1],
}, {
  quiet: { opening: [0, 0.2], rooms: [0.65, 1], person: [0.85, 1] },
  bad: { opening: [0, 0.1], rooms: [0.1, 0.85], person: [0.15, 0.85] },
});
