import { playLevel } from './level';

playLevel('fair-court', {
  opening: [0, 0.25],
  neither: [0.4, 0.95],
  rooms: [0.4, 0.9],
  engines: [0.3, 0.9],
  mixed: [0.75, 1],
  person: [0.85, 1],
  hasty: [0.85, 1],
}, {
  quiet: { opening: [0, 0.3], rooms: [0.6, 1], person: [0.85, 1] },
  bad: { opening: [0, 0.1], rooms: [0, 0.35], person: [0.15, 0.85] },
});
