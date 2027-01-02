import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import SchoolCase from '../models/SchoolCase.js';
import SharedFlashcard from '../models/SharedFlashcard.js';
import { FLASHCARD_LIMIT, CARDS_PER_FLASHCARD_LIMIT } from '../config/schoolCase.js';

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
    const frontOptions = validateFace(card?.frontOptions, front);
    const backOptions = validateFace(card?.backOptions, back);
    if (front.length > 2000 || back.length > 2000) {
      throw new SchoolCaseError('Text must be at most 2000 characters.', 400);
    }
    return { id: card.id, front: frontOptions.kind === 'text' ? front : '',
      back: backOptions.kind === 'text' ? back : '', frontOptions, backOptions };
  });
  return { name, cards };
}

function validateFace(options, text) {
  const kind = options?.kind === 'image' ? 'image' : 'text';
  const image = typeof options?.image === 'string' ? options.image : '';
  if (kind === 'image' ? !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(image) || image.length > 450000 : !text) {
    throw new SchoolCaseError('Each side needs text or a supported image.', 400);
  }
  const language = ['en-US', 'es-ES', 'ko-KR', 'ja-JP'].includes(options?.language)
    ? options.language : 'en-US';
  const runs = Array.isArray(options?.runs) && options.runs.length <= 2000
    ? options.runs.filter(run => typeof run?.text === 'string' && run.text.length > 0)
      .map(run => ({
        text: run.text, bold: run.bold === true, italic: run.italic === true,
        underline: run.underline === true,
        color: /^#[0-9a-fA-F]{6}$/.test(run.color) ? run.color : '#263d59',
      })) : undefined;
  if (runs && runs.map(run => run.text).join('') !== text) {
    throw new SchoolCaseError('Text formatting does not match the card text.', 400);
  }
  return {
    kind, image: kind === 'image' ? image : '', language, ...(kind === 'text' && runs ? { runs } : {}),
    speak: kind === 'text' && options?.speak === true,
    bold: options?.bold === true, italic: options?.italic === true,
    underline: options?.underline === true,
    color: /^#[0-9a-fA-F]{6}$/.test(options?.color) ? options.color : '#263d59',
  };
}

function studySettings(input) {
  if (!input || !['random', 'smart', 'hard', 'sandwich', 'weak', 'forgotten'].includes(input.mix) ||
    !['random', 'smart'].includes(input.hardBase) ||
    !['swipe', 'buttons'].includes(input.controls) ||
    (input.layout !== undefined && !['vertical', 'horizontal'].includes(input.layout)) ||
    !['front', 'back'].includes(input.first) || input.mascot !== 'none' ||
    typeof input.voice !== 'boolean') {
    throw new SchoolCaseError('Invalid study settings.', 400);
  }
  return { mix: input.mix, hardBase: input.hardBase, controls: input.controls,
    first: input.first, mascot: input.mascot, voice: input.voice, layout: input.layout || 'vertical' };
}

function countCards(sets) {
  return sets.reduce((total, set) => total + set.cards.length, 0);
}

function checkLimit(sets, previousSets) {
  if (sets.length > FLASHCARD_LIMIT && sets.length > previousSets.length) {
    throw new SchoolCaseError('Flashcard set limit reached.', 409);
  }
  const previous = new Map(previousSets.map(set => [String(set._id), set.cards.length]));
  if (sets.some(set => set.cards.length > CARDS_PER_FLASHCARD_LIMIT &&
    set.cards.length > (previous.get(String(set._id)) || 0))) {
    throw new SchoolCaseError('Card limit for this flashcard reached.', 409);
  }
}

