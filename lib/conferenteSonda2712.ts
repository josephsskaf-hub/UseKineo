// CONFERENTE-DO-PEDIDO-2712 — a sonda do conferente (app/api/admin/sonda-conferente): em filmes já feitos, pelos textos gravados. Entra número de filme, sai número: nenhuma palavra do pedido, do roteiro ou do texto
// do motor sai daqui. Módulo puro.
import { LEITORES_2712, type Leitor2712 } from '@/lib/cinematic/olhoDaFal2712'
import { cenasDoEnvio2712, custoMaximo2712, type Relato2712 } from '@/lib/conferenteDoPedido2712'
import { contaErro2712, custoMaximoDasFotos2712, type Apontada2712, type FilmeVisto2712, type VereditoDasFotos2712 } from '@/lib/cinematic/fotoContraPedido2712' // FOTO-CONTRA-PEDIDO-2712

export type Grupo2712 = 'defeito' | 'bom'
export const FILMES_POR_VEZ_2712 = 40
/** O gasto somado que a sonda aceita em 24 horas, em todos os servidores juntos. */
export const TETO_USD_CONFERENTE_2712 = 0.3
/** A leitura espera mais que no filme de verdade: o prazo é uma das coisas que se medem (`ate_4s`). */
export const PRAZO_DA_SONDA_2712_MS = 12_000
export interface PedidoDaSondaDoConferente2712 { leitor: Leitor2712; filmes: Array<{ id: string; grupo: Grupo2712 }>; prazoMs: number; pensa: 'none' | 'minimal' | 'low' | null; /** FOTO-CONTRA-PEDIDO-2712 — olha as fotos das cenas em vez de ler o texto */ fotos: FotosDaSonda2712 | null }
/** sistema = outra pergunta, para medir sem publicar de novo; null = a da casa. tetoUsd = o que esta rodada pode gastar. */
export interface FotosDaSonda2712 { sistema: string | null; tetoUsd: number; detalhe: 'low' | 'high' }
export const TETO_DAS_FOTOS_USD_2712 = 0.15
function lerFotosDaSonda2712(o: Record<string, unknown>): FotosDaSonda2712 | null | undefined {
  if (o.fotos === undefined) return null
  const sistema = o.sistema ?? null, teto = o.teto_usd ?? TETO_DAS_FOTOS_USD_2712, detalhe = o.detalhe ?? 'low'
  return o.fotos === true && (sistema === null || (typeof sistema === 'string' && sistema.trim().length >= 200 && sistema.length <= 6_000)) && typeof teto === 'number' && teto > 0 && teto <= TETO_DAS_FOTOS_USD_2712 && (detalhe === 'low' || detalhe === 'high') ? { sistema, tetoUsd: teto, detalhe } : undefined
}
export function lerPedidoDaSonda2712(b: unknown): PedidoDaSondaDoConferente2712 | null {
  const o = b && typeof b === 'object' && !Array.isArray(b) ? b as Record<string, unknown> : null, leitor = o?.leitor ?? (o?.fotos === true ? 'openai/gpt-6-luna' : undefined), prazoMs = o?.prazo_ms ?? PRAZO_DA_SONDA_2712_MS, fotos = o ? lerFotosDaSonda2712(o) : undefined
  if (!o || typeof leitor !== 'string' || !Object.prototype.hasOwnProperty.call(LEITORES_2712, leitor) || !Number.isInteger(prazoMs) || (prazoMs as number) < 1_000 || (prazoMs as number) > 20_000 || fotos === undefined) return null
  const pensa = o.pensa === undefined ? LEITORES_2712[leitor as Leitor2712].pensa : o.pensa
  if ((pensa !== null && pensa !== 'none' && pensa !== 'minimal' && pensa !== 'low') || !Array.isArray(o.filmes) || !o.filmes.length || o.filmes.length > FILMES_POR_VEZ_2712) return null
  const filmes = o.filmes.map((f) => { const x = f && typeof f === 'object' ? f as Record<string, unknown> : {}; return typeof x.id === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x.id) && (x.grupo === 'defeito' || x.grupo === 'bom') ? { id: x.id.toLowerCase(), grupo: x.grupo as Grupo2712 } : null })
  return filmes.every((f) => f !== null) && new Set(filmes.map((f) => f!.id)).size === filmes.length ? { leitor: leitor as Leitor2712, filmes: filmes as PedidoDaSondaDoConferente2712['filmes'], prazoMs: prazoMs as number, pensa, fotos } : null
}

