// KINEO-SONDA-EFEITOS-2026-10-09 — sonda INTERNA dos efeitos de anúncio de produto (fundador 09/10: "1 sim 2 sim" — testar os 5
// efeitos que o mercado mais usa antes de virarem estilos dentro do anúncio; regra da casa: efeito só entra testado com render
// real). A chave da fal só existe em produção, então o teste roda daqui, pela conta do fundador.
//
// Travas: só e-mail de administrador (a mesma lista exata das rotas /api/admin); só os modelos e efeitos do catálogo abaixo
// (nada de modelo ou texto livre vindo do cliente); a foto tem de estar no NOSSO storage público (sem SSRF). Não grava nada no
// banco nem cobra crédito: é sonda de qualidade, ~US$ 0,20–0,50 por efeito.
//   POST { probe: 'package_explosion' | …, image_url } → { model, request_id }
//   GET  ?probe=…&request_id=…                        → { status, video_url }
//   KINEO-SONDA-EFEITOS-VIRAIS-2026-10-13: POST { probe: 'fx_hug' | 'fx_kiss' | 'fx_vampire' | 'fx_wings' | 'fx_dollar_rain' | 'fx_muscle', image_url }
//   KINEO-EFEITOS-NOVOS-2026-10-13: POST { probe: 'fx_witch' | 'fx_zombie', image_url } (Halloween sem fogo)
//   KINEO-SONDA-HYPE-2910: POST { probe: 'fx_baby_face' | 'fx_dust_me_away' | 'fx_subject3' | 'fx_figurine', image_url }
//   KINEO-ESTILOS-DIA1-2026-10-13: POST { probe: 'ad_dolly_zoom' | 'ad_liquid_metal' | 'ad_boom_drop' | 'ad_mint_in_box' | 'ad_snow_globe' | 'ad_smell_lens' | 'ad_macaron_machine'
//     | 'ad_starlight_gift' | 'ad_earth_zoom' | 'ad_christmas_night', image_url }
//   KINEO-SONDA-H3MAX-2026-10-13: POST { probe: 'h3_t2v' | 'h3max_t2v', prompt } · { probe: 'h3_i2v' | 'h3max_i2v', prompt, image_url }
import { retiredVideoModel } from '@/lib/cinematic/newFilmPolicy'
import { NextRequest, NextResponse } from 'next/server'
import { fal } from '@fal-ai/client'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 30

const ADMIN_EMAILS = new Set(['josephsskaf@gmail.com', 'josephskaf@hotmail.com'])

const PIXVERSE = 'fal-ai/pixverse/v5/effects'
const KLING = 'fal-ai/kling-video/v1.6/standard/effects'
const VIDU = 'fal-ai/vidu/template-to-video'
const PIXVERSE_55 = 'fal-ai/pixverse/v5.5/effects' // KINEO-SONDA-EFEITOS-VIRAIS-2026-10-13 — o Muscle Surge só existe no enum da v5.5

