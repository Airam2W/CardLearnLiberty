import { useEffect, useState } from "react";
import type { Language } from "../i18n/translations";

const labels: Record<Language, string> = {
  es: "Hora local", en: "Local time", ko: "현지 시간", ja: "現地時刻",
};

export default function BoardClock({ language }: { language: Language }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  const minutes = now.getMinutes() + now.getSeconds() / 60;
  const hours = now.getHours() % 12 + minutes / 60;
  const formatted = new Intl.DateTimeFormat(language, { hour: "numeric", minute: "2-digit" }).format(now);
  return <div className="board-clock" role="img" aria-label={labels[language] + ": " + formatted}>
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill="#aeb9b7" stroke="#70847b" strokeWidth="2"/>
      <circle cx="50" cy="50" r="42" fill="#faf9f2" stroke="#899b91"/>
      {Array.from({ length: 12 }, (_, i) => <path key={i} d="M50 11v5" stroke="#53665e" strokeWidth="1.8"
        transform={"rotate(" + i * 30 + " 50 50)"}/>)}
      <g fill="#33443d" fontSize="9" fontFamily="system-ui, sans-serif" textAnchor="middle">
        <text x="50" y="25">12</text><text x="77" y="53">3</text>
        <text x="50" y="81">6</text><text x="23" y="53">9</text>
      </g>
      <path d="M50 50V30" stroke="#263d59" strokeWidth="4" strokeLinecap="round"
        transform={"rotate(" + hours * 30 + " 50 50)"}/>
      <path d="M50 50V20" stroke="#263d59" strokeWidth="2.7" strokeLinecap="round"
        transform={"rotate(" + minutes * 6 + " 50 50)"}/>
      <circle cx="50" cy="50" r="3" fill="#a45958"/>
    </svg>
  </div>;
}
