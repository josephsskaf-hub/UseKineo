// A história em andamento, guardada só nesta aba e só para a conta que a escreveu: voltar da criação do filme não apaga nada.
import { lerHistoria, type Cena, type Historia } from '@/lib/create/diretor'
import { narrationLanguage, type NarrationLanguage } from '@/lib/textLanguage'

const CHAVE = 'kineo:director:v1', VOLTA = 'kineo:director:return:v1', VALE_MS = 2 * 3600_000
export type DiretorGuardado = { ideia: string; historia: Historia; cenas: Cena[] | null; /** As palavras que o filme pede. */ minimo: number; language: NarrationLanguage; receita: string; etapa: 'story' | 'scenes'; duracao: number; lingua: string }

export function guardarDiretor(dono: string | null | undefined, d: DiretorGuardado): void {
  if (!dono) return
  try { sessionStorage.setItem(CHAVE, JSON.stringify({ dono, at: Date.now(), ...d })) } catch { /* sem storage, a história vive só na tela */ }
}
/** Sem `ideia`, devolve a última história desta conta. */
export function lerDiretor(dono: string | null | undefined, ideia?: string): DiretorGuardado | null {
  if (!dono) return null
  try {
    const d = JSON.parse(sessionStorage.getItem(CHAVE) ?? 'null')
    if (!d || d.dono !== dono || !(Date.now() - d.at < VALE_MS) || typeof d.ideia !== 'string' || (ideia !== undefined && d.ideia !== ideia)) return null
    const historia = lerHistoria(d.historia)
    if (!historia) return null
    const cenas = Array.isArray(d.cenas) && d.cenas.every((c: Cena) => typeof c?.imagem === 'string' && typeof c?.fala === 'string') ? d.cenas as Cena[] : null
    return { ideia: d.ideia, historia, cenas, minimo: Number(d.minimo) || 0, language: narrationLanguage(d.language) ?? 'en', receita: typeof d.receita === 'string' ? d.receita : '', etapa: d.etapa === 'scenes' ? 'scenes' : 'story', duracao: Number(d.duracao), lingua: d.lingua === 'auto' ? 'auto' : narrationLanguage(d.lingua) ?? 'auto' }
  } catch { return null }
}

/** O visitante pediu o diretor: a linha vai no rascunho de sempre; aqui fica só a marca de que ela volta para o diretor. */
export function marcarVolta(ideia: string): void {
  try { localStorage.setItem(VOLTA, JSON.stringify({ ideia, at: Date.now() })) } catch { /* sem storage, a pessoa volta em Script, como hoje */ }
}
export function esquecerVolta(): void {
  try { localStorage.removeItem(VOLTA) } catch { /* nada guardado */ }
}
export function voltaDoCadastro(texto: string): boolean {
  try {
    const d = JSON.parse(localStorage.getItem(VOLTA) ?? 'null')
    return Boolean(d && Date.now() - d.at < VALE_MS && texto.trim() && d.ideia === texto.trim())
  } catch { return false }
}
