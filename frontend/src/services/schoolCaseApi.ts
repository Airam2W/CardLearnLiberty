import { request } from './authApi';

export type Card = { front: string; back: string };
export type SetItem = { id: string; name: string; color: number; progress: number; cards: Card[] };
export type SchoolCaseData = { sets: SetItem[]; cardCount: number; limit: number };

const base = '/api/school-case';
const setPath = (id: string) => `${base}/sets/${encodeURIComponent(id)}`;

export const getSchoolCase = () => request<SchoolCaseData>(base);
export const createSet = (name: string, cards: Card[]) => request<SchoolCaseData>(`${base}/sets`, 'POST', { name, cards });
export const updateSet = (id: string, name: string, cards: Card[]) => request<SchoolCaseData>(setPath(id), 'PUT', { name, cards });
export const removeSet = (id: string) => request<SchoolCaseData>(setPath(id), 'DELETE');
export const saveProgress = (id: string, index: number) => request<SchoolCaseData>(`${setPath(id)}/progress`, 'PATCH', { index });
