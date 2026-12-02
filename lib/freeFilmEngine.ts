// KINEO-LLMS-K4-2910 — public first-film copy follows the same rollback switch as generation.
import { KLING4_TRIAL_LIVE } from './kling4TrialPolicy'
import { GEMINI_NA_ESTEIRA_2511, GEMINI_OMNI_NOME_PUBLICO_2511 } from './cinematic/geminiNaEsteiraChave2511' // KINEO-NOME-HONESTO-2511 — a chave sozinha (sem a lista da casa)
import { TRIAL_OMNI_0212 } from './cinematic/trialOmni0212' // KINEO-TRIAL-OMNI-0212 — módulo puro, sem import

// KINEO-K4-NARRACAO-CABE-0111 [TRAVA 8.2 — vai do fundador 02/11 "vai 16"] — selo honesto: o filme grátis sai no Kling 4.0
// quando a história cabe em 15 s; narração mais longa vai ao Seedance 1.5 (a rota mede a voz antes de pagar). O nome do motor
// do filme grátis, usado em ~100 frases de 16 línguas, passa a nomear os DOIS — a forma mais curta que é verdade em toda língua.
// KINEO-COMPRA-SEM-SEEDANCE-1111 [CEO 11/11, ronda do caminho de compra] — a fal tirou o Seedance 1.5 em 11/11 (ead4a920a): a reserva do grátis roda no
// MiniMax H3 Turbo (KLING4_TRIAL_FALLBACK_MODEL = RESERVA_SEEDANCE_MODEL = minimax/h3-max-turbo/text-to-video). O nome segue o motor real.
// KINEO-NOME-HONESTO-2511 [CEO 25/11: "o motor mostrado é o motor real"] — com o Gemini aberto ao cliente (GEMINI_NA_ESTEIRA_2511 'public'), o filme grátis
// PODE sair no Gemini Omni Flash 1.2 (com foto de referência admitida e 15 s), senão no Kling 4.0, senão no MiniMax H3 Turbo: o nome lista os três NA ORDEM
// QUE O FILME TENTA, na mesma forma "A / B" de antes (um dos motores, nunca "todo filme no Gemini"). O Gemini só roda dentro do Kling 4 grátis: com o Kling 4
// grátis desligado, ele também sai. Gemini fora de 'public' = o texto de antes, byte a byte. O selo por filme (o motor que entregou) não muda.
/** O filme grátis PODE sair no Gemini Omni Flash 1.2 (a chave pública e o Kling 4 grátis ligados). */
export const FREE_FILM_TRIES_GEMINI = KLING4_TRIAL_LIVE && GEMINI_NA_ESTEIRA_2511 === 'public'
// KINEO-TRIAL-OMNI-0212 [dono 02/12 ~00h50: "100% para o Gemini Omni Flash 1.2"; selo honesto] — com TRIAL_OMNI_0212 'on', o Gemini é o motor de TODO filme grátis
// que cabe em 15 s (com ou sem foto de referência); o Kling 4.0 entra só se a API do Gemini falhar, e o MiniMax H3 Turbo só como última reserva (o Kling 4
// também falhou, ou a história não cabe em 15 s). O nome segue "A / B / C" na ordem que o filme tenta (já era essa); a cláusula diz quando cada um entra.
/** Todo filme grátis que cabe em 15 s tenta o Gemini primeiro (não só o com foto de referência). */
export const FREE_FILM_ALL_GEMINI = FREE_FILM_TRIES_GEMINI && TRIAL_OMNI_0212 === 'on'
export const FREE_FILM_ENGINE_NAME = KLING4_TRIAL_LIVE ? `${FREE_FILM_TRIES_GEMINI ? `${GEMINI_OMNI_NOME_PUBLICO_2511} / ` : ''}Kling 4.0 / MiniMax H3 Turbo` : 'MiniMax H3 Turbo'
/** O filme grátis PODE sair no Kling 4.0 (interruptor de reversão). Para decisões de copy — nunca comparar o nome acima. */
export const FREE_FILM_IS_KLING4 = KLING4_TRIAL_LIVE
/** A condição, onde a frase já promete o Kling 4.0 grátis ("free on Kling 4.0" + isto). Vazia com o Kling 4 grátis desligado. */
export const FREE_FILM_FITS_CLAUSE = KLING4_TRIAL_LIVE ? ' when the story fits 15 seconds' : ''
/** Depois de "free 15-second film (Kling 4.0 / MiniMax H3 Turbo)": qual dos dois e quando. */
// KINEO-NOME-HONESTO-2511 [CEO 25/11: "SIM para a frase nova"] — com o Gemini 'public', a cláusula diz QUANDO cada motor entra (o Gemini só com a foto de
// referência admitida); fora de 'public' = a cláusula de antes, byte a byte.
export const FREE_FILM_ON_KLING4_CLAUSE = KLING4_TRIAL_LIVE
  ? FREE_FILM_ALL_GEMINI ? `, on ${GEMINI_OMNI_NOME_PUBLICO_2511} when the story fits 15 seconds, with Kling 4.0 or MiniMax H3 Turbo only as a backup` // KINEO-TRIAL-OMNI-0212
  : FREE_FILM_TRIES_GEMINI ? `, on ${GEMINI_OMNI_NOME_PUBLICO_2511} with an approved reference photo, otherwise on Kling 4.0 when the story fits 15 seconds` : ', on Kling 4.0 when the story fits 15 seconds'
  : ''
