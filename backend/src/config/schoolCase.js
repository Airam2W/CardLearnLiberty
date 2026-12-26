const configuredLimit = process.env.FLASHCARD_LIMIT ?? '6';
const limit = Number(configuredLimit);

if (!Number.isSafeInteger(limit) || limit < 0 || configuredLimit.trim() === '') {
  throw new Error('FLASHCARD_LIMIT must be a nonnegative integer.');
}

export const FLASHCARD_LIMIT = limit;
