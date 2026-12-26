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
  const valor = JSON.stringify({ owner, parte1: parte1.trim(), draft, at: Date.now() })
  try {
    localStorage.setItem(gaveta(onde, owner), valor)
    return true
  } catch { /* cheio ou fechado: o que já estava guardado continua como estava */ }
  if (onde !== chaveInteiro) return false
  // O texto inteiro ainda tenta a memória desta aba: a pessoa volta à caixa do Film e o encontra.
  try { sessionStorage.setItem(gaveta(onde, owner), valor); return true } catch { return false }
}

export function guardarParte2(owner: string | null | undefined, parte1: string, draft: GuestFilmDraft): boolean {
  if (!owner || !parte1.trim() || !validEditorFilmDraft(draft)) return false
  return gravar(chave, owner, parte1, draft)
}

// VOZ-DE-VERDADE-2512 — a pessoa filmou uma versão curta: o texto inteiro dela fica guardado do mesmo jeito, e a caixa vazia do Film o abre.
// Se havia uma parte 2 presa a este texto, ela passa a acompanhar a versão que virou filme. false = alguma das duas coisas não foi guardada.
export function guardarTextoInteiro(owner: string | null | undefined, versao: string, draft: GuestFilmDraft): boolean {
  if (!owner || !versao.trim() || draft.text.trim() === versao.trim()) return false
  // Primeiro o texto dela. Só com ele guardado a parte 2 muda de dono: falhou aqui, a parte 2 fica como estava, e a caixa do Film ainda a abre.
  if (!validEditorFilmDraft(draft) || !gravar(chaveInteiro, owner, versao, draft)) return false
  const segunda = parte2DoFilme(owner, draft.text)
  return !segunda || guardarParte2(owner, versao, segunda)
}

function ler(owner: string | null | undefined, onde = chave): Guardado | null {
  if (!owner) return null
  // A gaveta única, de antes, ainda vale para quem guardou nela.
  for (const [onde2, k] of [['aba', gaveta(onde, owner)], ['', gaveta(onde, owner)], ['', onde]]) try {
    const r = JSON.parse((onde2 ? sessionStorage : localStorage).getItem(k) ?? 'null')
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
    try { sessionStorage.removeItem(gaveta(onde, owner)) } catch { /* sem memória da aba */ }
    try {
      localStorage.removeItem(gaveta(onde, owner))
      if (JSON.parse(localStorage.getItem(onde) ?? 'null')?.owner === owner) localStorage.removeItem(onde)
    } catch { /* sem armazenamento, nada foi guardado */ }
  }
}
