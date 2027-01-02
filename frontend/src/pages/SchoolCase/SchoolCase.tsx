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
import EMPTYCASE from "../../assets/case-empty.png";
import { CardEditor } from "../Study/CardEditor";
import StudySession from "../Study/StudySession";
import { trimFaceRuns } from "../Study/richTextUtils";
import { speechLanguage } from "../Study/studyData";
import { PerformancePanel } from "./PerformancePanel";
import { SharePanel, ImportPanel } from "./SharingPanels";
import DeckVisual from "./DeckVisual";
import { clearShareParam } from "./sharingUtils";
import { schoolToolsCopy } from "./schoolToolsCopy";

type Modal =
  | { type: "edit"; item?: SetItem }
  | { type: "delete"; item: SetItem }
  | { type: "study"; item: SetItem }
  | { type: "performance" | "share"; item: SetItem }
  | { type: "import"; shareId?: string }
  | null;

function SmallIcon({
  name,
}: {
  name: "plus" | "edit" | "delete" | "close" | "flip" | "arrow" | "stats" | "share" | "import" | "limit";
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
    stats: <path d="M4 20h16M7 16v-5m5 5V5m5 11V8" />,
    limit: <><rect x="6" y="4" width="14" height="13" rx="2"/><path d="M4 8v11a2 2 0 0 0 2 2h10M10 9h6m-6 4h4"/></>,
    share: <><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 11 6-4m-6 6 6 4"/></>,
    import: <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" />,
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

function ModalFrame({
  children,
  onClose,
  title,
  close,
  variant,
}: {
  children: ReactNode;
  onClose: () => void;
  title: string;
  close: string;
  variant: "edit" | "delete" | "performance" | "share" | "import";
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
      className={"school-dialog school-dialog-" + variant}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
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
  item, t, language, maxCards, limitText, savingText, saving, failure, onClose, onSave,
}: {
  item?: SetItem; t: typeof schoolCopy.en; language: Language; maxCards: number;
  limitText: string; savingText: string; saving: boolean; failure: string;
  onClose: () => void; onSave: (name: string, cards: Card[]) => void;
}) {
  const [name, setName] = useState(item?.name || "");
  const [cards, setCards] = useState<Card[]>(item ? item.cards.map(card => ({ ...card })) : [{ front: "", back: "" }]);
  const [error, setError] = useState(false);
  return <ModalFrame variant="edit" title={item ? t.editTitle : t.createTitle} close={t.close} onClose={onClose}>
    <form className="set-editor" onSubmit={event => {
      event.preventDefault();
      const clean = cards.map(card => {
        const front = trimFaceRuns(card.front, card.frontOptions);
        const back = trimFaceRuns(card.back, card.backOptions);
        return { ...card, front: front.text, back: back.text,
          frontOptions: front.options ? { ...front.options, language: speechLanguage(front.options.language, language) } : undefined,
          backOptions: back.options ? { ...back.options, language: speechLanguage(back.options.language, language) } : undefined };
      });
      const valid = clean.every(card => (card.frontOptions?.kind === "image" ? !!card.frontOptions.image : !!card.front) &&
        (card.backOptions?.kind === "image" ? !!card.backOptions.image : !!card.back));
      if (!name.trim() || !valid) { setError(true); return; }
      setError(false); onSave(name.trim(), clean);
    }}>
      <label>{t.setName}<input value={name} maxLength={80} onChange={event => setName(event.target.value)} required autoFocus/></label>
      <div className="editor-cards">{cards.map((card, index) => <CardEditor key={card.id || index} card={card} index={index} language={language}
        onChange={next => setCards(current => current.map((entry, i) => i === index ? next : entry))}
        onRemove={cards.length > 1 ? () => setCards(current => current.filter((_, i) => i !== index)) : undefined}/>)}</div>
      <button className="school-outline" type="button" disabled={cards.length >= maxCards}
        onClick={() => setCards(current => [...current, { front: "", back: "" }])}><SmallIcon name="plus"/> {t.add}</button>
      {cards.length >= maxCards && <div className="case-limit-notice compact" role="status">
        <SmallIcon name="limit"/><span>{limitText} ({cards.length}/{maxCards})</span>
      </div>}
      {error && <p className="editor-error" role="alert">{t.required}</p>}
      {failure && <p className="editor-error" role="alert">{failure}</p>}
      <div className="dialog-actions">
        <button className="school-outline" type="button" onClick={onClose}>{t.cancel}</button>
        <button className="school-primary" type="submit" disabled={saving}>{saving ? savingText : t.save}</button>
      </div>
    </form>
  </ModalFrame>;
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
  const tools = schoolToolsCopy[language];
  const [data, setData] = useState<SchoolCaseData | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<"" | "actionError" | "limitReached">(
    "",
  );
  const [modal, setModal] = useState<Modal>(() => {
    const shareId = new URLSearchParams(window.location.search).get("share");
    return shareId ? { type: "import", shareId } : null;
  });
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
    if (await run(action)) {
      if (modal?.type === "import") clearShareParam();
      setModal(null);
    }
    setSaving(false);
  }
  function open(next: Modal) {
    setFailure("");
    setModal(next);
  }
  function close() {
    if (!saving) {
      if (modal?.type === "import") clearShareParam();
      open(null);
    }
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

  const { sets, limit } = data;
  const cardsPerFlashcardLimit = data.cardsPerFlashcardLimit ?? 30;
  const full = sets.length >= limit;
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
            <h1 key={language}>{t.title}</h1>
            <p>{t.intro}</p>
          </div>
          <div className="school-heading-actions">
            <button className="school-outline" onClick={() => open({ type: "import" })}>
              <SmallIcon name="import" /> {tools.import}
            </button>
          </div>
        </div>
        <div className="shelf-heading">
          <h2>{t.sets}</h2>
        </div>
        {full && <div className="case-limit-notice" role="status">
          <SmallIcon name="limit"/><span>{s.limitReached}</span>
        </div>}
        {sets.length ? (
          <div className="school-grid">
            {sets.map((item) => (
              <article className="deck-tile" key={item.id}>
                <button
                  className={`deck-open deck-color-${item.color}`}
                  onClick={() => open({ type: "study", item })}
                  aria-label={`${t.study}: ${item.name}`}
                >
                  <DeckVisual name={item.name} color={item.color} count={item.cards.length} countLabel={t.cards} />
                </button>
                <div className="deck-actions">
                  <button title={tools.performance} aria-label={tools.performance + ": " + item.name}
                    onClick={() => open({ type: "performance", item })}><SmallIcon name="stats" /></button>
                  <button title={tools.share} aria-label={tools.share + ": " + item.name}
                    onClick={() => open({ type: "share", item })}><SmallIcon name="share" /></button>
                  <button title={t.edit} aria-label={t.edit + ": " + item.name} onClick={() => open({ type: "edit", item })}>
                    <SmallIcon name="edit" /> <span className="deck-action-text">{t.edit}</span>
                  </button>
                  <button title={t.remove} aria-label={t.remove + ": " + item.name} onClick={() => open({ type: "delete", item })}>
                    <SmallIcon name="delete" /> <span className="deck-action-text">{t.remove}</span>
                  </button>
                </div>
              </article>
            ))}
            {!full && <button className="add-deck-tile" type="button" aria-label={t.create}
              onClick={() => open({ type: "edit" })}>
              <span aria-hidden="true"><SmallIcon name="plus" /></span>
              <small>{t.create}</small>
            </button>}
          </div>
        ) : (
          <div className="school-empty">
            <img
              src={EMPTYCASE}
              alt=""
              width="120"
              height="120"
            />
            <h2>{t.empty}</h2>
            <p>{t.emptyText}</p>
            {!full && create}
          </div>
        )}
      </div>
      {modal?.type === "edit" && (
        <SetEditor
          key={editing?.id || "new"}
          item={editing}
          t={t}
          language={language}
          maxCards={Math.max(cardsPerFlashcardLimit, editing?.cards.length || 0)}
          limitText={s.cardsLimit}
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
        <ModalFrame variant="delete" title={t.deleteTitle} close={t.close} onClose={close}>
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
      {modal?.type === "performance" && (
        <ModalFrame variant="performance" title={tools.performance} close={t.close} onClose={close}>
          <PerformancePanel item={modal.item} language={language} />
        </ModalFrame>
      )}
      {modal?.type === "share" && (
        <ModalFrame variant="share" title={tools.share} close={t.close} onClose={close}>
          <SharePanel item={modal.item} language={language} />
        </ModalFrame>
      )}
      {modal?.type === "import" && (
        <ModalFrame variant="import" title={tools.import} close={t.close} onClose={close}>
          <ImportPanel language={language} initialId={modal.shareId} remaining={limit - sets.length} cardLimit={cardsPerFlashcardLimit}
            saving={saving} failure={error} onClone={id => void change(() => api.cloneShare(id))} />
        </ModalFrame>
      )}
      {modal?.type === "study" && (
        <StudySession
          key={modal.item.id}
          item={sets.find((set) => set.id === modal.item.id) || modal.item}
          language={language}
          failure={error}
          onState={(update) => run(() => api.saveStudyState(modal.item.id, update))}
          onClose={close}
        />
      )}
    </main>
  );
}
