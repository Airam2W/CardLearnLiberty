import { request } from './authApi';

export type TextRun = { text: string; bold: boolean; italic: boolean; underline: boolean; color: string };
export type FaceOptions = {
  kind: 'text' | 'image'; image: string; language: string; speak: boolean;
  bold: boolean; italic: boolean; underline: boolean; color: string;
  runs?: TextRun[];
};
export type StudySettings = {
  mix: 'random' | 'smart' | 'hard' | 'sandwich' | 'weak' | 'forgotten'; hardBase: 'random' | 'smart'; voice: boolean;
  controls: 'swipe' | 'buttons'; first: 'front' | 'back'; mascot: 'none'; layout?: 'vertical' | 'horizontal';
};
export type SessionSummary = { sessionId: string; learned: number; total: number; completedAt?: string };
export type Card = {
  id?: string; front: string; back: string; frontOptions?: FaceOptions; backOptions?: FaceOptions;
  remembered?: number; practice?: number; lastReviewedAt?: string | null;
  reviews?: { at: string; remembered: boolean }[];
};
export type SetItem = { id: string; name: string; color: number; progress: number; cards: Card[]; studySettings?: StudySettings; sessionResults?: SessionSummary[] };
export type SchoolCaseData = { sets: SetItem[]; cardCount: number; limit: number; cardsPerFlashcardLimit: number };

const base = '/api/school-case';
const setPath = (id: string) => `${base}/sets/${encodeURIComponent(id)}`;

export const getSchoolCase = () => request<SchoolCaseData>(base);
export const createSet = (name: string, cards: Card[]) => request<SchoolCaseData>(`${base}/sets`, 'POST', { name, cards });
export const updateSet = (id: string, name: string, cards: Card[]) => request<SchoolCaseData>(setPath(id), 'PUT', { name, cards });
export const removeSet = (id: string) => request<SchoolCaseData>(setPath(id), 'DELETE');
export const saveProgress = (id: string, index: number) => request<SchoolCaseData>(`${setPath(id)}/progress`, 'PATCH', { index });
export const saveStudyState = (id: string, state: {
  index?: number; settings?: StudySettings; result?: { cardId: string; remembered: boolean };
  summary?: SessionSummary;
}) => request<SchoolCaseData>(`${setPath(id)}/progress`, 'PATCH', state);

export type SharedSet = { name: string; color: number; cards: Card[] };
export const createShare = (id: string) => request<{ shareId: string }>(`${setPath(id)}/share`, 'POST');
export const getShare = (id: string) => request<SharedSet>(`${base}/shares/${encodeURIComponent(id)}`);
export const cloneShare = (id: string) => request<SchoolCaseData>(`${base}/shares/${encodeURIComponent(id)}/clone`, 'POST');
