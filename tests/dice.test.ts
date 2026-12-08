import { describe, expect, it } from "vitest";
import {
  rollD10,
  rollD100,
  rollD12,
  rollD20,
  rollD4,
  rollD6,
  rollD8,
  rollDie,
} from "../src/dice";

describe("dice", () => {
  it.each([
    ["d4", rollD4, 4],
    ["d6", rollD6, 6],
    ["d8", rollD8, 8],
    ["d10", rollD10, 10],
    ["d12", rollD12, 12],
    ["d20", rollD20, 20],
    ["d100", rollD100, 100],
  ] as const)("rolls the full inclusive range of a %s", (_, roll, sides) => {
    expect(roll(() => 0)).toBe(1);
    expect(roll(() => 0.999999)).toBe(sides);
  });

  it("maps fractional random values to integer die faces", () => {
    expect(rollD20(() => 0.25)).toBe(6);
    expect(rollD20(() => 0.5)).toBe(11);
  });

  it("rejects invalid dice and random values", () => {
    expect(() => rollDie(0)).toThrow(RangeError);
    expect(() => rollDie(2.5)).toThrow(RangeError);
    expect(() => rollD20(() => -0.1)).toThrow(RangeError);
    expect(() => rollD20(() => 1)).toThrow(RangeError);
    expect(() => rollD20(() => Number.NaN)).toThrow(RangeError);
  });
});
