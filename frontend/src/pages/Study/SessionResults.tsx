import { useEffect, useRef } from "react";
import type { Language } from "../../i18n/translations";
import { studyCopy } from "./studyCopy";

export function SessionResults({ language, learned, total, busy, onRepeat, onSettings, onMissed }: {
  language: Language; learned: number; total: number; busy: boolean;
  onRepeat: () => void; onSettings: () => void; onMissed: () => void;
}) {
  const t = studyCopy[language];
  const heading = useRef<HTMLHeadingElement>(null);
  const percent = total ? Math.round(learned / total * 100) : 0;
  useEffect(() => { heading.current?.focus(); }, []);
  return <section className="session-results" aria-label={t.results}>
    <div className="result-score">
      <div className="score-ring" role="img" aria-label={`${t.learnedRate}: ${percent}%`}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="50" fill="none" stroke="#dce5eb" strokeWidth="9"/>
          <circle cx="60" cy="60" r="50" fill="none" stroke="#618c76" strokeWidth="9"
            strokeDasharray={`${percent * Math.PI} 314.159`} strokeLinecap="round" transform="rotate(-90 60 60)"
            opacity={percent === 0 ? 0 : 1}/>
        </svg>
        <strong>{percent}%</strong>
      </div>
      <div><h3 ref={heading} tabIndex={-1}>{t.learnedRate}</h3><p>{learned} / {total} {t.cardsLabel}</p></div>
    </div>
    <div className="result-actions">
      <button className="school-primary" disabled={busy} onClick={onRepeat}>{t.repeatAll}</button>
      <button className="school-outline" disabled={busy} onClick={onMissed}>{t.repeatMissed}</button>
      <button className="school-outline" disabled={busy} onClick={onSettings}>{t.changeSettings}</button>
    </div>
  </section>;
}
