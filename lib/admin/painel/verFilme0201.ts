import type { SupabaseClient } from '@supabase/supabase-js'
import { ideiaDoRoteiroEscrito, IDEIA_DO_ROTEIRO_JANELA_MS } from '@/lib/cinematic/ideiaDoEscritor1311'
import { resolverIdeia } from '@/lib/regua95/contexto'
import { narrationLanguage } from '@/lib/narrationCatalog'
import { tipoDoPedido } from '../filmesNotas0101'
import { filmNoteScore } from '../filmNotes'

export type DetalhesFilme = {
  url: string; pedido: string | null; sugestao: boolean; fala: string | null
  estilo: string | null; idioma: string | null; duracao: number | null
  nota: number | null; defeitos: string[]; resumo: string | null
}

const texto = (s: unknown) => typeof s === 'string' && s.trim() ? s : null
const iso = (ms: number) => new Date(ms).toISOString()
const idiomas = new Intl.DisplayNames(['pt-BR'], { type: 'language' })

// Nunca usar o título ou o tema como pedido: ambos podem vir da narração.
async function origem(db: SupabaseClient, dono: string, render: string, criado: string) {
  const data = Date.parse(criado), margem = 2 * 86400_000
  const montagens = await db.from('events')
    .select('name,session_id,geracao:metadata->>generation_id,narrado:metadata->>narration,idioma:metadata->>language')
    .eq('user_id', dono).in('name', ['compose_submission_claim', 'compose_stage_timing']).eq('metadata->>render_id', render)
    .gte('created_at', iso(data - margem)).lte('created_at', iso(data + margem)).limit(21)
  if (montagens.error) throw montagens.error
  const linhas = montagens.data ?? []
  const montagem = linhas.find(m => m.name === 'compose_submission_claim')
  const geracoes = new Set(linhas.map(m => m.geracao || (m.name === 'compose_submission_claim' && m.session_id)).filter(Boolean))
  if (linhas.length > 20 || geracoes.size !== 1) return null
  const [geracao] = geracoes
  const envios = await db.from('events').select(`created_at,
    ideia:metadata->response->>original_idea,roteiro:metadata->response->>prompt,literal:metadata->response->verbatim,
    pedido:metadata->studio_order->>prompt,
    visual:metadata->studio_order->>look,voz:metadata->studio_order->>voice,estilo:metadata->response->quality_snapshot->style->>look,
    modo:metadata->response->kling4_trial->fala_2511->>modo,narrado:metadata->response->narrado_3112,
    fala:metadata->response->fala_exigida_2412,conversaLonga:metadata->response->fala_longa_2412,
    narracao:metadata->response->>narration_voice,idioma:metadata->response->>language,lingua:metadata->studio_order->>language,
    vozTexto:metadata->response->>voiceover_script,cenas:metadata->response->scene_narrations`)
    .eq('user_id', dono).eq('name', 'cinematic_submission_claim').eq('session_id', geracao).limit(2)
  if (envios.error) throw envios.error
  const r = envios.data?.length === 1 ? envios.data[0] : null
  if (!r) return { fala: texto(montagem?.narrado), idioma: montagem?.idioma }
  const quando = Date.parse(r.created_at)
  const escritos = await db.from('events').select('created_at,original_idea:metadata->>original_idea,script_head:metadata->>script_head')
    .eq('user_id', dono).eq('name', 'script_written')
    .gte('created_at', iso(quando - IDEIA_DO_ROTEIRO_JANELA_MS)).lte('created_at', iso(quando + 60_000))
    .order('created_at', { ascending: false }).limit(50)
  if (escritos.error) throw escritos.error
  const roteiro = texto(r.roteiro) ?? ''
  const registros = escritos.data ?? []
  const inteira = ideiaDoRoteiroEscrito(roteiro, registros.map(e => ({ created_at: e.created_at, metadata: e })), quando, Infinity)
  const verbatim = typeof r.literal === 'boolean' ? r.literal : null
  const resolvida = resolverIdeia({ birthPrompt: roteiro, verbatim, birthAt: r.created_at, scriptWritten: registros })
  // A coincidência apenas por horário não identifica o roteiro de uma conta com vários filmes.
  const fala = r.fala && typeof r.fala === 'object' && !Array.isArray(r.fala) ? r.fala : null
  const original = [texto(r.ideia), fala?.modo === 'ai' ? texto(fala.ideia) : null, texto(r.pedido)]
    .find(s => s && (verbatim === false || s.trim() !== roteiro.trim()))
  const casada = verbatim === false ? null : inteira || (resolvida.source === 'script_written' ? resolvida.idea : null)
  const pedido = casada || original || (resolvida.source === 'pedido_direto' ? texto(roteiro) : null)
  let sugestao = false
  if (!pedido) {
    // A origem do clique não tem o id do filme. Descartar a pista se houve outro pedido na janela.
    const clique = await db.from('events').select('name,origem:metadata->>origin')
      .eq('user_id', dono).in('name', ['create_film_text_origin', 'cinematic_submission_claim'])
      .gte('created_at', iso(quando - 90_000)).lte('created_at', r.created_at).limit(3)
    if (clique.error) throw clique.error
    const origem = clique.data?.find(e => e.name === 'create_film_text_origin')
    sugestao = clique.data?.length === 2 && !!origem && ['chip', 'exemplo'].includes(origem.origem)
  }
  const cenas = Array.isArray(r.cenas) ? r.cenas.filter((v: unknown) => texto(v)).join('\n') : null
  return {
    pedido, sugestao, estilo: tipoDoPedido({ ...r, visual: r.visual || texto(fala?.look) || undefined, narrado: r.narrado === true }),
    idioma: r.idioma || montagem?.idioma || r.lingua,
    fala: texto(montagem?.narrado) || texto(r.vozTexto) || texto(cenas),
  }
}

export async function verFilme(db: SupabaseClient, id: string): Promise<DetalhesFilme | 'retido' | null> {
  const { data: f, error } = await db.from('videos')
    .select('user_id,render_id,created_at,status,published_via,video_url,final_video_url,duration,script').eq('id', id).maybeSingle()
  if (error) throw error
  if (f?.published_via === 'quarantine') return 'retido'
  if (!f?.user_id || f.status !== 'completed' || ['blocked', 'deleted'].includes(f.published_via)) return null
  const url = f.final_video_url || f.video_url
  if (!url || !/^https:\/\//i.test(url)) return null
  const [registro, notas] = await Promise.all([
    f.render_id ? origem(db, f.user_id, f.render_id, f.created_at) : null,
    db.from('film_review_notes').select('link,nota,defeitos,resumo').eq('produto', 'filme').eq('fonte', 'gemini')
      .in('link', [...new Set([url, f.video_url].filter(Boolean))]),
  ])
  if (notas.error) throw notas.error
  const n = notas.data?.find(x => x.link === url) ?? notas.data?.[0]
  const idioma = narrationLanguage(texto(registro?.idioma)?.split(/[-_]/)[0])
  return {
    url, pedido: registro?.pedido ?? null, sugestao: registro?.sugestao ?? false,
    fala: texto(f.script) || registro?.fala || null, estilo: registro?.estilo ?? null,
    idioma: idioma ? idiomas.of(idioma) ?? null : null, duracao: f.duration,
    nota: filmNoteScore(n?.nota), resumo: texto(n?.resumo)?.replace(/^\[auto [^\]]+\]\s*/, '') || null,
    defeitos: Array.isArray(n?.defeitos) ? n.defeitos.filter((d: unknown) => texto(d)) : [],
  }
}
