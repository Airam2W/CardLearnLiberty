import { request } from './authApi';

export type FaceOptions = {
  kind: 'text' | 'image'; image: string; language: string; speak: boolean;
  bold: boolean; italic: boolean; underline: boolean; color: string;
};
export type StudySettings = {
  mix: 'random' | 'smart' | 'hard'; hardBase: 'random' | 'smart'; voice: boolean;
  controls: 'swipe' | 'buttons'; first: 'front' | 'back'; mascot: 'none';
};
export type Card = {
  id?: string; front: string; back: string; frontOptions?: FaceOptions; backOptions?: FaceOptions;
  remembered?: number; practice?: number;
};
export type SetItem = { id: string; name: string; color: number; progress: number; cards: Card[]; studySettings?: StudySettings };
export type SchoolCaseData = { sets: SetItem[]; cardCount: number; limit: number };

const base = '/api/school-case';
const setPath = (id: string) => `${base}/sets/${encodeURIComponent(id)}`;

export const getSchoolCase = () => request<SchoolCaseData>(base);
export const createSet = (name: string, cards: Card[]) => request<SchoolCaseData>(`${base}/sets`, 'POST', { name, cards });
export const updateSet = (id: string, name: string, cards: Card[]) => request<SchoolCaseData>(setPath(id), 'PUT', { name, cards });
export const removeSet = (id: string) => request<SchoolCaseData>(setPath(id), 'DELETE');
export const saveProgress = (id: string, index: number) => request<SchoolCaseData>(`${setPath(id)}/progress`, 'PATCH', { index });
export const saveStudyState = (id: string, state: {
  index?: number; settings?: StudySettings; result?: { cardId: string; remembered: boolean };
}) => request<SchoolCaseData>(`${setPath(id)}/progress`, 'PATCH', state);
