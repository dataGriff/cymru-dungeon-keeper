import { playLevel } from './level';

playLevel('cairn', {
  opening: [0.5, 0.95],
  neither: [0.9, 1],
  rooms: [0.9, 1],
  engines: [0.9, 1],
  mixed: [0.9, 1],
  person: [0.95, 1],
  hasty: [0.95, 1],
}, {
  quiet: { opening: [0.85, 1], rooms: [0.95, 1], person: [0.95, 1] },
  bad: { opening: [0, 0.25], rooms: [0.75, 1], person: [0.9, 1] },
});