/** A fala de cada plano: uma por parte do roteiro quando os números batem (`grupos` = as partes de cada cena dividida); senão, a do filme inteiro em todos. */
export function falasDosPlanos2712(partes: readonly string[], grupos: unknown, planos: number, inteira: string): Array<{ fala: string; junta?: boolean }> {
  const lidos = Array.isArray(grupos) ? grupos.flat().filter((n): n is number => Number.isInteger(n)) : []
  const porParte = lidos.length === planos && lidos.every((n) => typeof partes[n] === 'string') ? lidos.map((n) => partes[n]) : partes.length === planos ? [...partes] : null
  return porParte ? porParte.map((fala) => ({ fala })) : Array.from({ length: planos }, () => ({ fala: inteira, junta: true }))
}

export type EstadoDaLinha2712 = 'lido' | 'sem_filme' | 'sem_texto' | 'sem_resposta' | 'sem_verba'
export interface LinhaDaSonda2712 { id: string; grupo: Grupo2712; estado: EstadoDaLinha2712; erro: string | null; pedido: 'ideia' | 'roteiro' | null; ingles: boolean | null; planos: number; fala_por_plano: boolean; itens: number; descartadas: number; acusacoes: Relato2712['acusacoes']; mudaria: number[]; ms: number; usd: number }
export const linhaDaSonda2712 = (f: { id: string; grupo: Grupo2712 }, x: { estado: EstadoDaLinha2712; erro?: string | null; fala_por_plano?: boolean; mudaria?: number[] }, r: Relato2712 | null = null): LinhaDaSonda2712 => ({
  id: f.id.slice(0, 8), grupo: f.grupo, estado: x.estado, erro: x.erro ?? r?.erro ?? null, pedido: r?.pedido ?? null, ingles: r?.ingles ?? null, planos: r?.planos ?? 0, fala_por_plano: x.fala_por_plano === true, itens: r?.itens ?? 0, descartadas: r?.descartadas ?? 0,
  acusacoes: r?.acusacoes ?? [], mudaria: x.mudaria ?? [], ms: r?.ms ?? 0, usd: r?.usd ?? 0,
})
/** O resumo que decide: filmes acusados em cada grupo, e quantas acusações têm o que pôr no lugar. `so_do_pedido` = sem contar o que veio só da fala. */
export function resumoDaSonda2712(linhas: readonly LinhaDaSonda2712[]) {
  const de = (grupo: Grupo2712) => {
    const l = linhas.filter((x) => x.grupo === grupo), lidos = l.filter((x) => x.estado === 'lido'), a = lidos.flatMap((x) => x.acusacoes)
    return { filmes: l.length, lidos: lidos.length, acusados: lidos.filter((x) => x.acusacoes.length).length, acusados_so_do_pedido: lidos.filter((x) => x.acusacoes.some((y) => y.fonte === 'pedido')).length, mudaria: lidos.filter((x) => x.mudaria.length).length,
      acusacoes: a.length, com_frase_pronta: a.filter((x) => x.pronta).length, faltas: a.filter((x) => x.como === 'falta').length, contradicoes: a.filter((x) => x.como === 'contradiz').length }
  }
  const ms = linhas.filter((x) => x.estado === 'lido').map((x) => x.ms).sort((a, b) => a - b)
  return { defeito: de('defeito'), bom: de('bom'), ms_medio: ms.length ? Math.round(ms.reduce((a, b) => a + b, 0) / ms.length) : 0, ms_maior: ms.at(-1) ?? 0, ate_4s: ms.filter((x) => x <= 4_000).length, usd: Math.round(linhas.reduce((n, x) => n + x.usd, 0) * 1e6) / 1e6 }
}

