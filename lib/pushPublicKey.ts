// KINEO-HOME-RAPIDA-2512 — a chave pública do aviso (pública por natureza: vai a todo navegador) mora sozinha. O aviso a importava de lib/push.ts e
// levava junto, para o navegador de quase toda página, a biblioteca de criptografia do servidor (318 KB abertos). Nada de servidor entra aqui.
export const VAPID_PUBLIC_KEY =
  'BGOZTjCZhKc3qWvh18exh1bus37T9KsoqzUTDH4ZaDyp9j54ItfzTr9VEZKv_8uoCGxuCRhT-rt-j1KDOKHpe9k'
