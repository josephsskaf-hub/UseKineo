// KINEO-HOLLYWOOD-30-2026-07-10 — HOLLYWOOD 3.0 "UM MUNDO": image anchors.
//
// The v2.x defect this kills (founder feedback on real renders): the presenter
// CHANGES FACE between his own scenes, and the b-roll lives in a visually
// DIFFERENT world — every clip was an independent text-to-video generation,
// and a textual characterSheet cannot lock identity across generations.
//
// The fix: BEFORE submitting any scene, generate TWO anchor images from the
// plan's sheets:
//   (1) PORTRAIT — the canonical presenter (9:16, medium shot, looking at the
//       camera, standing in the environment). Every DIALOGUE scene is then
//       Kling O3 Pro image-to-video seeded with THIS image → same face, same
//       clothes, same place, in every scene where the person appears.
//   (2) ENVIRONMENT STILL — the same environment, empty (9:16, no people).
//       Every non-dialogue scene (support/cinematic) is i2v seeded with THIS
//       image → the b-roll visibly belongs to the SAME world.
//
// Model: fal-ai/flux/schnell (fast + cheap text-to-image; the repo's only
// other image model, FLUX Kontext in lib/avatar/scene.ts, is an image EDITOR
// that requires an input photo — not usable for from-scratch anchors). Same
// Each paid queue POST is sent exactly once, followed only by read-only status
// polling; image generation is fast enough to finish before scene submission.
//
// FAIL-OPEN: any failure here returns null and the route falls back to the
// v2.4 text-to-video path — anchors can never kill a render.
import { fal } from '@fal-ai/client'
import { FalQueueSubmitError, submitFalQueueOnce } from '@/lib/falQueue'
import { dentroDoPrazo0201 } from '@/lib/mapaDoCenario0201'
import { aspectSpec } from '@/lib/aspect'

// KINEO-ANCHOR-DEV-2026-08-16 — schnell (tier rapido/barato) era a causa do
// rosto artificial flagrado pelo fundador; dev custa centavos a mais e muda o
// jogo em pele/textura. Motor de 150cr merece a melhor ancora.
const ANCHOR_IMAGE_MODEL = 'fal-ai/flux/dev'
// ═══ KINEO-STILL-UM-QUADRO-2026-09-22 — o still não pode virar colagem ═══
// Fundador (ep. 2 da série, Veo 3.1, 22/09): a cena 1 (navio de pesquisa) saiu com o topo do quadro repetindo o navio
// noutro zoom. Os 9 clipes eram 1080×1920 (medido no cabeçalho MP4) — o defeito estava DENTRO do clipe: a cena era
// imagem→vídeo a partir de um still FLUX, e o FLUX, pedindo um sujeito largo (navio) num quadro 9:16, empilha duas
// composições (colagem/espelho). O Veo animou a colagem com fidelidade. A cláusula abaixo vai em TODO still (cena
// clássica, ambiente e retrato hollywood): um único quadro contínuo, sem split, sem colagem, sem sujeito repetido.
const ONE_FRAME_RULE = 'one single continuous composition filling the whole frame, no split screen, no collage, no mirrored or repeated subject, no picture-in-picture, no inner borders'
// ═══ KINEO-FIGURA-VESTIDA-3011 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — a imagem-chave nasce vestida ═══ // KINEO-FIGURA-VESTIDA-3011
// Revisor 30/11 04:22, nota 3 (1º filme grátis, render 4b2e2a11, geração 04331408): a cena "A close-up of a beautifully crafted Cleopatra statue" // KINEO-FIGURA-VESTIDA-3011
// saiu do FLUX como estátua dourada de seios à mostra; o filtro da fal (enable_safety_checker: true) não a barrou, o crítico do still deu 90 // KINEO-FIGURA-VESTIDA-3011
// (ele não pergunta por roupa) e o H3 animou a foto. Nenhum prompt de still dizia que a figura está vestida. O FLUX dev não tem negative_prompt, // KINEO-FIGURA-VESTIDA-3011
// e "no X" desenha X: a frase é POSITIVA e vai NA FRENTE de todo still de cena (dentro da janela de texto do modelo mesmo com prompt longo) // KINEO-FIGURA-VESTIDA-3011
// e no retrato hollywood. Vale para todo motor que anima a imagem-chave (Seedance, H3, Kling, Veo, Kineo 1, refazer do filme grátis). // KINEO-FIGURA-VESTIDA-3011
// Homem sem camisa (boxe, praia) e roupa de banho continuam valendo: a frase cobre o quadril de todos e o peito da figura feminina. // KINEO-FIGURA-VESTIDA-3011
// Volta 1 da revisão: a FOLHA de personagem (lib/cinematic/folhaDePersonagem promptDaFolha, "Character reference sheet, exactly one character, nobody else") // KINEO-FIGURA-VESTIDA-3011
// NÃO leva a frase. O filme do defeito não tinha folha (quality_snapshot.characters = [], characterReferences = []); a folha é uma figura só, descrita // KINEO-FIGURA-VESTIDA-3011
// pela ficha, com juiz próprio, e uma frase sobre "any person" na frente da folha de um bicho ou criatura só atrapalharia. // KINEO-FIGURA-VESTIDA-3011
const FOLHA_DE_PERSONAGEM_3011 = 'Character reference sheet, exactly one character' // KINEO-FIGURA-VESTIDA-3011
export const FIGURA_VESTIDA_3011 = 'Any person, statue or sculpted figure that appears is clothed with the hips covered, and any female figure wears opaque clothing covering her chest.' // KINEO-FIGURA-VESTIDA-3011
// ═══ KINEO-STILL-NITIDO-2026-09-18 — o modelo certo com o passo errado ═══════════════════════════════
// Diagnóstico de 18/09 (docs/KINEO1-DIAGNOSTICO-2026-09-18.md, 10 filmes assistidos): TODO still do Kineo 1 e
// toda âncora do Kling 3 saíam enevoados/moles. Causa: `flux/dev` rodando com `num_inference_steps: 4` — a
// receita do *schnell* (o comentário acima ainda diz schnell; o slug mudou para dev e o passo ficou). O
// próprio produto /images da casa usa dev a 28 e schnell a 4 (app/api/images/generate/route.ts). A fal cobra
// o dev por megapixel, não por passo: mesmo preço, ~3-5 s a mais. Fundador 18/09: "sobe o Kling 3 junto".
// Interruptor: KINEO_FLUX_DEV_STEPS (4-50) para ensaio; padrão 28.
export const ANCHOR_IMAGE_STEPS: number = (() => {
  const raw = Number.parseInt((process.env.KINEO_FLUX_DEV_STEPS ?? '').trim(), 10)
  return Number.isFinite(raw) && raw >= 4 && raw <= 50 ? raw : 28
})()