// ═══ FOTO-CONTRA-PEDIDO-2712 — as fotos das cenas de um filme já feito ═══
type Reg2712 = Record<string, unknown>
const reg2712 = (v: unknown): Reg2712 | null => (v && typeof v === 'object' && !Array.isArray(v) ? v as Reg2712 : null)
/** A foto que a fal fez para um filme nosso. Outro endereço não vai a ninguém. */
const daFal2712 = (v: unknown): string | null => { try { const u = new URL(String(v)); return u.protocol === 'https:' && !u.port && !u.username && /^v\d+[a-z]?\.fal\.media$/.test(u.hostname) && u.pathname.startsWith('/files/') ? u.href : null } catch { return null } }
/** O filme como ele era na hora do envio: a fala, o texto que foi ao motor e a foto simples de cada cena (a de antes da foto com a folha do personagem). `resposta` = o registro do envio; `fotos` = os registros do
 *  conferente das fotos, do mais antigo ao mais novo. null = falta a foto ou o texto de alguma cena. */
export function filmeVisto2712(resposta: Reg2712, fotos: readonly unknown[], pedido: { tipo: 'ideia' | 'roteiro'; texto: string }): FilmeVisto2712 | null {
  const plano = reg2712(resposta.kling4_trial)?.scene_plan, cenas = Array.isArray(plano) ? plano.map(reg2712) : [], textos = cenasDoEnvio2712(resposta.scene_fal_inputs), envio = reg2712(Array.isArray(resposta.scene_fal_inputs) ? resposta.scene_fal_inputs[0] : null), abertura = daFal2712(envio?.image_url)
  if (!cenas.length || !textos.length || !pedido.texto.trim()) return null
  // a cena que juntou duas partes do roteiro vira dois planos: os dois textos são dela
  const grupos = reg2712(resposta.kling4_planos)?.secoes_por_cena, quantos = textos.length === cenas.length ? cenas.map(() => 1) : Array.isArray(grupos) && grupos.length === cenas.length && grupos.every(Array.isArray) && grupos.flat().length === textos.length ? (grupos as unknown[][]).map((g) => g.length) : null
  const daCena = (i: number): string[] => (quantos ? textos.slice(quantos.slice(0, i).reduce((a, b) => a + b, 0), quantos.slice(0, i + 1).reduce((a, b) => a + b, 0)) : textos)
  const fotoDa = (i: number): string | null => { const minhas = fotos.map(reg2712).filter((m) => m?.cena === i + 1 && daFal2712(m?.url_final)); return daFal2712((minhas.filter((m) => m?.path_kind === 'classico').at(-1) ?? minhas.at(-1))?.url_final) }
  const vistas = cenas.map((c, i) => ({ fala: typeof c?.text === 'string' ? c.text : '', textos: daCena(i), foto: (i === 0 ? abertura : null) ?? fotoDa(i) ?? '' }))
  return vistas.every((v) => v.foto && v.textos.length) ? { tipo: pedido.tipo, pedido: pedido.texto, cenas: vistas, abre: abertura !== null } : null
}
/** 'parcial' = um leitor não falou de todas as cenas, ou ninguém desempatou: as pistas ficam na linha, e o filme não conta como lido. */
export interface LinhaDasFotos2712 { id: string; grupo: Grupo2712; estado: EstadoDaLinha2712 | 'sem_foto' | 'parcial'; erro: string | null; pedido: 'ideia' | 'roteiro' | null; fotos: number; abre: boolean; como: VereditoDasFotos2712['como'] | null; reprovadas: number[]; duvida: number[]; olhares: Array<{ leitor: Leitor2712; lidas: number; apontou: Apontada2712[] | null; vale: number[]; ms: number; erro: string | null }>; ms: number; usd: number }
export const linhaDasFotos2712 = (f: { id: string; grupo: Grupo2712 }, estado: LinhaDasFotos2712['estado'], e: FilmeVisto2712 | null = null, v: VereditoDasFotos2712 | null = null, erro: string | null = null): LinhaDasFotos2712 => ({
  id: f.id.slice(0, 8), grupo: f.grupo, estado, erro, pedido: e?.tipo ?? null, fotos: e?.cenas.length ?? 0, abre: e?.abre === true, como: v?.como ?? null, reprovadas: v?.reprovadas ?? [], duvida: v?.duvida ?? [],
  olhares: (v?.olhares ?? []).map((o) => ({ leitor: o.leitor, lidas: o.lidas, apontou: o.apontou, vale: (o.apontou ?? []).filter((x) => contaErro2712(x, e?.abre === true)).map((x) => x.cena), ms: o.ms, erro: o.erro })), ms: v?.ms ?? 0, usd: v?.usd ?? 0,
})
/** A régua combinada antes da medida: quantos filmes com defeito ele tem de pegar, no mínimo, e quantos bons pode acusar, no máximo. */
export const REGUA_DAS_FOTOS_2712 = { pega: 10, alarme: 2 } as const
export function resumoDasFotos2712(linhas: readonly LinhaDasFotos2712[]) {
  const de = (grupo: Grupo2712) => {
    const l = linhas.filter((x) => x.grupo === grupo), lidos = l.filter((x) => x.estado === 'lido'), sozinho = (leitor: string): number => lidos.filter((x) => x.olhares.some((o) => o.leitor === leitor && o.vale.length)).length
    return { filmes: l.length, lidos: lidos.length, parciais: l.filter((x) => x.estado === 'parcial').length, sem_resposta: l.filter((x) => x.estado !== 'lido' && x.estado !== 'parcial').length, reprovados: lidos.filter((x) => x.reprovadas.length).length, desempates: lidos.filter((x) => x.como === 'desempate').length, cada_leitor: Object.fromEntries([...new Set(lidos.flatMap((x) => x.olhares.map((o) => o.leitor)))].map((x) => [x, sozinho(x)])) }
  }
  const defeito = de('defeito'), bom = de('bom'), ms = linhas.filter((x) => x.estado === 'lido').map((x) => x.ms).sort((a, b) => a - b)
  // a régua só decide com todos os filmes dos dois grupos lidos por inteiro: leitor calado não é aprovação
  const faltaram = linhas.length - defeito.lidos - bom.lidos, decide = faltaram === 0 && defeito.filmes > 0 && bom.filmes > 0
  return { defeito, bom, faltaram, regua: !decide ? 'inconclusivo' : defeito.reprovados >= REGUA_DAS_FOTOS_2712.pega && bom.reprovados <= REGUA_DAS_FOTOS_2712.alarme ? 'passou' : 'nao_passou', ms_meio: ms[ms.length >> 1] ?? 0, ms_maior: ms.at(-1) ?? 0, usd: Math.round(linhas.reduce((s, x) => s + x.usd, 0) * 1e6) / 1e6 }
}
/** A verba de uma rodada de fotos: o teto pedido, ou o máximo de todos os filmes, o que for menor. */
export const reservaDasFotos2712 = (filmes: number, f: FotosDaSonda2712): number => Math.min(f.tetoUsd, filmes * custoMaximoDasFotos2712(6, { sistema: f.sistema ?? undefined, detalhe: f.detalhe }))

