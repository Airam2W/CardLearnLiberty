import { useLayoutEffect, useRef } from "react";
import type { FaceOptions, TextRun } from "../../services/schoolCaseApi";
import { studyCopy } from "./studyCopy";
import type { Language } from "../../i18n/translations";

const plain = { bold: false, italic: false, underline: false, color: "#263d59" };

function hexColor(value: string): string | undefined {
  if (/^#[0-9a-f]{6}$/i.test(value)) return value;
  const rgb = value.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/i);
  return rgb ? "#" + rgb.slice(1).map(n => Number(n).toString(16).padStart(2, "0")).join("") : undefined;
}

function readRuns(root: HTMLElement): TextRun[] {
  const runs: TextRun[] = [];
  function append(text: string, style: Omit<TextRun, "text">) {
    if (!text) return;
    const last = runs[runs.length - 1];
    if (last && last.bold === style.bold && last.italic === style.italic &&
      last.underline === style.underline && last.color === style.color) last.text += text;
    else runs.push({ text, ...style });
  }
  function visit(node: Node, inherited: Omit<TextRun, "text">) {
    if (node.nodeType === Node.TEXT_NODE) { append(node.textContent || "", inherited); return; }
    if (!(node instanceof HTMLElement)) return;
    const tag = node.tagName;
    if (tag === "BR") { append("\n", inherited); return; }
    const style = { ...inherited };
    if (tag === "B" || tag === "STRONG") style.bold = true;
    if (tag === "I" || tag === "EM") style.italic = true;
    if (tag === "U") style.underline = true;
    if (node.style.fontWeight) style.bold = node.style.fontWeight === "bold" || Number(node.style.fontWeight) >= 600;
    if (node.style.fontStyle) style.italic = node.style.fontStyle === "italic";
    if (node.style.textDecoration.includes("underline")) style.underline = true;
    const color = hexColor(node.style.color || node.getAttribute("color") || "");
    if (color) style.color = color;
    const block = tag === "DIV" || tag === "P";
    if (block && runs.length && !runs[runs.length - 1].text.endsWith("\n")) append("\n", inherited);
    node.childNodes.forEach(child => visit(child, style));
  }
  root.childNodes.forEach(node => visit(node, plain));
  return runs;
}

function populate(root: HTMLElement, runs: TextRun[]) {
  root.replaceChildren();
  for (const run of runs) {
    const span = document.createElement("span");
    span.textContent = run.text;
    span.style.color = run.color;
    if (run.bold) span.style.fontWeight = "bold";
    if (run.italic) span.style.fontStyle = "italic";
    if (run.underline) span.style.textDecoration = "underline";
    root.append(span);
  }
}

export function trimFaceRuns(text: string, options?: FaceOptions): { text: string; options?: FaceOptions } {
  if (!options?.runs) return { text: text.trim(), options };
  const runs = options.runs.map(run => ({ ...run }));
  while (runs.length && !runs[0].text.trimStart()) runs.shift();
  while (runs.length && !runs[runs.length - 1].text.trimEnd()) runs.pop();
  if (runs.length) {
    runs[0].text = runs[0].text.trimStart();
    runs[runs.length - 1].text = runs[runs.length - 1].text.trimEnd();
  }
  return { text: runs.map(run => run.text).join(""), options: { ...options, runs } };
}

export function RichTextEditor({ text, options, language, sideLabel, onChange }: {
  text: string; options: FaceOptions; language: Language; sideLabel: string;
  onChange: (text: string, runs: TextRun[]) => void;
}) {
  const t = studyCopy[language];
  const editor = useRef<HTMLDivElement>(null);
  const selection = useRef<Range | null>(null);
  const initial = useRef(options.runs?.length ? options.runs : [{
    text, bold: options.bold, italic: options.italic, underline: options.underline, color: options.color,
  }]);

  useLayoutEffect(() => {
    if (editor.current) populate(editor.current, initial.current);
    function remember() {
      const current = window.getSelection();
      if (current?.rangeCount && editor.current?.contains(current.anchorNode)) selection.current = current.getRangeAt(0).cloneRange();
    }
    document.addEventListener("selectionchange", remember);
    return () => document.removeEventListener("selectionchange", remember);
  }, []);

  function command(name: string, value?: string) {
    const root = editor.current;
    if (!root) return;
    root.focus();
    const current = window.getSelection();
    if (current && selection.current && root.contains(selection.current.startContainer)) {
      current.removeAllRanges(); current.addRange(selection.current);
    }
    document.execCommand(name, false, value);
    update();
  }
  function update() {
    if (!editor.current) return;
    let runs = readRuns(editor.current);
    if (runs.reduce((n, run) => n + run.text.length, 0) > 2000) {
      let remaining = 2000;
      runs = runs.map(run => {
        const part = run.text.slice(0, remaining);
        remaining -= part.length;
        return { ...run, text: part };
      }).filter(run => run.text);
      populate(editor.current, runs);
    }
    onChange(runs.map(run => run.text).join(""), runs);
  }

  return <div className="rich-editor">
    <div className="rich-toolbar" role="toolbar" aria-label={sideLabel}>
      {(["bold", "italic", "underline"] as const).map((format, index) =>
        <button key={format} type="button" aria-label={t[format]} title={t[format]}
          onMouseDown={event => event.preventDefault()} onClick={() => command(format)}>
          <span className={`format-${format}`}>{["B", "I", "U"][index]}</span>
        </button>)}
      <span className="toolbar-divider"/>
      <label className="rich-color" title={t.color}>
        <span aria-hidden="true">A</span><input type="color" aria-label={t.color} defaultValue={options.color}
          onChange={event => command("foreColor", event.target.value)}/>
      </label>
    </div>
    <div ref={editor} className="rich-input" contentEditable suppressContentEditableWarning
      role="textbox" aria-label={sideLabel} aria-multiline="true" onInput={update}
      onPaste={event => {
        event.preventDefault();
        document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
      }}/>
  </div>;
}