/** Catálogo fechado: chave → modelo + entrada fixa (a foto entra no lugar certo de cada fornecedor). */
const PROBES: Record<string, { model: string; input: (image: string) => Record<string, unknown> }> = {
  package_explosion: { model: PIXVERSE, input: (image) => ({ effect: 'Package Explosion', image_url: image, resolution: '720p', duration: '5' }) },
  billboard_ad: { model: PIXVERSE, input: (image) => ({ effect: 'Billboard AD', image_url: image, resolution: '720p', duration: '5' }) },
  naked_eye_3d: { model: PIXVERSE, input: (image) => ({ effect: '3D Naked-Eye AD', image_url: image, resolution: '720p', duration: '5' }) },
  giant_product: { model: PIXVERSE, input: (image) => ({ effect: 'Giant Product', image_url: image, resolution: '720p', duration: '5' }) },
  mechanical_assembly: { model: PIXVERSE, input: (image) => ({ effect: 'Mechanical Assembly', image_url: image, resolution: '720p', duration: '5' }) },
  ocean_ad: { model: PIXVERSE, input: (image) => ({ effect: 'Ocean ad', image_url: image, resolution: '720p', duration: '5' }) }, // KINEO-SONDA-EFEITOS-2026-10-09 — alternativa ao splash do Kling
  // KINEO-SONDA-MAIS-ESTILOS-2026-10-10 — fundador (10/10): "precisamos colocar mais estilos… só tem 5". A linha "AD" da PixVerse
  // (mesmo endpoint e preço dos 5 que já estão no anúncio) entra na sonda para o teste real antes de virar estilo.
  naked_eye_3d_ad: { model: PIXVERSE, input: (image) => ({ effect: '3D Naked-Eye AD', image_url: image, resolution: '720p', duration: '5' }) },
  beach_ad: { model: PIXVERSE, input: (image) => ({ effect: 'Beach AD', image_url: image, resolution: '720p', duration: '5' }) },
  lighting_ad: { model: PIXVERSE, input: (image) => ({ effect: 'Lighting AD', image_url: image, resolution: '720p', duration: '5' }) },
  supermarket_ad: { model: PIXVERSE, input: (image) => ({ effect: 'Supermarket AD', image_url: image, resolution: '720p', duration: '5' }) },
  poster_ad: { model: PIXVERSE, input: (image) => ({ effect: 'Poster AD', image_url: image, resolution: '720p', duration: '5' }) },
  graffiti_ad: { model: PIXVERSE, input: (image) => ({ effect: 'Graffiti AD', image_url: image, resolution: '720p', duration: '5' }) },
  truck_ad: { model: PIXVERSE, input: (image) => ({ effect: 'Truck AD', image_url: image, resolution: '720p', duration: '5' }) },
  shoal_surround: { model: PIXVERSE, input: (image) => ({ effect: 'Shoal Surround', image_url: image, resolution: '720p', duration: '5' }) },
  dreamlike_cloud: { model: PIXVERSE, input: (image) => ({ effect: 'Dreamlike Cloud', image_url: image, resolution: '720p', duration: '5' }) },
  parachute_delivery: { model: PIXVERSE, input: (image) => ({ effect: 'Parachute Delivery', image_url: image, resolution: '720p', duration: '5' }) },
  dishes_served: { model: PIXVERSE, input: (image) => ({ effect: 'Dishes Served', image_url: image, resolution: '720p', duration: '5' }) },
  microwave: { model: PIXVERSE, input: (image) => ({ effect: 'Microwave', image_url: image, resolution: '720p', duration: '5' }) },
  bullet_time_360: { model: KLING, input: (image) => ({ effect_scene: 'bullet_time_360', input_image_urls: [image], duration: '5' }) },
  product_closeup: { model: PIXVERSE, input: (image) => ({ effect: 'Product close-up', image_url: image, resolution: '720p', duration: '5' }) },
  splash: { model: KLING, input: (image) => ({ effect_scene: 'splashsplash', input_image_urls: [image], duration: '5' }) },
  product_up: { model: VIDU, input: (image) => ({ template: 'creatice_product_up', input_image_urls: [image], aspect_ratio: '9:16' }) },
  // KINEO-SONDA-EFEITOS-VIRAIS-2026-10-13 — fundador (13/10: "tudo sim"): 6 efeitos virais de pessoa (os mais usados no mercado,
  // 09/10) ganham 1 render real cada antes de qualquer decisão de produto. Só sonda: lib/clips NÃO muda. Enums conferidos no
  // OpenAPI da fal em 13/10. Vidu hug/kiss: UMA foto com as duas pessoas lado a lado (formato do exemplo oficial). No Kling
  // standard o enum só tem 'dollar_rain_pro' (não existe 'dollar_rain').
  fx_hug: { model: VIDU, input: (image) => ({ template: 'hug', input_image_urls: [image], aspect_ratio: '9:16' }) },
  fx_kiss: { model: VIDU, input: (image) => ({ template: 'kiss', input_image_urls: [image], aspect_ratio: '9:16' }) },
  fx_vampire: { model: KLING, input: (image) => ({ effect_scene: 'vampire_transform', input_image_urls: [image], duration: '5' }) },
  fx_wings: { model: KLING, input: (image) => ({ effect_scene: 'pure_white_wings', input_image_urls: [image], duration: '5' }) },
  fx_dollar_rain: { model: KLING, input: (image) => ({ effect_scene: 'dollar_rain_pro', input_image_urls: [image], duration: '5' }) },
  fx_muscle: { model: PIXVERSE_55, input: (image) => ({ effect: 'Muscle Surge', image_url: image, resolution: '720p', duration: '5' }) },
  // KINEO-EFEITOS-NOVOS-2026-10-13 — Halloween SEM FOGO (fundador 13/10): o vampire_transform saiu demônio de fogo, então a sonda
  // testa bruxa e zumbi. Os dois valores existem no enum effect_scene do Kling 1.6 STANDARD (OpenAPI da fal salvo em 13/10).
  fx_witch: { model: KLING, input: (image) => ({ effect_scene: 'witch_transform', input_image_urls: [image], duration: '5' }) },
  fx_zombie: { model: KLING, input: (image) => ({ effect_scene: 'zombie_transform', input_image_urls: [image], duration: '5' }) },
  // KINEO-SONDA-HYPE-2910 — fundador (29/10, "A"): efeitos em alta testados antes de virar efeito do /clips. Enums do OpenAPI
  // da fal lidos em 29/10 (pixverse/v5.5/effects e kling-video/v1.6/standard/effects).
  fx_baby_face: { model: PIXVERSE_55, input: (image) => ({ effect: 'Baby Face', image_url: image, resolution: '720p', duration: '5' }) },
  fx_dust_me_away: { model: PIXVERSE_55, input: (image) => ({ effect: 'Dust Me Away', image_url: image, resolution: '720p', duration: '5' }) },
  fx_subject3: { model: KLING, input: (image) => ({ effect_scene: 'subject_3_dance', input_image_urls: [image], duration: '5' }) },
  fx_figurine: { model: PIXVERSE_55, input: (image) => ({ effect: '3D Figurine Factory', image_url: image, resolution: '720p', duration: '5' }) },
  // KINEO-SONDA-HYPE-2910 — o hug do Vidu só aceita 16:9 (erro real da fal em 29/10); o abraço vertical vem da PixVerse 5.5.
  fx_hug_together: { model: PIXVERSE_55, input: (image) => ({ effect: 'Hug Together', image_url: image, resolution: '720p', duration: '5' }) },
  // KINEO-SONDA-15-2910 — fundador 29/10 ("pode testar os 15"): Natal, pets e anúncio de produto (enums do OpenAPI da fal de 29/10).
  fx_snow_globe: { model: PIXVERSE_55, input: (image) => ({ effect: 'Snow Globe Maker', image_url: image, resolution: '720p', duration: '5' }) },
  fx_pet_xmas_outfit: { model: PIXVERSE_55, input: (image) => ({ effect: 'Pet Christmas Outfit', image_url: image, resolution: '720p', duration: '5' }) },
  fx_grinch: { model: PIXVERSE_55, input: (image) => ({ effect: "Grinch's Xmas Hijack", image_url: image, resolution: '720p', duration: '5' }) },
  fx_gift_box: { model: PIXVERSE_55, input: (image) => ({ effect: 'Starlight Gift Box', image_url: image, resolution: '720p', duration: '5' }) },
  fx_pet_xmas_tree: { model: PIXVERSE_55, input: (image) => ({ effect: 'Pet Christmas Tree', image_url: image, resolution: '720p', duration: '5' }) },
  fx_pet_editorial: { model: PIXVERSE_55, input: (image) => ({ effect: 'Pet Editorial', image_url: image, resolution: '720p', duration: '5' }) },
  fx_cat_xmas_box: { model: PIXVERSE_55, input: (image) => ({ effect: 'Cat Christmas Box', image_url: image, resolution: '720p', duration: '5' }) },
  fx_giant_product: { model: PIXVERSE_55, input: (image) => ({ effect: 'Giant Product', image_url: image, resolution: '720p', duration: '5' }) },
  fx_package_explosion: { model: PIXVERSE_55, input: (image) => ({ effect: 'Package Explosion', image_url: image, resolution: '720p', duration: '5' }) },
  fx_billboard: { model: PIXVERSE_55, input: (image) => ({ effect: 'Billboard AD', image_url: image, resolution: '720p', duration: '5' }) },
  fx_naked_eye_3d: { model: PIXVERSE_55, input: (image) => ({ effect: '3D Naked-Eye AD', image_url: image, resolution: '720p', duration: '5' }) },
  fx_santa_pic: { model: KLING, input: (image) => ({ effect_scene: 'my_santa_pic', input_image_urls: [image], duration: '5' }) },
  fx_pet_dance: { model: KLING, input: (image) => ({ effect_scene: 'drunk_dance_pet', input_image_urls: [image], duration: '5' }) },
  fx_pet_lion: { model: KLING, input: (image) => ({ effect_scene: 'pet_lion_pro', input_image_urls: [image], duration: '5' }) },
  fx_pet_bee: { model: KLING, input: (image) => ({ effect_scene: 'pet_bee_pro', input_image_urls: [image], duration: '5' }) },
  // KINEO-DIA-DE-MUERTOS-3110 — abraço no zumbi (tendência de outubro): o texto livre no Kling 2.5 abraçou sem virar zumbi (clipe 1d07bd9d,
  // reprovado 30/10); testa o modelo pronto da PixVerse 5.5 com a foto do casal. Lobisomem entra junto (tendência da mesma lista).
  fx_final_hug: { model: PIXVERSE_55, input: (image) => ({ effect: 'The Final Hug', image_url: image, resolution: '720p', duration: '5' }) },
  fx_werewolf: { model: PIXVERSE_55, input: (image) => ({ effect: 'Werewolf Rage', image_url: image, resolution: '720p', duration: '5' }) },
  // KINEO-ABRACO-BEIJO-3110 — fundador 30/10: Abraço e Beijo com 2 pessoas. Na fal, os da PixVerse 5.5 recebem UMA foto (as duas pessoas
  // juntas; 'Hug Together' é multi-imagem e a fal recusa). O site vai juntar as 2 fotos lado a lado antes; a sonda testa esse formato.
  fx_px_hug: { model: PIXVERSE_55, input: (image) => ({ effect: 'Hug', image_url: image, resolution: '720p', duration: '5' }) },
  fx_px_kiss: { model: PIXVERSE_55, input: (image) => ({ effect: 'Kiss', image_url: image, resolution: '720p', duration: '5' }) },
  // KINEO-ESTILOS-DIA1-2026-10-13 — fundador (13/10): +10 estilos de anúncio NOVOS por dia, testados. Lote do dia 1: 10 efeitos
  // da MESMA PixVerse v5 (mesmo endpoint e preço dos 15 estilos no ar; o sistema de estilos não precisa de motor novo), só
  // (image), 720p, 5 s. Enum conferido no OpenAPI vivo da fal em 13/10 (154 valores):
  // https://fal.ai/api/openapi/queue/openapi.json?endpoint_id=fal-ai/pixverse/v5/effects · https://fal.ai/models/fal-ai/pixverse/v5/effects/api
  // Fora do lote de propósito: Billboard AD, Truck AD e Microwave (já reprovados na sonda de 09-10/10). Só SONDA: lib/ads
  // (v2Styles e espelhos) NÃO muda — o estilo entra na parte 2, depois do render real aprovado pelo fundador.
  ad_dolly_zoom: { model: PIXVERSE, input: (image) => ({ effect: 'Hitchcock Dolly Zoom', image_url: image, resolution: '720p', duration: '5' }) },
  ad_liquid_metal: { model: PIXVERSE, input: (image) => ({ effect: 'Liquid Metal', image_url: image, resolution: '720p', duration: '5' }) },
  ad_boom_drop: { model: PIXVERSE, input: (image) => ({ effect: 'BOOM DROP', image_url: image, resolution: '720p', duration: '5' }) },
  ad_mint_in_box: { model: PIXVERSE, input: (image) => ({ effect: 'Mint in Box', image_url: image, resolution: '720p', duration: '5' }) },
  ad_snow_globe: { model: PIXVERSE, input: (image) => ({ effect: 'Snow Globe Maker', image_url: image, resolution: '720p', duration: '5' }) },
  ad_smell_lens: { model: PIXVERSE, input: (image) => ({ effect: 'Smell the Lens', image_url: image, resolution: '720p', duration: '5' }) },
  ad_macaron_machine: { model: PIXVERSE, input: (image) => ({ effect: 'Macaron Machine', image_url: image, resolution: '720p', duration: '5' }) },
  ad_starlight_gift: { model: PIXVERSE, input: (image) => ({ effect: 'Starlight Gift Box', image_url: image, resolution: '720p', duration: '5' }) },
  ad_earth_zoom: { model: PIXVERSE, input: (image) => ({ effect: 'Earth Zoom', image_url: image, resolution: '720p', duration: '5' }) },
  ad_christmas_night: { model: PIXVERSE, input: (image) => ({ effect: 'Christmas Night', image_url: image, resolution: '720p', duration: '5' }) },
}