// ═══ A vez e a verba, no banco: cada pedido pode cair num servidor diferente, e dois ao mesmo tempo não podem gastar o mesmo saldo ═══
export const EVENTO_DA_SONDA_2712 = 'sonda_conferente'
const VAGA_MS = 310_000, DIA_MS = 86_400_000 // mais que o prazo da rota (300 s)
type Consulta = any // eslint-disable-line @typescript-eslint/no-explicit-any
export type BancoDaSonda2712 = { from: (t: string) => Consulta }
export type Rodada2712 = { ok: true; id: string; limite: number } | { ok: false; erro: 'ocupada' | 'teto' | 'sem_banco'; gasto?: number }
const n = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : TETO_USD_CONFERENTE_2712) // conta que não se lê vale o teto
/** Grava o começo com a verba reservada, espera as gravações vizinhas aparecerem e lê o dia, só os registros do próprio dono (o navegador não grava este nome: app/api/events). Outra rodada começou antes e não acabou = ocupada. Rodada que morreu no meio solta a vaga em 310 s, mas a verba dela conta. */
export async function abrirRodada2712(db: BancoDaSonda2712, o: { userId: string; id: string; leitor: Leitor2712; filmes: number; reservaUsd?: number; esperaMs?: number; agora?: () => number }): Promise<Rodada2712> {
  const agora = (o.agora ?? Date.now)(), reserva = o.reservaUsd ?? o.filmes * custoMaximo2712(o.leitor, 6), grava = (fase: 'comeco' | 'fim', usd: number) => db.from('events').insert({ name: EVENTO_DA_SONDA_2712, user_id: o.userId, path: '/api/admin/sonda-conferente', session_id: o.id, metadata: { fase, rodada: o.id, usd } })
  if ((await grava('comeco', reserva)).error) return { ok: false, erro: 'sem_banco' }
  await new Promise((ok) => setTimeout(ok, o.esperaMs ?? 400))
  const { data, error } = await db.from('events').select('created_at, metadata').eq('name', EVENTO_DA_SONDA_2712).eq('user_id', o.userId).gte('created_at', new Date(agora - DIA_MS).toISOString()).order('created_at', { ascending: true }).limit(1_000)
  const linhas = (Array.isArray(data) ? data : []) as Array<{ created_at: string; metadata: { fase?: unknown; rodada?: unknown; usd?: unknown } | null }>, de = (fase: string) => linhas.filter((x) => x.metadata?.fase === fase), eu = de('comeco').find((x) => x.metadata?.rodada === o.id)
  if (error || !eu) return { ok: false, erro: 'sem_banco' }
  const fim = new Map(de('fim').map((x) => [x.metadata?.rodada, x])), outras = de('comeco').filter((x) => x.metadata?.rodada !== o.id)
  const antes = (x: { created_at: string; metadata: { rodada?: unknown } | null }): boolean => x.created_at < eu.created_at || (x.created_at === eu.created_at && String(x.metadata?.rodada) < o.id)
  const ocupada = outras.some((x) => !fim.has(x.metadata?.rodada) && antes(x) && Date.parse(eu.created_at) - Date.parse(x.created_at) < VAGA_MS), gasto = outras.reduce((s, x) => s + n((fim.get(x.metadata?.rodada) ?? x).metadata?.usd), 0), sobra = TETO_USD_CONFERENTE_2712 - gasto
  if (!ocupada && sobra >= custoMaximo2712(o.leitor, 4)) return { ok: true, id: o.id, limite: Math.min(reserva, sobra) }
  await grava('fim', 0)
  return { ok: false, erro: ocupada ? 'ocupada' : 'teto', gasto: Math.round(gasto * 1e6) / 1e6 }
}
export const fecharRodada2712 = async (db: BancoDaSonda2712, o: { userId: string; id: string; usd: number }): Promise<boolean> => !(await db.from('events').insert({ name: EVENTO_DA_SONDA_2712, user_id: o.userId, path: '/api/admin/sonda-conferente', session_id: o.id, metadata: { fase: 'fim', rodada: o.id, usd: Math.round(o.usd * 1e6) / 1e6 } })).error
