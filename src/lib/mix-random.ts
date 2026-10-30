const UINT32_RANGE = 2 ** 32;
const DEFAULT_SEED = 0x9e3779b9;

const toUint32Seed = (seed: number) => {
  const normalizedSeed = Number.isFinite(seed) ? seed : 0;
  return Math.floor(Math.abs(normalizedSeed) * UINT32_RANGE) >>> 0;
};

export const deriveSeed = (seed: number, key: string) => {
  let state = toUint32Seed(seed) || DEFAULT_SEED;

  for (const character of key) {
    state ^= character.charCodeAt(0);
    state = Math.imul(state, 16777619) >>> 0;
  }

  return state / UINT32_RANGE;
};

export const shuffleWithSeed = <T>(items: readonly T[], seed: number) => {
  const shuffledItems = [...items];
  let state = toUint32Seed(seed) || DEFAULT_SEED;

  for (let index = shuffledItems.length - 1; index > 0; index -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const swapIndex = state % (index + 1);

    [shuffledItems[index], shuffledItems[swapIndex]] = [
      shuffledItems[swapIndex],
      shuffledItems[index],
    ];
  }

  return shuffledItems;
};
