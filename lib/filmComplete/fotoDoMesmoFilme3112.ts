import type { SupabaseClient } from '@supabase/supabase-js'
import { normalizeAspect } from '@/lib/aspect'
import { loadSettledCinematicClaimForRender } from '@/lib/cinematic/claim'
import { jovem3112 } from '@/lib/cinematic/jovem3112'
import { mentionsMinor } from '@/lib/safety/moderationPolicy'
import { escritaNaoLatina2511, textoDizMenor2511 } from '@/lib/cinematic/referenciaUnica2411'
import { numeroDeMenor2512, aniversarioDeMenor2512, idadePresaAPessoa2512, idadeDeOutraEscrita2512 } from '@/lib/cinematic/idadePresa2512'
import { emojiDeCrianca2412, formasDaIdeia2412, idadePorOutroCaminho2412, podeSerMenor2412, semNumerosDeProducao2412 } from '@/lib/cinematic/dialogoVira2412'

export const FOTO_DO_MESMO_FILME_3112: 'off' | 'public' = 'public'

// Check nested inputs too. A provider URL alone does not establish who supplied a picture.
const privateField = /^(?:has|use|is|with)?(?:estrela|star(?:$|photo|image|reference)|reference|(?:own|user|private|uploaded|custom|brand)(?:photo|image|face|picture|reference|footage|portrait|avatar)|upload|brand|photoreference|imagereference|logo|productimage|savedcharacter|characterimage|selfie|faceurl|characterid|portraiturl|avatar|cartoonpairframe|privatepair|kidscartoon|faceswap)/
const privateText = /\b(?:brand logo|foto do meu rosto|saved character|star exception|reference (?:photo|portrait|picture)|(?:my|own|uploaded|private|user|brand|star) (?:photo|picture|image)|selfie|foto (?:própria|enviada|de referência)|kids cartoon)s?\b|^(?:reference(?: image)?|brand(?: kit| logo)?|estrela|upload)$/i

function restrito(value: unknown): boolean {
  if (typeof value === 'string') {
    if (/(?:^|\/)(?:refs|references?|uploads?|brands?|logos?|characters?|quarantine|user-footage|renders\/images|avatars?|user-characters)\//i.test(value)) return true
    if (/^https?:\/\/\S+$/i.test(value)) return false
    return privateText.test(value.replace(/[_-]/g, ' ').trim())
  }
  if (!value || typeof value !== 'object') return false
  return Object.entries(value).some(([key, item]) => {
    const field = key.toLowerCase().replace(/[^a-z0-9]/g, '')
    if (field === 'estrelasobretaxacr') return true
    if (item && privateField.test(field) && (!Array.isArray(item) || item.length)) return true
    return restrito(item)
  })
}

type Registro = Record<string, unknown>
const objeto = (v: unknown): Registro => v && typeof v === 'object' ? v as Registro : {}

// A reference-to-video input supplies a character sheet, not the first shot.
function abertura(response: Registro) {
  const first = Array.isArray(response.scene_fal_inputs) ? objeto(response.scene_fal_inputs[0]) : {}
  if (first.image_urls != null || first.reference_image_urls != null ||
      (first.aspect_ratio != null && first.aspect_ratio !== response.aspect) ||
      (first.image_url != null && first.start_image_url != null)) return null
  const url = first.image_url ?? first.start_image_url
  return typeof url === 'string' && url ? url : null
}

export function provarAbertura3112(response: Registro, cenaUm: string | null, geradas: ReadonlySet<string> | null, primeira?: string) {
  const url = abertura(response)
  if (!(url && url === cenaUm)) return null
  if (primeira && midiaFal3112(primeira)) return { url, de: 'episodio', primeira }
  return geradas && geradas.has(url) ? { url, de: 'texto' } : null
}

// Evaluate each endpoint only when a label or unit identifies a range of ages.
function faixaDeIdade(texto: string) {
  const normal = texto
    .replace(/[~‐‑‒–—−]/gu, '-')
    .replace(/\b(ages?|aged|idades?|edades?)\b\s*:?\s*(?:(?:from|between|de|entre)\s+)?/giu, '$1 ')
    .replace(/(\d)\s*(?:y\/o|yo)\b/giu, '$1 anos')
    .replace(/[\s-]+(?:years?[\s-]+olds?|yrs?(?:[\s-]+old)?|y\/o|años)\b/giu, ' anos')
    .replace(/\s+(?:to|through|thru|and|a|at[eé]|e|y)\s+|\s*-\s*/giu, '-')
  const pares = normal.matchAll(/\b(?=(?:(ages?|aged|idades?|edades?) )?(\d{1,2}|[a-z]+)-(\d{1,2}|[a-z]+)\b( anos\b)?)/giu)
  for (const [, rotulo, a, b, unidade] of pares) {
    if (!rotulo && !unidade) continue
    if (numeroDeMenor2512(a) || numeroDeMenor2512(b)) return true
  }
  return false
}

function menorNoTexto(value: string): boolean {
  const texto = value.replace(/(\d)[ºª](?=\s)/gu, '$1').replace(/https?:\/\/\S+/giu, ' ')
  if (emojiDeCrianca2412(texto) || escritaNaoLatina2511(texto)) return true
  return formasDaIdeia2412(texto).some(forma => {
    const limpo = semNumerosDeProducao2412(forma)
    // Keep both endpoints for ages with units. A range alone is not proof of age.
    const semFaixa = limpo.replace(/(?<!\bag(?:e|es|ed)\s+\d?)(\d)\s*(?:-|–|to|a)\s*(?=\d)/giu, '$1 ')
      .replace(/\bone of\s+(?=\d+\s+\p{L})/giu, 'one among ')
    return faixaDeIdade(forma) || jovem3112.test(forma) || mentionsMinor(limpo) || aniversarioDeMenor2512(forma) || idadePresaAPessoa2512(limpo) ||
      idadeDeOutraEscrita2512(forma) || idadePorOutroCaminho2412(forma) || podeSerMenor2412(forma) ||
      textoDizMenor2511(semFaixa)
  })
}

// Only narrative fields are evaluated for age. Never descend into provider inputs.
function humano(value: unknown): boolean {
  if (typeof value === 'string') return menorNoTexto(value)
  if (Array.isArray(value)) return value.some(humano)
  const r = objeto(value)
  return ['idea','original_idea','story','script','text','texto','description','voiceover','dialogue','dialogueLine',
    'line','caption','name','nome','nucleo','canonica','fala','falas','scene','scenes','characters'].some(k => r[k] != null && humano(r[k]))
}

function menorNoFilme(r: Registro, studio: unknown, textos: unknown[]) {
  const ordem = objeto(studio)
  return humano([textos, r.prompt, r.original_idea, r.idea, r.script, r.voiceover_script, r.scenes, r.scene_captions, r.scene_prompts,
    objeto(r.quality_snapshot).characterSheet, objeto(r.kling4_trial).scene_plan,
    r.dialogue, r.characters, objeto(r.quality_snapshot).characters, objeto(r.k4_reference_plan).story,
    objeto(r.kling4_trial).fala_2511, ordem.prompt, ordem])
}

export function midiaFal3112(value: unknown) {
  if (typeof value !== 'string') return null
  let url: URL
  try { url = new URL(value) } catch { return null }
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !/^(?:[a-z0-9-]+\.)+fal\.media$/.test(url.hostname) || !/^\/files\/.+/.test(url.pathname)) return null
  return url.href
}

