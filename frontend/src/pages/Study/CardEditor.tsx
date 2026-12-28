import { useId, useState } from "react";
import type { Card, FaceOptions } from "../../services/schoolCaseApi";
import type { Language } from "../../i18n/translations";
import { schoolCopy } from "../SchoolCase/schoolCopy";
import { studyCopy } from "./studyCopy";
import { faceOptions, imageData } from "./studyData";

export function CardEditor({ card, index, language, onChange, onRemove }: {
  card: Card; index: number; language: Language; onChange: (card: Card) => void; onRemove?: () => void;
}) {
  const s = schoolCopy[language];
  return <fieldset className="card-editor">
    <legend>{s.card} {index + 1}</legend>
    {(["front", "back"] as const).map(side => <FaceEditor key={side} card={card} side={side} language={language}
      onChange={next => onChange(next)}/>)}
    {onRemove && <button className="remove-card" type="button" onClick={onRemove}>{s.remove}</button>}
  </fieldset>;
}

function FaceEditor({ card, side, language, onChange }: {
  card: Card; side: "front" | "back"; language: Language; onChange: (card: Card) => void;
}) {
  const t = studyCopy[language];
  const languageListId = useId();
  const optionsKey = side === "front" ? "frontOptions" : "backOptions";
  const options = faceOptions(card[optionsKey]);
  const [imageError, setImageError] = useState(false);
  const [loading, setLoading] = useState(false);
  function update(patch: Partial<FaceOptions>) {
    onChange({ ...card, [optionsKey]: { ...options, ...patch } });
  }
  return <div className="face-editor">
    <strong>{t[side]}</strong>
    <div className="face-tools">
      {(["text", "image"] as const).map(kind => <button key={kind} type="button"
        className="school-outline" aria-pressed={options.kind === kind}
        onClick={() => update({ kind, speak: kind === "image" ? false : options.speak })}>{t[kind]}</button>)}
    </div>
    {options.kind === "text" ? <>
      <textarea aria-label={t[side]} value={card[side]} maxLength={2000} required rows={2}
        onChange={event => onChange({ ...card, [side]: event.target.value })}/>
      <div className="face-tools">
        {(["bold", "italic", "underline"] as const).map(style => <button key={style} type="button"
          className="school-outline" aria-pressed={options[style]} onClick={() => update({ [style]: !options[style] })}>{t[style]}</button>)}
        <label className="color-control">{t.color}<input type="color" value={options.color} onChange={event => update({ color: event.target.value })}/></label>
      </div>
      <label className="speech-language">{t.language}
        <input value={options.language} list={languageListId} pattern="auto|[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8}){0,3}"
          required onChange={event => update({ language: event.target.value })}/>
        <datalist id={languageListId}>
          {["auto", "en-US", "ko-KR", "es-ES", "ja-JP", "fr-FR", "de-DE", "zh-CN"].map(lang => <option key={lang} value={lang}/>)}
        </datalist>
      </label>
      <label className="check-label"><input type="checkbox" checked={options.speak} onChange={event => update({ speak: event.target.checked })}/>{t.speak}</label>
    </> : <>
      {options.image && <img className="editor-image" src={options.image} alt={t.imageAlt}/>}
      <label className="image-upload">{t.chooseImage}
        <input type="file" accept="image/png,image/jpeg,image/webp" disabled={loading} onChange={async event => {
          const file = event.target.files?.[0];
          if (!file) return;
          setLoading(true); setImageError(false);
          try { update({ image: await imageData(file) }); }
          catch { setImageError(true); }
          finally { setLoading(false); event.target.value = ""; }
        }}/>
      </label>
      {imageError && <p className="editor-error" role="alert">{t.imageError}</p>}
    </>}
  </div>;
}
