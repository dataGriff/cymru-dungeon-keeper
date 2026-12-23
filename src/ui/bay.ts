/** How loud a hound's cry is, 0 to 1, with a mortal `dist` tiles from it. It gets quieter as they close. */
export const bayLoudness = (dist: number): number => Math.min(1, Math.max(0.08, (dist - 1) / 7));
