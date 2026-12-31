import type { Language } from "./translations";

export const boardCopy = {
  es: { review: "Repaso de hoy", notes: "Notas de estudio", words: ["palabras", "tarjetas", "repaso"], study: "Estudio", front: "Escuela", back: "School" },
  en: { review: "Today's review", notes: "Study notes", words: ["words", "cards", "review"], study: "Study", front: "School", back: "Escuela" },
  ko: { review: "오늘의 복습", notes: "학습 노트", words: ["단어", "카드", "복습"], study: "학습", front: "학교", back: "School" },
  ja: { review: "今日の復習", notes: "学習ノート", words: ["単語", "カード", "復習"], study: "学習", front: "学校", back: "School" },
} satisfies Record<Language, { review: string; notes: string; words: string[]; study: string; front: string; back: string }>;
