export type RandomSource = () => number;

export function rollDie(
  sides: number,
  random: RandomSource = Math.random,
): number {
  if (!Number.isInteger(sides) || sides <= 0) {
    throw new RangeError("Die sides must be a positive integer.");
  }
  const value = random();
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError("Random source must return a number from 0 up to 1.");
  }
  return Math.floor(value * sides) + 1;
}

export const rollD4 = (random: RandomSource = Math.random): number =>
  rollDie(4, random);
export const rollD6 = (random: RandomSource = Math.random): number =>
  rollDie(6, random);
export const rollD8 = (random: RandomSource = Math.random): number =>
  rollDie(8, random);
export const rollD10 = (random: RandomSource = Math.random): number =>
  rollDie(10, random);
export const rollD12 = (random: RandomSource = Math.random): number =>
  rollDie(12, random);
export const rollD20 = (random: RandomSource = Math.random): number =>
  rollDie(20, random);
export const rollD100 = (random: RandomSource = Math.random): number =>
  rollDie(100, random);
