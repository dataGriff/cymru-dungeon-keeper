import { playLevel } from './level';

playLevel('seam', {
  opening: [0.05, 0.5],
  neither: [0.85, 1],
  rooms: [0.85, 1],
  engines: [0.85, 1],
  mixed: [0.85, 1],
  person: [0.95, 1],
  hasty: [0.95, 1],
}, {
  quiet: { opening: [0.75, 1], rooms: [0.9, 1], person: [0.95, 1] },
  bad: { opening: [0, 0.2], rooms: [0.45, 1], person: [0.85, 1] },
});