// KINEO-HOLLYWOOD-30-2026-07-10 — approximate cost of the 2 anchor images
// (flux/schnell is ~pennies; logged conservatively as a flat $0.10 so the
// [hollywood-cost] TOTAL never understates).
export const ANCHORS_USD = 0.1

export type HollywoodAnchors = {
  /** Canonical presenter portrait (9:16) — image_url for dialogue scenes. */
  portraitUrl: string
  /** Empty environment still (9:16) — image_url for support/cinematic scenes. */
  environmentUrl: string
}

/** Generate ONE anchor image and return its fal-hosted URL (fal.media URLs
 * are directly usable as Kling `image_url`). Never retry the paid POST after
 * an ambiguous response; only status/result reads may be retried. */
async function generateAnchorImage(
  prompt: string,
  // KINEO-CINEMATIC-ANCHOR-2026-07-24 — optional shared seed (flux/schnell
  // accepts `seed`): passing the per-generation seed makes retries of the SAME
  // generation reproduce the SAME still and keeps every scene's still in one
  // palette neighbourhood. Omitted by the Hollywood callers → byte-identical.
  seed?: number,
  // Optional shorter poll window for the latency-bounded per-scene still path
  // (the Hollywood anchors keep the original 35s window by default).
  pollWindowMs: number = 35_000,
  aspect?: string | null,
  qwen?: { signal: AbortSignal; aceito: () => void },
  fluxAceito?: () => void,
): Promise<string | null> {
  const input: Record<string, unknown> = {
    prompt,
    image_size: aspectSpec(aspect).fluxImageSize,
    num_images: 1,
    num_inference_steps: ANCHOR_IMAGE_STEPS, // KINEO-STILL-NITIDO-2026-09-18 — era 4 (receita do schnell) no dev
    enable_safety_checker: true,
    ...(typeof seed === 'number' ? { seed } : {}),
  }
  if (qwen) {
    delete input.num_inference_steps
    input.enable_prompt_expansion = false
  }
  const model: string = qwen ? 'alibaba/qwen-image-3.5/text-to-image' : ANCHOR_IMAGE_MODEL
  let requestId: string
  try {
    requestId = qwen ? await submitFalQueueOnce(model, input, undefined, qwen.signal) : await submitFalQueueOnce(model, input)
    if (qwen) qwen.aceito()
    else fluxAceito?.()
  } catch (err) {
    console.error(
      '[hollywood-anchors] single queue submit failed:',
      err instanceof Error ? err.message : String(err),
    )
    if (err instanceof FalQueueSubmitError && err.ambiguous) throw err
    return null
  }

  const deadline = Date.now() + pollWindowMs
  // KINEO-POLL-FATAL-2026-08-17 — na noite do saldo travado o fal respondeu
  // "Forbidden" em TODO poll e este loop insistiu a janela inteira; com duas
  // âncoras em sequência a rota estourou o timeout de 60s da lambda DEPOIS do
  // débito e ANTES de qualquer estorno — cobrança presa. Erro de auth/permissão
  // (401/403/Forbidden) não é transitório: 3 seguidos = fatal, fail-open t2v.
  let authFails = 0
  while (Date.now() < deadline && !qwen?.signal.aborted) {
    try {
      const statusResult = await fal.queue.status(model, { requestId })
      const status = (statusResult as { status?: string }).status
      if (qwen?.signal.aborted) return null
      if (status === 'COMPLETED') {
        const result = await fal.queue.result(model, { requestId }) as {
          data?: { images?: Array<{ url?: string }> }
          images?: Array<{ url?: string }>
        }
        if (qwen) {
          const saida = (result?.data ?? result) as { has_nsfw_concepts?: boolean[] }
          if (saida?.has_nsfw_concepts?.includes(true)) return null
        }
        const url = result?.data?.images?.[0]?.url ?? result?.images?.[0]?.url ?? null
        if (url) return url
        console.error('[hollywood-anchors] image model completed without a URL')
        return null
      }
      if (status === 'FAILED') return null
      authFails = 0
    } catch (err) {
      // Status/result calls are read-only. A transient failure does not justify
      // creating a second paid anchor job.
      const msg = err instanceof Error ? err.message : String(err)
      const st = (err as { status?: number })?.status
      if (st === 401 || st === 403 || /forbidden|unauthorized/i.test(msg)) {
        authFails += 1
        if (authFails >= 3) {
          console.error('[hollywood-anchors] auth-like poll failure x3 — treating as FATAL (fail-open to t2v):', msg)
          return null
        }
      }
      console.warn('[hollywood-anchors] transient poll failure:', msg)
    }
    await new Promise((resolve) => setTimeout(resolve, 750))
  }
  throw new FalQueueSubmitError('Hollywood anchor is still processing after the polling window', {
    ambiguous: true,
  })
}

