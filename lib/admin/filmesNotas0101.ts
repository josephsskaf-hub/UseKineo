import type { SupabaseClient } from '@supabase/supabase-js'
import { isInternalEmail } from '@/lib/internalAccounts'
import { accountSuspended } from '@/lib/safety/accountSuspension'
import { mentionsMinor } from '@/lib/safety/moderationPolicy'
import { narrationLanguage } from '@/lib/narrationCatalog'
import { lerLingua2612 } from '@/lib/linguaDoTexto2612'
import { detectShortTextLanguage } from '@/lib/shortTextLanguage'
import { idadeDeOutraEscrita2512, aniversarioDeMenor2512, escritaEstranha2512, idadePresaAPessoa2512, menorSemNumero2512 } from '@/lib/cinematic/idadePresa2512'
import { ideiaDoRoteiroEscrito, IDEIA_DO_ROTEIRO_JANELA_MS, PEDIDO_INTEIRO_MAX_CHARS_2512, type ScriptWrittenEvento } from '@/lib/cinematic/ideiaDoEscritor1311'
import { jovem3112 } from '@/lib/cinematic/jovem3112'
import { decidirRomanceAdulto } from '@/lib/cinematic/romanceGuard'
import { readAll } from '@/lib/supabase/readAll'
import { filmNoteScore } from './filmNotes'
import { isUserBannedUntil, readFilmAccountOrdinals, readFilmBatches } from './filmNotesRead'
import type { Candidato, Tipo } from './notas0101'

export const route = '/api/admin/notas'
const eventos = { route, table: 'events' }
type Video = {
  id: string; user_id: string; render_id: string; video_url: string; created_at: string
  topic: string | null; script: string | null; title: string | null; duration: number | null; published_via: string | null
}
type Montagem = { user_id: string; session_id: string; render: string; narrado: string | null; idioma: string | null }
type Estilo = { visual?: string; estilo?: string; voz?: string; modo?: string; narrado?: boolean; fala?: unknown; conversaLonga?: unknown; narracao?: unknown }

export function tipoDoPedido(r: Estilo): Tipo | null {
  const look = r.visual || r.estilo
  const visual = look === 'animated3d' ? 'cartoon 3D' : look === 'anime' ? 'anime' :
    look === 'illustration' ? 'desenho' : look === 'photoreal' || look === 'noir' ? 'filme realista' : null
  if (!visual) return null
  if (r.voz === 'characters') return `${visual} · conversa`
  if (r.voz === 'narrator') return `${visual} · narrado`
  if (r.voz) return visual
  if (r.modo === 'falado' || r.fala || r.conversaLonga) return `${visual} · conversa`
  if (r.modo === 'narrado' || r.narrado === true || r.narracao) return `${visual} · narrado`
  return visual
}

type Origem = Estilo & { idioma: string | null; idiomaPedido: string | null; roteiro: string | null; created_at: string; user_id: string; session_id: string; debito: string; infantil: unknown; romance: unknown
  ideia: string | null; prompt: string | null; cenas: unknown; elenco: unknown; pedido: string | null }
type Nota = { link: string; nota: unknown; defeitos: unknown }
type Conta = { id: string; name: string | null; email: string }

const ctxVideos = { route, table: 'videos' }
const prontos = (db: SupabaseClient, campos: string) => db.from('videos').select(campos)
  .eq('status', 'completed').like('quality_mode', 'cinematic%').not('video_url', 'is', null)

// Fixar as posições de reserva sem ler pedidos ou arquivos antigos até que faltem filmes.
export async function indice(db: SupabaseClient, desde: number, ate: number) {
  return (await readAll<Pick<Video, 'id' | 'created_at'>>(() => prontos(db, 'id,created_at')
    .gte('created_at', new Date(desde).toISOString()).lte('created_at', new Date(ate).toISOString())
    .order('created_at', { ascending: false }) as never, ctxVideos)).data!
}

