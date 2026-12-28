import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Language } from "../../i18n/translations";
import type { Card, SetItem, StudySettings } from "../../services/schoolCaseApi";
import { schoolCopy } from "../SchoolCase/schoolCopy";
import { studyCopy } from "./studyCopy";
import { defaultSettings, studyOrder } from "./studyData";
import { CardFace } from "./CardFace";
import { readFace } from "./studyData";
import "./Study.css";

export type StudyUpdate = {
  index?: number; settings?: StudySettings; result?: { cardId: string; remembered: boolean };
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
  const s = schoolCopy[language];
  const dialog = useRef<HTMLDialogElement>(null);
  const cardButton = useRef<HTMLButtonElement>(null);
  const [settings, setSettings] = useState<StudySettings>({ ...defaultSettings, ...item.studySettings });
  const [order, setOrder] = useState<Card[] | null>(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const repeats = useRef(new Map<string, number>());
  const drag = useRef<number | null>(null);
  const suppressClick = useRef(false);
  const card = order?.[index];
  const side = flipped ? (settings.first === "front" ? "back" : "front") : settings.first;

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

  async function start() {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true);
    try {
      if (await onState({ settings, index: 0 })) {
        const nextOrder = studyOrder(item.cards, settings);
        const counts = new Map<string, number>();
        for (const entry of nextOrder) {
          if (entry.id) counts.set(entry.id, (counts.get(entry.id) || 0) + 1);
        }
        repeats.current = new Map([...counts].map(([id, count]) => [id, count - 1]));
        setOrder(nextOrder); setIndex(0); setFlipped(false);
      }
    } finally { busyRef.current = false; setBusy(false); }
  }

  async function answer(remembered: boolean) {
    if (!card?.id || busyRef.current) return;
    busyRef.current = true; setBusy(true);
    try {
      if (await onState({ index: index + 1, result: { cardId: card.id, remembered } })) {
        const count = repeats.current.get(card.id) || 0;
        if (settings.mix === "hard" && !remembered && count < 2) {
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
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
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
    drag.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: PointerEvent<HTMLButtonElement>) {
    if (drag.current === null) return;
    setOffset(event.clientX - drag.current);
  }
  function pointerUp(event: PointerEvent<HTMLButtonElement>) {
    if (drag.current === null) return;
    const distance = event.clientX - drag.current;
    drag.current = null; setOffset(0);
    if (Math.abs(distance) > 12) suppressClick.current = true;
    if (Math.abs(distance) >= 70) void answer(distance > 0);
  }
  function patch(values: Partial<StudySettings>) { setSettings(current => ({ ...current, ...values })); }
  const choice = <T extends string>(values: readonly T[], labels: Record<T, string>) => values.map(value => ({ value, label: labels[value] }));

  return <dialog ref={dialog} className={`study-dialog ${order ? "study-focus" : ""}`} aria-label={item.name}
    onCancel={event => event.preventDefault()}>
    <div className="study-layout">
      <header className="study-header">
        <div><small>{item.name}</small><h2>{order ? s.study : t.settings}</h2></div>
        <button className="study-close" aria-label={t.exit} onClick={onClose}>×</button>
      </header>
      {failure && <p className="editor-error" role="alert">{failure}</p>}
      {!order ? <div className="study-settings">
        <Choices label={t.mix} value={settings.mix} choices={choice(["random", "smart", "hard"] as const, { random: t.random, smart: t.smart, hard: t.hard })}
          onChange={mix => patch({ mix })}/>
        {settings.mix === "hard" && <Choices label={t.hardBase} value={settings.hardBase}
          choices={choice(["random", "smart"] as const, { random: t.random, smart: t.smart })} onChange={hardBase => patch({ hardBase })}/>}
        <label className="study-check"><input type="checkbox" checked={settings.voice} onChange={event => patch({ voice: event.target.checked })}/>{t.voice}</label>
        <Choices label={t.controls} value={settings.controls} choices={choice(["swipe", "buttons"] as const, { swipe: t.swipe, buttons: t.buttons })}
          onChange={controls => patch({ controls })}/>
        <Choices label={t.first} value={settings.first} choices={choice(["front", "back"] as const, { front: t.front, back: t.back })}
          onChange={first => patch({ first })}/>
        <label className="mascot-select">{t.mascot}<select value={settings.mascot} onChange={() => {}}><option value="none">{t.none}</option></select></label>
        <button className="school-primary study-start" disabled={busy} onClick={() => void start()}>{t.start}</button>
      </div> : !card ? <div className="study-done"><h3>{t.done}</h3>
        <button className="school-primary" onClick={() => { setOrder(null); setIndex(0); setFlipped(false); }}>{t.again}</button>
        <button className="school-outline" onClick={onClose}>{s.close}</button>
      </div> : <>
        <div className="study-progress"><span>{index + 1} / {order.length}</span><progress value={index + 1} max={order.length}/></div>
        <div className="study-stage">
          <div className={`drag-label ${offset < 0 ? "drag-practice" : "drag-learned"}`} style={{ opacity: Math.min(1, Math.abs(offset) / 100) }} aria-hidden="true">
            {offset < 0 ? t.practice : t.learned}
          </div>
          <button ref={cardButton} className={`study-card ${flipped ? "turned" : ""} ${settings.controls === "swipe" ? "swipe-enabled" : ""}`}
            style={{ transform: offset ? `translateX(${offset}px) rotate(${offset / 24}deg)` : undefined }}
            disabled={busy}
            onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp}
            onPointerCancel={() => { drag.current = null; setOffset(0); }}
            onClick={() => {
              if (suppressClick.current) { suppressClick.current = false; return; }
              setFlipped(value => !value);
            }} aria-label={t.flip}>
            <small>{t[side]}</small><CardFace card={card} side={side} imageAlt={t.imageAlt}/><span>{t.flip}</span>
          </button>
        </div>
        {settings.controls === "buttons" && <div className="study-responses">
          <button className="response-practice" disabled={busy} onClick={() => void answer(false)}>← {t.practice}</button>
          <button className="response-learned" disabled={busy} onClick={() => void answer(true)}>{t.learned} →</button>
        </div>}
        <p className="keyboard-hint">{t.hint}</p>
      </>}
    </div>
  </dialog>;
}