// KINEO-SONDA-H3MAX-2026-10-13 — fundador (13/10: "Testar o H3"): o MiniMax H3 Max (versão pós-treinada pela fal) é candidato a
// substituir o Omni. Esta é só a SONDA de comparação: o pipeline de vídeo (lib/hollywood, lib/compose, generate-video-cinematic,
// compose) NÃO muda. Comparação justa = MESMO prompt e MESMOS parâmetros nos dois motores: 5 s, 768P, 9:16 no texto→vídeo, e
// prompt_expansion_mode 'disabled' (o mesmo padrão que a casa usa no H3 — KINEO-H3-SEM-REESCRITA; o H3 Max reescreveria o texto
// com o padrão 'balanced'). Nenhum dos dois tem chave de áudio: os dois geram som nativo sozinhos.
// Schemas lidos em 13/10/2026: https://fal.ai/models/minimax/h3/text-to-video/api · …/minimax/h3/image-to-video/api ·
// https://fal.ai/models/minimax/h3-max/text-to-video/api · https://fal.ai/models/minimax/h3-max/image-to-video/api
// (image_url = 1º quadro; saída em data.video.url nos quatro). Preço 768P: H3 US$ 0,06/s · H3 Max US$ 0,08/s (≈ US$ 0,30 × 0,40
// por clipe de 5 s). ÚNICO lugar desta rota com texto livre: o `prompt` entra SÓ nestas chaves, string, até 600 caracteres.
const H3_PROMPT_MAX = 600
const H3_SAME = { duration: 5, resolution: '768P', prompt_expansion_mode: 'disabled' } as const
const H3_PROBES: Record<string, { model: string; needsImage: boolean; input: (prompt: string, image: string) => Record<string, unknown> }> = {
  h3_t2v: { model: 'minimax/h3/text-to-video', needsImage: false, input: (prompt) => ({ prompt, ...H3_SAME, aspect_ratio: '9:16' }) },
  h3max_t2v: { model: 'minimax/h3-max/text-to-video', needsImage: false, input: (prompt) => ({ prompt, ...H3_SAME, aspect_ratio: '9:16' }) },
  h3_i2v: { model: 'minimax/h3/image-to-video', needsImage: true, input: (prompt, image) => ({ prompt, image_url: image, ...H3_SAME }) },
  h3max_i2v: { model: 'minimax/h3-max/image-to-video', needsImage: true, input: (prompt, image) => ({ prompt, image_url: image, ...H3_SAME }) },
}