/**
 * Generate the two Hollywood 3.0 anchor images from the plan's sheets.
 * Returns null on ANY failure (fail-open → caller uses the v2.4 t2v path).
 * BOTH anchors must succeed: a half-anchored video (locked face but drifting
 * world, or vice-versa) would look worse than a consistent t2v fallback.
 */
export async function generateHollywoodAnchors(args: {
  characterSheet: string
  environmentSheet: string
  styleSheet: string
}): Promise<HollywoodAnchors | null> {
  const key = process.env.FAL_KEY
  if (!key) return null
  try {
    fal.config({ credentials: key })

    const character = (args.characterSheet ?? '').trim()
    const environment = (args.environmentSheet ?? '').trim()
    const style = (args.styleSheet ?? '').trim()
    // Without real sheets the anchors would anchor nothing — fall back.
    if (character.length < 15 || environment.length < 10) return null

    // KINEO-QUALIDADE-TODOS-MOTORES-2910 — the shared style/character sheets already decide medium and species.
    const portraitPrompt =
      `${character}. Standing in: ${environment}. Cinematography: ${style}. ` +
      `vertical 9:16 portrait, medium shot, looking directly at the camera. ` +
      `Natural window light, material texture and anatomy exactly as described in the character sheet, ` +
      `same rendering medium as the style sheet, filmic color, shallow depth of field, no beauty filter, ` +
      `sharp focus on the face, ${ONE_FRAME_RULE}, no text, no watermark, no logo. ${FIGURA_VESTIDA_3011}` // KINEO-FIGURA-VESTIDA-3011 — era: …no text, no watermark, no logo`
    const stillPrompt =
      `${environment}. Cinematography: ${style}. ` +
      `vertical 9:16, empty scene, no people, no human figures, same rendering medium as the style sheet, ` +
      `establishing shot, ${ONE_FRAME_RULE}, no text, no watermark, no logo`

    // flux/schnell has no shared-alias concurrency limit (that's the Kling
    // video queue) — the two images can run in parallel.
    const [portraitUrl, environmentUrl] = await Promise.all([
      generateAnchorImage(portraitPrompt),
      generateAnchorImage(stillPrompt),
    ])
    if (!portraitUrl || !environmentUrl) {
      console.warn(
        `[hollywood-anchors] incomplete anchors (portrait=${!!portraitUrl} environment=${!!environmentUrl}) — falling back to t2v`,
      )
      return null
    }
    console.log(
      `[hollywood-anchors] ready portrait=${portraitUrl.slice(0, 60)} environment=${environmentUrl.slice(0, 60)}`,
    )
    return { portraitUrl, environmentUrl }
  } catch (err) {
    if (err instanceof FalQueueSubmitError && err.ambiguous) throw err
    console.error(
      '[hollywood-anchors] failed (falling back to t2v):',
      err instanceof Error ? err.message : String(err),
    )
    return null
  }
}

