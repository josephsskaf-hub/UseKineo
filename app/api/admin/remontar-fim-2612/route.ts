// KINEO-REMONTAR-FIM-2612 — só a conta exata da casa: monta de novo um filme pronto, com as peças do fim ligadas, para conferir na tela. Usa os clipes, a voz e a música que o filme já tem.
// Só filme da PRÓPRIA conta da casa que está pedindo: filme de cliente não é lido nem remontado aqui.
//   POST { video_id }                → ensaio: diz o que mudaria (duração, peças, velocidade, legenda do fim). Nada é enviado
//   POST { video_id, enviar: true }  → manda à montadora e devolve render_id
//   GET  <acompanhar>                → o endereço que o envio devolveu (vai assinado: só quem pediu acompanha); pronto, traz o arquivo
//   fingir_voz_segundos (14,5 a 18), só em filme de um clipe → monta como se a voz durasse isso: mostra o clipe desacelerado; a fala acaba antes, em silêncio
//   musica_no_ponto: true → a trilha do filme entra onde já está inteira (lib/musicaNoPonto2712.ts), para ouvir na montadora; o ensaio diz em que segundo
// Não chama a fal, não grava voz, não transcreve, não mexe em crédito e não escreve no banco: o filme original e a Library ficam como estão. O custo é a montagem.
import { createHmac, timingSafeEqual } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { lookupCachedVoiceover, pollCreatomateRender, submitCreatomateRender } from '@/lib/compose'
import { remontar2612 } from '@/lib/remontarFim2612'
import { entrarNaMusica2712, medirPonto2712 } from '@/lib/musicaNoPonto2712'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 60

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, TETO_POR_INSTANCIA = 12
const estado = { ocupada: false, enviadas: 0 }
const diz = (body: Record<string, unknown>, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
/** O id da conta da casa que está pedindo; null = não é da casa. */
const daCasa = async (): Promise<string | null> => { const { data: { user } } = await createClient().auth.getUser(); return user && contaDaCasaExata(user.email) ? user.id : null }
const prova = (chave: string, conta: string, render: string): string => createHmac('sha256', chave).update(JSON.stringify(['kineo:remontar-fim:v1', conta, render])).digest('hex')

export async function GET(req: NextRequest) {
  const conta = await daCasa(), chave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!conta) return diz({ erro: 'nao_e_da_casa' }, 403)
  const id = req.nextUrl.searchParams.get('render') ?? '', veio = Buffer.from(req.nextUrl.searchParams.get('prova') ?? '')
  if (!UUID.test(id)) return diz({ erro: 'render_invalido' }, 400)
  const certa = Buffer.from(chave ? prova(chave, conta, id) : '')
  if (!certa.length || veio.length !== certa.length || !timingSafeEqual(veio, certa)) return diz({ erro: 'render_de_outro_pedido' }, 404)
  try { const r = await pollCreatomateRender(id); return diz({ status: r.status, url: r.url ?? null, duracao: r.durationSeconds ?? null, erro: r.error ?? null }) } catch { return diz({ erro: 'montadora_indisponivel' }, 503) }
}

export async function POST(req: NextRequest) {
  const conta = await daCasa()
  if (!conta) return diz({ erro: 'nao_e_da_casa' }, 403)
  const corpo = (await req.json().catch(() => null)) as { video_id?: unknown; enviar?: unknown; fingir_voz_segundos?: unknown; musica_no_ponto?: unknown } | null, videoId = typeof corpo?.video_id === 'string' ? corpo.video_id.trim() : ''
  if (!UUID.test(videoId)) return diz({ erro: 'video_invalido' }, 400)
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, chave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !chave) return diz({ erro: 'servidor_sem_configuracao' }, 503)
  if (estado.ocupada) return diz({ erro: 'ocupada' }, 409)
  if (corpo?.enviar === true && estado.enviadas >= TETO_POR_INSTANCIA) return diz({ erro: 'teto' }, 429)
  estado.ocupada = true
  try {
    const db = createAdminClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data: filme } = await db.from('videos').select('render_id').eq('id', videoId).eq('user_id', conta).maybeSingle(), renderId = typeof filme?.render_id === 'string' ? filme.render_id : ''
    if (!renderId) return diz({ erro: 'filme_nao_encontrado' }, 404)
    const evento = async (nome: string, campo: string, valor: string) => (await db.from('events').select('metadata').eq('user_id', conta).eq('name', nome).eq(`metadata->>${campo}`, valor).order('created_at', { ascending: false }).limit(1).maybeSingle()).data?.metadata as Record<string, unknown> | undefined
    const pedido = await evento('compose_submission_claim', 'render_id', renderId), geracao = typeof pedido?.generation_id === 'string' ? pedido.generation_id : ''
    if (!geracao) return diz({ erro: 'sem_registro_da_montagem' }, 409)
    const [fonte, nasceu, clique] = await Promise.all([evento('free_redo_film_source', 'render_id', renderId), evento('cinematic_submission_claim', 'generation_id', geracao), evento('audio_no_clique', 'generation_id', geracao)])
    const vozChave = (clique?.voz as { chave?: unknown } | null | undefined)?.chave, guardada = typeof vozChave === 'string' ? await lookupCachedVoiceover(vozChave) : null
    const r = remontar2612({ fonte: fonte?.source, nascimento: { response: (nasceu?.response as Record<string, unknown> | undefined) ?? null, clipes: nasceu?.authorized_completed_urls }, lingua: pedido?.language,
      narracao: String(pedido?.narration ?? ''), voz: guardada ? { url: guardada.voiceoverUrl, segundos: guardada.audioDuration, palavras: guardada.words } : null, fingirVoz: typeof corpo?.fingir_voz_segundos === 'number' ? corpo.fingir_voz_segundos : null })
    if ('recusa' in r) return diz({ erro: r.recusa }, 409)
    if (corpo?.musica_no_ponto === true) {
      const s = r.source as Record<string, unknown>, trilha = (Array.isArray(s.elements) ? s.elements : []).find((e) => e?.type === 'audio' && Number(e.track) === 8)?.source
      const ponto = typeof trilha === 'string' ? await medirPonto2712(trilha, Number(s.duration) || 0) : null
      Object.assign(r.resumo, { musica: ponto })
      if (ponto) r.source = entrarNaMusica2712(s, String(trilha), ponto) as typeof r.source
    }
    if (corpo?.enviar !== true) return diz({ ensaio: true, video_id: videoId, ...r.resumo })
    // clipe que já saiu do ar no fornecedor: melhor dizer agora do que gastar uma montagem quebrada
    const clipes = (nasceu?.authorized_completed_urls as string[]) ?? [], fora = (await Promise.all(clipes.map(async (u) => { try { return (await fetch(u, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(8000) })).ok } catch { return true } }))).filter((ok) => !ok).length
    if (fora) return diz({ erro: 'clipe_fora_do_ar', quantos: fora }, 409)
    estado.enviadas++
    const novo = await submitCreatomateRender(r.source, undefined, { userId: conta, verifiedHouse: true })
    return diz({ render_id: novo, acompanhar: `/api/admin/remontar-fim-2612?render=${novo}&prova=${prova(chave, conta, novo)}`, video_id: videoId, ...r.resumo }, 202)
  } catch (e) {
    console.error('[remontar-fim-2612]', e instanceof Error ? e.message.slice(0, 200) : String(e))
    return diz({ erro: 'nao_montou' }, 502)
  } finally { estado.ocupada = false }
}
