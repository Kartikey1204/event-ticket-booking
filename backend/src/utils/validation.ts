// true only for whole numbers like 1, 2, 50 - rejects 0, -1, 1.5, "2", null
export function isPositiveWholeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1;
}