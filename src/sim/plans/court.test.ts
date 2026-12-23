import { playLevel } from './level';

playLevel('fair-court', {
  opening: [0.1, 0.65],
  neither: [0.35, 0.95],
  rooms: [0.45, 1],
  engines: [0.65, 1],
  mixed: [0.35, 0.95],
  person: [0.65, 1],
  hasty: [0.7, 1],
});