export async function videos(db: SupabaseClient, ids: string[]) {
  const campos = 'id,user_id,render_id,video_url,created_at,topic,script,title,duration,published_via'
  return readFilmBatches(ids, async lote =>
    (await readAll<Video>(() => prontos(db, campos).in('id', lote) as never, ctxVideos)).data!)
}

function codigo(valor: string | null) {
  return narrationLanguage(valor?.split(/[-_]/)[0])
}

// O pedido e a descrição das cenas podem estar em outra língua.
function idiomaDaFala(fala: string, gravado: string | null) {
  const lida = lerLingua2612(fala)
  if (lida.ingles) return 'en'
  if (lida.firme && lida.lingua) return lida.lingua
  return gravado ?? detectShortTextLanguage(fala)
}

function restrito(texto: string, idioma: string | null) {
  if (texto.length > 12000) return true
  if (escritaEstranha2512(texto)) {
    // Aceitar somente o alfabeto russo identificado e manter os filtros de conteúdo.
    const normal = texto.normalize('NFKC').replace(/[\p{M}\p{Cf}]/gu, '')
    if (idioma !== 'ru' || escritaEstranha2512(normal.replace(/[а-яё]/giu, '')) ||
      /[а-яё][a-z]|[a-z][а-яё]/iu.test(normal) || idadeDeOutraEscrita2512(normal) ||
      /реб[её]н|дет(?:и|ей|ям|ях|ьми|ск|к)|доч|сын|малыш|младен|новорожд|мальчи|девоч|подрост|вну[кч]|племян|близнец|школьни|ученик|учениц|дитя|несовершеннолет|юнош|романт|влюб|любов|целу|свидани|флирт|интим|секс|эрот/iu.test(normal)) return true
  }
  return jovem3112.test(texto) || mentionsMinor(texto)
    || idadePresaAPessoa2512(texto) || menorSemNumero2512(texto) || aniversarioDeMenor2512(texto)
    || decidirRomanceAdulto(texto).ativo || /[👶🧒👦👧]|\b(?:kids?|infantil|casal|lovers|couple|namorados?|beija|apaixonad[oa]s?)\b/iu.test(texto)
}

function semConta(texto: string, conta: Conta) {
  let limpo = texto.replace(/(?:https?:\/\/|www\.)\S+|\S*@\S+|[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}/gi, '…')
  for (const parte of (conta.name || '').trim().split(/\s+/).filter(Boolean)) {
    const literal = parte.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    limpo = limpo.replace(new RegExp('(?<!\\p{L})' + literal + '(?!\\p{L})', 'giu'), '…')
  }
  return limpo
}

async function contas(db: SupabaseClient, ids: string[]) {
  const perfis = await readFilmBatches(ids, async lote =>
    (await readAll<Conta>(() => db.from('profiles').select('id,name,email').in('id', lote) as never, { route, table: 'profiles' })).data!)
  const validas = new Map<string, Conta>()
  for (let i = 0; i < perfis.length; i += 8) {
    await Promise.all(perfis.slice(i, i + 8).map(async p => {
      const { data, error } = await db.auth.admin.getUserById(p.id)
      const u = data?.user
      if (error && error.status !== 404) throw error
      if (error || !u || u.id !== p.id || !p.email?.trim() || accountSuspended(u) || isUserBannedUntil(u.banned_until)) return
      if (u.banned_until != null && typeof u.banned_until !== 'string') return
      validas.set(p.id, p)
    }))
  }
  return validas
}

