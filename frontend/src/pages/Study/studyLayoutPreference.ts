import type { StudySettings } from "../../services/schoolCaseApi";

type Layout = NonNullable<StudySettings["layout"]>;
const key = (id: string) => "cll-study-layout:" + id;

export function readStudyLayout(id: string, fallback?: Layout): Layout {
  try {
    const saved = localStorage.getItem(key(id));
    if (saved === "horizontal" || saved === "vertical") return saved;
  } catch { /* Storage may be unavailable. */ }
  return fallback === "horizontal" ? "horizontal" : "vertical";
}

export function rememberStudyLayout(id: string, layout: Layout) {
  try { localStorage.setItem(key(id), layout); } catch { /* Storage may be unavailable. */ }
}
