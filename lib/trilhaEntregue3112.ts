import { createHash } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { lerAquecimento, musicaDaHistoriaLigada, shaDoPrompt } from '@/lib/audioNoClique'
import { composeClaimId, COMPOSE_CLAIM_EVENT } from '@/lib/composeClaim'
import type { Clima3112 } from '@/lib/musicaDaHistoria3112'
import { atualizarPasta3112, catalogo3112, SUPABASE_MUSIC_BASE } from '@/lib/pixabayMusic'
import { depoisDaResposta } from '@/lib/posResposta'

type Trilha = { clima: Clima3112; url: string; inicio: number; lyria: boolean }
type Pasta = ReturnType<SupabaseClient['storage']['from']>
const doCatalogo = (url: string) => url.startsWith(SUPABASE_MUSIC_BASE + '/')
const conhecido = (c: unknown): c is Clima3112 => typeof c === 'string' && Object.prototype.hasOwnProperty.call(catalogo3112, c)
function daFal(url: string) {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && !u.port && !u.username && !u.password &&
      (u.hostname === 'fal.media' || u.hostname.endsWith('.fal.media'))
  } catch { return false }
}

export function medirTrilha3112(url: string) {
  return !musicaDaHistoriaLigada() || !doCatalogo(url)
}

export function reciboDaTrilha3112(source: Record<string, unknown>, escolha: { clima: Clima3112 | null; gerada: string | null }): Trilha | null {
  if (!musicaDaHistoriaLigada() || !conhecido(escolha.clima) || !Array.isArray(source.elements)) return null
  const faixa = source.elements.find(e => e?.type === 'audio' && Number(e.track) === 8)
  const url = faixa?.source
  if (typeof url !== 'string') return null
  const lyria = url === escolha.gerada && daFal(url)
  if (!lyria && !doCatalogo(url)) return null
  return { clima: escolha.clima, url, inicio: Number(faixa.trim_start) || 0, lyria }
}

async function recibo(db: SupabaseClient, user: string, geracao: string, render?: string): Promise<Trilha | null | undefined> {
  const { data, error } = await db.from('events').select('metadata')
    .eq('id', composeClaimId(user, geracao)).eq('user_id', user).eq('name', COMPOSE_CLAIM_EVENT).maybeSingle()
  const md = data?.metadata
  if (error || md?.status !== 'done' || md.generation_id !== geracao || (render && md.render_id !== render)) return null
  if (md.trilha3112 === null) return undefined
  const t = md.trilha3112
  return t && conhecido(t.clima) && typeof t.url === 'string' && Number.isFinite(t.inicio) && t.inicio >= 0 ? t : null
}

const arquivo = (c: Clima3112, url: string) => c + '/' + createHash('sha256').update(url).digest('hex') + '.mp3'
async function viva(url: string) {
  if (!daFal(url)) return false
  const ctrl = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const limite = new Promise<false>(resolve => { timer = setTimeout(() => { ctrl.abort(); resolve(false) }, 1500) })
    const head = fetch(url, { method: 'HEAD', redirect: 'error', signal: ctrl.signal, cache: 'no-store' })
    return await Promise.race([head.then(r => r.ok), limite])
  } catch { return false } finally { clearTimeout(timer) }
}

export async function trilhaDoOriginal3112(db: SupabaseClient, user: string, geracao: string) {
  if (!geracao || !musicaDaHistoriaLigada()) return null
  const t = await recibo(db, user, geracao).catch(() => null)
  if (t === undefined) return { clima: null, url: null, inicio: null }
  if (!t) {
    const m = (await lerAquecimento(db, geracao))?.musica
    if (!m?.escolha || m.prompt_sha !== shaDoPrompt(m.escolha.prompt)) return null
    const url = m.status === 'pronta' && m.url && (doCatalogo(m.url) || await viva(m.url)) ? m.url : null
    return { clima: m.escolha.clima, url, inicio: null }
  }
  if (doCatalogo(t.url)) return t
  if (t.lyria && daFal(t.url)) {
    const caminho = arquivo(t.clima, t.url)
    try {
      const copia = await db.storage.from('music').exists(caminho)
      if (copia.data === true) return { ...t, url: SUPABASE_MUSIC_BASE + '/' + caminho }
    } catch { /* segue com a origem */ }
    if (await viva(t.url)) return t
  }
  return { clima: t.clima, url: null, inicio: null }
}

export function restaurarInicio3112(source: Record<string, unknown>, url: string, inicio: number) {
  if (!(inicio > 0) || !Array.isArray(source.elements)) return source
  return { ...source, elements: source.elements.map(e => e?.type === 'audio' && Number(e.track) === 8 && e.source === url
    ? { ...e, trim_start: inicio, loop: false } : e) }
}

async function baixar(url: string) {
  const limite = 12_000_000
  const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(10_000), cache: 'no-store' })
  if (!res.ok || !res.body || Number(res.headers.get('content-length')) > limite) {
    await res.body?.cancel()
    return null
  }
  const leitor = res.body.getReader()
  const partes: Uint8Array[] = []
  let total = 0
  while (true) {
    const { done, value } = await leitor.read()
    if (done) break
    total += value.byteLength
    if (total > limite) { await leitor.cancel(); return null }
    partes.push(value)
  }
  const bytes = Buffer.concat(partes)
  return bytes.length >= 4 && (bytes.toString('ascii', 0, 3) === 'ID3' || (bytes[0] === 255 && (bytes[1] & 224) === 224)) ? bytes : null
}

async function copiar(pasta: Pasta, t: Trilha) {
  const nome = arquivo(t.clima, t.url)
  const trava = t.clima + '/.reserva'
  // Reserva exclusiva no próprio bucket.
  const reserva = await pasta.upload(trava, Buffer.from('1'), { upsert: false, contentType: 'application/octet-stream' })
  if (reserva.error || !reserva.data) return
  try {
    const { data, error } = await pasta.list(t.clima, { search: '.mp3' })
    if (error || !data || data.length >= 12 || data.some(f => t.clima + '/' + f.name === nome)) return
    const bytes = await baixar(t.url)
    if (!bytes) return
    const gravado = await pasta.upload(nome, bytes, { upsert: false, contentType: 'audio/mpeg' })
    if (!gravado.error) atualizarPasta3112(t.clima)
  } finally { await pasta.remove([trava]) }
}

export function catalogarNaEntrega3112(db: SupabaseClient, user: string, geracao: string, render: string,
  resultado: { ok: boolean; duplicate?: boolean; id?: string | null }) {
  if (!musicaDaHistoriaLigada() || !resultado.ok || resultado.duplicate || !resultado.id) return
  depoisDaResposta('catalogo-musica', async () => {
    try {
      const t = await recibo(db, user, geracao, render)
      if (t?.lyria === true && daFal(t.url)) await copiar(db.storage.from('music'), t)
    } catch { /* opcional */ }
  })
}