async function origens(db: SupabaseClient, filmes: Video[]) {
  const montagens = await readFilmBatches(filmes.map(f => f.render_id), async lote =>
    (await readAll<Montagem>(() => db.from('events').select('id,user_id,session_id,render:metadata->>render_id,narrado:metadata->>narration,idioma:metadata->>language')
      .eq('name', 'compose_submission_claim').eq('metadata->>status', 'done').in('metadata->>render_id', lote) as never, eventos)).data!)
  const campos = 'id,created_at,user_id,session_id,debito:metadata->>resolution_reference,infantil:metadata->response->kids_cartoon,romance:metadata->response->romance_adulto,ideia:metadata->response->>original_idea,prompt:metadata->response->>prompt,cenas:metadata->response->scenes,elenco:metadata->response->quality_snapshot->characters,pedido:metadata->studio_order->>prompt'
    + ',idioma:metadata->response->>language,idiomaPedido:metadata->studio_order->>language,roteiro:metadata->response->>voiceover_script'
    + ',visual:metadata->studio_order->>look,voz:metadata->studio_order->>voice,estilo:metadata->response->quality_snapshot->style->>look'
    + ',modo:metadata->response->kling4_trial->fala_2511->>modo,narrado:metadata->response->narrado_3112'
    + ',fala:metadata->response->fala_exigida_2412,conversaLonga:metadata->response->fala_longa_2412,narracao:metadata->response->narration_voice'
  const registros = await readFilmBatches(montagens.map(m => m.session_id).filter(Boolean), async lote =>
    (await readAll<Origem>(() => db.from('events').select(campos).eq('name', 'cinematic_submission_claim')
      .eq('metadata->>status', 'settled').in('session_id', lote) as never, eventos)).data!)
  // Só atribuir uma ideia ao roteiro quando o começo gravado e a conta coincidirem.
  if (registros.length) {
    const desde = Math.min(...registros.map(r => Date.parse(r.created_at))) - IDEIA_DO_ROTEIRO_JANELA_MS
    const escritos = await readFilmBatches(registros.map(r => r.user_id), async lote =>
      (await readAll<ScriptWrittenEvento & { user_id: string }>(() => db.from('events')
        .select('id,user_id,created_at,metadata').eq('name', 'script_written').in('user_id', lote)
        .gte('created_at', new Date(desde).toISOString()) as never, eventos)).data!)
    for (const r of registros) {
      r.ideia ||= ideiaDoRoteiroEscrito(r.prompt, escritos.filter(e => e.user_id === r.user_id),
        Date.parse(r.created_at), PEDIDO_INTEIRO_MAX_CHARS_2512)
    }
  }
  const porSessao = new Map(registros.map(r => [r.user_id + '/' + r.session_id, r]))
  return new Map(montagens.map(m => [m.user_id + '/' + m.render, { montagem: m, origem: porSessao.get(m.user_id + '/' + m.session_id) }]))
}

async function impedimentos(db: SupabaseClient, filmes: Video[]) {
  const [denuncias, recibos, recusas] = await Promise.all([
    readFilmBatches(filmes.map(f => f.id), async lote => (await readAll<{ filme: string }>(() =>
      db.from('events').select('id,filme:metadata->>film_id').in('name', ['content_report', 'content_film_quarantined'])
        .in('metadata->>film_id', lote) as never, eventos)).data!),
    readFilmBatches(filmes.map(f => f.id), async lote => (await readAll<{ video_id: string }>(() =>
      db.from('quality_receipts_2712').select('video_id').in('video_id', lote), { route, table: 'quality_receipts_2712', key: 'video_id' })).data!),
    // Uma recusa sem referência ao filme deixa a conta inteira fora da janela.
    readFilmBatches(filmes.map(f => f.user_id), async lote => (await readAll<{ user_id: string; video: string; filme: string; render: string; geracao: string }>(() =>
      db.from('events').select('id,user_id,video:metadata->>video_id,filme:metadata->>film_id,render:metadata->>render_id,geracao:metadata->>generation_id')
        .in('user_id', lote).in('name', ['content_moderation_blocked', 'sexual_content_refused', 'content_not_allowed'])
        .gte('created_at', new Date(Date.now() - 15 * 86400000).toISOString()) as never, eventos)).data!),
  ])
  return new Set([...denuncias.map(d => d.filme), ...recibos.map(r => r.video_id),
    ...recusas.map(r => r.video || r.filme || r.render || r.geracao || r.user_id)])
}

