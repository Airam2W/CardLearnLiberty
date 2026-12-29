import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import jsQR from "jsqr";
import type { Language } from "../../i18n/translations";
import * as api from "../../services/schoolCaseApi";
import type { SetItem, SharedSet } from "../../services/schoolCaseApi";
import { schoolToolsCopy } from "./schoolToolsCopy";
import "./SchoolTools.css";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function parseId(value: string): string | null {
  const raw = value.trim();
  if (uuid.test(raw)) return raw;
  try {
    const url = new URL(raw);
    const id = url.searchParams.get("share");
    return (url.protocol === "https:" || url.protocol === "http:") && id && uuid.test(id) ? id : null;
  } catch { return null; }
}
function shareUrl(id: string) {
  const url = new URL(window.location.pathname, window.location.origin);
  url.searchParams.set("share", id);
  url.hash = "/school-case";
  return url.toString();
}
export function clearShareParam() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("share")) return;
  url.searchParams.delete("share");
  window.history.replaceState(window.history.state, "", url);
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
  return <div className="tools-panel">
    <p>{t.shareText}</p>
    {error ? <><p role="alert">{t.error}</p><button className="school-outline" onClick={() => {
      pending.current = null; setError(false); setRetry(n => n + 1);
    }}>{t.retry}</button></> : url ? <>
      <div className="share-qr"><QRCodeSVG value={url} size={180} marginSize={4} title={t.share} /></div>
      <label className="tools-label">{t.link}<input ref={input} value={url} readOnly onFocus={e => e.target.select()} /></label>
      <button className="school-primary" onClick={copy}>{t.copy}</button>
      {copied && <span role="status">{t.copied}</span>}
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

export function ImportPanel({ language, initialId, remaining, saving, failure, onClone }: {
  language: Language; initialId?: string; remaining: number; saving: boolean; failure: string;
  onClone: (id: string) => void;
}) {
  const t = schoolToolsCopy[language];
  const [value, setValue] = useState(initialId || "");
  const [preview, setPreview] = useState<{ id: string; set: SharedSet } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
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
    if (initialId) void inspect(initialId);
    return () => { serial.current++; };
    // The initial link is inspected when this modal opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialId]);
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
  return <div className="tools-panel">
    <p>{t.importText}</p>
    <form className="tools-form" onSubmit={e => { e.preventDefault(); setCamera(false); void inspect(value); }}>
      <label className="tools-label">{t.link}<input value={value} onChange={e => {
        serial.current++; setValue(e.target.value); setPreview(null); setLoading(false); setError("");
      }} required /></label>
      <button className="school-outline" disabled={loading}>{loading ? t.loading : t.snapshot}</button>
    </form>
    <div className="tools-actions">
      <button className="school-outline" onClick={() => { setError(""); setCamera(c => !c); }}>{camera ? t.stop : t.scan}</button>
      <label className="school-outline tools-file">{t.scanImage}<input type="file" accept="image/*" onChange={e => {
        void image(e.target.files?.[0]); e.target.value = "";
      }} /></label>
    </div>
    {camera && <video className="qr-video" ref={video} muted playsInline />}
    {error && <p className="editor-error" role="alert">{error}</p>}
    {preview && <div className="import-preview">
      <strong>{preview.set.name}</strong><span>{preview.set.cards.length} {t.card}</span>
      {preview.set.cards.length > remaining && <p role="alert" className="editor-error">{t.limit}</p>}
      <button className="school-primary" disabled={saving || preview.set.cards.length > remaining}
        onClick={() => onClone(preview.id)}>{t.clone}</button>
    </div>}
    {failure && <p role="alert" className="editor-error">{failure}</p>}
  </div>;
}
