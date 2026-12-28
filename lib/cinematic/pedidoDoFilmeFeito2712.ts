// O pedido e o texto do motor de um filme já feito, lidos do banco. Quem usa: a sonda do dono (app/api/admin/sonda-conferente) e o ensaio que só faz as fotos, quando o dono pede o filme pelo número (CENA-REESCRITA-2712).
// Só servidor, e só depois de quem chama conferir que é o fundador: aqui há texto de cliente. Nada disto vai para a resposta. O registro do servidor é o de sempre: o mesmo que a rota escreveu quando o filme nasceu.
import { createClient } from '@supabase/supabase-js'
import { parseUserScript } from '@/lib/scriptParser'
import { ideiaDoRoteiroEscrito, IDEIA_DO_ROTEIRO_JANELA_MS, IDEIA_DO_ROTEIRO_MAX_CHARS, PEDIDO_INTEIRO_MAX_CHARS_2512, type ScriptWrittenEvento } from '@/lib/cinematic/ideiaDoEscritor1311'
import { cenasDoEnvio2712, type PedidoDoFilme2712 } from '@/lib/conferenteDoPedido2712'
import { falasDosPlanos2712, type BancoDaSonda2712 } from '@/lib/conferenteSonda2712'

type Reg = Record<string, unknown>
const reg = (v: unknown): Reg | null => (v && typeof v === 'object' && !Array.isArray(v) ? v as Reg : null)
const DIA_MS = 86_400_000, MONTAGENS_MAX = 20

/** O pedido e o texto do motor de um filme já feito, dos registros do DONO do filme. `pedido` null = não há texto gravado, ou os registros não apontam para um pedido só. */
export async function filmeFeito2712(db: BancoDaSonda2712, id: string): Promise<{ filme: boolean; pedido: PedidoDoFilme2712 | null; envio?: { dono: string; geracao: string; resposta: Reg } }> {
  const { data: video } = await db.from('videos').select('id, user_id, render_id, created_at').eq('id', id).maybeSingle()
  const nasceu = Date.parse(String(video?.created_at ?? ''))
  if (typeof video?.render_id !== 'string' || typeof video.user_id !== 'string' || !Number.isFinite(nasceu)) return { filme: false, pedido: null }
  const { data: montagem } = await db.from('events').select('metadata').in('name', ['compose_submission_claim', 'compose_stage_timing']).gte('created_at', new Date(nasceu - 2 * DIA_MS).toISOString()).lte('created_at', new Date(nasceu + 2 * DIA_MS).toISOString())
    .eq('user_id', video.user_id).eq('metadata->>render_id', video.render_id).not('metadata->>generation_id', 'is', null).limit(MONTAGENS_MAX + 1)
  const geracoes = [...new Set((Array.isArray(montagem) ? montagem : []).map((x: { metadata?: unknown }) => reg(x.metadata)?.generation_id))], geracao = geracoes[0]
  if (geracoes.length !== 1 || montagem.length > MONTAGENS_MAX /* lista cortada: a colisão pode estar no que ficou de fora */ || typeof geracao !== 'string') return { filme: true, pedido: null }
  const { data: envio } = await db.from('events').select('user_id, created_at, metadata').eq('name', 'cinematic_submission_claim').eq('user_id', video.user_id).eq('session_id', geracao).limit(2)
  if (!Array.isArray(envio) || envio.length !== 1) return { filme: true, pedido: null }
  const linha = envio[0], r = reg(reg(linha?.metadata)?.response), roteiro = typeof r?.prompt === 'string' ? r.prompt : '', textos = cenasDoEnvio2712(r?.scene_fal_inputs), quando = Date.parse(String(linha?.created_at ?? ''))
  if (!r || !roteiro.trim() || !textos.length || !Number.isFinite(quando)) return { filme: true, pedido: null }
  const { data: escritos } = await db.from('events').select('created_at, metadata').eq('user_id', video.user_id).eq('name', 'script_written').gte('created_at', new Date(quando - IDEIA_DO_ROTEIRO_JANELA_MS).toISOString()).lte('created_at', new Date(quando + 60_000).toISOString()).order('created_at', { ascending: false }).limit(50)
  const ideia = ideiaDoRoteiroEscrito(roteiro, (escritos ?? []) as ScriptWrittenEvento[], quando, PEDIDO_INTEIRO_MAX_CHARS_2512), texto = ideia ?? roteiro, lido = parseUserScript(roteiro), falada = typeof r.voiceover_script === 'string' ? r.voiceover_script : lido.narration
  const falas = falasDosPlanos2712(lido.segments.map((s) => s.voiceover), reg(r.kling4_planos)?.secoes_por_cena, textos.length, falada)
  return { filme: true, pedido: { tipo: ideia ? 'ideia' : 'roteiro', texto, cenas: textos.map((prompt, i) => ({ ...falas[i], prompt })) }, envio: { dono: video.user_id, geracao, resposta: r } }
}