async function fotoDisponivel(value: unknown) {
  const url = midiaFal3112(value)
  if (!url) return null
  const res = await fetch(url, {
    method: 'HEAD', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(2_000),
  })
  const type = res.headers.get('content-type')
  return res.ok && res.status !== 204 && res.headers.get('content-length') !== '0' &&
    (!type || /^image\//i.test(type)) ? url : null
}

type Origem = {
  preferirPrimeira?: boolean
  aceita?: (response: Record<string, unknown>, clipes: (string | null)[]) => boolean
  render: string; textos: unknown[]; pedido?: { generation: unknown; aspect: unknown } }

export async function origemDaOferta(db: SupabaseClient, userId: string, { render, textos, pedido, aceita, preferirPrimeira }: Origem) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!secret || !render) return null
  try {
    const result = await loadSettledCinematicClaimForRender({ db, secret, userId, renderId: render })
    const claim = result.ok ? result.claim : null
    if (!claim?.response || claim.status !== 'settled' || claim.userId !== userId ||
        claim.quality !== 'cinematic_ai' || !claim.falRequestIds[0] || !claim.authorizedCompletedUrls[0]) return null
    const response = claim.response
    const aspect = normalizeAspect(response.aspect)
    if (aspect !== response.aspect || (pedido && (pedido.aspect !== aspect || (pedido.generation != null && pedido.generation !== claim.generationId)))) return null
    const url = abertura(response)
    const prova = objeto(response.abertura_3112)
    const raiz = midiaFal3112(prova.primeira)
    const episodio = prova.de === 'episodio' && raiz && raiz !== url
    if (!url || (prova.de !== 'texto' && !episodio) || prova.url !== url ||
        restrito([response, claim.studioOrder, textos]) || menorNoFilme(response, claim.studioOrder, textos)) return { aspect, foto: null }
    if (aceita && !aceita(response, claim.authorizedCompletedUrls)) return null
    const primeira = raiz || url
    if (primeira !== url) {
      const foto = await fotoDisponivel(primeira).catch(() => null)
      if (foto || !preferirPrimeira) return { aspect, foto, primeira }
    }
    return { aspect, foto: await fotoDisponivel(url).catch(() => null), primeira }
  } catch { return null }
}
