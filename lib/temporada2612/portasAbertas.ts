// TEMPORADA-2612 — quem abre cada porta. Só do servidor: a chave lê a lista de contas da casa, que não vai para o navegador.
import { temporadaVisivel2612, type ModoTemporada2612 } from './release'
import type { Lugar } from './portas'

/** Uma chave por porta: abrem uma de cada vez. Nenhuma abre com a venda fechada (TEMPORADA_2612). */
export const PORTAS_DA_TEMPORADA_2612: Readonly<Record<Lugar, ModoTemporada2612>> = { box: 'internal', library: 'internal', plans: 'internal' }
export const portaAberta2612 = (lugar: Lugar, email: string | null | undefined, portas: Readonly<Record<Lugar, ModoTemporada2612>> = PORTAS_DA_TEMPORADA_2612): boolean => temporadaVisivel2612(email) && temporadaVisivel2612(email, portas[lugar])
