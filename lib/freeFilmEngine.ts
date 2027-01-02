// KINEO-LLMS-K4-2910 — public first-film copy follows the same rollback switch as generation.
import { KLING4_TRIAL_LIVE } from './kling4TrialPolicy'
import { GEMINI_NA_ESTEIRA_2511, GEMINI_OMNI_NOME_PUBLICO_2511 } from './cinematic/geminiNaEsteiraChave2511' // KINEO-NOME-HONESTO-2511 — a chave sozinha (sem a lista da casa)
import { TRIAL_OMNI_0212 } from './cinematic/trialOmni0212' // KINEO-TRIAL-OMNI-0212 — módulo puro, sem import

// Only advertise engines available for new films.
export const FREE_FILM_TRIES_GEMINI = KLING4_TRIAL_LIVE && GEMINI_NA_ESTEIRA_2511 === 'public'
// KINEO-TRIAL-OMNI-0212 [dono 02/12 ~00h50: "100% para o Gemini Omni Flash 1.2"; selo honesto] — com TRIAL_OMNI_0212 'on', o Gemini é o motor de TODO filme grátis
// que cabe em 15 s (com ou sem foto de referência); o Kling 4.0 entra só se a API do Gemini falhar, e o MiniMax H3 Turbo só como última reserva (o Kling 4
// também falhou, ou a história não cabe em 15 s). O nome segue "A / B / C" na ordem que o filme tenta (já era essa); a cláusula diz quando cada um entra.
/** Todo filme grátis que cabe em 15 s tenta o Gemini primeiro (não só o com foto de referência). */
export const FREE_FILM_ALL_GEMINI = FREE_FILM_TRIES_GEMINI && TRIAL_OMNI_0212 === 'on'
import { nomePadrao0201 } from './cinematic/motorPadrao0201'
export const FIRST_FILM_ENGINE_0201 = nomePadrao0201(GEMINI_OMNI_NOME_PUBLICO_2511)
export const FREE_FILM_ENGINE_NAME = KLING4_TRIAL_LIVE ? `${FREE_FILM_TRIES_GEMINI ? `${[...new Set([FIRST_FILM_ENGINE_0201, GEMINI_OMNI_NOME_PUBLICO_2511])].join(" / ")} / ` : ''}Kling 4.0` : 'Standard'
/** O filme grátis PODE sair no Kling 4.0 (interruptor de reversão). Para decisões de copy — nunca comparar o nome acima. */
export const FREE_FILM_IS_KLING4 = KLING4_TRIAL_LIVE
/** A condição, onde a frase já promete o Kling 4.0 grátis ("free on Kling 4.0" + isto). Vazia com o Kling 4 grátis desligado. */
export const FREE_FILM_FITS_CLAUSE = KLING4_TRIAL_LIVE ? ' when the story fits 15 seconds' : ''
/** Depois de "free 15-second film (Kling 4.0 / MiniMax H3 Turbo)": qual dos dois e quando. */
// KINEO-NOME-HONESTO-2511 [CEO 25/11: "SIM para a frase nova"] — com o Gemini 'public', a cláusula diz QUANDO cada motor entra (o Gemini só com a foto de
// referência admitida); fora de 'public' = a cláusula de antes, byte a byte.
export const FREE_FILM_ON_KLING4_CLAUSE = KLING4_TRIAL_LIVE
  ? FREE_FILM_ALL_GEMINI && FIRST_FILM_ENGINE_0201 !== GEMINI_OMNI_NOME_PUBLICO_2511
    ? `, starting with ${FIRST_FILM_ENGINE_0201} for eligible 15-second films, with ${GEMINI_OMNI_NOME_PUBLICO_2511} as backup`
    : FREE_FILM_ALL_GEMINI ? `, on ${GEMINI_OMNI_NOME_PUBLICO_2511} when the story fits 15 seconds, with Kling 4.0 as a backup` // KINEO-TRIAL-OMNI-0212
  : FREE_FILM_TRIES_GEMINI ? `, on ${GEMINI_OMNI_NOME_PUBLICO_2511} with an approved reference photo, otherwise on Kling 4.0 when the story fits 15 seconds` : ', on Kling 4.0 when the story fits 15 seconds'
  : ''
