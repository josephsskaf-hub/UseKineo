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

/** Só https e só os hosts onde as capas da casa moram: o NOSSO projeto do Storage (o host de NEXT_PUBLIC_SUPABASE_URL, não qualquer
 *  *.supabase.co) e a fal; o resto não é lido e fica desfocado. [revisor 30/11] */
const HOSTS_DA_FAL = [/(^|\.)fal\.media$/i, /(^|\.)fal\.ai$/i, /(^|\.)fal\.run$/i]
export function hostDoNossoStorage(env: string | undefined = process.env.NEXT_PUBLIC_SUPABASE_URL): string | null {
  try { return env ? new URL(env).hostname.toLowerCase() : null } catch { return null }
}
export function capaLegivel(url: unknown, nossoStorage: string | null = hostDoNossoStorage()): url is string {
  if (typeof url !== 'string' || url.length === 0 || url.length > CAPA_URL_MAX) return false
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && ((nossoStorage !== null && u.hostname.toLowerCase() === nossoStorage) || HOSTS_DA_FAL.some((h) => h.test(u.hostname)))
  } catch {
    return false
  }
}

/** [revisor 30/11] Teto por pessoa: um filme tem até ~12 cenas; 48 capas em 10 minutos cobrem 4 filmes seguidos. Passou disso, a capa fica
 *  desfocada (não lê) — a chave do moderador é a mesma do filtro do filme e não pode ser gasta por quem martela a rota. */
export const CAPAS_POR_JANELA = 48
export const CAPAS_JANELA_MS = 10 * 60_000
export function cotaDasCapas(usadas: { em: number; n: number } | undefined, agora: number, pedidas: number): { cabe: number; proxima: { em: number; n: number } } {
  const base = usadas && agora - usadas.em < CAPAS_JANELA_MS ? usadas : { em: agora, n: 0 }
  const cabe = Math.max(0, Math.min(pedidas, CAPAS_POR_JANELA - base.n))
  return { cabe, proxima: { em: base.em, n: base.n + cabe } }
}

/** Limpa a lista que veio do navegador: só URLs legíveis, sem repetir, no máximo CAPAS_POR_CHAMADA. */
export function capasParaConferir(urls: unknown, nossoStorage: string | null = hostDoNossoStorage()): string[] {
  if (!Array.isArray(urls)) return []
  const out: string[] = []
  for (const u of urls) {
    if (capaLegivel(u, nossoStorage) && !out.includes(u)) out.push(u)
    if (out.length >= CAPAS_POR_CHAMADA) break
  }
  return out
}
