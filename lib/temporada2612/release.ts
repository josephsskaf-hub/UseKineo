// TEMPORADA-2612 — a série pronta (dono, 26/12: "aprovo opçao A"). Só a conta da casa até o dono ver a tela real e dizer sim.
import { contaDaCasaExata } from '@/lib/internalAccounts'

export type ModoTemporada2612 = 'off' | 'internal' | 'public'
export const TEMPORADA_2612: ModoTemporada2612 = 'internal'
export const temporadaVisivel2612 = (email: string | null | undefined, modo: ModoTemporada2612 = TEMPORADA_2612): boolean =>
  modo === 'public' || (modo === 'internal' && contaDaCasaExata(email))