// KINEO-CINEMATIC-ANCHOR-2026-07-24 — lightweight per-scene still for the
// CLASSIC engines (Kling). UNLIKE the Hollywood anchors (two fixed images
// reused across scenes), this generates ONE FLUX still that depicts THIS
// scene's own content, sharing the run's style suffix + per-generation seed
// with every other scene so the palette/look stays coherent WITHOUT making
// every clip open on the same frame. The returned fal.media URL is directly
// usable as a Kling image-to-video `image_url` (9:16 / portrait_16_9).
//
// Cost: one flux/schnell image (~$0.10, ANCHORS_USD) per scene. Reuses the same
// submit/poll machinery as generateHollywoodAnchors.
//
// FAIL-OPEN: returns null on ANY failure (the caller then submits that scene as
// t2v). We deliberately swallow even an ambiguous poll-timeout here: the still
// is disposable and is NEVER re-POSTed (the scene falls back to a *different*
// model, t2v), so the paid-once contract — which protects the scene's billable
// CLIP submit in the route — is not at stake for this throwaway image.
// KINEO-ROMANCE-ADULTO-2026-10-13 — o prompt do still por cena, puro. Sem `adultSuffix`: exatamente o texto de antes.
// Com ele (romance), o sufixo de adultos entra logo depois da cena — se a cena ainda não o traz —, antes do estilo e do quadro. [KINEO-ROMANCE-ADULTO-2026-10-13]
// KINEO-ANCHORS-QUADRO-EM-PE-0612 [Missão 10x · 06/12: 0612-0559 Jules Rimet + 0512-1846/0512-1029 rotação 90°]:
// (1) FIGURA_VESTIDA_SEM_ESTATUA_FANTASMA_0612: só injeta os tokens "statue or sculpted figure" no FLUX quando a cena cita estátua/escultura;
//     nas demais cenas (ex.: fachada da CBF, cadinho de ouro), veste pessoas sem atrair estátuas/bustos fantasmas no FLUX dev (sem negative_prompt).
//     Quando a cena cita estátua/escultura, cobre quadril E tronco (evita busto masculino sem camisa).
// (2) QUADRO_EM_PE_STILL_0612: acrescenta cláusula positiva "camera upright, level horizontal horizon" em todo still de cena (exceto folha de personagem).
// Chaves desligadas = origin/main 0982cde96 byte a byte.
export const FIGURA_VESTIDA_SEM_ESTATUA_FANTASMA_0612: boolean = true
export const QUADRO_EM_PE_STILL_0612: boolean = true
export const FIGURA_VESTIDA_PESSOA_0612 = 'Any person who appears is clothed with the hips covered, and any female figure wears opaque clothing covering her chest.'
export const FIGURA_VESTIDA_ESTATUA_0612 = 'Any person, statue or sculpted figure that appears is clothed with the hips and torso covered, and any female figure wears opaque clothing covering her chest.'
export const CAMERA_EM_PE_0612 = 'camera upright, level horizontal horizon'
const CENA_CITA_ESTATUA_0612_RE = /\b(?:statues?|sculptures?|sculpted|busts?|monuments?|figurines?|carvings?|mannequins?|idols?|effig(?:y|ies))\b/i
function ajustarStill0612(promptBase: string, cena: string): string {
  let out = promptBase
  const ehFolha = cena.includes(FOLHA_DE_PERSONAGEM_3011)
  if (FIGURA_VESTIDA_SEM_ESTATUA_FANTASMA_0612 && !ehFolha && out.startsWith(`${FIGURA_VESTIDA_3011} `)) {
    const prefixo = CENA_CITA_ESTATUA_0612_RE.test(cena) ? FIGURA_VESTIDA_ESTATUA_0612 : FIGURA_VESTIDA_PESSOA_0612
    out = `${prefixo} ${out.slice(FIGURA_VESTIDA_3011.length + 1)}`
  }
  if (QUADRO_EM_PE_STILL_0612 && !ehFolha && !out.includes(CAMERA_EM_PE_0612)) {
    out = out.replace(', cinematic frame, sharp focus,', `, cinematic frame, ${CAMERA_EM_PE_0612}, sharp focus,`)
  }
  return out
}