export async function elegiveis(db: SupabaseClient, linhas: Video[], amostra = false, revisar = true): Promise<Candidato[]> {
  const bucket = db.storage.from('renders')
  const filmes = linhas.filter(f => f.user_id && f.render_id && f.published_via !== 'quarantine' &&
    f.video_url === bucket.getPublicUrl(f.user_id + '/' + f.render_id + '.mp4').data.publicUrl)
  if (!filmes.length) return []
  const ids = filmes.map(f => f.user_id)
  const [perfis, origem, fora, ordem] = await Promise.all([contas(db, ids), origens(db, filmes), impedimentos(db, filmes),
    amostra ? readFilmAccountOrdinals(db, ids, route) : new Map<string, number>()])
  const seguros = filmes.flatMap(f => {
    const conta = perfis.get(f.user_id), registro = origem.get(f.user_id + '/' + f.render_id)
    const r = registro?.origem
    if (!conta || !r?.debito || r.infantil || r.romance || [f.id, f.user_id, f.render_id, r.session_id].some(id => fora.has(id))) return []
    const pedido = r.ideia?.trim() || r.pedido?.trim() || f.topic?.trim() || r.prompt?.trim()
    const fala = f.script?.trim() || registro?.montagem.narrado?.trim() || r.roteiro?.trim() || ''
    if (!pedido || !r.prompt || fala.length > 12000) return []
    const idioma = idiomaDaFala(fala, codigo(r.idioma) ?? codigo(registro?.montagem.idioma ?? null) ?? codigo(r.idiomaPedido))
    if ([pedido, f.topic, f.title, fala, r.prompt, ...(Array.isArray(r.cenas) ? r.cenas.map(c => JSON.stringify(c)) : []), JSON.stringify(r.elenco)]
      .some(t => t && restrito(t, idioma))) return []
    const textoFalado = semConta(fala, conta).replace(/(?:\+?\d[\s().-]*){8,}/g, '…')
    return [{ f, conta, pedido, idioma, textoFalado, tipo: tipoDoPedido(r), debito: r.debito }]
  })
  const [estornos, revisoes] = await Promise.all([
    readFilmBatches(seguros.flatMap(s => [s.debito, s.f.render_id]), async lote =>
      (await readAll<{ render_id: string }>(() => db.from('credit_debits').select('render_id')
        .in('render_id', lote).not('refunded_at', 'is', null), { route, table: 'credit_debits' })).data!),
    revisar ? readFilmBatches(seguros.map(s => s.f.video_url), async lote =>
      (await readAll<Nota>(() => db.from('film_review_notes').select('link,nota,defeitos').eq('produto', 'filme').eq('fonte', 'gemini')
        .in('link', lote).order('updated_at', { ascending: true }) as never, { route, table: 'film_review_notes', key: 'link' })).data!) : [],
  ])
  const devolvidos = new Set(estornos.map(e => e.render_id)), notas = new Map(revisoes.map(n => [n.link, n]))
  const saida: Candidato[] = []
  for (let i = 0; i < seguros.length; i += 8) {
    const lote = await Promise.all(seguros.slice(i, i + 8).map(async ({ f, conta, pedido, idioma, textoFalado, tipo, debito }): Promise<Candidato | null> => {
      if (devolvidos.has(debito) || devolvidos.has(f.render_id)) return null
      const existe = await bucket.exists(f.user_id + '/' + f.render_id + '.mp4')
      if (existe.error || !existe.data) return null
      const n = notas.get(f.video_url)
      return { id: f.id, idioma, textoFalado, tipo, url: f.video_url, origem: isInternalEmail(conta.email) ? 'nosso' : 'cliente',
        pedido: semConta(pedido, conta), duracao: Number(f.duration) > 0 ? Math.round(Number(f.duration)) : null,
        primeiro: ordem.get(f.id) === 1, criado: Date.parse(f.created_at), conferente: filmNoteScore(n?.nota),
        defeitos: Array.isArray(n?.defeitos) ? n.defeitos.filter(d => typeof d === 'string').map(d => semConta(d, conta)) : [] }
    }))
    for (const filme of lote) if (filme) saida.push(filme)
  }
  return saida
}