function present(doc) {
  const sets = (doc?.sets || []).map(set => ({
    id: String(set._id), name: set.name, color: set.color, progress: set.progress || 0,
    studySettings: set.studySettings?.toObject(),
    sessionResults: (set.sessionResults || []).map(result => ({
      sessionId: result.sessionId, learned: result.learned, total: result.total, completedAt: result.completedAt,
    })),
    cards: set.cards.map(card => ({ id: String(card._id), front: card.front, back: card.back,
      frontOptions: card.frontOptions?.toObject(), backOptions: card.backOptions?.toObject(),
      remembered: card.remembered || 0, practice: card.practice || 0, lastReviewedAt: card.lastReviewedAt || null,
      reviews: (card.reviews || []).map(review => ({ at: review.at, remembered: review.remembered })) })),
  }));
  return { sets, cardCount: countCards(sets), limit: FLASHCARD_LIMIT, cardsPerFlashcardLimit: CARDS_PER_FLASHCARD_LIMIT };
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
    const previousSets = doc.sets.map(set => ({ _id: set._id, cards: { length: set.cards.length } }));
    change(doc);
    checkLimit(doc.sets, previousSets);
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

export async function createStudySet(ownerId, input, color) {
  const data = validateSet(input);
  return changeSchoolCase(ownerId, doc => {
    doc.sets.push({ ...data, cards: data.cards.map(({ id: _id, ...card }) => card),
      color: Number.isInteger(color) && color >= 0 && color < 4 ? color : doc.sets.length % 4 });
  }, true);
}

export async function updateStudySet(ownerId, setId, input) {
  const data = validateSet(input);
  return changeSchoolCase(ownerId, doc => {
    const set = findSet(doc, setId);
    set.name = data.name;
    const previous = new Map(set.cards.map(card => [String(card._id), card]));
    set.cards = data.cards.map(({ id, ...card }) => {
      const existing = previous.get(id);
      return existing ? { ...card, _id: existing._id, remembered: existing.remembered, practice: existing.practice,
        lastReviewedAt: existing.lastReviewedAt, reviews: existing.reviews } : card;
    });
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
  if (index !== undefined && (!Number.isInteger(index) || index < 0)) {
    throw new SchoolCaseError('Invalid progress.', 400);
  }
  return changeSchoolCase(ownerId, doc => {
    const set = findSet(doc, setId);
    if (index !== undefined) {
      if (index > set.cards.length * 3) throw new SchoolCaseError('Invalid progress.', 400);
      set.progress = index;
    }
    if (input?.settings) set.studySettings = studySettings(input.settings);
    if (input?.result) {
      const card = set.cards.find(item => String(item._id) === input.result.cardId);
      if (!card || typeof input.result.remembered !== 'boolean') throw new SchoolCaseError('Invalid study result.', 400);
      if (input.result.remembered) card.remembered += 1;
      else card.practice += 1;
      card.lastReviewedAt = new Date();
      card.reviews.push({ at: card.lastReviewedAt, remembered: input.result.remembered });
      if (card.reviews.length > 200) card.reviews.splice(0, card.reviews.length - 200);
    }
    if (input?.summary) {
      const { sessionId, learned, total } = input.summary;
      if (typeof sessionId !== 'string' || !sessionId || sessionId.length > 80 ||
        !Number.isInteger(learned) || !Number.isInteger(total) ||
        total < 1 || total > set.cards.length || learned < 0 || learned > total) {
        throw new SchoolCaseError('Invalid session result.', 400);
      }
      if (!set.sessionResults.some(result => result.sessionId === sessionId)) {
        set.sessionResults.push({ sessionId, learned, total });
        if (set.sessionResults.length > 100) set.sessionResults.splice(0, set.sessionResults.length - 100);
      }
    }
  });
}

export async function createShare(ownerId, setId) {
  const doc = await SchoolCase.findOne({ ownerId });
  const set = doc && findSet(doc, setId);
  if (!set) throw new SchoolCaseError('Study set not found.', 404);
  const snapshot = {
    name: set.name, color: set.color,
    cards: set.cards.map(card => ({
      front: card.front, back: card.back,
      frontOptions: card.frontOptions?.toObject(), backOptions: card.backOptions?.toObject(),
    })),
  };
  const shareId = randomUUID();
  await SharedFlashcard.create({ shareId, snapshot });
  return { shareId };
}

export async function getShare(shareId) {
  const share = await SharedFlashcard.findOne({ shareId }).lean();
  if (!share) throw new SchoolCaseError('Shared flashcard not found.', 404);
  return share.snapshot;
}

export async function cloneShare(ownerId, shareId) {
  const snapshot = await getShare(shareId);
  return createStudySet(ownerId, snapshot, snapshot.color);
}
