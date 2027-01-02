import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Language } from "../../i18n/translations";
import type { Card, SessionSummary, SetItem, StudySettings } from "../../services/schoolCaseApi";
import { studyCopy } from "./studyCopy";
import { defaultSettings, studyOrder } from "./studyData";
import { CardFace } from "./CardFace";
import { readFace } from "./studyData";
import { SessionResults } from "./SessionResults";
import { StudyIcon } from "./StudyIcon";
import { readStudyLayout, rememberStudyLayout } from "./studyLayoutPreference";
import "./Study.css";

function rotatedStudyView() {
  return window.matchMedia("(max-width: 760px) and (orientation: portrait)").matches;
}

export type StudyUpdate = {
  index?: number; settings?: StudySettings; result?: { cardId: string; remembered: boolean };
  summary?: SessionSummary;
};

function Choices<T extends string>({ label, value, choices, onChange }: {
  label: string; value: T; choices: { value: T; label: string }[]; onChange: (value: T) => void;
}) {
  return <fieldset className="study-choice"><legend>{label}</legend>
    <div>{choices.map(choice => <label key={choice.value} className={value === choice.value ? "selected" : ""}>
      <input type="radio" name={label} checked={value === choice.value} onChange={() => onChange(choice.value)}/>
      {choice.label}
    </label>)}</div>
  </fieldset>;
}

