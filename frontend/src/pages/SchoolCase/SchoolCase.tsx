import { useEffect, useRef, useState, type ReactNode } from 'react'
import { schoolCopy } from './schoolCopy'
import type { Language } from '../../i18n/translations'
import './SchoolCase.css'

type Card = { front: string; back: string }
type SetItem = { id: string; name: string; cards: Card[]; color: number; example?: boolean }
type Modal = { type: 'edit'; item?: SetItem } | { type: 'delete'; item: SetItem } | { type: 'study'; item: SetItem } | null

const examples: SetItem[] = [
  { id: 'ko', name: '한국어 · Korean', color: 0, cards: [{ front: '학교', back: 'School' }, { front: '책', back: 'Book' }] },
  { id: 'en', name: 'English vocabulary', color: 1, cards: [{ front: 'Library', back: 'Biblioteca' }, { front: 'Notebook', back: 'Cuaderno' }] },
  { id: 'ja', name: '日本語 · Japanese', color: 2, cards: [{ front: '水', back: 'Water' }, { front: '空', back: 'Sky' }] },
  { id: 'es', name: 'Español · Verbos', color: 3, cards: [{ front: 'Aprender', back: 'To learn' }, { front: 'Leer', back: 'To read' }] },
  { id: 'bio', name: 'Biology', color: 2, cards: [{ front: 'Cell', back: 'The basic unit of life' }, { front: 'DNA', back: 'Genetic material' }] },
  { id: 'math', name: 'Mathematics', color: 0, cards: [{ front: 'Triangle', back: 'A polygon with three sides' }, { front: 'Radius', back: 'Distance from the center to the edge of a circle' }] },
  { id: 'history', name: 'History notes', color: 3, cards: [{ front: 'Archive', back: 'A collection of historical records' }, { front: 'Chronology', back: 'The order of events in time' }] },
  { id: 'geo', name: 'Geography', color: 1, cards: [{ front: 'Equator', back: 'The line at 0° latitude' }, { front: 'Peninsula', back: 'Land surrounded by water on three sides' }] },
].map(item => ({ ...item, example: true }))

const storageKey = 'cll-school-case-preview-v1'
const progressKey = 'cll-school-case-progress-v1'

function readSets(): SetItem[] {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved) {
      const parsed: unknown = JSON.parse(saved)
      if (Array.isArray(parsed) && parsed.every(item =>
        item && typeof item.id === 'string' && typeof item.name === 'string' &&
        Number.isInteger(item.color) && item.color >= 0 && item.color < 4 &&
        Array.isArray(item.cards) && item.cards.length > 0 &&
        item.cards.every((card: Card) => card && typeof card.front === 'string' && typeof card.back === 'string')
      )) return parsed as SetItem[]
    }
  } catch { /* Storage may be unavailable. */ }
  return examples
}

function readProgress(): Record<string, number> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(progressKey) || '{}')
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, number>
  } catch { /* Storage may be unavailable. */ }
  return {}
}

function SmallIcon({ name }: { name: 'plus' | 'edit' | 'delete' | 'close' | 'flip' | 'arrow' }) {
  const paths = {
    plus: <path d="M12 5v14M5 12h14"/>,
    edit: <><path d="m4 20 4-1 12-12-3-3L5 16Z"/><path d="m14 7 3 3"/></>,
    delete: <><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 10v7m4-7v7"/></>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
    flip: <path d="M20 9a8 8 0 0 0-14-4L3 8m0-5v5h5M4 15a8 8 0 0 0 14 4l3-3m0 5v-5h-5"/>,
    arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  }
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

function DeckArt({ color }: { color: number }) {
  const accents = ['#b6d7ea', '#b9d7c3', '#e9b4b2', '#c6cdd7']
  return <svg className="deck-art" viewBox="0 0 240 135" aria-hidden="true">
    <g stroke="#40546b" strokeWidth="1.6" strokeLinejoin="round">
      <rect x="36" y="39" width="163" height="76" rx="8" fill="#a9b4c0"/>
      <rect x="36" y="33" width="163" height="76" rx="8" fill="#d2dae2"/>
      <rect x="36" y="27" width="163" height="76" rx="8" fill="#fdfefe"/>
      <path d="M47 90h140" stroke="#d4dce5"/>
      <path d="M55 44h112M55 54h87M55 64h103" stroke="#bdcbd7" strokeWidth="2" strokeLinecap="round"/>
      <path d="M151 27h20v76h-20z" fill={accents[color]} stroke="#708298"/>
      <path d="M155 32v66m12-66v66" stroke="#ffffff" strokeOpacity=".55"/>
      <circle cx="49" cy="36" r="3" fill="#879aaf" stroke="none"/>
    </g>
  </svg>
}

function ModalFrame({ children, onClose, title, close }: { children: ReactNode; onClose: () => void; title: string; close: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = ref.current
    element?.showModal()
    return () => { if (element?.open) element.close() }
  }, [])
  return <dialog ref={ref} className="school-dialog" aria-label={title} onCancel={event => { event.preventDefault(); onClose() }}
    onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <div className="school-dialog-inner">
      <button className="school-close" type="button" aria-label={close} onClick={onClose}><SmallIcon name="close"/></button>
      <h2>{title}</h2>{children}
    </div>
  </dialog>
}

