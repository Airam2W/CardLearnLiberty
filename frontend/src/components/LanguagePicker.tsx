import { useLayoutEffect, useId, useRef, useState } from "react";
import { languages, type Language } from "../i18n/translations";

export default function LanguagePicker({ value, label, onChange, caseStyle = false }: {
  value: Language; label: string; onChange: (value: Language) => void; caseStyle?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const options = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const entries = Object.entries(languages) as [Language, string][];

  useLayoutEffect(() => {
    if (!open) return;
    function position() {
      const menu = root.current;
      if (!menu) return;
      const rect = menu.getBoundingClientRect();
      const width = Math.min(174, window.innerWidth - 24);
      const left = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12));
      const height = menu.querySelector(".language-options")?.getBoundingClientRect().height || 180;
      const below = rect.bottom + 8;
      const top = below + height <= window.innerHeight - 12 ? below : Math.max(12, rect.top - height - 8);
      menu.style.setProperty("--menu-left", left + "px");
      menu.style.setProperty("--menu-top", top + "px");
      menu.style.setProperty("--menu-width", width + "px");
    }
    position();
    options.current[entries.findIndex(([key]) => key === value)]?.focus();
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
    // Language choices are constant.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, value]);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  return <div className="language-menu" ref={root} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={event => {
    if (event.key === "Escape" && open) { event.preventDefault(); close(); }
    if (open && ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      const current = options.current.findIndex(option => option === document.activeElement);
      const next = event.key === "Home" ? 0 : event.key === "End" ? entries.length - 1 :
        (current + (event.key === "ArrowDown" ? 1 : -1) + entries.length) % entries.length;
      options.current[next]?.focus();
    }
  }}>
    <button ref={trigger} type="button" className="language-picker" aria-label={label + ": " + languages[value]}
      aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined}
      onClick={() => setOpen(current => !current)}>
      {!caseStyle && <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z"/>
      </svg>}
      <span>{languages[value]}</span>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="m6 9 6 6 6-6"/>
      </svg>
    </button>
    {open && <div id={id} className="language-options" role="listbox" aria-label={label}>
      {entries.map(([key, name], index) => <button key={key} type="button" role="option"
        aria-selected={key === value} tabIndex={-1} ref={node => { options.current[index] = node; }}
        onClick={() => { onChange(key); close(); }}>
        <span>{name}</span><span aria-hidden="true">{key === value ? "✓" : ""}</span>
      </button>)}
    </div>}
  </div>;
}
