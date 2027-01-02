export function StudyIcon({ name }: { name: "front" | "back" | "flip" | "practice" | "learned" }) {
  const paths = {
    front: <><rect x="4" y="5" width="16" height="14" rx="3"/><path d="M8 10h8m-8 4h5"/></>,
    back: <><rect x="4" y="5" width="16" height="14" rx="3"/><path d="M8 9h5m-5 4h8"/></>,
    flip: <><path d="M5 9a8 8 0 0 1 13-3l2 2m0-5v5h-5M19 15a8 8 0 0 1-13 3l-2-2m0 5v-5h5"/></>,
    practice: <path d="M19 12H5m6-6-6 6 6 6"/>,
    learned: <path d="M5 12h14m-6-6 6 6-6 6"/>,
  };
  return <svg className="study-icon" width="18" height="18" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