export function cinematicSceneStillPrompt(args: { scenePrompt: string; styleSuffix: string; aspect?: string | null; adultSuffix?: string }): string | null { // KINEO-ROMANCE-ADULTO-2026-10-13
  const cena = (args.scenePrompt ?? '').replace(/\s+/g, ' ').trim() // KINEO-ROMANCE-ADULTO-2026-10-13
  if (cena.length < 3) return null // KINEO-ROMANCE-ADULTO-2026-10-13
  const adulto = (args.adultSuffix ?? '').replace(/\s+/g, ' ').trim() // KINEO-ROMANCE-ADULTO-2026-10-13
  const scene = adulto && !cena.includes(adulto) ? `${cena.replace(/[\s,;.]+$/, '')}${adulto.startsWith(',') ? '' : ', '}${adulto}` : cena // KINEO-ROMANCE-ADULTO-2026-10-13
  const style = (args.styleSuffix ?? '').replace(/\s+/g, ' ').replace(/^[,\s]+/, '').trim() // KINEO-ROMANCE-ADULTO-2026-10-13
  const bruto = ( // KINEO-ROMANCE-ADULTO-2026-10-13
    `${cena.includes(FIGURA_VESTIDA_3011) || cena.includes(FOLHA_DE_PERSONAGEM_3011) ? '' : `${FIGURA_VESTIDA_3011} `}` + // KINEO-FIGURA-VESTIDA-3011 — a figura vestida abre todo still de cena (uma vez só); a folha de personagem fica como era
    `${scene}${style ? `. Consistent look across all scenes: ${style}` : ''}. ` + // KINEO-ROMANCE-ADULTO-2026-10-13
    `${aspectSpec(args.aspect).promptFraming}, cinematic frame, ` + // KINEO-ROMANCE-ADULTO-2026-10-13
    `sharp focus, ${ONE_FRAME_RULE}, no text, no letters, no watermark, no logo` // KINEO-ROMANCE-ADULTO-2026-10-13
  ) // KINEO-ROMANCE-ADULTO-2026-10-13
  return ajustarStill0612(bruto, cena)
} // KINEO-ROMANCE-ADULTO-2026-10-13
export async function fotoQwen0201(args: Parameters<typeof generateCinematicSceneStill>[0], aceito: () => void) {
  const key = process.env.FAL_KEY
  if (!key) return null
  const prompt = cinematicSceneStillPrompt(args)
  if (!prompt) return null
  return dentroDoPrazo0201(22_000, signal => {
    fal.config({ credentials: key })
    return generateAnchorImage(prompt, args.seed, 22_000, args.aspect, { signal, aceito })
  })
}

export async function generateCinematicSceneStill(args: {
  fluxAceito?: () => void
  /** This scene's own visual prompt, with the approved mode/style/era applied. */
  scenePrompt: string
  /** The run's shared style suffix (route styleSuffix / globalStyle) — glued to
   *  every scene's still so all stills share one color grade. */
  styleSuffix: string
  /** The shared per-generation seed (retry-stable + palette-coherent). */
  seed: number
  /** Bounded poll window so the still phase never blows the route's 60s budget. */
  pollWindowMs?: number
  aspect?: string | null
  /** KINEO-ROMANCE-ADULTO-2026-10-13 — pedido romântico: o sufixo de adultos (lib/cinematic/romanceGuard), garantido no still. */
  adultSuffix?: string // KINEO-ROMANCE-ADULTO-2026-10-13
}): Promise<string | null> {
  const key = process.env.FAL_KEY
  if (!key) return null
  try {
    fal.config({ credentials: key })
    const prompt = cinematicSceneStillPrompt(args) // KINEO-ROMANCE-ADULTO-2026-10-13 — o texto do still virou função pura (o guardião a executa)
    if (prompt === null) return null // KINEO-ROMANCE-ADULTO-2026-10-13
    return await generateAnchorImage(prompt, args.seed, args.pollWindowMs ?? 12_000, args.aspect, undefined, args.fluxAceito)
  } catch (err) {
    console.warn(
      '[cinematic-anchor] scene still failed (falling back to t2v):',
      err instanceof Error ? err.message : String(err),
    )
    return null
  }
}
