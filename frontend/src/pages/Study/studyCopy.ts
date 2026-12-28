import type { Language } from "../../i18n/translations";

const en = {
  settings: "Study settings", mix: "Card order", random: "Random", smart: "Smart", hard: "Hard",
  hardBase: "Base order", voice: "Read marked text aloud", controls: "Answer controls",
  swipe: "Swipe", buttons: "Buttons", first: "Show first", front: "Front", back: "Back",
  mascot: "Mascot", none: "No mascot", start: "Start study", learned: "Learned!", practice: "Practice more!",
  flip: "Flip card", exit: "End session", done: "Session complete", again: "Study again",
  text: "Text", image: "Image", chooseImage: "Choose image", imageError: "Use a PNG, JPEG or WebP image under 5 MB.",
  language: "Text language", speak: "Read this text aloud", bold: "Bold", italic: "Italic",
  underline: "Underline", color: "Text color", hint: "Space to flip · ← practice · → learned",
  imageAlt: "Card image", settingsError: "Could not save study settings. Try again.",
};
export const studyCopy = {
  en,
  es: {
    settings: "Configuración de estudio", mix: "Orden de tarjetas", random: "Aleatorio", smart: "Inteligente", hard: "Difícil",
    hardBase: "Orden base", voice: "Leer los textos marcados", controls: "Controles de respuesta",
    swipe: "Deslizar", buttons: "Botones", first: "Mostrar primero", front: "Frente", back: "Reverso",
    mascot: "Mascota", none: "Sin mascota", start: "Iniciar estudio", learned: "¡Aprendida!", practice: "¡Practicar más!",
    flip: "Girar tarjeta", exit: "Terminar sesión", done: "Sesión completada", again: "Estudiar otra vez",
    text: "Texto", image: "Imagen", chooseImage: "Elegir imagen", imageError: "Usa una imagen PNG, JPEG o WebP de menos de 5 MB.",
    language: "Idioma del texto", speak: "Leer este texto", bold: "Negrita", italic: "Cursiva",
    underline: "Subrayado", color: "Color del texto", hint: "Espacio para girar · ← practicar · → aprendida",
    imageAlt: "Imagen de la tarjeta", settingsError: "No se pudo guardar la configuración. Inténtalo de nuevo.",
  },
  ko: {
    settings: "학습 설정", mix: "카드 순서", random: "무작위", smart: "스마트", hard: "고난도",
    hardBase: "기본 순서", voice: "선택한 텍스트 읽기", controls: "응답 방식",
    swipe: "밀기", buttons: "버튼", first: "먼저 볼 면", front: "앞면", back: "뒷면",
    mascot: "마스코트", none: "없음", start: "학습 시작", learned: "학습 완료!", practice: "더 연습!",
    flip: "카드 뒤집기", exit: "학습 종료", done: "학습 완료", again: "다시 학습",
    text: "텍스트", image: "이미지", chooseImage: "이미지 선택", imageError: "5MB 미만의 PNG, JPEG, WebP 이미지를 사용하세요.",
    language: "텍스트 언어", speak: "이 텍스트 읽기", bold: "굵게", italic: "기울임",
    underline: "밑줄", color: "글자 색", hint: "스페이스로 뒤집기 · ← 연습 · → 완료",
    imageAlt: "카드 이미지", settingsError: "학습 설정을 저장하지 못했습니다. 다시 시도하세요.",
  },
  ja: {
    settings: "学習設定", mix: "カードの順序", random: "ランダム", smart: "スマート", hard: "ハード",
    hardBase: "基本の順序", voice: "選択した文章を読み上げる", controls: "回答操作",
    swipe: "スワイプ", buttons: "ボタン", first: "最初に表示", front: "表", back: "裏",
    mascot: "マスコット", none: "なし", start: "学習開始", learned: "覚えた！", practice: "もっと練習！",
    flip: "カードを裏返す", exit: "学習を終了", done: "学習完了", again: "もう一度学習",
    text: "テキスト", image: "画像", chooseImage: "画像を選択", imageError: "5MB未満のPNG、JPEG、WebP画像を選択してください。",
    language: "文章の言語", speak: "この文章を読み上げる", bold: "太字", italic: "斜体",
    underline: "下線", color: "文字色", hint: "スペースで反転 · ← 練習 · → 覚えた",
    imageAlt: "カード画像", settingsError: "設定を保存できませんでした。再試行してください。",
  },
} satisfies Record<Language, typeof en>;