/** O corpo do ensaio com o pedido de um filme já feito: o roteiro, a ideia, o estilo e a língua dele. null = o filme não tem o pedido gravado, ou o banco não respondeu. */
export async function corpoDoFilmeFeito2712(id: string, banco?: BancoDaSonda2712): Promise<Record<string, unknown> | null> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, chave = process.env.SUPABASE_SERVICE_ROLE_KEY
    const db = banco ?? (url && chave ? createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } }) as unknown as BancoDaSonda2712 : null), { pedido = null, envio = undefined } = db ? await filmeFeito2712(db, id) : {}
    if (!pedido || !envio) return null
    const r = envio.resposta, look = reg(reg(r.quality_snapshot)?.style)?.look
    return { prompt: r.prompt, original_idea: pedido.tipo === 'ideia' ? pedido.texto.slice(0, IDEIA_DO_ROTEIRO_MAX_CHARS) : undefined, ...(typeof r.language === 'string' ? { language: r.language } : {}), ...(typeof look === 'string' ? { look, look_source: 'create_film' } : {}), duration: 15, engine: 'seedance', script_mode: 'verbatim', voice_mode: 'narrator' }
  } catch { return null }
}
/** Do ensaio de um filme já feito só saem números e códigos. A resposta de um pedido recusado pode trazer o roteiro de volta (`sanitized_prompt`, a frase do erro): campo que não está nesta lista não passa. */
export function soNumerosDoEnsaio2712(resposta: unknown): Record<string, unknown> {
  const r = reg(resposta) ?? {}, b = reg(r.banco_prova), codigo = (v: unknown): string | null => (typeof v === 'string' && /^[a-z][a-z0-9_]{2,60}$/.test(v) ? v : null), conta = (v: unknown): number | boolean | null => (typeof v === 'number' || typeof v === 'boolean' ? v : null)
  return {
    dry_run: 'stills', reason: codigo(r.reason) ?? codigo(r.code), charged: conta(r.charged), refunded: conta(r.refunded), retryable: conta(r.retryable),
    ...(b ? { banco_prova: { caso: typeof b.caso === 'string' ? b.caso : null, generation_id: typeof b.generation_id === 'string' ? b.generation_id : null, cenas: conta(b.cenas), stills_flux: conta(b.stills_flux), folha: b.folha === null ? null : 'com_folha', nota: conta(b.nota), nota_critico: conta(b.nota_critico), custo_usd: conta(b.custo_usd), ms: conta(b.ms), ...(reg(b.reescrita) ? { reescrita: b.reescrita /* só números e códigos: RelatoDoAcerto2712 */ } : {}), ...(Array.isArray(b.duas_fotos) ? { duas_fotos: b.duas_fotos /* só números e códigos: DUAS-FOTOS-2812 */ } : {}) } } : {}),
  }
}
