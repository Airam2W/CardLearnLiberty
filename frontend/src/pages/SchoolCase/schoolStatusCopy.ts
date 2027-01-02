import type { Language } from '../../i18n/translations'

const en = {
  loading: 'Loading… the server may take a minute to wake up.', loadError: 'Could not connect to the server.', retry: 'Retry',
  actionError: 'Could not save the change. Try again.', limitReached: 'You reached your flashcard set limit.', cardsLimit: 'You reached the card limit for this set.', saving: 'Saving…',
  loginRequired: 'Log in to see your study sets.', login: 'Log in', expired: 'Your session expired. Log in again.',
}

export const statusCopy = {
  en,
  es: {
    loading: 'Cargando… el servidor puede tardar un minuto en despertar.', loadError: 'No se pudo conectar con el servidor.', retry: 'Reintentar',
    actionError: 'No se pudo guardar el cambio. Inténtalo de nuevo.', limitReached: 'Llegaste a tu límite de conjuntos.', cardsLimit: 'Llegaste al límite de tarjetas de este conjunto.', saving: 'Guardando…',
    loginRequired: 'Inicia sesión para ver tus conjuntos.', login: 'Iniciar sesión', expired: 'Tu sesión expiró. Vuelve a iniciar sesión.',
  },
  ko: {
    loading: '불러오는 중… 서버가 켜지는 데 1분 정도 걸릴 수 있습니다.', loadError: '서버에 연결할 수 없습니다.', retry: '다시 시도',
    actionError: '변경 사항을 저장하지 못했습니다. 다시 시도하세요.', limitReached: '세트 한도에 도달했습니다.', cardsLimit: '이 세트의 카드 한도에 도달했습니다.', saving: '저장 중…',
    loginRequired: '학습 세트를 보려면 로그인하세요.', login: '로그인', expired: '세션이 만료되었습니다. 다시 로그인하세요.',
  },
  ja: {
    loading: '読み込み中… サーバーの起動に1分ほどかかる場合があります。', loadError: 'サーバーに接続できませんでした。', retry: '再試行',
    actionError: '変更を保存できませんでした。もう一度お試しください。', limitReached: 'セットの上限に達しました。', cardsLimit: 'このセットのカード上限に達しました。', saving: '保存中…',
    loginRequired: '学習セットを見るにはログインしてください。', login: 'ログイン', expired: 'セッションの有効期限が切れました。もう一度ログインしてください。',
  },
} satisfies Record<Language, typeof en>
