function readLimit(name, fallback) {
  const raw = process.env[name] ?? String(fallback);
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 0 || raw.trim() === '') {
    throw new Error(name + ' must be a nonnegative integer.');
  }
  return value;
}

export const FLASHCARD_LIMIT = readLimit('FLASHCARD_LIMIT', 6);
export const CARDS_PER_FLASHCARD_LIMIT = readLimit('CARDS_PER_FLASHCARD_LIMIT', 30);
