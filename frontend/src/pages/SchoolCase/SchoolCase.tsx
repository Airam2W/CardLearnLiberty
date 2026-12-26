import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { schoolCopy } from "./schoolCopy";
import { statusCopy } from "./schoolStatusCopy";
import type { Language } from "../../i18n/translations";
import { ApiError, SessionExpiredError } from "../../services/authApi";
import * as api from "../../services/schoolCaseApi";
import type {
  Card,
  SchoolCaseData,
  SetItem,
} from "../../services/schoolCaseApi";
import "./SchoolCase.css";

type Modal =
  | { type: "edit"; item?: SetItem }
  | { type: "delete"; item: SetItem }
  | { type: "study"; item: SetItem }
  | null;

function SmallIcon({
  name,
}: {
  name: "plus" | "edit" | "delete" | "close" | "flip" | "arrow";
}) {
  const paths = {
    plus: <path d="M12 5v14M5 12h14" />,
    edit: (
      <>
        <path d="m4 20 4-1 12-12-3-3L5 16Z" />
        <path d="m14 7 3 3" />
      </>
    ),
    delete: (
      <>
        <path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 10v7m4-7v7" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    flip: (
      <path d="M20 9a8 8 0 0 0-14-4L3 8m0-5v5h5M4 15a8 8 0 0 0 14 4l3-3m0 5v-5h-5" />
    ),
    arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  };
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function DeckArt({ color }: { color: number }) {
  const accents = ["#b6d7ea", "#b9d7c3", "#e9b4b2", "#c6cdd7"];
  return (
    <svg className="deck-art" viewBox="0 0 240 135" aria-hidden="true">
      <g stroke="#40546b" strokeWidth="1.6" strokeLinejoin="round">
        <rect x="36" y="39" width="163" height="76" rx="8" fill="#a9b4c0" />
        <rect x="36" y="33" width="163" height="76" rx="8" fill="#d2dae2" />
        <rect x="36" y="27" width="163" height="76" rx="8" fill="#fdfefe" />
        <path d="M47 90h140" stroke="#d4dce5" />
        <path
          d="M55 44h112M55 54h87M55 64h103"
          stroke="#bdcbd7"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path d="M151 27h20v76h-20z" fill={accents[color]} stroke="#708298" />
        <path d="M155 32v66m12-66v66" stroke="#ffffff" strokeOpacity=".55" />
        <circle cx="49" cy="36" r="3" fill="#879aaf" stroke="none" />
      </g>
    </svg>
  );
}

function ModalFrame({
  children,
  onClose,
  title,
  close,
}: {
  children: ReactNode;
  onClose: () => void;
  title: string;
  close: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = ref.current;
    element?.showModal();
    return () => {
      if (element?.open) element.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="school-dialog"
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="school-dialog-inner">
        <button
          className="school-close"
          type="button"
          aria-label={close}
          onClick={onClose}
        >
          <SmallIcon name="close" />
        </button>
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}

function SetEditor({
  item,
  t,
  maxCards,
  limitText,
  savingText,
  saving,
  failure,
  onClose,
  onSave,
}: {
  item?: SetItem;
  t: typeof schoolCopy.en;
  maxCards: number;
  limitText: string;
  savingText: string;
  saving: boolean;
  failure: string;
  onClose: () => void;
  onSave: (name: string, cards: Card[]) => void;
}) {
  const [name, setName] = useState(item?.name || "");
  const [cards, setCards] = useState<Card[]>(
    item
      ? item.cards.map(({ front, back }) => ({ front, back }))
      : [{ front: "", back: "" }],
  );
  const [error, setError] = useState(false);
  function updateCard(index: number, side: keyof Card, value: string) {
    setCards((current) =>
      current.map((card, i) =>
        i === index ? { ...card, [side]: value } : card,
      ),
    );
  }
  return (
    <ModalFrame
      title={item ? t.editTitle : t.createTitle}
      close={t.close}
      onClose={onClose}
    >
      <form
        className="set-editor"
        onSubmit={(event) => {
          event.preventDefault();
          const clean = cards.map((card) => ({
            front: card.front.trim(),
            back: card.back.trim(),
          }));
          if (!name.trim() || clean.some((card) => !card.front || !card.back)) {
            setError(true);
            return;
          }
          setError(false);
          onSave(name.trim(), clean);
        }}
      >
        <label>
          {t.setName}
          <input
            value={name}
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
            required
            autoFocus
          />
        </label>
        <div className="editor-cards">
          {cards.map((card, index) => (
            <fieldset key={index}>
              <legend>
                {t.card} {index + 1}
              </legend>
              <label>
                {t.front}
                <textarea
                  value={card.front}
                  maxLength={2000}
                  onChange={(event) =>
                    updateCard(index, "front", event.target.value)
                  }
                  required
                  rows={2}
                />
              </label>
              <label>
                {t.back}
                <textarea
                  value={card.back}
                  maxLength={2000}
                  onChange={(event) =>
                    updateCard(index, "back", event.target.value)
                  }
                  required
                  rows={2}
                />
              </label>
              {cards.length > 1 && (
                <button
                  className="remove-card"
                  type="button"
                  onClick={() =>
                    setCards((current) => current.filter((_, i) => i !== index))
                  }
                >
                  <SmallIcon name="delete" /> {t.remove}
                </button>
              )}
            </fieldset>
          ))}
        </div>
        <button
          className="school-outline"
          type="button"
          disabled={cards.length >= maxCards}
          onClick={() =>
            setCards((current) => [...current, { front: "", back: "" }])
          }
        >
          <SmallIcon name="plus" /> {t.add}
        </button>
        {cards.length >= maxCards && <p role="status">{limitText}</p>}
        {error && (
          <p className="editor-error" role="alert">
            {t.required}
          </p>
        )}
        {failure && (
          <p className="editor-error" role="alert">
            {failure}
          </p>
        )}
        <div className="dialog-actions">
          <button className="school-outline" type="button" onClick={onClose}>
            {t.cancel}
          </button>
          <button className="school-primary" type="submit" disabled={saving}>
            {saving ? savingText : t.save}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

function StudySession({
  item,
  t,
  failure,
  onProgress,
  onClose,
}: {
  item: SetItem;
  t: typeof schoolCopy.en;
  failure: string;
  onProgress: (index: number) => void;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(
    Math.max(0, Math.min(item.progress, item.cards.length)),
  );
  const [flipped, setFlipped] = useState(false);
  const complete = index >= item.cards.length;
  function move(next: number) {
    setIndex(next);
    setFlipped(false);
    onProgress(next);
  }
  return (
    <ModalFrame title={item.name} close={t.close} onClose={onClose}>
      {failure && (
        <p className="editor-error" role="alert">
          {failure}
        </p>
      )}
      {complete ? (
        <div className="study-done">
          <p>{t.done}</p>
          <button className="school-primary" onClick={() => move(0)}>
            {t.again}
          </button>
        </div>
      ) : (
        <>
          <div className="study-progress">
            <span>
              {index + 1} / {item.cards.length}
            </span>
            <progress value={index + 1} max={item.cards.length} />
          </div>
          <button
            className={`study-card ${flipped ? "turned" : ""}`}
            onClick={() => setFlipped(!flipped)}
            aria-label={t.flip}
          >
            <small>{flipped ? t.back : t.front}</small>
            <strong>
              {flipped ? item.cards[index].back : item.cards[index].front}
            </strong>
            <span>
              <SmallIcon name="flip" /> {t.flip}
            </span>
          </button>
          <div className="dialog-actions">
            <button
              className="school-outline"
              disabled={index === 0}
              onClick={() => move(index - 1)}
            >
              {t.previous}
            </button>
            <button className="school-primary" onClick={() => move(index + 1)}>
              {index + 1 === item.cards.length ? t.finish : t.next}{" "}
              <SmallIcon name="arrow" />
            </button>
          </div>
        </>
      )}
    </ModalFrame>
  );
}

export default function SchoolCase({
  language,
  onSessionExpired,
}: {
  language: Language;
  onSessionExpired: () => void;
}) {
  const t = schoolCopy[language];
  const s = statusCopy[language];
  const [data, setData] = useState<SchoolCaseData | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<"" | "actionError" | "limitReached">(
    "",
  );
  const [modal, setModal] = useState<Modal>(null);
  // Requests run one after another so an older response never replaces a newer one.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const expire = useRef(onSessionExpired);

  // ✅ Actualiza el ref dentro de un useEffect, nunca durante el render
  useEffect(() => {
    expire.current = onSessionExpired;
  }, [onSessionExpired]);

  const load = useCallback(() => {
    api
      .getSchoolCase()
      .then((result) => {
        setLoadFailed(false);
        setData(result);
      })
      .catch((error) => {
        if (
          error instanceof SessionExpiredError ||
          (error instanceof ApiError && error.status === 401)
        )
          expire.current();
        else setLoadFailed(true);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function handleRetry() {
    setLoadFailed(false);
    load();
  }

  function run(action: () => Promise<SchoolCaseData>) {
    const result = queue.current.then(async () => {
      setFailure("");
      try {
        setData(await action());
        return true;
      } catch (error) {
        if (
          error instanceof SessionExpiredError ||
          (error instanceof ApiError && error.status === 401)
        )
          expire.current();
        else
          setFailure(
            error instanceof ApiError && error.status === 409
              ? "limitReached"
              : "actionError",
          );
        return false;
      }
    });
    queue.current = result;
    return result;
  }
  async function change(action: () => Promise<SchoolCaseData>) {
    setSaving(true);
    if (await run(action)) setModal(null);
    setSaving(false);
  }
  function open(next: Modal) {
    setFailure("");
    setModal(next);
  }
  function close() {
    if (!saving) open(null);
  }

  if (!data)
    return (
      <main className="school-page">
        <div className="page-width school-content">
          <div className="school-empty">
            <p role="status">{loadFailed ? s.loadError : s.loading}</p>
            {loadFailed && (
              <button className="school-primary" onClick={handleRetry}>
                {s.retry}
              </button>
            )}
          </div>
        </div>
      </main>
    );

  const { sets, cardCount, limit } = data;
  const full = cardCount >= limit;
  const error = failure ? s[failure] : "";
  const create = (
    <button
      className="school-primary"
      disabled={full}
      onClick={() => open({ type: "edit" })}
    >
      <SmallIcon name="plus" /> {t.create}
    </button>
  );
  const editing = modal?.type === "edit" ? modal.item : undefined;

  return (
    <main className="school-page">
      <div className="page-width school-content">
        <div className="school-heading">
          <div>
            <div className="school-kicker">
              <span /> CLL
            </div>
            <h1>{t.title}</h1>
            <p>{t.intro}</p>
          </div>
          {create}
        </div>
        <div className="shelf-heading">
          <h2>{t.sets}</h2>
          <span>{sets.length}</span>
          <span>
            {cardCount} / {limit} {t.cards}
          </span>
        </div>
        {full && <p role="status">{s.limitReached}</p>}
        {sets.length ? (
          <div className="school-grid">
            {sets.map((item) => (
              <article className="deck-tile" key={item.id}>
                <button
                  className={`deck-open deck-color-${item.color}`}
                  onClick={() => open({ type: "study", item })}
                  aria-label={`${t.study}: ${item.name}`}
                >
                  <DeckArt color={item.color} />
                  <strong>{item.name}</strong>
                  <small>
                    {item.cards.length} {t.cards}
                  </small>
                </button>
                <div className="deck-actions">
                  <button onClick={() => open({ type: "edit", item })}>
                    <SmallIcon name="edit" /> {t.edit}
                  </button>
                  <button onClick={() => open({ type: "delete", item })}>
                    <SmallIcon name="delete" /> {t.remove}
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="school-empty">
            <img
              src="./public/case-empty.png"
              alt=""
              width="120"
              height="120"
            />
            <h2>{t.empty}</h2>
            <p>{t.emptyText}</p>
            {create}
          </div>
        )}
      </div>
      {modal?.type === "edit" && (
        <SetEditor
          key={editing?.id || "new"}
          item={editing}
          t={t}
          maxCards={limit - cardCount + (editing?.cards.length || 0)}
          limitText={s.limitReached}
          savingText={s.saving}
          saving={saving}
          failure={error}
          onClose={close}
          onSave={(name, cards) =>
            change(() =>
              editing
                ? api.updateSet(editing.id, name, cards)
                : api.createSet(name, cards),
            )
          }
        />
      )}
      {modal?.type === "delete" && (
        <ModalFrame title={t.deleteTitle} close={t.close} onClose={close}>
          <p className="delete-description">
            {t.deleteText} <strong>{modal.item.name}</strong>
          </p>
          {error && (
            <p className="editor-error" role="alert">
              {error}
            </p>
          )}
          <div className="dialog-actions">
            <button className="school-outline" onClick={close}>
              {t.cancel}
            </button>
            <button
              className="school-danger"
              disabled={saving}
              onClick={() => change(() => api.removeSet(modal.item.id))}
            >
              {t.remove}
            </button>
          </div>
        </ModalFrame>
      )}
      {modal?.type === "study" && (
        <StudySession
          key={modal.item.id}
          item={sets.find((set) => set.id === modal.item.id) || modal.item}
          t={t}
          failure={error}
          onProgress={(index) => {
            run(() => api.saveProgress(modal.item.id, index));
          }}
          onClose={close}
        />
      )}
    </main>
  );
}
