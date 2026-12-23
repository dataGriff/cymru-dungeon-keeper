import { playLevel } from './level';

playLevel('pool', {
  opening: [0, 0.15],
  neither: [0, 0.55],
  rooms: [0.65, 1],
  engines: [0, 0.5],
  mixed: [0.6, 1],
  person: [0.9, 1],
  hasty: [0.9, 1],
});