function SetEditor({ item, t, onClose, onSave }: {
  item?: SetItem; t: typeof schoolCopy.en; onClose: () => void; onSave: (name: string, cards: Card[]) => void
}) {
  const [name, setName] = useState(item?.name || '')
  const [cards, setCards] = useState<Card[]>(item ? item.cards.map(card => ({ ...card })) : [{ front: '', back: '' }])
  const [error, setError] = useState(false)
  function updateCard(index: number, side: keyof Card, value: string) {
    setCards(current => current.map((card, i) => i === index ? { ...card, [side]: value } : card))
  }
  return <ModalFrame title={item ? t.editTitle : t.createTitle} close={t.close} onClose={onClose}>
    <form className="set-editor" onSubmit={event => {
      event.preventDefault()
      const clean = cards.map(card => ({ front: card.front.trim(), back: card.back.trim() }))
      if (!name.trim() || clean.some(card => !card.front || !card.back)) { setError(true); return }
      onSave(name.trim(), clean)
    }}>
      <label>{t.setName}<input value={name} maxLength={80} onChange={event => setName(event.target.value)} required autoFocus/></label>
      <div className="editor-cards">{cards.map((card, index) => <fieldset key={index}>
        <legend>{t.card} {index + 1}</legend>
        <label>{t.front}<textarea value={card.front} maxLength={2000} onChange={event => updateCard(index, 'front', event.target.value)} required rows={2}/></label>
        <label>{t.back}<textarea value={card.back} maxLength={2000} onChange={event => updateCard(index, 'back', event.target.value)} required rows={2}/></label>
        {cards.length > 1 && <button className="remove-card" type="button" onClick={() => setCards(current => current.filter((_, i) => i !== index))}><SmallIcon name="delete"/> {t.remove}</button>}
      </fieldset>)}</div>
      <button className="school-outline" type="button" onClick={() => setCards(current => [...current, { front: '', back: '' }])}><SmallIcon name="plus"/> {t.add}</button>
      {error && <p className="editor-error" role="alert">{t.required}</p>}
      <div className="dialog-actions"><button className="school-outline" type="button" onClick={onClose}>{t.cancel}</button><button className="school-primary" type="submit">{t.save}</button></div>
    </form>
  </ModalFrame>
}

function StudySession({ item, t, initial, onProgress, onClose }: {
  item: SetItem; t: typeof schoolCopy.en; initial: number; onProgress: (index: number) => void; onClose: () => void
}) {
  const [index, setIndex] = useState(Math.max(0, Math.min(initial, item.cards.length)))
  const [flipped, setFlipped] = useState(false)
  const complete = index >= item.cards.length
  function move(next: number) { setIndex(next); setFlipped(false); onProgress(next) }
  return <ModalFrame title={item.name} close={t.close} onClose={onClose}>
    {complete ? <div className="study-done"><p>{t.done}</p><button className="school-primary" onClick={() => move(0)}>{t.again}</button></div> : <>
      <div className="study-progress"><span>{index + 1} / {item.cards.length}</span><progress value={index + 1} max={item.cards.length}/></div>
      <button className={`study-card ${flipped ? 'turned' : ''}`} onClick={() => setFlipped(!flipped)} aria-label={t.flip}>
        <small>{flipped ? t.back : t.front}</small><strong>{flipped ? item.cards[index].back : item.cards[index].front}</strong><span><SmallIcon name="flip"/> {t.flip}</span>
      </button>
      <div className="dialog-actions">
        <button className="school-outline" disabled={index === 0} onClick={() => move(index - 1)}>{t.previous}</button>
        <button className="school-primary" onClick={() => move(index + 1)}>{index + 1 === item.cards.length ? t.finish : t.next} <SmallIcon name="arrow"/></button>
      </div>
    </>}
  </ModalFrame>
}

