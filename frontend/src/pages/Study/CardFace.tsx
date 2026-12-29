import type { CSSProperties } from "react";
import type { Card } from "../../services/schoolCaseApi";
import { faceOptions } from "./studyData";

export function CardFace({ card, side, imageAlt }: {
  card: Card; side: "front" | "back"; imageAlt: string;
}) {
  const options = faceOptions(side === "front" ? card.frontOptions : card.backOptions);
  if (options.kind === "image") return <img className="card-face-image" src={options.image} alt={imageAlt}/>;
  if (options.runs?.length) return <span className="card-face-text" lang={options.language}>
    {options.runs.map((run, index) => <span key={index} style={{
      color: run.color, fontWeight: run.bold ? 750 : undefined,
      fontStyle: run.italic ? "italic" : undefined, textDecoration: run.underline ? "underline" : undefined,
    }}>{run.text}</span>)}
  </span>;
  const style: CSSProperties = {
    color: options.color, fontWeight: options.bold ? 750 : undefined,
    fontStyle: options.italic ? "italic" : undefined,
    textDecoration: options.underline ? "underline" : undefined,
  };
  return <span className="card-face-text" style={style} lang={options.language}>{card[side]}</span>;
}
