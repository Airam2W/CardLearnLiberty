import type { CSSProperties } from "react";
import type { Card } from "../../services/schoolCaseApi";
import { faceOptions } from "./studyData";

export function CardFace({ card, side, imageAlt }: {
  card: Card; side: "front" | "back"; imageAlt: string;
}) {
  const options = faceOptions(side === "front" ? card.frontOptions : card.backOptions);
  if (options.kind === "image") return <img className="card-face-image" src={options.image} alt={imageAlt}/>;
  const style: CSSProperties = {
    color: options.color, fontWeight: options.bold ? 750 : undefined,
    fontStyle: options.italic ? "italic" : undefined,
    textDecoration: options.underline ? "underline" : undefined,
  };
  return <span className="card-face-text" style={style} lang={options.language}>{card[side]}</span>;
}
