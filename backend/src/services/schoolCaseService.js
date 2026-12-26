import mongoose from 'mongoose';
import SchoolCase from '../models/SchoolCase.js';
import { FLASHCARD_LIMIT } from '../config/schoolCase.js';

export class SchoolCaseError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function validateSet(input) {
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  if (!name || name.length > 80 || !Array.isArray(input?.cards) || !input.cards.length) {
    throw new SchoolCaseError('A set needs a name and at least one card.', 400);
  }
  const cards = input.cards.map(card => {
    const front = typeof card?.front === 'string' ? card.front.trim() : '';
    const back = typeof card?.back === 'string' ? card.back.trim() : '';
    if (!front || !back || front.length > 2000 || back.length > 2000) {
      throw new SchoolCaseError('Both sides of each card are required and must be at most 2000 characters.', 400);
    }
    return { front, back };
  });
  return { name, cards };
}

function countCards(sets) {
  return sets.reduce((total, set) => total + set.cards.length, 0);
}

function checkLimit(sets) {
  if (countCards(sets) > FLASHCARD_LIMIT) {
    throw new SchoolCaseError(`The limit of ${FLASHCARD_LIMIT} flashcards has been reached.`, 409);
  }
}

function present(doc) {
  const sets = (doc?.sets || []).map(set => ({
    id: String(set._id), name: set.name, color: set.color, progress: set.progress || 0,
    cards: set.cards.map(card => ({ id: String(card._id), front: card.front, back: card.back })),
  }));
  return { sets, cardCount: countCards(sets), limit: FLASHCARD_LIMIT };
}

export async function getSchoolCase(ownerId) {
  return present(await SchoolCase.findOne({ ownerId }));
}

// Retry concurrent edits against the latest document before applying the limit.
async function changeSchoolCase(ownerId, change, create = false) {
  await SchoolCase.init();
  for (let attempt = 0; attempt < 5; attempt++) {
    let doc = await SchoolCase.findOne({ ownerId });
    if (!doc) {
      if (!create) throw new SchoolCaseError('Study set not found.', 404);
      try {
        doc = await SchoolCase.create({ ownerId, sets: [] });
      } catch (error) {
        if (error?.code === 11000) continue;
        throw error;
      }
    }
    const previousCount = countCards(doc.sets);
    change(doc);
    // Existing cards can still be edited or deleted if the configured limit is lowered.
    if (countCards(doc.sets) > previousCount) checkLimit(doc.sets);
    try {
      await doc.save();
      return present(doc);
    } catch (error) {
      if (error instanceof mongoose.Error.VersionError) continue;
      throw error;
    }
  }
  throw new SchoolCaseError('The study sets changed. Please try again.', 409);
}

function findSet(doc, setId) {
  const set = doc.sets.find(item => String(item._id) === setId);
  if (!set) throw new SchoolCaseError('Study set not found.', 404);
  return set;
}

export async function createStudySet(ownerId, input) {
  const data = validateSet(input);
  return changeSchoolCase(ownerId, doc => {
    doc.sets.push({ ...data, color: doc.sets.length % 4 });
  }, true);
}

export async function updateStudySet(ownerId, setId, input) {
  const data = validateSet(input);
  return changeSchoolCase(ownerId, doc => {
    const set = findSet(doc, setId);
    set.name = data.name;
    set.cards = data.cards;
    set.progress = 0;
  });
}

export async function deleteStudySet(ownerId, setId) {
  return changeSchoolCase(ownerId, doc => {
    findSet(doc, setId).deleteOne();
  });
}

export async function saveProgress(ownerId, setId, input) {
  const index = input?.index;
  if (!Number.isInteger(index) || index < 0) {
    throw new SchoolCaseError('Invalid progress.', 400);
  }
  return changeSchoolCase(ownerId, doc => {
    const set = findSet(doc, setId);
    if (index > set.cards.length) throw new SchoolCaseError('Invalid progress.', 400);
    set.progress = index;
  });
}
