import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import jsQR from "jsqr";
import type { Language } from "../../i18n/translations";
import * as api from "../../services/schoolCaseApi";
import type { SetItem, SharedSet } from "../../services/schoolCaseApi";
import { schoolToolsCopy } from "./schoolToolsCopy";
import { schoolCopy } from "./schoolCopy";
import DeckVisual from "./DeckVisual";
import "./SchoolTools.css";
import { parseId, shareUrl } from "./sharingUtils";

function ToolIcon({ name }: { name: "link" | "copy" | "camera" | "image" | "preview" | "check" | "cards" }) {
  const paths = {
    link: <><path d="m10 13 4-4M8 16l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m2 1 2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0" transform="translate(1 0)"/></>,
    copy: <><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2"/></>,
    camera: <><path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="14" r="3"/></>,
    image: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m4 18 5-5 3 3 4-6 5 7"/></>,
    preview: <><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></>,
    check: <path d="m4 12 5 5L20 6"/>,
    cards: <><rect x="7" y="6" width="14" height="14" rx="2"/><path d="M17 6V4H4v13h3M10 11h8m-8 4h6"/></>,
  };
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export function SharePanel({ item, language }: { item: SetItem; language: Language }) {
  const t = schoolToolsCopy[language];
  const pending = useRef<Promise<{ shareId: string }> | null>(null);
  const [url, setUrl] = useState("");
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    if (!pending.current) pending.current = api.createShare(item.id);
    pending.current.then(result => { if (active) setUrl(shareUrl(result.shareId)); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [item.id, retry]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      input.current?.focus();
      input.current?.select();
    }
  }
  return <div className="tools-panel share-panel">
    <p>{t.shareText}</p>
    {error ? <><p role="alert">{t.error}</p><button className="school-outline" onClick={() => {
      pending.current = null; setError(false); setRetry(n => n + 1);
    }}>{t.retry}</button></> : url ? <>
      <div className="share-content">
        <div className="share-qr"><QRCodeSVG value={url} size={156} marginSize={4} title={t.share} /></div>
        <div className="share-link-box">
          <label className="tools-label"><span><ToolIcon name="link"/> {t.link}</span>
            <input ref={input} value={url} readOnly onFocus={e => e.target.select()} /></label>
          <button className="school-primary" onClick={copy}><ToolIcon name={copied ? "check" : "copy"}/> {copied ? t.copied : t.copy}</button>
          {copied && <span role="status" className="sr-only">{t.copied}</span>}
        </div>
      </div>
    </> : <p role="status">{t.loading}</p>}
  </div>;
}

function decodeImage(source: CanvasImageSource, width: number, height: number) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1200 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(pixels.data, pixels.width, pixels.height)?.data || null;
}

export function ImportPanel({ language, initialId, remaining, cardLimit, saving, failure, onClone }: {
  language: Language; initialId?: string; remaining: number; cardLimit: number; saving: boolean; failure: string;
  onClone: (id: string) => void;
}) {
  const t = schoolToolsCopy[language];
  const [value, setValue] = useState(initialId || "");
  const [preview, setPreview] = useState<{ id: string; set: SharedSet } | null>(null);
  const [error, setError] = useState(() => initialId && !parseId(initialId) ? t.invalid : "");
  const [loading, setLoading] = useState(() => Boolean(initialId && parseId(initialId)));
  const [camera, setCamera] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const serial = useRef(0);
  async function inspect(raw: string) {
    const id = parseId(raw);
    const request = ++serial.current;
    setPreview(null); setError("");
    if (!id) { setLoading(false); setError(t.invalid); return; }
    setLoading(true);
    try {
      const set = await api.getShare(id);
      if (request === serial.current) setPreview({ id, set });
    } catch {
      if (request === serial.current) setError(t.error);
    } finally {
      if (request === serial.current) setLoading(false);
    }
  }
  useEffect(() => {
    const id = initialId ? parseId(initialId) : null;
    if (!id) return;
    let ignore = false;
    const request = serial.current;
    api.getShare(id).then(set => {
      if (!ignore && request === serial.current) setPreview({ id, set });
    }).catch(() => {
      if (!ignore && request === serial.current) setError(t.error);
    }).finally(() => {
      if (!ignore && request === serial.current) setLoading(false);
    });
    return () => { ignore = true; };
  }, [initialId, t.error]);
  useEffect(() => {
    if (!camera) return;
    let cancelled = false;
    let stream: MediaStream | undefined;
    let frame = 0;
    let last = 0;
    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("camera unavailable");
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (cancelled) { stream.getTracks().forEach(track => track.stop()); return; }
        if (!video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        function tick(time: number) {
          if (cancelled) return;
          const v = video.current;
          if (v && v.videoWidth && time - last > 250) {
            last = time;
            const result = decodeImage(v, v.videoWidth, v.videoHeight);
            if (result) {
              setCamera(false); setValue(result); void inspect(result); return;
            }
          }
          frame = requestAnimationFrame(tick);
        }
        frame = requestAnimationFrame(tick);
      } catch {
        if (!cancelled) { setError(t.cameraError); setCamera(false); }
      }
    }
    void start();
    return () => { cancelled = true; cancelAnimationFrame(frame); stream?.getTracks().forEach(track => track.stop()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera]);
  async function image(file?: File) {
    if (!file) return;
    try {
      const bitmap = await createImageBitmap(file);
      const result = decodeImage(bitmap, bitmap.width, bitmap.height);
      bitmap.close();
      if (!result) { setError(t.invalid); return; }
      setCamera(false); setValue(result); void inspect(result);
    } catch { setError(t.invalid); }
  }
  return <div className="tools-panel import-panel">
    <p>{t.importText}</p>
    <form className="tools-form" onSubmit={e => { e.preventDefault(); setCamera(false); void inspect(value); }}>
      <label className="tools-label"><span><ToolIcon name="link"/> {t.link}</span><input value={value} onChange={e => {
        serial.current++; setValue(e.target.value); setPreview(null); setLoading(false); setError("");
      }} required /></label>
      <button className="school-outline" disabled={loading}><ToolIcon name="preview"/> {loading ? t.loading : t.preview}</button>
    </form>
    <div className="tools-actions">
      <button className="school-outline" aria-label={camera ? t.stop : t.scan}
        onClick={() => { setError(""); setCamera(c => !c); }}><ToolIcon name="camera"/> {camera ? t.stopShort : t.camera}</button>
      <label className="school-outline tools-file"><ToolIcon name="image"/> {t.image}<input type="file" accept="image/*" aria-label={t.scanImage} onChange={e => {
        void image(e.target.files?.[0]); e.target.value = "";
      }} /></label>
    </div>
    {camera && <video className="qr-video" ref={video} muted playsInline />}
    {error && <p className="editor-error" role="alert">{error}</p>}
    {preview && <div className="import-preview">
      <DeckVisual name={preview.set.name} color={preview.set.color} count={preview.set.cards.length} countLabel={schoolCopy[language].cards} />
      {(remaining < 1 || preview.set.cards.length > cardLimit) && <p role="alert" className="editor-error">{t.limit}</p>}
      <button className="school-primary" disabled={saving || remaining < 1 || preview.set.cards.length > cardLimit}
        onClick={() => onClone(preview.id)}><ToolIcon name="copy"/> {t.clone}</button>
    </div>}
    {failure && <p role="alert" className="editor-error">{failure}</p>}
  </div>;
}
