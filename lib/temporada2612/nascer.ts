// TEMPORADA-2612 — a escrita no servidor. O pedido abre e devolve um número; a história nasce aqui, por até dois minutos, e cada pedaço pronto vai para o rascunho, de onde
// a tela lê. Fechou a aba e voltou, continua lá. Nada aparece antes de passar pelos crivos. Não filma, não cobra.
import type { SupabaseClient } from '@supabase/supabase-js'
import type { FilmePiloto } from './doFilme'
import { escreverTemporada, type Escrita, type Modelo, type Quem } from './escritor'
import { textoDoNascendo, type Nascendo } from './nascendo'
import { temFamoso, type Escolhas, type Temporada } from './regras'

export const RASCUNHOS = 'season_drafts'
/** Passou disto sem terminar: o servidor caiu no meio, e a pessoa pode pedir de novo. */
export const PERDIDO_MS = 170_000, VALE_MS = 30 * 24 * 3600_000
/** Cada pedido são duas ou três leituras do modelo: teto por pessoa. */
export const TETO = { pedidos: 8, janela_ms: 15 * 60_000 }
export type Rascunho = { id: string; user_id: string; status: 'writing' | 'ready' | 'failed'; stage: string | null; idea: string; choices: unknown; season: unknown; notes: unknown; report: unknown; reason: string | null; created_at: string }
export const RASCUNHO_COLUNAS = 'id, user_id, status, stage, idea, choices, season, notes, report, reason, created_at'

export type Abertura = { ok: true; id: string } | { ok: false; motivo: 'too_many' | 'storage' }
/** Abre o rascunho. Pedido novo no lugar de um que ainda se escreve: o antigo para, e nada dele chega à tela. */
export async function abrirRascunho(db: SupabaseClient, conta: string, ideia: string, escolhas: Escolhas, agora = Date.now()): Promise<Abertura> {
  const recentes = await db.from(RASCUNHOS).select('id').eq('user_id', conta).gte('created_at', new Date(agora - TETO.janela_ms).toISOString()).limit(TETO.pedidos)
  if (recentes.error) return { ok: false, motivo: 'storage' }
  if ((recentes.data ?? []).length >= TETO.pedidos) return { ok: false, motivo: 'too_many' }
  const parou = await db.from(RASCUNHOS).update({ status: 'failed', reason: 'replaced', updated_at: new Date(agora).toISOString() }).eq('user_id', conta).eq('status', 'writing')
  if (parou.error) return { ok: false, motivo: 'storage' }
  const novo = await db.from(RASCUNHOS).insert({ user_id: conta, status: 'writing', stage: 'escreve', idea: ideia, choices: escolhas }).select('id').maybeSingle()
  const id = (novo.data as { id?: string } | null)?.id
  return novo.error || !id ? { ok: false, motivo: 'storage' } : { ok: true, id }
}

/** O que a tela lê: o rascunho pedido, ou o último da conta. */
export async function lerRascunho(db: SupabaseClient, conta: string, id: string | null, agora = Date.now()): Promise<Rascunho | null | 'erro'> {
  let q = db.from(RASCUNHOS).select(RASCUNHO_COLUNAS).eq('user_id', conta)
  q = id ? q.eq('id', id) : q.gte('created_at', new Date(agora - VALE_MS).toISOString()).order('created_at', { ascending: false })
  const { data, error } = await q.limit(1).maybeSingle()
  if (error) return 'erro'
  const r = data as Rascunho | null
  return r && r.status === 'writing' && agora - Date.parse(r.created_at) > PERDIDO_MS ? { ...r, status: 'failed', reason: 'lost' } : r
}

export type Dono = { id: string; conta: string; ideia: string; escolhas: Escolhas; filme?: FilmePiloto | null; medir: Quem | null; inicio: number }
export type Porta = {
  db: SupabaseClient; modelo: Modelo
  /** true = pode aparecer. Vale para cada pedaço que nasce e para a história inteira. */
  passa: (texto: string, lingua: string) => Promise<boolean>
  /** Para o modelo na hora: a pessoa trocou de ideia, ou o texto não pode aparecer. */
  parar: () => void
  /** Só depois de o resultado estar guardado: `guardou` false = escreveu e não conseguiu guardar. */
  contar: (r: Escrita, pode: boolean, guardou: boolean) => Promise<unknown>
  agora?: () => number
  dorme?: (ms: number) => Promise<unknown>
}
/** A história inteira, em partes: o crivo lê até 8 mil letras de cada vez, e uma temporada de doze episódios passa disso. */
export function partesDaTemporada(t: Temporada, teto = 5_000): string[] {
  const linhas = [t.nome, t.resumo, t.segredo, ...t.elenco.map(p => [p.nome, p.papel, p.aparencia, p.roupa].join('. ')), ...[...t.lugares, ...t.objetos].map(c => c.nome + '. ' + c.descricao), ...t.episodios.map(x => [x.titulo, x.linha, x.acontece, x.fim, x.pergunta, x.lugar].join('. '))].filter(x => x.trim())
  const partes: string[] = []
  for (const l of linhas) { const u = partes.length - 1; if (u >= 0 && partes[u].length + l.length < teto) partes[u] += '\n' + l; else partes.push(l) }
  return partes
}
/** O resultado não pode se perder por uma falha de um segundo do banco: a escrita já foi feita. */
const DE_NOVO_MS = [500, 1_500, 4_000, 9_000]

