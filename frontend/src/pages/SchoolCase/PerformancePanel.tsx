import type { SetItem } from "../../services/schoolCaseApi";
import type { Language } from "../../i18n/translations";
import { schoolToolsCopy } from "./schoolToolsCopy";
import "./SchoolTools.css";

export function PerformancePanel({ item, language }: { item: SetItem; language: Language }) {
  const t = schoolToolsCopy[language];
  const attempts = item.cards.reduce((n, c) => n + (c.remembered || 0) + (c.practice || 0), 0);
  const learned = item.cards.reduce((n, c) => n + (c.remembered || 0), 0);
  const percent = attempts ? Math.round(learned / attempts * 100) : 0;
  const date = new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" });
  const day = new Intl.DateTimeFormat(language, { month: "short", day: "numeric" });
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 14 }, (_, i) => {
    const start = new Date(today);
    start.setDate(start.getDate() - (13 - i));
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { start, end, learned: 0, practice: 0 };
  });
  const reviews = item.cards.flatMap((card, i) => (card.reviews || []).map(r => ({ ...r, card, index: i })))
    .filter(r => Number.isFinite(new Date(r.at).getTime()))
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  for (const review of reviews) {
    const time = new Date(review.at).getTime();
    const bucket = days.find(d => time >= d.start.getTime() && time < d.end.getTime());
    if (bucket) {
      if (review.remembered) bucket.learned++;
      else bucket.practice++;
    }
  }
  const max = Math.max(1, ...days.map(d => d.learned + d.practice));
  const label = (i: number, front: string) => front || t.card + " " + (i + 1);
  return <div className="tools-panel">
    <p className="tools-subtitle">{item.name}</p>
    <div className="performance-stats">
      <div><strong>{attempts}</strong><span>{t.attempts}</span></div>
      <div><strong>{learned}</strong><span>{t.learned}</span></div>
      <div><strong>{attempts - learned}</strong><span>{t.practice}</span></div>
      <div><strong>{percent}%</strong><span>{t.accuracy}</span></div>
    </div>
    <h3>{t.days}</h3>
    {reviews.length ? <>
      <div className="review-chart" aria-label={t.days}>
        {days.map(d => <div key={d.start.toISOString()} className="chart-column"
          title={day.format(d.start) + ": " + d.learned + " / " + d.practice}>
          <div className="chart-stack">
            <i className="chart-practice" style={{ height: (d.practice / max * 100) + "%" }} />
            <i className="chart-learned" style={{ height: (d.learned / max * 100) + "%" }} />
          </div>
        </div>)}
      </div>
      <div className="chart-dates"><span>{day.format(days[0].start)}</span><span>{day.format(today)}</span></div>
      <div className="chart-legend"><span>{t.learned}</span><span>{t.practice}</span></div>
      <h3>{t.recent}</h3>
      <ul className="review-list">{reviews.slice(0, 10).map((r, i) => <li key={i}>
        <span>{label(r.index, r.card.front)}<small>{date.format(new Date(r.at))}</small></span>
        <b className={r.remembered ? "review-good" : "review-practice"}>{r.remembered ? t.learned : t.practice}</b>
      </li>)}</ul>
    </> : <p>{t.noHistory}</p>}
    <h3>{t.details}</h3>
    <ul className="review-list">{item.cards.map((c, i) => <li key={c.id || i}>
      <span>{label(i, c.front)}<small>{c.lastReviewedAt ? t.last + ": " + date.format(new Date(c.lastReviewedAt)) : t.never}</small></span>
      <b>{c.remembered || 0} / {c.practice || 0}</b>
    </li>)}</ul>
    <div className="chart-legend"><span>{t.learned}</span><span>{t.practice}</span></div>
  </div>;
}