/** KINEO-SONDA-H3MAX-2026-10-13 — prompt da sonda H3: só texto (string), sem caractere de controle além de quebra de linha/tab, 1–600. */
function h3Prompt(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const p = raw.trim()
  if (!p || p.length > H3_PROMPT_MAX) return null
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(p)) return null
  return p
}

async function adminUser() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user && ADMIN_EMAILS.has((user.email ?? '').toLowerCase()) ? user : null
}

/** A fal devolve o motivo no corpo do erro (ApiError.body); sem ele, 'Unprocessable Entity' não diz qual campo. */
function falDetail(e: unknown): string {
  const body = (e as { body?: unknown } | null)?.body
  const msg = e instanceof Error ? e.message : String(e)
  return (body ? msg + ' ' + JSON.stringify(body) : msg).slice(0, 600)
}

function falReady(): boolean {
  const key = process.env.FAL_KEY
  if (!key) return false
  fal.config({ credentials: key })
  return true
}

export async function POST(req: NextRequest) {
  if (!(await adminUser())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const body = (await req.json().catch(() => null)) as { probe?: unknown; image_url?: unknown; prompt?: unknown } | null
  const key = typeof body?.probe === 'string' ? body.probe : ''
  const h3 = Object.prototype.hasOwnProperty.call(H3_PROBES, key) ? H3_PROBES[key] : undefined // KINEO-SONDA-H3MAX-2026-10-13
  const probe = !h3 && Object.prototype.hasOwnProperty.call(PROBES, key) ? PROBES[key] : undefined
  if (!probe && !h3) return NextResponse.json({ error: 'unknown_probe', probes: [...Object.keys(PROBES), ...Object.keys(H3_PROBES)] }, { status: 400 })
  // KINEO-SONDA-H3MAX-2026-10-13 — o resto do catálogo continua SEM texto livre: prompt fora das chaves h3* é recusado.
  if (probe && body?.prompt !== undefined) return NextResponse.json({ error: 'prompt_not_allowed' }, { status: 400 })
  const prompt = h3 ? h3Prompt(body?.prompt) : null
  if (h3 && !prompt) return NextResponse.json({ error: 'bad_prompt', max_chars: H3_PROMPT_MAX }, { status: 400 })
  const image = typeof body?.image_url === 'string' ? body.image_url.trim() : ''
  const storage = `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''}/storage/v1/object/public/`
  const needsImage = h3 ? h3.needsImage : true
  if (needsImage && (!image || !storage.startsWith('https://') || !image.startsWith(storage))) return NextResponse.json({ error: 'image_must_be_our_storage' }, { status: 400 })
  if (!falReady()) return NextResponse.json({ error: 'fal_unavailable' }, { status: 503 })
  const model = h3 ? h3.model : probe!.model
  if (retiredVideoModel(model)) return NextResponse.json({ error: 'engine_retired' }, { status: 410 })
  const input = h3 ? h3.input(prompt as string, image) : probe!.input(image)
  try {
    const sub = await fal.queue.submit(model, { input })
    return NextResponse.json({ model, request_id: sub.request_id })
  } catch (e) {
    return NextResponse.json({ error: 'submit_failed', detail: falDetail(e) }, { status: 502 })
  }
}

export async function GET(req: NextRequest) {
  if (!(await adminUser())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  // KINEO-SONDA-H3MAX-2026-10-13 — o status das chaves h3* sai pelo mesmo caminho (a saída do H3/H3 Max é data.video.url).
  const key = req.nextUrl.searchParams.get('probe') ?? ''
  const isH3 = Object.prototype.hasOwnProperty.call(H3_PROBES, key)
  const probe = isH3 ? H3_PROBES[key] : Object.prototype.hasOwnProperty.call(PROBES, key) ? PROBES[key] : undefined
  const requestId = (req.nextUrl.searchParams.get('request_id') ?? '').trim()
  if (!probe || !/^[0-9a-f-]{20,64}$/i.test(requestId)) return NextResponse.json({ error: 'bad_request' }, { status: 400 })
  if (!falReady()) return NextResponse.json({ error: 'fal_unavailable' }, { status: 503 })
  try {
    const st = (await fal.queue.status(probe.model, { requestId })) as { status?: string }
    if (st.status !== 'COMPLETED') return NextResponse.json({ status: st.status ?? 'UNKNOWN', video_url: null })
    const res = (await fal.queue.result(probe.model, { requestId })) as { data?: { video?: { url?: string }; expanded_prompt?: string | null } }
    if (isH3) return NextResponse.json({ status: 'COMPLETED', model: probe.model, video_url: res.data?.video?.url ?? null, expanded_prompt: res.data?.expanded_prompt ?? null })
    return NextResponse.json({ status: 'COMPLETED', video_url: res.data?.video?.url ?? null })
  } catch (e) {
    return NextResponse.json({ status: 'ERROR', detail: falDetail(e), video_url: null })
  }
}
