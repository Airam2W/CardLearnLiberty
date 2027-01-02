function DeckArt({ color }: { color: number }) {
  const accents = ["#a6cbe1", "#b9d7c3", "#e9b4b2", "#c6cdd7"];
  return (
    <svg className="deck-art" viewBox="0 0 240 140" aria-hidden="true">
      <path d="M36 50 198 32 220 112 53 130Z" fill="#122c47" opacity=".32"/>
      <path d="M35 48 201 29 216 111 51 128Z" fill={accents[color] || accents[0]} stroke="#718397"/>
      <g stroke="#a9b1b4" strokeWidth="1">
        <path d="M38 44 201 26 216 107 52 124Z" fill="#d6d9d7"/>
        <path d="M39 41 201 23 214 103 51 121Z" fill="#e4e6e2"/>
        <path d="M39 38 200 20 212 100 50 117Z" fill="#f0f1ec"/>
        <path d="M40 35 199 17 210 96 49 114Z" fill="#fafaf5"/>
      </g>
      <path d="M189 18 199 17 201 29Z" fill="#e2e5df" stroke="#c4ccc6" strokeWidth=".7"/>
      <ellipse cx="55" cy="66" rx="4" ry="5" fill="#87969b"/>
      <path d="M57 65C43 55 21 55 12 64c-9 10 3 21 20 22 10 1 17-3 24-9"
        stroke="#66757b" strokeWidth="5" strokeLinecap="round" fill="none"/>
      <path d="M57 64C43 54 21 54 12 63c-9 10 3 21 20 22 10 1 17-3 24-9"
        stroke="#e1e6e5" strokeWidth="2" strokeLinecap="round" fill="none"/>
    </svg>
  );
}

export default function DeckVisual({ name, color, count, countLabel }: {
  name: string; color: number; count: number; countLabel: string;
}) {
  return <div className={"deck-visual" + (name.length > 24 ? " long-title" : "")}>
    <DeckArt color={color} />
    <div className="deck-face-label">
      <strong>{name}</strong>
      <small>{count} {countLabel}</small>
    </div>
  </div>;
}
