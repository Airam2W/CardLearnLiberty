import test from 'node:test';
import assert from 'node:assert/strict';
import SchoolCase from '../src/models/SchoolCase.js';
import { createStudySet, deleteStudySet, updateStudySet } from '../src/services/schoolCaseService.js';
import { FLASHCARD_LIMIT, CARDS_PER_FLASHCARD_LIMIT } from '../src/config/schoolCase.js';

test('allows the last set and cards, rejects the next, and frees a slot on deletion', async t => {
  const ownerId = '507f1f77bcf86cd799439011';
  let stored = { ownerId, sets: [] };
  t.mock.method(SchoolCase, 'init', async () => {});
  t.mock.method(SchoolCase, 'findOne', async () => new SchoolCase(stored));
  t.mock.method(SchoolCase.prototype, 'save', async function () { stored = this.toObject(); return this; });
  const cards = Array.from({ length: CARDS_PER_FLASHCARD_LIMIT }, () => ({ front: 'Front', back: 'Back' }));
  for (let i = 0; i < FLASHCARD_LIMIT; i++) {
    const result = await createStudySet(ownerId, { name: 'Set ' + i, cards });
    assert.equal(result.sets.length, i + 1);
  }
  await assert.rejects(createStudySet(ownerId, { name: 'Extra', cards: cards.slice(0, 1) }), { status: 409 });
  const doc = new SchoolCase(stored);
  const first = doc.sets[0];
  await assert.rejects(updateStudySet(ownerId, String(first._id), {
    name: first.name, cards: [...cards, { front: 'Extra', back: 'Extra' }],
  }), { status: 409 });
  const removed = String(doc.sets[doc.sets.length - 1]._id);
  const result = await deleteStudySet(ownerId, removed);
  assert.equal(result.sets.length, FLASHCARD_LIMIT - 1);
  assert.equal((await createStudySet(ownerId, { name: 'Replacement', cards: cards.slice(0, 1) })).sets.length, FLASHCARD_LIMIT);
});
