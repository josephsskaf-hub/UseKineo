import { toFile } from 'openai'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail } from '../../_shared/db'
import { tempoAudio } from '@/lib/admin/audioNotas0101'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 65

const MAX = 4 * 1024 * 1024
const formatos = new Map([['audio/webm', 'webm'], ['audio/mp4', 'm4a'], ['audio/aac', 'aac'], ['audio/ogg', 'ogg']])
const resultado = (status: number, texto = '') => Response.json({ texto }, { status, headers: { 'Cache-Control': 'private, no-store' } })

export async function POST(req: Request) {
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    if (error || !user) return resultado(401)
    if (!isAdminEmail(user.email)) return resultado(403)
    const origin = req.headers.get('origin')
    if (origin && origin !== new URL(req.url).origin) return resultado(403)
    const type = req.headers.get('content-type') || ''
    if (!type.startsWith('multipart/form-data;') || !req.body) return resultado(415)
    const limite = MAX + 8192
    if (Number(req.headers.get('content-length')) > limite) return resultado(413)
    const leitor = req.body.getReader()
    const partes: Uint8Array[] = []
    let tamanho = 0
    for (;;) {
      const { done, value } = await leitor.read()
      if (done) break
      tamanho += value.length
      if (tamanho > limite) { await leitor.cancel(); return resultado(413) }
      partes.push(value)
    }
    const form = await new Response(Buffer.concat(partes), { headers: { 'Content-Type': type } }).formData().catch(() => null)
    const audio = form?.get('audio')
    if (!audio || typeof audio === 'string' || !audio.size) return resultado(400)
    if (audio.size > MAX || Number(form?.get('segundos')) > 60) return resultado(413)
    const mime = audio.type.split(';')[0].trim().toLowerCase()
    const ext = formatos.get(mime)
    if (!ext) return resultado(415)
    const bytes = Buffer.from(await audio.arrayBuffer())
    let tempo: number
    try { tempo = tempoAudio(bytes, mime) } catch { return resultado(415) }
    if (!Number.isFinite(tempo) || tempo < 0) return resultado(415)
    if (tempo > 60) return resultado(413)

    const { openai, OPENAI_WHISPER_TIMEOUT_MS } = await import('@/lib/openai')
    const resposta = await openai.audio.transcriptions.create({
      file: await toFile(bytes, 'voz.' + ext, { type: mime }),
      model: 'whisper-1', language: 'pt', response_format: 'verbose_json', timestamp_granularities: ['word', 'segment'],
    }, { signal: req.signal, timeout: OPENAI_WHISPER_TIMEOUT_MS, maxRetries: 0 })
    if (Number(resposta.duration) > 60) return resultado(413)
    const texto = resposta.text?.trim()
    if (!(Number(resposta.duration) > 0) || !texto || !/\p{L}/u.test(texto) ||
      !resposta.words?.some(w => /\p{L}/u.test(w.word)) || !resposta.segments?.length ||
      resposta.segments.some(s => !Number.isFinite(s.avg_logprob) || s.avg_logprob < -1)) return resultado(200)
    return resultado(200, texto)
  } catch {
    return resultado(503)
  }
}
