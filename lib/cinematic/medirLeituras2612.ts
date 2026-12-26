// LEITURAS-DE-JANEIRO-2612 — a medida das duas leituras que cabem numa sonda: o leitor do elenco e o crítico da imagem, cada um pela MESMA função que o filme usa, no modelo de hoje
// ou no candidato. Só textos e imagens nossos: a imagem tem de estar no nosso balde. Quem escreve as cenas se mede no ensaio da rota do filme (`medir_leituras`), porque o
// pedido dele nasce lá. Não faz filme nem imagem, não grava, não cobra. Só a rota da casa chama (app/api/admin/sonda-elenco).
import { chamarCritico, type EntradaCritico } from '@/lib/cinematic/criticoStill'
import { pedirElencoSemantico } from '@/lib/cinematic/elencoSemantico'
import { abrirMedidor2612, quemMede2612, type QuemMede2612 } from '@/lib/medidor2612'

export type PedidoDaMedida2612 = { medir: QuemMede2612 } & ({ leitura: 'elenco'; texto: string } | { leitura: 'critico'; imagem: string; mostra: string; fala: string; referencia?: { url: string; descricao: string }; /** KINEO-FOTOS-QUE-COMBINAM-2612 — a pergunta a mais do filme em blocos: a foto está deitada? o objeto aparece? */ olhar?: { objeto: string | null } })
const texto = (v: unknown, max: number): string | null => (typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : null)
/** O endereço é do nosso balde público? A sonda não manda imagem de fora a ninguém. */
function doNossoBalde(v: unknown, balde = process.env.NEXT_PUBLIC_SUPABASE_URL): string | null {
  try { const u = new URL(String(v)); return balde && u.protocol === 'https:' && u.origin === new URL(balde).origin && u.pathname.startsWith('/storage/v1/object/public/') ? u.href : null } catch { return null }
}
export function lerPedidoDaMedida2612(b: unknown): PedidoDaMedida2612 | null {
  const o = b && typeof b === 'object' ? b as Record<string, unknown> : null
  if (o?.tipo !== 'medir') return null
  const medir = quemMede2612(o.medir)
  if (!medir) return null
  if (o.leitura === 'elenco') { const t = texto(o.texto, 4000); return t ? { medir, leitura: 'elenco', texto: t } : null }
  const imagem = o.leitura === 'critico' ? doNossoBalde(o.imagem) : null, mostra = texto(o.mostra, 1200), fala = texto(o.fala, 600)
  const ref = o.referencia && typeof o.referencia === 'object' ? o.referencia as Record<string, unknown> : null, url = ref ? doNossoBalde(ref.url) : null, descricao = ref ? texto(ref.descricao, 600) : null
  if (o.referencia !== undefined && !(url && descricao)) return null
  return imagem && mostra && fala ? { medir, leitura: 'critico', imagem, mostra, fala, ...(url && descricao ? { referencia: { url, descricao } } : {}), ...(o.olhar === true || typeof o.olhar === 'string' ? { olhar: { objeto: texto(o.olhar, 30) } } : {}) } : null
}

/** Uma leitura, com o prazo do filme, mais o modelo que respondeu, o tempo e os tokens de cada chamada que ela fez. `comparacao_vale` false = não entra na conta. */
export async function medirLeitura2612(p: PedidoDaMedida2612, doFetch?: typeof fetch) {
  const m = abrirMedidor2612(p.medir, doFetch)
  if (!m) throw new Error('medida sem modelo')
  if (p.leitura === 'elenco') {
    const r = await pedirElencoSemantico(p.texto, { fetchImpl: m.fetch, medir: p.medir })
    return { leitura: p.leitura, status: r.status, ms: r.ms, tentativas: r.tentativas, elenco: r.elenco, ...m.relato() }
  }
  const e: EntradaCritico = { indice: 0, url: p.imagem, prompt: p.mostra, mostra: p.mostra, fala: p.fala, seed: 0, ...(p.referencia ? { referencia: p.referencia } : {}), ...(p.olhar ? { olhar: p.olhar } : {}) }
  const r = await chamarCritico(e, p.imagem, { timeoutMs: 6_000, fetchImpl: m.fetch, medir: p.medir })
  return { leitura: p.leitura, veredito: r.veredito, problemas: r.problemas, motivo: r.motivo, ...(r.olhar ? { nota: r.nota, olhar: r.olhar } : {}), ms: r.ms, erro: r.erro, custo_usd: r.custoUsd, ...m.relato() }
}
