import type { Language } from '../../i18n/translations'

const en = {
  school: 'School Case', home: 'Home', title: 'School Case', intro: 'Your study sets, organized like cards in a pencil case.',
  create: 'Create set', edit: 'Edit', remove: 'Delete', study: 'Study', sets: 'Study sets',
  card: 'Card', cards: 'cards', setName: 'Set name', front: 'Front', back: 'Back', add: 'Add card',
  save: 'Save', cancel: 'Cancel', close: 'Close', createTitle: 'Create a study set', editTitle: 'Edit study set',
  deleteTitle: 'Delete this set?', deleteText: 'This will remove the set and all its cards.',
  empty: 'Your case is empty', emptyText: 'Create your first set to start collecting study cards.',
  local: 'Preview · Sets are saved on this device.', flip: 'Flip card', next: 'Next', previous: 'Previous',
  finish: 'Finish', done: 'Study session complete', again: 'Study again', required: 'Add a name and complete both sides of every card.',
  google: 'Continue with Google', pendingGoogle: 'Google sign-in will be connected later.',
}

export const schoolCopy = {
  en,
  es: {
    school: 'School Case', home: 'Inicio', title: 'School Case', intro: 'Tus conjuntos de estudio, organizados como tarjetas en un estuche.',
    create: 'Crear conjunto', edit: 'Editar', remove: 'Eliminar', study: 'Estudiar', sets: 'Conjuntos de estudio',
    card: 'Tarjeta', cards: 'tarjetas', setName: 'Nombre del conjunto', front: 'Frente', back: 'Reverso', add: 'Añadir tarjeta',
    save: 'Guardar', cancel: 'Cancelar', close: 'Cerrar', createTitle: 'Crear un conjunto', editTitle: 'Editar conjunto',
    deleteTitle: '¿Eliminar este conjunto?', deleteText: 'Se eliminarán el conjunto y todas sus tarjetas.',
    empty: 'Tu estuche está vacío', emptyText: 'Crea tu primer conjunto para empezar.',
    local: 'Vista previa · Los conjuntos se guardan en este dispositivo.', flip: 'Girar tarjeta', next: 'Siguiente', previous: 'Anterior',
    finish: 'Finalizar', done: 'Sesión completada', again: 'Estudiar otra vez', required: 'Escribe un nombre y completa ambas caras de cada tarjeta.',
    google: 'Continuar con Google', pendingGoogle: 'El acceso con Google se conectará más adelante.',
  },
  ko: {
    school: '스쿨 케이스', home: '홈', title: '스쿨 케이스', intro: '필통 속 카드처럼 학습 세트를 정리하세요.',
    create: '세트 만들기', edit: '편집', remove: '삭제', study: '공부하기', sets: '학습 세트',
    card: '카드', cards: '장', setName: '세트 이름', front: '앞면', back: '뒷면', add: '카드 추가',
    save: '저장', cancel: '취소', close: '닫기', createTitle: '학습 세트 만들기', editTitle: '학습 세트 편집',
    deleteTitle: '세트를 삭제할까요?', deleteText: '세트와 모든 카드가 삭제됩니다.',
    empty: '필통이 비어 있어요', emptyText: '첫 학습 세트를 만들어 보세요.',
    local: '미리 보기 · 세트는 이 기기에 저장됩니다.', flip: '카드 뒤집기', next: '다음', previous: '이전',
    finish: '완료', done: '학습을 완료했어요', again: '다시 공부하기', required: '이름과 카드의 앞뒷면을 모두 입력하세요.',
    google: 'Google로 계속하기', pendingGoogle: 'Google 로그인은 나중에 연결됩니다.',
  },
  ja: {
    school: 'スクールケース', home: 'ホーム', title: 'スクールケース', intro: '筆箱のカードのように学習セットを整理しましょう。',
    create: 'セットを作成', edit: '編集', remove: '削除', study: '学習する', sets: '学習セット',
    card: 'カード', cards: '枚', setName: 'セット名', front: '表', back: '裏', add: 'カードを追加',
    save: '保存', cancel: 'キャンセル', close: '閉じる', createTitle: '学習セットを作成', editTitle: '学習セットを編集',
    deleteTitle: 'セットを削除しますか？', deleteText: 'セットとすべてのカードが削除されます。',
    empty: 'ケースは空です', emptyText: '最初の学習セットを作成しましょう。',
    local: 'プレビュー · セットはこの端末に保存されます。', flip: 'カードを裏返す', next: '次へ', previous: '前へ',
    finish: '完了', done: '学習が完了しました', again: 'もう一度学習', required: '名前とすべてのカードの両面を入力してください。',
    google: 'Googleで続ける', pendingGoogle: 'Googleログインは後で接続します。',
  },
} satisfies Record<Language, typeof en>