export default function SchoolCase({ language }: { language: Language }) {
  const t = schoolCopy[language]
  const [sets, setSets] = useState<SetItem[]>(readSets)
  const [progress, setProgress] = useState<Record<string, number>>(readProgress)
  const [modal, setModal] = useState<Modal>(null)
  function saveSets(next: SetItem[]) {
    setSets(next)
    try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch { /* Storage may be unavailable. */ }
  }
  function saveProgress(next: Record<string, number>) {
    setProgress(next)
    try { localStorage.setItem(progressKey, JSON.stringify(next)) } catch { /* Storage may be unavailable. */ }
  }
  function saveSet(name: string, cards: Card[]) {
    if (modal?.type !== 'edit') return
    const item = modal.item
    if (item) {
      saveSets(sets.map(set => set.id === item.id ? { ...set, name, cards } : set))
      const next = { ...progress }; delete next[item.id]; saveProgress(next)
    } else {
      saveSets([...sets, { id: crypto.randomUUID(), name, cards, color: sets.length % 4 }])
    }
    setModal(null)
  }
  function deleteSet(item: SetItem) {
    saveSets(sets.filter(set => set.id !== item.id))
    const next = { ...progress }; delete next[item.id]; saveProgress(next)
    setModal(null)
  }
  return <main className="school-page">
    <div className="page-width school-content">
      <div className="school-heading">
        <div><div className="school-kicker"><span/> CLL</div><h1>{t.title}</h1><p>{t.intro}</p></div>
        <button className="school-primary" onClick={() => setModal({ type: 'edit' })}><SmallIcon name="plus"/> {t.create}</button>
      </div>
      <div className="shelf-heading"><h2>{t.sets}</h2><span>{sets.length}</span></div>
      {sets.length ? <div className="school-grid">{sets.map(item => <article className="deck-tile" key={item.id}>
        <button className={`deck-open deck-color-${item.color}`} onClick={() => setModal({ type: 'study', item })} aria-label={`${t.study}: ${item.name}`}>
          <DeckArt color={item.color}/>
          <strong>{item.name}</strong><small>{item.cards.length} {t.cards}</small>
        </button>
        <div className="deck-actions">
          <button onClick={() => setModal({ type: 'edit', item })}><SmallIcon name="edit"/> {t.edit}</button>
          <button onClick={() => setModal({ type: 'delete', item })}><SmallIcon name="delete"/> {t.remove}</button>
        </div>
      </article>)}</div> : <div className="school-empty">
        <img src="/logo.png" alt="" width="120" height="120"/><h2>{t.empty}</h2><p>{t.emptyText}</p>
        <button className="school-primary" onClick={() => setModal({ type: 'edit' })}><SmallIcon name="plus"/> {t.create}</button>
      </div>}
      <p className="local-note">{t.local}</p>
    </div>
    {modal?.type === 'edit' && <SetEditor key={modal.item?.id || 'new'} item={modal.item} t={t} onClose={() => setModal(null)} onSave={saveSet}/>}
    {modal?.type === 'delete' && <ModalFrame title={t.deleteTitle} close={t.close} onClose={() => setModal(null)}>
      <p className="delete-description">{t.deleteText} <strong>{modal.item.name}</strong></p>
      <div className="dialog-actions"><button className="school-outline" onClick={() => setModal(null)}>{t.cancel}</button><button className="school-danger" onClick={() => deleteSet(modal.item)}>{t.remove}</button></div>
    </ModalFrame>}
    {modal?.type === 'study' && <StudySession key={modal.item.id} item={modal.item} t={t} initial={progress[modal.item.id] || 0}
      onProgress={index => saveProgress({ ...progress, [modal.item.id]: index })} onClose={() => setModal(null)}/>}
  </main>
}
