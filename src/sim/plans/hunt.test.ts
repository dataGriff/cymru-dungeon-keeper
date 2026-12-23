import { playLevel } from './level';

playLevel('hunt-returns', {
  opening: [0, 0.1],
  neither: [0, 0.45],
  rooms: [0.3, 0.9],
  engines: [0, 0.25],
  mixed: [0.25, 0.85],
  person: [0.6, 1],
  hasty: [0.5, 1],
});