export async function escreverNoServidor(d: Dono, p: Porta): Promise<void> {
  const agora = p.agora ?? Date.now, vistos = new Set<string>()
  let ultimo: { n: Nascendo; etapa: string } | null = null, andando: Promise<void> | null = null, parou: null | 'not_allowed' | 'replaced' = null
  /** Só escreve enquanto o rascunho ainda é este e ainda se escreve. false = a pessoa pediu outro no lugar. */
  const grava = async (m: Record<string, unknown>): Promise<boolean> => {
    const q = await p.db.from(RASCUNHOS).update({ ...m, updated_at: new Date(agora()).toISOString() }).eq('id', d.id).eq('status', 'writing').select('id')
    if (q.error) { console.error('[temporada] draft:', q.error.message); return true } // o banco falhou uma vez: a escrita continua, e a próxima gravação leva tudo
    return (q.data ?? []).length > 0
  }
  const dorme = p.dorme ?? ((ms: number) => new Promise(ok => setTimeout(ok, ms)))
  /** A última gravação, com nova tentativa. Só vale com a linha confirmada. */
  const gravaFim = async (m: Record<string, unknown>): Promise<'ok' | 'trocada' | 'falhou'> => {
    for (let i = 0; ; i++) {
      const q = await p.db.from(RASCUNHOS).update({ ...m, updated_at: new Date(agora()).toISOString() }).eq('id', d.id).eq('status', 'writing').select('id')
      if (!q.error && (q.data ?? []).length > 0) return 'ok'
      if (!q.error) {
        // Ninguém em 'writing': a pessoa pediu outra, ou a tentativa anterior gravou e só a resposta se perdeu.
        const l = await p.db.from(RASCUNHOS).select('status, reason').eq('id', d.id).maybeSingle(), x = l.data as { status?: string; reason?: string } | null
        if (!l.error) return x?.status === m.status && x?.reason !== 'replaced' ? 'ok' : 'trocada'
      } else console.error('[temporada] draft end:', q.error.message)
      if (i >= DE_NOVO_MS.length) return 'falhou'
      await dorme(DE_NOVO_MS[i])
    }
  }
  const publica = async () => {
    while (ultimo && !parou) {
      const { n, etapa } = ultimo; ultimo = null
      const novos = textoDoNascendo(n).filter(x => !vistos.has(x))
      // Um famoso no meio do caminho o conserto ainda troca: espera por ele, em vez de mostrar.
      if (temFamoso(novos.join('\n'))) continue
      if (novos.length && !await p.passa(novos.join('\n'), d.escolhas.lingua)) { parou = 'not_allowed'; p.parar(); return }
      for (const x of novos) vistos.add(x)
      if (!await grava({ season: n, stage: etapa })) { parou = 'replaced'; p.parar(); return }
    }
  }
  const aoNascer = (n: Nascendo, etapa: 'escreve' | 'confere') => { ultimo = { n, etapa }; andando ??= publica().catch(e => { console.error('[temporada] publish:', e instanceof Error ? e.message : String(e)) }).finally(() => { andando = null; if (ultimo && !parou) aoNascer(ultimo.n, ultimo.etapa as 'escreve' | 'confere') }) }
  let r: Escrita | null = null
  try { r = await escreverTemporada({ ideia: d.ideia, escolhas: d.escolhas, filme: d.filme, modelo: p.modelo, medir: d.medir, inicio: d.inicio, agora, aoNascer }) } catch (e) { console.error('[temporada] writer:', e instanceof Error ? e.message : String(e)) }
  // O que ainda ia para a tela termina antes do fim: a última gravação é sempre a do resultado.
  ultimo = null; await andando
  const barrou = parou as null | 'not_allowed' | 'replaced'
  if (barrou === 'replaced') return
  let pode = r?.ok === true && !barrou
  if (r?.ok) for (const parte of partesDaTemporada(r.temporada)) { if (!pode) break; pode = await p.passa(parte, d.escolhas.lingua).catch(() => false) }
  const fim = r?.ok && pode ? await gravaFim({ status: 'ready', stage: null, season: r.temporada, report: r.relato, notes: r.avisos.flatMap(x => x.episodio === undefined ? [] : [{ episodio: x.episodio, codigo: x.codigo, detalhe: x.codigo === 'nome_solto' ? x.detalhe : undefined }]) })
    : await gravaFim({ status: 'failed', stage: null, season: null, report: r?.relato ?? null, reason: barrou ?? (r?.ok ? 'not_allowed' : 'writer') })
  if (r && fim !== 'trocada') await p.contar(r, pode, fim === 'ok').catch(() => false)
}