export default function StudySession({ item, language, failure, onState, onClose }: {
  item: SetItem; language: Language; failure: string;
  onState: (update: StudyUpdate) => Promise<boolean>; onClose: () => void;
}) {
  const t = studyCopy[language];
  const dialog = useRef<HTMLDialogElement>(null);
  const cardButton = useRef<HTMLButtonElement>(null);
  const [settings, setSettings] = useState<StudySettings>(() => ({
    ...defaultSettings, ...item.studySettings,
    layout: readStudyLayout(item.id, item.studySettings?.layout),
  }));
  const [order, setOrder] = useState<Card[] | null>(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [ratings, setRatings] = useState<Record<string, boolean>>({});
  const sessionId = useRef("");
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const repeats = useRef(new Map<string, number>());
  const drag = useRef<number | null>(null);
  const suppressClick = useRef(false);
  const layoutSave = useRef<Promise<boolean>>(Promise.resolve(true));
  const card = order?.[index];
  const side = flipped ? (settings.first === "front" ? "back" : "front") : settings.first;
  const reverseSide = settings.first === "front" ? "back" : "front";

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { if (element?.open) element.close(); };
  }, []);

  useEffect(() => {
    if (card) readFace(card, side, settings.voice);
    return () => { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); };
  }, [card, side, settings.voice]);

  useEffect(() => {
    if (card) cardButton.current?.focus({ preventScroll: true });
  }, [card, index]);

  async function start(cards: Card[] = item.cards) {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true);
    try {
      if (await onState({ settings, index: 0 })) {
        const nextOrder = studyOrder(cards, settings);
        const counts = new Map<string, number>();
        for (const entry of nextOrder) {
          if (entry.id) counts.set(entry.id, (counts.get(entry.id) || 0) + 1);
        }
        repeats.current = new Map([...counts].map(([id, count]) => [id, count - 1]));
        sessionId.current = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        setRatings({}); setOrder(nextOrder); setIndex(0); setFlipped(false);
      }
    } finally { busyRef.current = false; setBusy(false); }
  }

  async function answer(remembered: boolean) {
    if (!card?.id || busyRef.current) return;
    busyRef.current = true; setBusy(true);
    try {
      const count = repeats.current.get(card.id) || 0;
      const willRepeat = settings.mix === "hard" && !remembered && count < 2;
      const nextRatings = { ...ratings, [card.id]: remembered };
      const values = Object.values(nextRatings);
      const summary = order && index + 1 >= order.length && !willRepeat ? {
        sessionId: sessionId.current, learned: values.filter(Boolean).length, total: values.length,
      } : undefined;
      if (await onState({ index: index + 1, result: { cardId: card.id, remembered }, summary })) {
        setRatings(nextRatings);
        if (willRepeat) {
          repeats.current.set(card.id, count + 1);
          setOrder(current => current ? [...current, card] : current);
        }
        setIndex(index + 1); setFlipped(false);
      }
    } finally { busyRef.current = false; setBusy(false); }
  }

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (!card || event.repeat || busyRef.current || /INPUT|TEXTAREA|SELECT/.test(target.tagName)) return;
      if (settings.layout === "horizontal" && rotatedStudyView() &&
        (event.key === "ArrowUp" || event.key === "ArrowDown")) {
        event.preventDefault(); void answer(event.key === "ArrowDown");
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault(); void answer(event.key === "ArrowRight");
      } else if (event.code === "Space" && (target.tagName !== "BUTTON" || target.classList.contains("study-card"))) {
        event.preventDefault(); setFlipped(value => !value);
      }
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });

  function pointerDown(event: PointerEvent<HTMLButtonElement>) {
    suppressClick.current = false;
    if (settings.controls !== "swipe" || busy || event.button !== 0) return;
    drag.current = settings.layout === "horizontal" && rotatedStudyView() ? event.clientY : event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: PointerEvent<HTMLButtonElement>) {
    if (drag.current === null) return;
    const coordinate = settings.layout === "horizontal" && rotatedStudyView() ? event.clientY : event.clientX;
    setOffset(coordinate - drag.current);
  }
  function pointerUp(event: PointerEvent<HTMLButtonElement>) {
    if (drag.current === null) return;
    const coordinate = settings.layout === "horizontal" && rotatedStudyView() ? event.clientY : event.clientX;
    const distance = coordinate - drag.current;
    drag.current = null; setOffset(0);
    if (Math.abs(distance) > 12) suppressClick.current = true;
    if (Math.abs(distance) >= 70) void answer(distance > 0);
  }
  function patch(values: Partial<StudySettings>) { setSettings(current => ({ ...current, ...values })); }
  const choice = <T extends string>(values: readonly T[], labels: Record<T, string>) => values.map(value => ({ value, label: labels[value] }));

  return <dialog ref={dialog} className={`study-dialog ${card ? "study-focus study-active" : ""} ${order && !card ? "study-results-dialog" : ""} ${settings.layout === "horizontal" ? "study-horizontal" : ""}`} aria-label={item.name}
    onCancel={event => event.preventDefault()}>
    <div className="study-layout">
      <header className="study-header">
        {card && order ? <div className="active-progress">
          <span className="progress-count">{index + 1}/{order.length}</span>
          <progress aria-label={t.cardsLabel} value={index + 1} max={order.length}/>
        </div> : <div><small>{item.name}</small><h2>{order ? t.results : t.settings}</h2></div>}
        <button className="study-close" aria-label={t.exit} onClick={async () => {
          await layoutSave.current;
          onClose();
        }}>×</button>
      </header>
      {failure && <p className="editor-error" role="alert">{failure}</p>}
      {!order ? <div className="study-settings">
        <Choices label={t.mix} value={settings.mix} choices={choice(["random", "smart", "hard", "sandwich", "weak", "forgotten"] as const, {
          random: t.random, smart: t.smart, hard: t.hard, sandwich: t.sandwich, weak: t.weak, forgotten: t.forgotten,
        })}
          onChange={mix => patch({ mix })}/>
        <p className="mix-help" aria-live="polite">{t.mixHelp[settings.mix]}</p>
        {settings.mix === "hard" && <Choices label={t.hardBase} value={settings.hardBase}
          choices={choice(["random", "smart"] as const, { random: t.random, smart: t.smart })} onChange={hardBase => patch({ hardBase })}/>}
        <label className="study-check"><input type="checkbox" checked={settings.voice} onChange={event => patch({ voice: event.target.checked })}/>{t.voice}</label>
        <Choices label={t.controls} value={settings.controls} choices={choice(["swipe", "buttons"] as const, { swipe: t.swipe, buttons: t.buttons })}
          onChange={controls => patch({ controls })}/>
        <Choices label={t.first} value={settings.first} choices={choice(["front", "back"] as const, { front: t.front, back: t.back })}
          onChange={first => patch({ first })}/>
        <div className="mobile-study-layout">
          <Choices label={t.layout} value={settings.layout || "vertical"}
            choices={choice(["vertical", "horizontal"] as const, { vertical: t.vertical, horizontal: t.horizontal })}
            onChange={layout => {
              const next = { ...settings, layout };
              setSettings(next);
              rememberStudyLayout(item.id, layout);
              layoutSave.current = onState({ settings: next });
            }}/>
          <p className="mix-help">{t.layoutHelp}</p>
        </div>
        <label className="mascot-select">{t.mascot}<select value={settings.mascot} onChange={() => {}}><option value="none">{t.none}</option></select></label>
        <button className="school-primary study-start" disabled={busy} onClick={() => void start()}>{t.start}</button>
      </div> : !card ? <SessionResults language={language} learned={Object.values(ratings).filter(Boolean).length}
        total={Object.keys(ratings).length} busy={busy}
        onRepeat={() => void start()}
        onSettings={() => { setOrder(null); setIndex(0); setFlipped(false); }}
        onMissed={() => {
          const missed = item.cards.filter(entry => entry.id && ratings[entry.id] === false);
          void start(missed.length ? missed : item.cards);
        }}/> : <>
        <div className="study-stage">
          <div className={`drag-label ${offset < 0 ? "drag-practice" : "drag-learned"}`} style={{ opacity: Math.min(1, Math.abs(offset) / 100) }} aria-hidden="true">
            <StudyIcon name={offset < 0 ? "practice" : "learned"}/> {offset < 0 ? t.practice : t.learned}
          </div>
          <button ref={cardButton} className={`study-card ${flipped ? "turned" : ""} ${settings.controls === "swipe" ? "swipe-enabled" : ""}`}
            style={{ transform: offset ? `translateX(${offset}px) rotate(${offset / 24}deg)` : undefined }}
            disabled={busy}
            onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp}
            onPointerCancel={() => { drag.current = null; setOffset(0); }}
            onClick={() => {
              if (suppressClick.current) { suppressClick.current = false; return; }
              setFlipped(value => !value);
            }} aria-label={`${t.flip} · ${card[side] || t.imageAlt}`}>
            <span className="flip-inner">
              <span className="flip-face flip-front" aria-hidden={flipped}>
                <small><StudyIcon name={settings.first}/> {t[settings.first]}</small><CardFace card={card} side={settings.first} imageAlt={t.imageAlt}/><span><StudyIcon name="flip"/> {t.flip}</span>
              </span>
              <span className="flip-face flip-back" aria-hidden={!flipped}>
                <small><StudyIcon name={reverseSide}/> {t[reverseSide]}</small><CardFace card={card} side={reverseSide} imageAlt={t.imageAlt}/><span><StudyIcon name="flip"/> {t.flip}</span>
              </span>
            </span>
          </button>
        </div>
        {settings.controls === "buttons" && <div className="study-responses">
          <button className="response-practice" disabled={busy} onClick={() => void answer(false)}><StudyIcon name="practice"/> {t.practice}</button>
          <button className="response-learned" disabled={busy} onClick={() => void answer(true)}>{t.learned} <StudyIcon name="learned"/></button>
        </div>}
        <p className="keyboard-hint">{t.hint}</p>
      </>}
    </div>
  </dialog>;
}
