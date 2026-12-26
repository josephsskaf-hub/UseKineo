// LEITURAS-DE-JANEIRO-2612 — a medida das duas leituras que cabem numa sonda: o leitor do elenco e o crítico da imagem, cada um pela MESMA função que o filme usa, no modelo de hoje
// ou no candidato. Só textos e imagens nossos: a imagem tem de estar no nosso balde. Quem escreve as cenas se mede no ensaio da rota do filme (`medir_leituras`), porque o
// pedido dele nasce lá. Não faz filme nem imagem, não grava, não cobra. Só a rota da casa chama (app/api/admin/sonda-elenco).
import { chamarCritico, type EntradaCritico } from '@/lib/cinematic/criticoStill'
import { pedirElencoSemantico } from '@/lib/cinematic/elencoSemantico'
import { candidatoDeJaneiro2512, type CandidatoDeJaneiro2512 } from '@/lib/escritorDeJaneiro2512'

export type PedidoDaMedida2612 = { medir: CandidatoDeJaneiro2512 | null } & ({ leitura: 'elenco'; texto: string } | { leitura: 'critico'; imagem: string; mostra: string; fala: string; referencia?: { url: string; descricao: string } })
const texto = (v: unknown, max: number): string | null => (typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : null)
/** O endereço é do nosso balde público? A sonda não manda imagem de fora a ninguém. */
function doNossoBalde(v: unknown, balde = process.env.NEXT_PUBLIC_SUPABASE_URL): string | null {
  try { const u = new URL(String(v)); return balde && u.protocol === 'https:' && u.origin === new URL(balde).origin && u.pathname.startsWith('/storage/v1/object/public/') ? u.href : null } catch { return null }
}
export function lerPedidoDaMedida2612(b: unknown): PedidoDaMedida2612 | null {
  const o = b && typeof b === 'object' ? b as Record<string, unknown> : null
  if (o?.tipo !== 'medir') return null
  const medir = candidatoDeJaneiro2512(o.medir)
  if (o.medir !== 'hoje' && !medir) return null
  if (o.leitura === 'elenco') { const t = texto(o.texto, 4000); return t ? { medir, leitura: 'elenco', texto: t } : null }
  const imagem = o.leitura === 'critico' ? doNossoBalde(o.imagem) : null, mostra = texto(o.mostra, 1200), fala = texto(o.fala, 600)
  const ref = o.referencia && typeof o.referencia === 'object' ? o.referencia as Record<string, unknown> : null, url = ref ? doNossoBalde(ref.url) : null, descricao = ref ? texto(ref.descricao, 600) : null
  if (o.referencia !== undefined && !(url && descricao)) return null
  return imagem && mostra && fala ? { medir, leitura: 'critico', imagem, mostra, fala, ...(url && descricao ? { referencia: { url, descricao } } : {}) } : null
}

/** Uma leitura, com o prazo do filme, mais o tempo e os tokens de cada chamada que ela fez. */
export async function medirLeitura2612(p: PedidoDaMedida2612, doFetch: typeof fetch = fetch) {
  const usos: Array<{ modelo: unknown; status: number; tokens: unknown; bruto: string | null }> = []
  const espia = (async (u: Parameters<typeof fetch>[0], i?: RequestInit) => {
    const r = await doFetch(u, i), c = await r.clone().json().catch(() => null) as { usage?: unknown; choices?: Array<{ message?: { content?: string } }> } | null
    usos.push({ modelo: (JSON.parse(String(i?.body)) as { model?: unknown }).model, status: r.status, tokens: c?.usage ?? null, bruto: c?.choices?.[0]?.message?.content ?? null })
    return r
  }) as typeof fetch
  if (p.leitura === 'elenco') {
    const r = await pedirElencoSemantico(p.texto, { fetchImpl: espia, medir: p.medir })
    return { leitura: p.leitura, medir: p.medir ?? 'hoje', status: r.status, ms: r.ms, tentativas: r.tentativas, elenco: r.elenco, usos }
  }
  const e: EntradaCritico = { indice: 0, url: p.imagem, prompt: p.mostra, mostra: p.mostra, fala: p.fala, seed: 0, ...(p.referencia ? { referencia: p.referencia } : {}) }
  const r = await chamarCritico(e, p.imagem, { timeoutMs: 6_000, fetchImpl: espia, medir: p.medir })
  return { leitura: p.leitura, medir: p.medir ?? 'hoje', veredito: r.veredito, problemas: r.problemas, motivo: r.motivo, ms: r.ms, erro: r.erro, custo_usd: r.custoUsd, usos }
}
