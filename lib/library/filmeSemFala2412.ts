// KINEO-DIALOGO-VIRA-FALA-2412 — o filme que parou porque os personagens não puderam falar, para quem fechou a aba e volta pela Library. Leve: a tela importa.
import type { GuestFilmDraft } from '@/lib/create/publicEditor'
import type { FilmLook } from '@/lib/cinematic/filmLook2511'
export type FilmeSemFala2412 = { id: string; ideia: string; modo: 'ai' | 'verbatim'; motor: string; look: string | null; look_changed?: boolean }
export const JANELA_SEM_FALA_MS = 48 * 3600_000

export function lerFilmesSemFala(resposta: unknown): FilmeSemFala2412[] | null {
  const f = (resposta as { films?: unknown; degraded?: unknown } | null)
  if (!f || f.degraded || !Array.isArray(f.films)) return null
  return f.films.flatMap((x: Partial<FilmeSemFala2412> | null) => (x && typeof x.id === 'string' && typeof x.ideia === 'string'
    ? [{ id: x.id, ideia: x.ideia, modo: x.modo === 'verbatim' ? 'verbatim' as const : 'ai' as const, motor: typeof x.motor === 'string' ? x.motor : 'seedance', look: typeof x.look === 'string' ? x.look : null, ...(x.look && x.look_changed === true && { look_changed: true }) }] : []))
}
/** O rascunho que a caixa do Film já sabe abrir. Mudar a ideia mantém os personagens falando; o narrador tira. Nada é gerado: a pessoa ainda clica. */
export function rascunhoDoFilmeSemFala(f: FilmeSemFala2412, narrador: boolean): GuestFilmDraft {
  const base = { engine: f.motor, duration: 15, aspect: '9:16', language: 'en' }
  return { ...base, text: f.ideia, verbatim: f.modo === 'verbatim', dialogue: narrador ? null : base, ...(f.look ? { look: f.look as FilmLook, ...(f.look_changed === true && { look_changed: true }) } : {}) }
}
// A escolha feita (na aba ou na Library) tira o aviso deste navegador.
const CHAVE = 'kineo:sem-fala-escolhido:v1'
export function semFalaEscolhidos(): string[] {
  try { const l = JSON.parse(localStorage.getItem(CHAVE) ?? '[]'); return Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string') : [] } catch { return [] }
}
export function marcarSemFalaEscolhido(id: string): void {
  try { localStorage.setItem(CHAVE, JSON.stringify([id, ...semFalaEscolhidos().filter((x) => x !== id)].slice(0, 20))) } catch { /* sem armazenamento, o aviso só volta a aparecer */ }
}
