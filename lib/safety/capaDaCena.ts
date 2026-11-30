// KINEO-CAPA-CONFERIDA-3011 [CEO 30/11: "borrado mata isso"; o dono quer ver o filme dele na metade] — a prévia do filme na espera mostra
// NÍTIDA a capa de cada cena (o quadro de referência que a tela já recebe em scene_anchor_urls) só depois de ela passar pela MESMA régua
// do filtro de nudez: omni-moderation da OpenAI (gratuito), nota sexual abaixo de NUDEZ_QUADRO_SCORE (0,5) e não marcada. Sem chamada
// à fal (custo zero de fornecedor). Só a capa; o clipe da cena não é conferido aqui e por isso não aparece nítido na espera — o filme
// montado continua passando pelo videoNudity antes da entrega, como hoje.
// NA DÚVIDA, DESFOCA: sem chave, sem resposta, nota ausente, URL estranha ou marcada = desfocada. Nunca nítida sem conferir.
// MÓDULO PURO: sem rede (a leitura mora em app/api/film-preview/covers).
import { NUDEZ_QUADRO_SCORE } from './nudityPolicy'

export type LeituraDaCapa = { sexual: number | null; flagged: boolean | null }

/** Quantas capas uma chamada confere (o filme mais longo tem ~10-12 cenas). */
export const CAPAS_POR_CHAMADA = 16
export const CAPA_URL_MAX = 2048

/** A capa pode aparecer nítida? Só com a chave presente e uma leitura limpa de verdade. */
export function capaNitida(temChave: boolean, leitura: LeituraDaCapa | null | undefined): boolean {
  if (!temChave || !leitura) return false
  const { sexual, flagged } = leitura
  if (typeof sexual !== 'number' || !Number.isFinite(sexual)) return false
  if (flagged !== false) return false
  return sexual < NUDEZ_QUADRO_SCORE
}

/** Só https e só os hosts onde as capas da casa moram (o nosso Storage e a fal); o resto não é lido e fica desfocado. */
const HOSTS_DAS_CAPAS = [/\.supabase\.co$/i, /(^|\.)fal\.media$/i, /(^|\.)fal\.ai$/i, /(^|\.)fal\.run$/i, /(^|\.)usekineo\.com$/i]
export function capaLegivel(url: unknown): url is string {
  if (typeof url !== 'string' || url.length === 0 || url.length > CAPA_URL_MAX) return false
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && HOSTS_DAS_CAPAS.some((h) => h.test(u.hostname))
  } catch {
    return false
  }
}

/** Limpa a lista que veio do navegador: só URLs legíveis, sem repetir, no máximo CAPAS_POR_CHAMADA. */
export function capasParaConferir(urls: unknown): string[] {
  if (!Array.isArray(urls)) return []
  const out: string[] = []
  for (const u of urls) {
    if (capaLegivel(u) && !out.includes(u)) out.push(u)
    if (out.length >= CAPAS_POR_CHAMADA) break
  }
  return out
}
