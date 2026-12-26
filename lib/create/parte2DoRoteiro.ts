// ROTEIRO-LONGO-2312 — a parte 2 de um roteiro dividido, no mesmo formato de rascunho do Film (GuestFilmDraft).
// Fica no navegador, presa à conta. A tela do filme pronto a mostra como próximo episódio e a caixa vazia do Film a abre.
import { validEditorFilmDraft, type GuestFilmDraft } from './publicEditor'

const chave = 'kineo:script-part-2:v1'
const chaveInteiro = 'kineo:own-full-text:v1'
const prazo = 7 * 24 * 3600_000
type Guardado = { parte1: string; draft: GuestFilmDraft }
/** Uma gaveta por conta: duas contas no mesmo navegador não apagam o texto uma da outra. */
const gaveta = (onde: string, owner: string) => onde + ':' + owner

function gravar(onde: string, owner: string, parte1: string, draft: GuestFilmDraft): boolean {
  try {
    localStorage.setItem(gaveta(onde, owner), JSON.stringify({ owner, parte1: parte1.trim(), draft, at: Date.now() }))
    return true
  } catch { return false } // armazenamento cheio: o que já estava guardado continua como estava
}

export function guardarParte2(owner: string | null | undefined, parte1: string, draft: GuestFilmDraft): boolean {
  if (!owner || !parte1.trim() || !validEditorFilmDraft(draft)) return false
  return gravar(chave, owner, parte1, draft)
}

// VOZ-DE-VERDADE-2512 — a pessoa filmou uma versão curta: o texto inteiro dela fica guardado do mesmo jeito, e a caixa vazia do Film o abre.
// Se havia uma parte 2 presa a este texto, ela passa a acompanhar a versão que virou filme. false = alguma das duas coisas não foi guardada.
export function guardarTextoInteiro(owner: string | null | undefined, versao: string, draft: GuestFilmDraft): boolean {
  if (!owner || !versao.trim() || draft.text.trim() === versao.trim()) return false
  const segunda = parte2DoFilme(owner, draft.text), religou = !segunda || guardarParte2(owner, versao, segunda)
  return validEditorFilmDraft(draft) && gravar(chaveInteiro, owner, versao, draft) && religou
}

function ler(owner: string | null | undefined, onde = chave): Guardado | null {
  if (!owner) return null
  // A gaveta única, de antes, ainda vale para quem guardou nela.
  for (const k of [gaveta(onde, owner), onde]) try {
    const r = JSON.parse(localStorage.getItem(k) ?? 'null')
    if (r?.owner !== owner || typeof r.parte1 !== 'string' || !Number.isFinite(r.at) || r.at > Date.now() || Date.now() - r.at > prazo) continue
    if (validEditorFilmDraft(r.draft) && r.draft.text.trim()) return { parte1: r.parte1, draft: r.draft }
  } catch { /* gaveta estragada: a próxima */ }
  return null
}

export const parte2Guardada = (owner: string | null | undefined) => ler(owner)?.draft ?? null
export const textoInteiroGuardado = (owner: string | null | undefined) => ler(owner, chaveInteiro)?.draft ?? null

/** A parte 2 só acompanha o filme que nasceu da parte 1. O pedido pode trazer a câmera depois do texto. */
export function parte2DoFilme(owner: string | null | undefined, pedido: string | null | undefined): GuestFilmDraft | null {
  const r = ler(owner)
  return r && (pedido ?? '').trim().startsWith(r.parte1) ? r.draft : null
}

/** Some quando a pessoa manda gerar (ou apaga da caixa) o próprio texto guardado: a parte 2 ou o texto inteiro. */
export function esquecerParte2(owner: string | null | undefined, texto: string): void {
  for (const onde of [chave, chaveInteiro]) {
    const r = ler(owner, onde)
    if (!owner || !r || !texto.trim().startsWith(r.draft.text.trim())) continue
    try {
      localStorage.removeItem(gaveta(onde, owner))
      if (JSON.parse(localStorage.getItem(onde) ?? 'null')?.owner === owner) localStorage.removeItem(onde)
    } catch { /* sem armazenamento, nada foi guardado */ }
  }
}
