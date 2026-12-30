import { CARD_ENTRY_ONLY } from '@/lib/entryPolicy'
import { FREE_FILM_COUNTRY_CLAUSE } from '@/lib/freeFilmPolicy'
import { TRIAL_FREE_FILM_SECONDS, TRIAL_SEEDANCE15_FILMS } from '@/lib/freeTierOffer'

// KINEO-HOME-GIRA-3011 — CEO 30/11: a linha do grátis sob o botão do cartão Film, só se a regra do código valer.
// Vale: o cadastro grátis (sem cartão enquanto CARD_ENTRY_ONLY = false) paga o filme de 15 s, mas só nos países da lista
// (FREE_FILM_POLICY = 'pais_rico'), por isso a cláusula, a mesma da caixinha do visitante desde a faxina de cloaking de 10/11.
// Nada aqui lê país, referrer ou navegador. Se o grátis deixar de pagar o filme ou a entrada pedir cartão, a linha some.
export const SHOWCASE_FREE_FILM_LINE: string | null = !CARD_ENTRY_ONLY && TRIAL_SEEDANCE15_FILMS >= 1
  ? `1st ${TRIAL_FREE_FILM_SECONDS} s film free${FREE_FILM_COUNTRY_CLAUSE} · No credit card`
  : null
