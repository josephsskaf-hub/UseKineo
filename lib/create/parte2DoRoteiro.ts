// ROTEIRO-LONGO-2312 — a parte 2 de um roteiro dividido, no mesmo formato de rascunho do Film (GuestFilmDraft).
// Fica no navegador, presa à conta. A tela do filme pronto a mostra como próximo episódio e a caixa vazia do Film a abre.
import { validEditorFilmDraft, type GuestFilmDraft } from './publicEditor'

const chave = 'kineo:script-part-2:v1'
const prazo = 7 * 24 * 3600_000

export function guardarParte2(owner: string | null | undefined, parte1: string, draft: GuestFilmDraft): boolean {
  if (!owner || !parte1.trim() || !validEditorFilmDraft(draft)) return false
  try {
    localStorage.setItem(chave, JSON.stringify({ owner, parte1: parte1.trim(), draft, at: Date.now() }))
    return true
  } catch { return false }
}

function ler(owner: string | null | undefined): { parte1: string; draft: GuestFilmDraft } | null {
  if (!owner) return null
  try {
    const r = JSON.parse(localStorage.getItem(chave) ?? 'null')
    if (r?.owner !== owner || typeof r.parte1 !== 'string' || !Number.isFinite(r.at) || r.at > Date.now() || Date.now() - r.at > prazo) return null
    return validEditorFilmDraft(r.draft) && r.draft.text.trim() ? { parte1: r.parte1, draft: r.draft } : null
  } catch { return null }
}

export const parte2Guardada = (owner: string | null | undefined) => ler(owner)?.draft ?? null

/** A parte 2 só acompanha o filme que nasceu da parte 1. O pedido pode trazer a câmera depois do texto. */
export function parte2DoFilme(owner: string | null | undefined, pedido: string | null | undefined): GuestFilmDraft | null {
  const r = ler(owner)
  return r && (pedido ?? '').trim().startsWith(r.parte1) ? r.draft : null
}

/** Some quando a pessoa manda gerar (ou apaga da caixa) o próprio texto da parte 2. */
export function esquecerParte2(owner: string | null | undefined, texto: string): void {
  const r = ler(owner)
  if (!r || !texto.trim().startsWith(r.draft.text.trim())) return
  try { localStorage.removeItem(chave) } catch { /* sem armazenamento, nada foi guardado */ }
}
