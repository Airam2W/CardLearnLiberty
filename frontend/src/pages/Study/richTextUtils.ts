import type { FaceOptions } from "../../services/schoolCaseApi";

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

