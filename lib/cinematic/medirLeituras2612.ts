// LEITURAS-DE-JANEIRO-2612 — a medida das duas leituras que cabem numa sonda: o leitor do elenco e o crítico da imagem, cada um pela MESMA função que o filme usa, no modelo de hoje
// ou no candidato. Só textos e imagens nossos: a imagem tem de estar no nosso balde. Quem escreve as cenas se mede no ensaio da rota do filme (`medir_leituras`), porque o
// pedido dele nasce lá. Não faz filme nem imagem, não grava, não cobra. Só a rota da casa chama (app/api/admin/sonda-elenco).
import { chamarCritico, type EntradaCritico } from '@/lib/cinematic/criticoStill'
import { generoPeloNome } from '@/lib/cinematic/fichaSemContradicao2412'
import { esperadoDoTexto2612, quemNaFoto2612, type FichaLida2612 } from '@/lib/cinematic/figurasDaFoto2612'
import { julgarAFolha, lerAFolha } from '@/lib/cinematic/juizDaFolha2411'
import { pedirElencoSemantico } from '@/lib/cinematic/elencoSemantico'
import { abrirMedidor2612, quemMede2612, type QuemMede2612 } from '@/lib/medidor2612'

export type PedidoDaMedida2612 = { medir: QuemMede2612 } & ({ leitura: 'elenco'; texto: string }
  | { leitura: 'folha'; imagem: string; ficha: FichaLida2612; desenho: boolean } // KINEO-FOTO-COM-FICHA-2612 — a folha de um personagem, lida como no filme
  | { leitura: 'foto'; imagem: string; mostra: string; fala: string; quem: FichaLida2612[]; desenho: boolean } // KINEO-FOTO-COM-FICHA-2612 — a foto de cena com personagem, conferida como no filme
  | { leitura: 'critico'; imagem: string; mostra: string; fala: string; referencia?: { url: string; descricao: string }; /** KINEO-FOTOS-QUE-COMBINAM-2612 — a pergunta a mais do filme em blocos: a foto está deitada? o objeto aparece? */ olhar?: { objeto: string | null } })
const texto = (v: unknown, max: number): string | null => (typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : null)
/** O endereço é do nosso balde público? A sonda não manda imagem de fora a ninguém. */
function doNossoBalde(v: unknown, balde = process.env.NEXT_PUBLIC_SUPABASE_URL): string | null {
  try { const u = new URL(String(v)); return balde && u.protocol === 'https:' && u.origin === new URL(balde).origin && u.pathname.startsWith('/storage/v1/object/public/') ? u.href : null } catch { return null }
}
/** KINEO-FOTO-COM-FICHA-2612 — a folha e a foto de cena moram na fal, que as fez para um filme nosso: o placar delas se mede lá mesmo, sem copiar imagem de cliente para o balde público. */
function daNossaFal(v: unknown): string | null {
  try { const u = new URL(String(v)); return u.protocol === 'https:' && /^v\d+[a-z]?\.fal\.media$/.test(u.hostname) && u.pathname.startsWith('/files/') ? u.href : null } catch { return null }
}
const lerFicha = (v: unknown): FichaLida2612 | null => {
  const f = v && typeof v === 'object' ? v as Record<string, unknown> : null, nome = texto(f?.nome, 80), canonica = texto(f?.canonica, 1200)
  return nome && canonica ? { nome, canonica, nucleo: texto(f?.nucleo, 80), tipo: texto(f?.tipo, 10), genero: texto(f?.genero, 10) } : null
}
export function lerPedidoDaMedida2612(b: unknown): PedidoDaMedida2612 | null {
  const o = b && typeof b === 'object' ? b as Record<string, unknown> : null
  if (o?.tipo !== 'medir') return null
  const medir = quemMede2612(o.medir)
  if (!medir) return null
  if (o.leitura === 'elenco') { const t = texto(o.texto, 4000); return t ? { medir, leitura: 'elenco', texto: t } : null }
  if (o.leitura === 'folha' || o.leitura === 'foto') { // KINEO-FOTO-COM-FICHA-2612
    const imagem = doNossoBalde(o.imagem) ?? daNossaFal(o.imagem), desenho = o.desenho === true
    if (!imagem) return null
    if (o.leitura === 'folha') { const ficha = lerFicha(o.ficha); return ficha ? { medir, leitura: 'folha', imagem, ficha, desenho } : null }
    const quem = Array.isArray(o.quem) ? o.quem.slice(0, 4).map(lerFicha) : [], fichas = quem.filter((x): x is FichaLida2612 => x !== null)
    return fichas.length && fichas.length === quem.length ? { medir, leitura: 'foto', imagem, mostra: texto(o.mostra, 1200) ?? '', fala: texto(o.fala, 600) ?? '', quem: fichas, desenho } : null
  }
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
  if (p.leitura === 'folha') { // KINEO-FOTO-COM-FICHA-2612 — as mesmas funções do filme; o que o modelo escreveu está em `usos`
    const esperado = esperadoDoTexto2612(p.ficha, generoPeloNome(p.ficha.nome))
    const j = await julgarAFolha({ ficha: p.ficha, url: p.imagem, filmeFotorreal: !p.desenho, lookPhrase: '', esperado, fechada: true }, { ler: (d, u) => lerAFolha(d, u, { quem: 'so', fetchImpl: m.fetch, medir: p.medir }), gerar: async () => null, podeRefazer: () => false })
    return { leitura: p.leitura, serve: j.url !== null, relato: j.relato, esperado, ...m.relato() }
  }
  if (p.leitura === 'foto') {
    const e: EntradaCritico = { indice: 0, url: p.imagem, prompt: `Film visual medium: ${p.desenho ? 'animated, not photorealistic' : 'photorealistic, ultra-detailed'}. `, mostra: p.mostra, fala: p.fala, seed: 0, referencia: { url: p.imagem, descricao: p.quem[0].canonica }, ...quemNaFoto2612(p.quem, { mostra: p.mostra, fala: p.fala }, null, generoPeloNome) }
    const r = await chamarCritico(e, p.imagem, { timeoutMs: 6_000, fetchImpl: m.fetch, medir: p.medir })
    return { leitura: p.leitura, veredito: r.veredito, problemas: r.problemas, motivo: r.motivo, faltam: r.faltam ?? [], olhar: r.olhar ?? null, ms: r.ms, erro: r.erro, custo_usd: r.custoUsd, ...m.relato() }
  }
  const e: EntradaCritico = { indice: 0, url: p.imagem, prompt: p.mostra, mostra: p.mostra, fala: p.fala, seed: 0, ...(p.referencia ? { referencia: p.referencia } : {}), ...(p.olhar ? { olhar: p.olhar } : {}) }
  const r = await chamarCritico(e, p.imagem, { timeoutMs: 6_000, fetchImpl: m.fetch, medir: p.medir })
  return { leitura: p.leitura, veredito: r.veredito, problemas: r.problemas, motivo: r.motivo, ...(r.olhar ? { nota: r.nota, olhar: r.olhar } : {}), ms: r.ms, erro: r.erro, custo_usd: r.custoUsd, ...m.relato() }
}
