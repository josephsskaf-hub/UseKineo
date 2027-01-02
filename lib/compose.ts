import { AsyncLocalStorage } from 'node:async_hooks' // VOZ-INGLES-TEMPO-2612
import { narrationWordCount, narrationTokens, joinNarrationTokens } from '@/lib/textLanguage' // KINEO-IDIOMAS-FORMATOS-2410
// NOTE: do NOT statically `import { openai } from '@/lib/openai'` here.
// The compose-status route only needs the Creatomate helpers and we don't
// want to trigger OpenAI client instantiation (which reads OPENAI_API_KEY at
// module load) when it isn't needed. The TTS / script-scaling functions
// dynamically import it below.

import { createHash } from 'node:crypto'
import { VOZ_PISO_EFETIVO } from '@/lib/vozPisoEfetivo'
import { vozComGenero, vozElevenComGenero, type GeneroDoNarrador } from '@/lib/narration/generoDoNarrador0112' // KINEO-FILTROS-2-3-0112 (c)
import { chaveApertada2712, chaveDaReserva2212, chaveDaVozGemini2212, usaVozGemini2212, vozGemini2212 } from '@/lib/vozGemini2212'
import { captionFontFor, DEFAULT_CAPTION_FONT, isRtlLanguage, textDirectionOf, type NarrationLanguage } from '@/lib/textLanguage' // KINEO-IDIOMAS-15-2026-09-17 // KINEO-LEGENDA-RTL-2710
import { algarismosDaLegendaRtl, numeroPresoAPalavraRtl } from '@/lib/textLanguage' // KINEO-LEGENDA-NUMERO-RTL-0111
import { planoDaNegacao, linhasDaLegenda, LEGENDA_NEGACAO_LINHAS, LEGENDA_NEGACAO_PALAVRAS } from '@/lib/legendaNegacao' // KINEO-LEGENDA-NEGACAO-0911
import { semPiscada2512 } from '@/lib/legendaSemPiscada2512' // KINEO-LEGENDA-SEM-PISCADA-2512
import { toFile } from 'openai'
import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js'
import { buildCaptionSegments, pickHighlightWord, OPENAI_TTS_TIMEOUT_MS, OPENAI_WHISPER_TIMEOUT_MS, type CaptionSegment } from '@/lib/openai'
import { stripScriptMarkers, salvageScriptNarration } from '@/lib/scriptParser' // KINEO-ESTORNO-NARRACAO-2026-10-13 (+salvageScriptNarration)
// KINEO-RENDER-PROFILE-2026-08-10 — o bloco de output (width/height/fps) do
// payload do Creatomate. Módulo puro, sem cliente e sem chave de API: seguro
// para o caminho do compose-status (ver o NOTE do topo deste arquivo).
import { renderOutputSpec, renderOutputSpecFor } from '@/lib/renderProfile'
// KINEO-MULTIFORMATO-2026-09-02 — geometria + layout por enquadramento.
import { aspectSpec, type AspectSpec } from '@/lib/aspect'
import { cinematicSceneSeconds, assertCinematicTimeline } from '@/lib/cinematic/timelineContract'
import { verifyObservedSpeech } from '@/lib/cinematic/speechContract'
import { probeMp4DurationSeconds } from '@/lib/mp4Duration'
import { falarNumerosParaTts } from '@/lib/falaNumeros' // KINEO-NUMEROS-FALADOS-0311 [TRAVA 8.2 — fundador 03/11: "vamos pegar todos esses defeitos que já são conhecidos e arrumar todos, universalizar"]: número por extenso só no que vai à TTS
import type { Kling4TrialEngine } from '@/lib/kling4TrialClaim'
import { duracaoUtilFilmagemOmni0612, limitarFimOmniMultiBloco0612 } from '@/lib/cinematic/omniMultiBlocoFim0612' // KINEO-OMNI-MULTIBLOCO-FIM-SEM-RECICLAR-0612
import { esticarAteAImagemOmni1112 } from '@/lib/cinematic/omniFimAteAImagem1112' // KINEO-FIM-ATE-A-IMAGEM-1112
import { imagemLentaParaOFim2412 } from '@/lib/cinematic/fimInteiroImagemLenta2412' // KINEO-FIM-INTEIRO-IMAGEM-LENTA-2412
import { vale2612, modoPara2612 } from '@/lib/cinematic/chaveCasa2612' // KINEO-FIM-CASA-2612
import { ORDEM_DO_FIM_2612, escalasDaPeca2612, pecasDoTrecho2612 } from '@/lib/cinematic/ordemDoFim2612' // KINEO-ORDEM-DO-FIM-2612
import { FOLGA_NO_FIM_2612, totalComFolga2612, velocidadeDoClipe2612, velocidadeQueGuardaAsEntradas2612 } from '@/lib/cinematic/folgaNoFim2612' // KINEO-FOLGA-NO-FIM-2612
import { RECUSA_NO_ESCALADOR_1112, recusaNoEscaladorLigada1112, type ModoRecusaNoEscalador1112 } from '@/lib/cinematic/corteFraseVoz1012' // KINEO-RECUSA-NO-ESCALADOR-1112
import { CORTE_FRASE_VOZ_1012, corteFraseVozLigado1012, cortarVozEmFraseInteira1012, primeiraFraseInteira1012, cortarVozNoTeto1012, frasesInteirasQueCabem1012, type ModoCorteFraseVoz1012 } from '@/lib/cinematic/corteFraseVoz1012' // KINEO-CORTE-FRASE-VOZ-1012
import { volumeDoClipeFalado2612 } from '@/lib/cinematic/volumeDaFala2612' // KINEO-VOLUME-DA-FALA-2612
import { looksLikeModelRefusal } from '@/lib/modelRefusal' // KINEO-CORTE-FRASE-VOZ-1012 v3 — na casa, a recusa do GPT é falha do escalador, não narração
export { CORTE_FRASE_VOZ_1012, corteFraseVozLigado1012, cortarVozEmFraseInteira1012, primeiraFraseInteira1012, cortarVozNoTeto1012, frasesInteirasQueCabem1012, type ModoCorteFraseVoz1012 }
// KINEO-CREDIT-STUCK-2026-08-08 — política única de 429 (fal + Creatomate).
import { CREATOMATE_SUBMIT_RATE_LIMIT, rateLimitWaitMs, sleep } from '@/lib/rateLimit'
import { selectPersonaForScript, describeVoiceSelection } from '@/lib/narration/niche-mapping'
import { splitIntoSections, hasViralSections } from '@/lib/narration/section-tts'
import {
  isElevenLabsEnabled,
  synthesizeWithElevenLabs,
  ELEVENLABS_DEFAULT_VOICE_ID,
} from '@/lib/narration/elevenlabs'
import { semAspasNaLegenda } from '@/lib/legendaSemAspas' // KINEO-LEGENDA-SEM-ASPAS-1111

const CREATOMATE_BASE = 'https://api.creatomate.com/v1'
// KINEO-ONE-WATERMARK-2026-08-07 — ONE brand element on a free render, and it
// is this one. The founder's screenshot of a freshly generated free video
// showed the same message stacked FOUR times: this burnt watermark, a "Made
// with Kineo" lockup in the 2.5s tail, the SAME lockup again over the first 2s,
// and a "usekineo.com" CTA also in the tail — all in the same top corner where
// the watermark already says the domain. His verdict was "não precisa de 3
// falando a mesma coisa". Decision: keep only the burnt,
// full-duration watermark. It is the only element that survives a re-upload,
// and the only one carrying an attributable destination — `/free` maps to
// app/free/route.ts, which stamps a first-touch source cookie and forwards to
// `/` with utm_source=watermark.
// CTA_TEXT, CTA_TAIL_SECONDS and INTRO_LOCKUP_SECONDS were deleted together
// with the elements they fed: nothing in this file emits a CTA tail any more.
const WATERMARK_TEXT = 'usekineo.com/free'
// Push #293 / Kineo-Audio-2026 — Background music volume + fades. Lowered
// 18%→12% so the narrator always dominates (InVideo/OpusClip sit music ~10-14%
// under a VO). Creatomate can't sidechain-duck, so a fixed low level plus a
// brief fade-in and a short fade-out is the closest clean approx.
// (PUSH #93 amended the fade-out: it no longer spans the whole CTA tail.)
const MUSIC_VOLUME = '12%'
const MUSIC_FADE_IN_SECONDS = 0.8
// PUSH #93 — MUSIC TAIL. Was 2.5s, i.e. exactly the length of the old 2.5s CTA
// tail, so the music bed hit silence precisely over the outro: the one frame we
// wanted the viewer to act on played at the quietest moment of the whole video
// — the inverse of the short-form pattern, where the bed carries the outro and
// only ducks out on the very last beat. 1.2s keeps the bed clearly audible
// through the closing words and still resolves to silence inside the timeline
// (the fade window is [totalDuration-1.2, totalDuration] and is additionally
// clamped to totalDuration/2, so it always starts AND completes before the last
// frame).
// KINEO-ONE-WATERMARK-2026-08-07 — the CTA tail element itself is gone, so this
// fade is now a pure audio resolve with no overlay to cooperate with. The 1.2s
// value is kept: it is about how music should end, not about the deleted CTA.
const MUSIC_FADE_OUT_SECONDS = 1.2
// Push #064 — yellow used for the per-caption highlight word overlay.
const HIGHLIGHT_COLOR = '#FFD700'

// ─── PUSH #93 — SHORTS SAFE-ZONE LAYOUT (1080×1920) ──────────────────────────
// YouTube's Shorts player draws its own UI over the frame. Measured bands:
//   • bottom ~380px  → everything below y ≈ 80% (1536px) is covered by the
//     title / channel row / progress bar / "Subscribe" strip.
//   • right ~90px    → x > ~990px is covered by like / comment / share / remix.
// Everything we want a human to READ must live above y=78% and inside x∈[90,990].
//
// The layout this file now emits (percentages of the 1920px height):
//
//   y   0.0% ─┬─ (top band 0–20%; PUSH #95 deleted the letterbox bar that used
//             │   to be drawn here — it never rendered. Text below is unmoved.)
//        5.0% │  WATERMARK "usekineo.com/free" font 40 + plate
//             │                                       band ≈  55–137px
//             │                                       [free render only, t=0→end]
//             │
//             │  KINEO-ONE-WATERMARK-2026-08-07 — the REST OF THE TOP BAND IS
//             │  NOW EMPTY. y 13% held "Made with Kineo" (tail + first 2s) and
//             │  y 18% held the "usekineo.com" CTA tail. Both were deleted: on
//             │  a ~35s Short, three overlays saying the same thing read as
//             │  clutter, and the watermark above already states the domain,
//             │  for the entire video, in the attributable `/free` form.
//             │  If anything is ever re-added here, redo the collision
//             │  arithmetic in the track 9 block — the watermark band bottom
//             │  is 137px and the caption top is 1350px.
//       20.0% ─┴─ (end of top band)
//       20.5%     … footage / color-grade overlays only …
//   ~70.3%    ┬─ CAPTION top — PUSH #94, single word @ hook font 104 (1350px).
//             │  Body font 86 tops out at 71.3% (1369px). Was ~61.3% when a
//             │  3-word chunk could wrap to 3 lines @ font 76; one word per
//             │  chunk effectively never wraps, so the band SHRANK even though
//             │  the font grew.
//             │  CAPTIONS — bottom-anchored (y_anchor 100%), so extra wrapped
//             │  lines grow UPWARD into empty footage, never downward.
//   78.0%    ─┴─ CAPTION_BOTTOM_Y — text-box floor, 1497.6px
//   80.0% ────── YouTube chrome starts (1536px; nothing readable below this).
//               The pill's 2% background_y_padding (38.4px) puts its bottom
//               edge at exactly 1536px — on the line, never below it.
//
// Horizontally: captions are 78% wide → x ∈ [119, 961]; with the pill's
// background_x_padding the darkened box still stays left of the 990px
// action-button column, so a caption can never sit under the like button.
// PUSH #94 — padding 2.5%→3%: worst case (one word filling the 842.4px box)
// spans [93.5, 986.5], still inside the 90px/990px guardrails. 4% would NOT be
// (it computes to [85.1, 994.9]) — see the note at background_x_padding.
// The watermark is a centered short string well inside that.
const CAPTION_BOTTOM_Y = '78%'   // bottom edge of the caption box (hard floor)
const CAPTION_WIDTH = '78%'      // keeps the pill left of the right-hand chrome

// ═══ KINEO-MULTIFORMATO-2026-09-02 — O LAYOUT SEGUE O QUADRO ══════════════
// Os números acima (78%/78%/62/76) foram calibrados para 1080×1920 contra o
// chrome do Shorts/TikTok — a aritmética inteira está no bloco SHORTS
// SAFE-ZONE acima. Em 16:9 esse chrome NÃO EXISTE: legenda a 78% flutuaria no
// meio do quadro, e a caixa de 78% de 1920px viraria uma faixa de 1498px.
// Então cada formato traz o seu layout (lib/aspect.ts) e este módulo passa a
// ler dali.
//
// POR QUE UMA VARIÁVEL DE MÓDULO E NÃO UM PARÂMETRO EM 7 CALL SITES:
// `buildCaptionElements` é chamada em 7 pontos dentro dos DOIS builders, e os
// dois são SÍNCRONOS de ponta a ponta (nenhum `await` entre a primeira e a
// última linha). Em Node isso significa que uma requisição nunca é
// interrompida no meio da montagem — não há como duas montagens intercalarem
// e trocarem o formato uma da outra. Cada builder fixa o valor na primeira
// linha e ele vale até o fim daquela montagem. Se algum dia um `await` entrar
// no meio de um builder, ISTO AQUI PRECISA VIRAR PARÂMETRO — está escrito
// para que a próxima pessoa saiba o que quebrou.
let ACTIVE_ASPECT: AspectSpec = aspectSpec('9:16')
// KINEO-IDIOMAS-15-2026-09-17 — fonte das legendas por idioma. Montserrat não tem devanágari nem árabe: hindi, árabe e
// urdu sairiam como caixas. Mesmo padrão do ACTIVE_ASPECT: a rota chama setActiveCaptionFont(language) logo antes de
// montar a fonte do Creatomate (síncrono, na mesma request). A marca d'água continua em Montserrat (texto latino).
let ACTIVE_CAPTION_FONT: string = DEFAULT_CAPTION_FONT
// KINEO-LEGENDA-RTL-2710 — idioma RTL do filme (ar/ur/he do catálogo): só decide quando o chunk não tem letra forte ("2024!"); texto com letra decide sozinho.
let ACTIVE_CAPTION_RTL = false // KINEO-LEGENDA-RTL-2710
// KINEO-LEGENDA-NEGACAO-0911 — a língua do filme decide a lista de negações da legenda (lib/legendaNegacao); mesmo padrão e mesma chamada do RTL acima. null = inglês, o padrão do produto.
let ACTIVE_CAPTION_IDIOMA: string | null = null // KINEO-LEGENDA-NEGACAO-0911
export function setActiveCaptionFont(language?: unknown): string {
  ACTIVE_CAPTION_FONT = captionFontFor(language)
  ACTIVE_CAPTION_RTL = isRtlLanguage(language) // KINEO-LEGENDA-RTL-2710 — mesma chamada, mesmo instante, mesma request
  ACTIVE_CAPTION_IDIOMA = typeof language === 'string' ? language : null // KINEO-LEGENDA-NEGACAO-0911
  return ACTIVE_CAPTION_FONT
}
function setActiveAspect(raw?: unknown): AspectSpec {
  ACTIVE_ASPECT = aspectSpec(raw)
  return ACTIVE_ASPECT
}
// PUSH #94 — ONE-WORD CAPTIONS. Tier-1 Shorts tools (Submagic / OpusClip /
// Revid) are recognisable above all else by active-word emphasis: exactly one
// word on screen at a time, swapping on the beat. With a chunk size of 1 every
// caption IS the active word, so we get that effect using the SAME single
// plain-text element we already ship — no rich-text spans, no second floating
// element. That distinction matters: Push #277 reverted a two-element per-word
// attempt (it rendered as two stacked subtitle lines) and Creatomate's inline
// colour markup is feature-gated across versions, so a malformed tag would
// render as literal `[color]` text. See the buildCaptionElements docstring.
// Revert = set this back to 3; it is the only knob.
//
// KINEO-CAPTION-PHRASE-2026-07-31 — 1 → 4, DECISÃO DO FUNDADOR APÓS TESTE REAL.
//
// O Joseph gerou um vídeo de 1 crédito em produção, assistiu, e pediu: "gostaria
// de deixar com 4-5 palavras com a fonte menor". Métrica de pipeline não enxerga
// "cansa o olho" — teste de fundador enxerga. O active-word de 1 palavra (#94) é
// a assinatura Submagic, mas em vídeos de 45s vira metrônomo: 100+ trocas de
// legenda por vídeo competindo com o footage.
//
// Por que 4 e não os 5 pedidos: na caixa de 78% (842px) a fonte 62 rende ~4
// palavras médias por linha; com 5 a quebra em 2 linhas vira frequente. 4 é o
// teto que mantém 1 linha na maioria dos chunks — e o fundador pediu "4-5",
// então 4 honra o pedido no limite seguro.
//
// A MELHORIA ESCONDIDA: quando o #94 escolheu 1 palavra, o corte por FRASE não
// existia. Desde 29/07 o chunker quebra em sentenceEnd + pausa audível ≥0.28s
// com maxWords como TETO (buildCaptionsFromWhisperWords). Com teto 4, os chunks
// caem em fronteiras naturais da fala — média real 3-4 palavras, nunca cortando
// frase no meio. É um caption de frase de verdade, não fatia cega de 4.
//
// A ênfase amarela (FAST_EMPHASIS_RE) volta a valer POR LINHA curta — uma linha
// com "$40,000" inteira em amarelo, o padrão pré-#94 que funcionava bem.
const CAPTION_WORDS_PER_CHUNK = 4
// KINEO-LEGENDA-LARGURA-3010 [TRAVA 8.2 — vai do fundador 30/10 "estão todos autorizados"] — revisor 29/10: "palavra longa
// sai da tela" (Seedance 1.5, b32f79f6). O tamanho da fonte era fixo (62; gancho 76) e o Creatomate não quebra DENTRO de uma
// palavra: em caixa alta ExtraBold cada letra ocupa ~0,72 em, então a 76 px uma palavra de 15+ letras passa dos 842 px da
// caixa de 9:16. Agora a fonte desce só o bastante para a MAIOR palavra do chunk caber (piso 36); o resto fica igual.
const LEGENDA_LETRA_EM = 0.72
const LEGENDA_FONTE_MINIMA = 36
export function fonteDaLegendaQueCabe(texto: string, tamanho: number, larguraQuadro: number, larguraCaixa: string): number {
  const maior = Math.max(0, ...String(texto ?? '').toUpperCase().split(/\s+/).map((p) => Array.from(p).length))
  const caixa = larguraQuadro * ((parseFloat(larguraCaixa) || 78) / 100) * 0.92 // a pílula tem respiro dos dois lados
  if (!maior || !Number.isFinite(caixa) || caixa <= 0) return tamanho
  const cabe = Math.floor(caixa / (maior * LEGENDA_LETRA_EM))
  return cabe >= tamanho ? tamanho : Math.max(Math.min(tamanho, LEGENDA_FONTE_MINIMA), cabe)
}
// KINEO-LEGENDA-FRASE-3010 — revisor 29/10: "frases partidas no meio" (0184481e). O teto de 4 palavras fechava o chunk em
// artigo/preposição ("THE MAN WALKED INTO | THE ROOM"): a palavra-função passa para o chunk seguinte, junto do que ela rege.
const LEGENDA_PALAVRA_FUNCAO = new Set(['the', 'a', 'an', 'of', 'to', 'in', 'on', 'at', 'for', 'with', 'and', 'or', 'but', 'from', 'by', 'into', 'his', 'her', 'their', 'my', 'your', 'its', 'our',
  'o', 'os', 'as', 'um', 'uma', 'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'nos', 'nas', 'e', 'ou', 'mas', 'por', 'para', 'com', 'seu', 'sua', 'meu', 'minha',
  'el', 'la', 'los', 'las', 'un', 'una', 'del', 'en', 'y', 'con', 'su', 'mi', 'al', 'le', 'les', 'des', 'du', 'et', 'der', 'die', 'das', 'und',
  // KINEO-LEGENDA-PREPOSICAO-0311 [TRAVA 8.2 — fundador 03/11, Canal do Revisor] — Tunguska (historyhideshere): o chunk fechou em
  // "THE SUN EXPLODED OVER" e a frase mudou de sentido. Preposição longa e conectivo também viajam com o que regem, nas 5 línguas.
  'over', 'under', 'above', 'below', 'across', 'through', 'after', 'before', 'about', 'around', 'against', 'between', 'toward', 'towards', 'without', 'within', 'near', 'like', 'than', 'that', 'as',
  'sobre', 'sob', 'entre', 'até', 'contra', 'sem', 'desde', 'após', 'como', 'que', 'bajo', 'hasta', 'sin', 'hacia', 'tras', 'sur', 'sous', 'avec', 'sans', 'pour', 'dans', 'par', 'vers',
  'über', 'unter', 'mit', 'von', 'zu', 'im', 'am', 'auf', 'für', 'aus', 'nach', 'bei', 'ein', 'eine', 'den', 'dem'])
// KINEO-LEGENDA-NOME-NUMERO-0311 [TRAVA 8.2 — fundador 03/11, Canal do Revisor (hansak.th, Petrov 1983)] — "STOPPED WORLD WAR | 3 BY
// DOING NOTHING" e "A POSSIBLE WORLD | WAR 3 YET": nome próprio seguido de número (World War 3, Apollo 11, Boeing 747, Louis XIV) é
// uma coisa só. Quando o pedaço fecha pelo teto e o PRÓXIMO token é número, as até 2 palavras finais com inicial maiúscula descem
// e abrem o pedaço seguinte junto com o número. Devolve quantas descem (0 = nada muda). Pura.
const LEGENDA_NUMERO_RE = /^(?:\d[\d.,:]*(?:st|nd|rd|th|s)?|[IVXLC]{2,6})[\p{P}]*$/u
export function palavrasDoNomeAntesDoNumero(atual: readonly { word?: string }[], proximo: string | undefined): number {
  if (!proximo || !LEGENDA_NUMERO_RE.test(proximo.trim())) return 0
  let n = 0
  for (let i = atual.length - 1; i >= 0 && n < 2; i--) {
    const w = String(atual[i]?.word ?? '').trim()
    if (!/^\p{Lu}[\p{L}'’-]*$/u.test(w)) break
    n++
  }
  return n > 0 && n < atual.length ? n : 0
}
export function terminaEmPalavraFuncao(palavra: string): boolean {
  return LEGENDA_PALAVRA_FUNCAO.has((palavra ?? '').toLowerCase().replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, ''))
}
// PUSH #94 — font sizes retuned for the one-word line. At 62 a lone word looked
// small and lost the "punch" the effect depends on; a single word also has ~3x
// the horizontal room a 3-word line had, so it can afford the size. Safe zone
// re-verified (pill is bottom-anchored, so a bigger font grows UPWARD only):
//   body 86 → line box 86*1.05 = 90.3px + 2*38.4px y-padding = 167.1px tall
//             → pill spans 1368.9px … 1536.0px  (71.3% … 80.0%)
//   hook 104 → line box 109.2px + 76.8px = 186.0px tall
//             → pill spans 1350.0px … 1536.0px  (70.3% … 80.0%)
// The pill FLOOR is unchanged at 1536px (y 78% + 2% y-padding) because neither
// y, y_anchor nor background_y_padding moved — it still lands exactly on, and
// never below, the 1536px line where YouTube's chrome starts. The worst-case
// TOP is now ~70% versus the old documented 61.3% (3 wrapped lines @ 76), i.e.
// the caption band got strictly SMALLER: one word almost never wraps.
// KINEO-CAPTION-PHRASE-2026-07-31 — 86/104 → 62/76: o EXATO par que o PUSH #93
// validou matematicamente para linhas multi-palavra nesta mesma caixa
// (worst case 3 linhas @76 → topo em 61.3%, piso intacto em 1536px; a caixa é
// bottom-anchored, então wrap cresce para CIMA, nunca sobre o chrome do
// YouTube). Nenhuma conta nova precisou ser feita — voltamos para dentro de um
// envelope já provado. 86/104 eram dimensionados para UMA palavra ocupar a
// largura; com 4 palavras estourariam a caixa em todo chunk.
const CAPTION_FONT_SIZE = 62
const CAPTION_HOOK_FONT_SIZE = 76
// PUSH #93 — chunks starting inside this window get the hook treatment.
const CAPTION_HOOK_WINDOW_SECONDS = 2

// ── Fast Mode v2 (02/07) — ALL constants below are GATED to quality==='fast'
// (free stock pipeline). AI Gen / avatar / legacy modes keep their exact
// pre-existing pacing, animation and caption behavior. Easy to tune here.
// (a) RITMO — cut cadence band: each clip slot lasts 2.5–4s (viral edit rhythm).
const FAST_MIN_CUT_SECONDS = 2.5
// KINEO-1-CINEMA-2026-09-02 — teto 4 → 4.5: um plano que "assenta" por meio
// segundo a mais, com o push-in desacelerando, le como filme e nao como slide.
// O piso continua 2.5 (o ritmo viral nao muda; so o corte mais longo ganhou ar).
const FAST_MAX_CUT_SECONDS = 4.5
// KINEO-1-CINEMA-2026-09-02 — barras de cinema (letterbox) no Kineo 1. O Kineo 1
// e o motor de 59% dos primeiros videos (14d) e a comparacao do cliente e com
// filme gerado por IA. Duas faixas pretas finas (6% cada) em cima e embaixo
// sao o sinal visual mais barato e mais reconhecido de "cinema" num Short —
// e PODEM ser shapes: PUSH #95 tirou as barras antigas porque nao tinham
// `path` (nunca desenharam) e porque eram 20%×2 = 40% do quadro. Aqui: 6%,
// com `path: RECT_PATH` (o mesmo da base preta da track 1), e a legenda
// (y 78%, ancora 100%) e a marca d'agua (y 5%) ficam onde estao — a marca
// passa a sentar na barra de cima, mais legivel. 0 desliga.
const FAST_LETTERBOX_PCT = 6
// KINEO-1-CINEMA-2026-09-02 — abertura do filme: fade do preto no 1o corte
// (mesma propriedade/valor que o builder hollywood usa em compose.ts ~2885).
const FAST_OPENING_FADE_SECONDS = 0.5
// KINEO1-CROSSFADE-2026-09-18 — fundador (18/09 03:31): "as imagens estão sem fade". Os cortes do Kineo 1 eram
// colados a seco (0,06 s de sobreposição, transição nenhuma). Agora cada clipe a partir do 2º ENTRA com o mesmo
// `enter_transition: fade` que a abertura já usa em produção desde 02/09 (única propriedade de transição
// exercitada), e o clipe anterior fica 0,25 s a mais na pista para os dois se cruzarem (crossfade), não um
// mergulho no preto. Interruptor: KINEO_FAST_CROSSFADE=off volta ao corte seco.
const FAST_CROSSFADE_SECONDS = 0.25
const FAST_CROSSFADE_ENABLED = !['0', 'false', 'no', 'off'].includes((process.env.KINEO_FAST_CROSSFADE ?? '').trim().toLowerCase())
// (b) MOVIMENTO — Ken Burns pattern cycled per cut: center push-in, pull-back,
// then off-center push-ins (anchored left/right) that read as subtle lateral
// pans. Same proven Creatomate 'scale' animation type as #292, only varied.
const FAST_KEN_BURNS_PATTERN = [
  { from: '100%', to: '108%', xAnchor: '50%' }, // push-in, centered
  { from: '108%', to: '100%', xAnchor: '50%' }, // pull-back, centered
  { from: '100%', to: '110%', xAnchor: '38%' }, // push-in anchored left → pan-right feel
  { from: '100%', to: '110%', xAnchor: '62%' }, // push-in anchored right → pan-left feel
] as const
// (d) LEGENDAS — caption chunks carrying money/percent/big-number/power words
// render in HIGHLIGHT_COLOR (yellow pop); rest stay white. Whole-line color
// (not per-word layering) on purpose — see #277 regression note.
// PUSH #94 — with CAPTION_WORDS_PER_CHUNK = 1 the "whole line" IS the single
// word, so this now yellows EXACTLY the money/power word and nothing else —
// the per-word pop #277 had to abandon, reached without any layering.
const FAST_EMPHASIS_RE =
  /(\$[\d.,]+|\d+(\.\d+)?%|\b\d{3,}\b|\b(million|billion|trillion|secret|never|banned|hidden|illegal|forbidden|richest|poorest|deadliest|shocking|insane|free)\b)/i
// Push #049 — bucket name lives here so we never typo it across the
// upload + URL-build code paths. If we ever rename the bucket, change
// this single constant.
export const VOICEOVER_BUCKET = 'voiceovers' // (feature/ai-avatar touches this module)

export interface ComposeInputs {
  clipUrls: string[]
  voiceoverUrl: string
  /**
   * The narration text that the captions should be derived from. Push #031
   * fixed caption sync — captions are now segments of the actual spoken
   * script (one sentence per segment) rather than the visual scene
   * descriptions, so what the viewer reads matches what the narrator says.
   */
  voiceoverScript: string
  captionLanguage?: string
  /**
   * Legacy: short caption strings (typically derived from scene visual
   * prompts). Used ONLY as a fallback when `voiceoverScript` is empty or
   * cannot be segmented.
   */
  sceneCaptions: string[]
  duration: number
  /**
   * Push #445 — render quality/engine ('fast' | 'cinematic_ai' | 'cinematic_kling' | ...).
   * Controls clip pacing: AI-generated clips are unique ~10s generations, so each
   * one is allowed to fill up to ~10s (so 6–9 clips cover a 60–90s video with NO
   * repetition). Fast stock keeps the tighter 6s slots for frequent cuts. Optional;
   * falls back to Fast pacing when absent.
   */
  quality?: string
  /**
   * Push #158 — real measured duration (seconds) of the generated TTS mp3.
   * The caption window is sized to this instead of the requested duration,
   * which assumed a fixed 2.5 words/sec pace the real audio never matched.
   * Optional: when absent the window falls back to the requested duration.
   */
  realAudioDuration?: number
  /** Server verified Seedance 1.5 / 15s claim only (FILME15-PERFEITO-2610). */
  seedanceShortFilm?: boolean
  /** KINEO-OMNI-MULTIBLOCO-FIM-SEM-RECICLAR-0612 — claim assinado do despacho Gemini Omni em blocos: termina no fim da filmagem útil ou da voz, sem TIKTOK-61 nem reciclagem do bloco 1. */
  omniMultiBloco?: boolean
  corte0101?: number
  /** KINEO-FIM-CASA-2612 — o filme é da conta da casa: valem as peças do fim que ainda estão em 'casa'. Só o servidor diz. */
  fimDaCasa2612?: boolean
  narracaoPronta2912?: boolean
  /** Verified first-free-film trial only; never read from request body. */
  kling4TrialEngine?: Kling4TrialEngine | null
  /** KINEO-FALA-DOS-PERSONAGENS-2511 — o clipe do grátis traz a FALA dos personagens no áudio do motor (o Gemini entregou o pedido falado): o clipe com o som,
   *  sem a narração por cima, sem música, o filme com os 15 s do clipe. Só vale no grátis do Kling 4 com UM clipe; ausente/false = o de hoje, byte a byte. */
  falaDoMotor?: boolean
  /** KINEO-FALA-LONGA-30-2412 — o filme falado em DOIS clipes: o tamanho de cada um e onde o 2º entra (lib/cinematic/falaLonga30_2412, emendaDaFalaLonga2412). Imagem em
   *  corte seco, o som dos dois cruzado no silêncio. Só com falaDoMotor e exatamente dois clipes; ausente = o de hoje, byte a byte. */
  falaLonga?: { clipes: [number, number]; cruzamento: number; inicio2: number; total: number } | null
  /** KINEO-VOLUME-DA-FALA-2612 — o som de cada clipe falado já em -14 LUFS (lib/cinematic/volumeDaFala2612), na ordem dos clipes. Vem um por clipe = o clipe fica mudo e este som toca no
   *  mesmo tempo; ausente = o som do clipe. */
  falaNivelada?: ReadonlyArray<string> | null
  /** KINEO-VOLUME-DA-FALA-2612 — sem o som nivelado: quanto cada clipe pode subir pelo pico MEDIDO dele, em % (100 a 200). Ausente = 100%. */
  volumeDaFala?: ReadonlyArray<number> | null
  /** KINEO-K4-GRATIS-20S-1711 — segundos do clipe único do Kling 4 grátis, lidos do claim assinado (kling4TrialClipSecondsFromClaim); ausente = 15. */
  kling4TrialClipSeconds?: number | null
  /**
   * Push #175 — optional pre-computed word-level timing from Whisper
   * transcription. Each entry aligns with the corresponding caption segment
   * produced by buildCaptionSegments(voiceoverScript, 7). When present, the
   * caption builder uses these exact timestamps instead of the proportional
   * word-count approximation, eliminating caption/narrator desync.
   * @deprecated in Push #258 — prefer whisperWords for drift-free captions
   */
  whisperTimings?: Array<{ time: number; duration: number }>
  /**
   * Push #258 — raw Whisper word-level timestamps. When present, captions are
   * built DIRECTLY from these words (grouped into ≤7-word chunks) rather than
   * mapping script-text segments to Whisper timing. This eliminates the word-
   * count drift bug where numbers spoken differently by TTS (e.g. "63%" as
   * "sixty three percent") caused captions to desync from the narrator's voice.
   */
  whisperWords?: WhisperWord[]
  /**
   * Push #293 — Optional background music URL (Pixabay phonk/motivational).
   * When present, added as track 8 at MUSIC_VOLUME volume, looping under the
   * voiceover for the full video duration. Volume is kept low so the narrator
   * stays clear and dominant.
   */
  musicUrl?: string | null
  /**
   * #384 — when true, burn a "Kineo" watermark into the final render.
   * Used ONLY for the free AI-Generate trial; paid renders pass false/undefined.
   * The decision is made server-side in /api/compose (never trusts the client).
   */
  watermark?: boolean
  /**
   * #482 — used to append a "Made with Kineo" end card plus a "usekineo.com"
   * CTA in the final 2.5s window (and, after PUSH #100, a second copy of the
   * lockup over the first 2s).
   *
   * KINEO-ONE-WATERMARK-2026-08-07 — THIS OPTION NO LONGER HAS ANY VISUAL
   * EFFECT. The founder saw a fresh free render carrying three overlays that
   * all said the same thing and ruled that a free video keeps exactly ONE brand
   * element: the burnt, full-length watermark gated by `watermark` above. Every
   * element this flag used to draw was deleted from BOTH builders.
   *
   * It is deliberately still ACCEPTED rather than removed, because callers pass
   * it today — app/api/compose/route.ts:1455 and :1920, and
   * app/api/compose/unlock/route.ts:512 (endCard:false on the paid re-render).
   * Keeping the property leaves those call sites type-checking unchanged. It is
   * intentionally NOT destructured in either builder: nothing reads it, so an
   * unused local can never mask a half-finished re-wiring.
   */
  endCard?: boolean
  /**
   * AI Avatar (feature/ai-avatar) — public URL of the VEED Fabric talking-head
   * MP4. When present the avatar becomes the MAIN video track (muted — the
   * voiceover track stays the single audio source; VEED lip-synced to that
   * exact mp3, so starting both at t=0 keeps lips and audio in sync) and the
   * stock clips become periodic full-frame CUTAWAYS instead of the base
   * timeline. Captions / CTA / music / watermark behave exactly as usual.
   */
  avatarUrl?: string | null
  /**
   * Face-app wave 1 (12/06) — Hook Avatar mode. When set (> 2), the avatar MP4
   * covers ONLY [0, avatarHookSeconds] (it was lip-synced to a byte-slice of
   * the narration head, so lips stay locked) and the stock clips tile the rest
   * of the timeline exactly like the standard mode. null/undefined = the
   * legacy full-length avatar with periodic cutaways.
   */
  avatarHookSeconds?: number | null
  /**
   * KINEO-MULTIFORMATO-2026-09-02 — enquadramento do master. Ausente = '9:16'
   * (todo caminho existente). Define geometria do output E o layout de
   * legenda/marca d'água/letterbox (lib/aspect.ts).
   */
  aspect?: string | null
  /**
   * KINEO-KLING25-PLANOS-5S-2026-09-28 — segundos REAIS de cada clipe (o que foi pedido à fal: 5 ou 10 no Kling 2.5),
   * alinhados a `clipUrls`. Quem passa é só o /api/compose, lido do claim ASSINADO (lib/cinematic/klingShots
   * alignSignedClipSeconds) — nunca do corpo do cliente. Com ele, nenhum clipe ocupa na tela mais do que tem
   * (trim_start + duração ≤ segundos do clipe: plano de 5 s nunca vira slot de 10 s repetindo quadros). Ausente,
   * tamanho diferente de clipUrls ou valor inválido = a montagem de sempre, byte a byte (AI_CLIP_LEN 10/8).
   */
  clipSeconds?: number[] | null
  /**
   * KINEO-KLING25-PLANOS-5S-2026-09-28 (revisão adversarial) — onde a fala de CADA clipe começa: `wordStarts` (um por
   * clipe, alinhado a `clipUrls`) indexa `narrationWords` (a narração assinada, separada por espaço). Vem do mesmo claim
   * ASSINADO que `clipSeconds` (lib/cinematic/klingShots alignSignedClipPlan). Com ele, cada plano entra no instante em
   * que a SUA fala começa (clipSpeechAnchors) em vez de numa fatia de tempo cega à cena. Ausente = a linha do tempo por
   * nível d'água (só respeita o comprimento de cada clipe).
   */
  clipSpeech?: { narrationWords: string[]; wordStarts: number[] } | null
}

export interface CreatomateRenderState {
  status: 'planned' | 'waiting' | 'transcribing' | 'rendering' | 'succeeded' | 'failed' | 'cancelled' | 'unknown'
  progress: number
  url: string | null
  snapshotUrl: string | null
  error: string | null
  /** ⚠️ KINEO-DURACAO-REAL-2026-08-20 — a duração do ARQUIVO, vinda do
   *  Creatomate. Até hoje a tabela `videos` guardava a duração PEDIDA (e, no
   *  caminho do cron de resgate, um fallback cravado de 30), então o painel
   *  dizia 30s para um vídeo de 65s. Isso não é cosmético: foi com esse campo
   *  que eu concluí (errado) que o Seedance entregava 49s e não monetizava.
   *  Medindo os arquivos: 62,9s · 62,5s · 61,5s · 65,0s. O produto sempre
   *  esteve certo; o registro é que mentia — e métrica que mente produz
   *  decisão errada, que é o defeito mais caro que existe. */
  durationSeconds: number | null
  /** Provider precision retained for the strict free15 <14s gate. */
  exactDurationSeconds?: number | null
}

// Push #234 — calibrated to the REAL TTS pace. OpenAI tts-1 (onyx) speaks at
// ~4.0 words/second, so a script must contain ~duration × 4.0 words for the
// narration to actually fill the requested duration. The old 2.5 wps figure
// produced scripts that finished ~40% early, which (because the final video
// length tracks the audio length) made every "45s" video come out ~27s.
// Keep this in lockstep with durationPlanFor() in lib/openai.ts so the
// analyze-idea script and the scale target agree (and scaleVoiceoverScript's
// ±15% short-circuit usually skips an extra rewrite).
// Push #295 — recalibrated to tts-1-hd actual pace (~3.1 wps).
// Push #292 upgraded the TTS model from tts-1 → tts-1-hd but this constant
// was never updated. tts-1-hd speaks noticeably slower (~3.1 wps vs ~4.0 wps),
// so scripts sized at 4.0 wps were ~29% too long → every "45s" video came out
// ~1:06. Dropping to 3.1 keeps generated audio in the requested window.
const TTS_WORDS_PER_SECOND = 3.1
export function targetWordCount(duration: number): number {
  const seconds = Math.max(5, Math.min(120, Math.round(duration)))
  return Math.round(seconds * TTS_WORDS_PER_SECOND)
}

/**
 * Rewrite a voiceover script so it lands close to the target word count.
 * Falls back to a hard word-slice if the model call fails — we never want
 * compose to die because of a script-scaling step.
 */
export async function scaleVoiceoverScript(rawScript: string, targetWords: number, opts?: { teto?: number | null; contaDaCasa?: boolean; modoCorteFrase?: ModoCorteFraseVoz1012; modoRecusa?: ModoRecusaNoEscalador1112 }): Promise<string> {
  const cleanInput = (rawScript ?? '').trim()
  if (!cleanInput) return ''
  const corteFraseAtivo1012 = corteFraseVozLigado1012(opts?.modoCorteFrase ?? CORTE_FRASE_VOZ_1012, opts?.contaDaCasa === true) // KINEO-CORTE-FRASE-VOZ-1012
  // KINEO-RECUSA-NO-ESCALADOR-1112 — a recusa do GPT nunca vira narração: com o corte (casa, v3) ou com a chave própria (cliente). Ligada, a recusa segue o
  // caminho da falha do GPT daquela conta; desligada (cliente com a chave em 'internal' ou 'off'), byte a byte o de antes.
  const recusaBarrada1112 = corteFraseAtivo1012 || recusaNoEscaladorLigada1112(opts?.modoRecusa ?? RECUSA_NO_ESCALADOR_1112, opts?.contaDaCasa === true)

  const words = narrationTokens(cleanInput) // KINEO-IDIOMAS-FORMATOS-2410
  // If already close to target (±15%), don't bother round-tripping to OpenAI.
  // KINEO-VOZ-NAO-ARRASTA-2026-09-15 — faixa assimétrica: acima do alvo até +15 % o filme só fica um pouco
  // mais longo (bom, fundador 02/09); abaixo de 92 % a voz seria arrastada pelo corretivo do compose
  // (Kling 976eb60d: 119/138 = 86 % passava aqui e a voz saiu a 0,73). Faltando palavras, o corpo é
  // EXPANDIDO sem inventar acontecimentos (prompt de fidelidade abaixo), nunca reescrito.
  const lo = Math.floor(targetWords * 0.92)
  // R17 (ensaio do Veo, 15/09): 162 palavras para 138 (+17 %) reprovava por "o compose REESCREVE" — reescrever a narração
  // sob clipes pagos para as frases originais é o defeito do Kineo 1 de ontem; passar do alvo é bom (fundador 02/09) e o
  // corretivo acelera a voz até 1,3. Acima do alvo, o escalador só condensa além de +25 %.
  // KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 [CEO 09/12] — no filme em blocos ao Gemini a imagem acaba antes: acima do teto (imagem útil − 0,5 s na
  // régua medida, lib/cinematic/reguaMultiBloco0912) a voz passa da imagem e o fim é cortado; ali o escalador condensa ao alvo. Sem teto = a faixa de sempre.
  const teto = typeof opts?.teto === 'number' && Number.isFinite(opts.teto) && opts.teto > 0 ? Math.floor(opts.teto) : null
  const hi = Math.ceil(targetWords * 1.25)
  if (words.length >= lo && words.length <= (teto != null ? Math.min(hi, teto) : hi)) return cleanInput
  const expandir = words.length < lo
  // KINEO-CORTE-FRASE-VOZ-1012 v4 [VOLTA kineo 3d 11/12 06:30] — na casa, a resposta ACEITA do GPT também respeita o limite: ele devolve "about N" e já
  // mandou 48 para alvo 32 e teto 37 (a 2ª passada pediu de novo e veio 48). Limite = a mesma faixa do atalho acima (+25 % do alvo, e o teto quando há).
  // Acima dele, o corte de sempre do v3 (cortarVozNoTeto1012: do começo, frase inteira primeiro; o gancho fica). Fora da casa: byte a byte como antes.
  const limite1012 = teto != null ? Math.min(hi, teto) : hi
  const noLimite1012 = (t: string): string => (corteFraseAtivo1012 && narrationTokens(t).length > limite1012 ? cortarVozNoTeto1012(t, limite1012) : t)

  // ── Protect the HOOK ──────────────────────────────────────────────────────
  // The crafted first sentence is the single biggest retention driver, so we do
  // NOT let the rescale rewrite it. Isolate the opening sentence and rescale
  // ONLY the body, then re-attach the verbatim hook. If we can't cleanly split
  // the first sentence, we still instruct the model to preserve the opening
  // line word-for-word (fallback below).
  const hookMatch = cleanInput.match(/^\s*([\s\S]+?[.!?]["'”’)\]]?)(\s+|$)/)
  const hook = hookMatch ? hookMatch[1].trim() : ''
  const body = hook ? cleanInput.slice(hookMatch![0].length).trim() : ''
  const hookWords = hook ? narrationWordCount(hook) : 0

  // Only take the isolate-and-rescale-body path when there's a real hook AND a
  // real body to rescale (a single-sentence script has nothing to pad/trim).
  if (hook && body && hookWords < targetWords) {
    const bodyTargetWords = Math.max(8, targetWords - hookWords)
    try {
      const { openai } = await import('@/lib/openai')
      const completion = await openai.chat.completions.create(
        {
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: expandir
                ? 'You are a script editor. You EXPAND the BODY of a narration to a precise word count WITHOUT changing its story: keep every sentence, event, fact, name, number and place, in the same order; never add new events, places, dates, years, times, numbers or claims; add only sensory and descriptive detail to sentences that already exist. The opening hook is fixed and provided only for context — do NOT repeat it or reference it. Reply with the expanded body text only — no quotes, no markdown, no scene labels, no stage directions.'
                : 'You are a viral short-form scriptwriter. You rewrite the BODY of a script to a precise word count while keeping the core idea and ending on a strong payoff line. The opening hook is fixed and provided only for context — do NOT repeat it or reference it. Reply with the rewritten body text only — no quotes, no markdown, no scene labels, no stage directions.',
            },
            {
              role: 'user',
              content: expandir
                ? `The video opens with this fixed HOOK (already spoken, do not rewrite or repeat it):\n"${hook}"\n\nExpand ONLY the BODY that follows the hook so the body reads as about ${bodyTargetWords} words (±10%). Keep every sentence and its order; add descriptive detail, never new events, facts, places, dates or numbers. Plain prose only.\n\nBODY:\n${body}`
                : `The video opens with this fixed HOOK (already spoken, do not rewrite or repeat it):\n"${hook}"\n\nRewrite ONLY the BODY that follows the hook so the body reads as about ${bodyTargetWords} words (±10%). It must flow naturally straight after the hook and end on a strong payoff line. Plain prose only.\n\nBODY:\n${body}`,
            },
          ],
          temperature: 0.7,
          max_tokens: Math.min(800, Math.max(120, bodyTargetWords * 4)),
        },
        { timeout: 20000 }
      )
      const scaledBody = completion.choices[0]?.message?.content?.trim() ?? ''
      if (scaledBody && !(recusaBarrada1112 && looksLikeModelRefusal(scaledBody))) return noLimite1012(`${hook} ${scaledBody}`.trim()) // KINEO-CORTE-FRASE-VOZ-1012 v3: recusa na casa → fallback; v4: gancho + corpo no limite
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('[compose] scaleVoiceoverScript (body-only) failed, falling back:', msg)
    }

    // Body-only fallback — naive truncate/pad of the BODY, hook kept verbatim.
    const bodyWords = narrationTokens(body) // KINEO-IDIOMAS-FORMATOS-2410
    if (hookWords + bodyWords.length > targetWords) {
      if (corteFraseAtivo1012) {
        const bodyCortado = cortarVozEmFraseInteira1012(body, targetWords - hookWords) || frasesInteirasQueCabem1012(body, targetWords - hookWords) // v3: sem fragmento no corpo — só frase inteira; nada cabe = o gancho sozinho; KINEO-CORTE-FRASE-VOZ-1012 v3: gancho + corpo nunca passam de targetWords (o piso de 8 do corpo furava o teto)
        return bodyCortado ? `${hook} ${bodyCortado}`.trim() : hook
      }
      return `${hook} ${joinNarrationTokens(bodyWords.slice(0, bodyTargetWords))}`.trim()
    }
    return cleanInput
  }

  // ── Fallback path: can't isolate a hook → rewrite whole script but INSTRUCT
  // the model to keep the opening line word-for-word. ───────────────────────
  try {
    const { openai } = await import('@/lib/openai')
    const completion = await openai.chat.completions.create(
      {
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: expandir
              ? 'You are a script editor. You EXPAND a narration to a precise word count WITHOUT changing its story: keep every sentence, event, fact, name, number and place, in the same order; never add new events, places, dates, years, times, numbers or claims; add only sensory and descriptive detail to sentences that already exist. You NEVER change the opening line — the first sentence must appear verbatim, word-for-word, exactly as given. Reply with the script text only — no quotes, no markdown.'
              : 'You are a viral short-form scriptwriter. You rewrite scripts to a precise word count while keeping the core idea and a strong CTA. You NEVER change the opening line — the first sentence must appear verbatim, word-for-word, exactly as given. Reply with the script text only — no quotes, no markdown.',
          },
          {
            role: 'user',
            content: expandir
              ? `Expand this voiceover script so it reads as ${targetWords} words (±5%). CRITICAL: keep the FIRST SENTENCE exactly as written, word-for-word. Keep every sentence and its order; add descriptive detail, never new events, facts, places, dates or numbers. Plain prose only — no scene labels, no stage directions.\n\nSCRIPT:\n${cleanInput}`
              : `Rewrite this voiceover script so it reads as ${targetWords} words (±5%). CRITICAL: keep the FIRST SENTENCE exactly as written, word-for-word — it is the hook and must not change. Only adjust everything after it. Keep the payoff in the middle and end with a strong payoff line. Plain prose only — no scene labels, no stage directions.\n\nSCRIPT:\n${cleanInput}`,
          },
        ],
        temperature: 0.7,
        max_tokens: Math.min(800, Math.max(120, targetWords * 4)),
      },
      { timeout: 20000 }
    )
    const scaled = completion.choices[0]?.message?.content?.trim() ?? ''
    if (scaled && !(recusaBarrada1112 && looksLikeModelRefusal(scaled))) return noLimite1012(scaled) // KINEO-CORTE-FRASE-VOZ-1012 v3: recusa na casa → fallback; v4: no limite
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[compose] scaleVoiceoverScript failed, falling back:', msg)
  }

  // Fallback — naive truncate / pad.
  if (words.length > targetWords) {
    if (corteFraseAtivo1012) return cortarVozNoTeto1012(cleanInput, targetWords) // KINEO-CORTE-FRASE-VOZ-1012 v3: nunca passa do teto (era `cortado || 1ª frase || texto inteiro` → 115 palavras)
    return joinNarrationTokens(words.slice(0, targetWords))
  }
  return cleanInput
}

// Kineo-Audio-2026 — cheap length prediction from word count, used to skip the
// corrective TTS re-synthesis when the script is already sized correctly (see
// TTS_WORDS_PER_SECOND). Mirrors targetWordCount's calibration in reverse.
export function predictTtsSecondsFromWords(words: number): number {
  const n = Number.isFinite(words) && words > 0 ? words : 0
  return n / TTS_WORDS_PER_SECOND
}

// Push #234 — `speed` lets the compose route nudge narration length to the
// requested duration after measuring the first pass. tts-1 accepts 0.25–4.0
// (1.0 = natural). duration scales as 1/speed, so speed<1 lengthens and
// speed>1 shortens. We clamp to a natural-sounding band before sending.
//
// Narration Engine (Phase 1) — `vertical` enables automatic persona selection.
// When provided, generateTTS picks the OpenAI TTS voice and base speed that
// best match the content niche (mystery→onyx slow, finance→onyx normal,
// curiosities→fable fast, geography→echo measured, etc.).
// When absent, falls back to the legacy onyx/1.0 behaviour.
// KINEO-VOZ-PISO-PERSONA-1112 [VOLTA do kineo 3d 11/12 18:07, FILA-DO-GPT 3317; CEO 19:06] — a velocidade da persona que o generateTTS
// APLICA ao texto que recebe: a MESMA seleção dele (texto limpo pelo mesmo stripScriptMarkers/salvage, persona só com vertical; sem
// vertical a persona não entra = 1). O piso efetivo da voz (voz lenta e corretivo) usa ESTA, não a da régua: a régua escolhe a persona sobre
// o roteiro antes do escalador, e quando o texto escalado cai noutra persona o pedido real passava do piso (0,8464 com o evento dizendo 0,9568).
export function velocidadeDaPersonaNaTts1112(
  script: string,
  vertical?: string,
  userTier: 'free' | 'premium' | 'cinematic' = 'free',
  language: NarrationLanguage = 'en',
  genero?: GeneroDoNarrador | null,
): number {
  if (!vertical || usaVozGemini2212(language)) return 1 // VOZ-GEMINI-2212 — a voz Gemini não leva a velocidade da persona
  const cleaned = stripScriptMarkers(script) || salvageScriptNarration(script)
  try { const v = selectPersonaForScript(cleaned, vertical, userTier, language, genero).defaultSpeed; return Number.isFinite(v) && v > 0 ? v : 1 } catch { return 1 }
}

/** VOZ-INGLES-TEMPO-2612 — a fala deste pedido foi medida na voz de antes: toda gravação dele sai nela, mesmo que a Gemini volte. A montagem regrava em vários pontos, e nenhum pode trocar de voz no meio.
 *  Vale só para o pedido em curso (AsyncLocalStorage): outro filme, com o mesmo texto, não sabe disto. */
const pedidoNaReserva2612 = new AsyncLocalStorage<true>()
export const prenderNaReserva2612 = (): void => pedidoNaReserva2612.enterWith(true)
/** VOZ-GEMINI-2212 — os áudios que saíram na voz de antes no lugar da Gemini: nunca são guardados com o nome dela. */
const vozesDaReserva2212 = new WeakSet<Buffer>()
/** FALA-QUE-CABE-2712 — as vozes de pausas apertadas (filme grátis de 15 s), guardadas em chave própria. A montagem de um filme medido assim prende o pedido no mesmo tempo: toda regravação dele aperta igual. */
const vozesApertadas2712 = new WeakSet<Buffer>()
export const foiApertada2712 = (audio: Buffer): boolean => vozesApertadas2712.has(audio)
const pedidoNoTempo2712 = new AsyncLocalStorage<number>()
export const prenderNoTempo2712 = (segundos: number): void => pedidoNoTempo2712.enterWith(segundos)

export async function generateTTS(
  script: string,
  speed = 1.0,
  vertical?: string,
  userTier: 'free' | 'premium' | 'cinematic' = 'free',
  language: NarrationLanguage = 'en', // KINEO-IDIOMAS-15
  genero?: GeneroDoNarrador | null, // KINEO-FILTROS-2-3-0112 (c) — o gênero do narrador pedido (assinado no claim); sem ele, a voz de sempre
  opcoes?: { novaTomada?: boolean; prazoMs?: number; reserva?: boolean; semVolume?: boolean; caberEm?: number /* FALA-QUE-CABE-2712 */ }, // VOZ-GEMINI-2212 — só a voz Gemini usa · KINEO-VOLUME-DA-VOZ-2412 — semVolume: a gravação como a OpenAI entrega
): Promise<Buffer> {
  // Push #236 — last line of defense: strip any residual script markers /
  // directives so the narrator can never speak "[Pexels: ...]" or a "speed:"
  // line, no matter what upstream produced `script`. Idempotent on clean text.
  // KINEO-ESTORNO-NARRACAO-2026-10-13 — a MESMA escada do /api/compose (estrito → tolerante). O estrito trata como
  // "cabeçalho em MAIÚSCULAS" toda linha com letra latina maiúscula e nenhuma minúscula latina: um roteiro em urdu [KINEO-ESTORNO-NARRACAO-2026-10-13]
  // com "CEO" (13/10, cinematic-aee83c6e, 194 caracteres) ou "AI COPILOT" (11/10, cinematic-a9159832) vira ''. O [KINEO-ESTORNO-NARRACAO-2026-10-13]
  // compose resgata pelo tolerante, mas esta função re-saneava pelo estrito e mandava input '' à OpenAI → 400 [KINEO-ESTORNO-NARRACAO-2026-10-13]
  // string_too_short → 502 "Voiceover generation failed", DETERMINÍSTICO (o cron de resgate repetiu e levou o mesmo). [KINEO-ESTORNO-NARRACAO-2026-10-13]
  // Texto que o estrito já aceita segue byte a byte igual (o tolerante só entra quando sobrou zero). [KINEO-ESTORNO-NARRACAO-2026-10-13]
  const cleaned = stripScriptMarkers(script) || salvageScriptNarration(script) // KINEO-ESTORNO-NARRACAO-2026-10-13
  // KINEO-NUMEROS-FALADOS-0311 — ano, milhar, %, moeda e ordinal por extenso SÓ no texto que a voz lê (en/pt/es; lib/falaNumeros).
  // A persona continua escolhida pelo texto de exibição; a legenda volta à grafia do roteiro no /api/compose. Sem número: o mesmo texto.
  const falado = falarNumerosParaTts(cleaned, language).texto // KINEO-NUMEROS-FALADOS-0311
  if (!cleaned.trim()) throw new Error('TTS input is empty after sanitization') // KINEO-ESTORNO-NARRACAO-2026-10-13 — nunca chama a OpenAI com ''

  // VOZ-GEMINI-2212 — fora do inglês, a voz é a Gemini. Falhou, demorou ou sem saldo: segue tudo abaixo, a voz de antes.
  if (usaVozGemini2212(language) && !opcoes?.reserva) {
    const { narrarComGemini2212 } = await import('@/lib/vozGeminiServidor2212')
    const vozDaCasa = vertical ? selectPersonaForScript(cleaned, vertical, userTier, language, genero).voice : vozComGenero('onyx', genero)
    let apertou2712 = false // FALA-QUE-CABE-2712
    const gemini = pedidoNaReserva2612.getStore() ? null : await narrarComGemini2212({ texto: falado.slice(0, 3800), vozDaCasa, velocidade: speed, lingua: language, ...opcoes, caberEm: opcoes?.caberEm ?? pedidoNoTempo2712.getStore(), aoApertar: () => { apertou2712 = true } })
    if (gemini && apertou2712) vozesApertadas2712.add(gemini)
    if (gemini) return gemini
    const deAntes = await generateTTS(script, speed, vertical, userTier, language, genero, { reserva: true })
    vozesDaReserva2212.add(deAntes)
    return deAntes
  }

  // Gemini receives the corrective rate directly. Its fallback multiplies
  // by the persona and section pace, so clamp the final provider request.
  const minProviderSpeed = opcoes?.reserva ? VOZ_PISO_EFETIVO : 0.7
  // ── Phase 2b: ElevenLabs premium provider (flag-gated, fail-open) ─────────
  // When ELEVENLABS_API_KEY is set AND KINEO_ELEVENLABS_ENABLED is on AND the
  // tier is premium/cinematic, narrate via ElevenLabs. ANY failure (missing key,
  // disabled flag, wrong tier, API error) drops straight through to the exact
  // OpenAI tts-1-hd path below — the OpenAI path is completely unchanged.
  // Whisper caption timing later runs on the returned mp3 identically either way.
  if (isElevenLabsEnabled(userTier)) {
    try {
      const persona = vertical
        ? selectPersonaForScript(cleaned, vertical, userTier, language, genero) // KINEO-FILTROS-2-3-0112 (c)
        : undefined
      const voiceId =
        persona?.elevenVoiceId ||
        vozElevenComGenero(undefined, genero) || // KINEO-FILTROS-2-3-0112 (c) volta 3 — sem persona: a voz ElevenLabs do gênero pedido (nunca a Rachel para "male")
        (process.env.ELEVENLABS_VOICE_ID ?? '').trim() ||
        ELEVENLABS_DEFAULT_VOICE_ID
      const elBuffer = await synthesizeWithElevenLabs({
        text: falado, // KINEO-NUMEROS-FALADOS-0311
        voiceId,
        stability: persona?.elevenStability,
        similarityBoost: persona?.elevenSimilarity,
        style: persona?.elevenStyle,
        speed: Math.max(minProviderSpeed, Math.min(1.2, (persona?.defaultSpeed ?? 1.0) * speed)),
      })
      if (elBuffer && elBuffer.length > 0) {
        console.log(
          `[compose] ElevenLabs TTS used (tier=${userTier}, voice=${voiceId.slice(0, 8)}, ${elBuffer.length} bytes)`,
        )
        return elBuffer
      }
    } catch (err) {
      console.warn(
        '[compose] ElevenLabs TTS failed — falling back to OpenAI tts-1-hd:',
        err instanceof Error ? err.message : String(err),
      )
    }
  }

  // KINEO-VOLUME-DA-VOZ-2412 — a mesma gravação, pelo mesmo preço, pedida em WAV: dá para levar a voz ao volume das redes antes de gravar o MP3.
  const { juntarNivelada2412, volumeDaVozLigado2412 } = await import('@/lib/audioVolume2412')
  const comVolume2412 = !opcoes?.semVolume && volumeDaVozLigado2412()
  const formato2412 = comVolume2412 ? { response_format: 'wav' as const } : {}
  const prontos2412 = async (trechos: Buffer[]): Promise<Buffer> => {
    if (!comVolume2412) return Buffer.concat(trechos)
    const nivelada = await juntarNivelada2412(trechos)
    if (nivelada) return nivelada
    // o fornecedor respondeu MP3 mesmo assim: serve como está. WAV que não deu para tratar nunca segue como se fosse MP3: grava como antes.
    if (trechos.every((t) => t.toString('latin1', 0, 4) !== 'RIFF')) return Buffer.concat(trechos)
    return generateTTS(script, speed, vertical, userTier, language, genero, { ...opcoes, reserva: true, semVolume: true })
  }

  // ── Phase 1: Narration Engine — persona-driven voice + speed ──────────────
  let resolvedVoice: 'alloy' | 'echo' | 'fable' | 'nova' | 'onyx' | 'shimmer' = vozComGenero('onyx', genero) // KINEO-FILTROS-2-3-0112 (c) — sem vertical: a onyx, ou a nova se o pedido quis narradora
  let baseSpeed = speed

  if (vertical) {
    const persona = selectPersonaForScript(cleaned, vertical, userTier, language, genero) // KINEO-FILTROS-2-3-0112 (c)
    resolvedVoice = persona.voice
    baseSpeed = persona.defaultSpeed * speed
    console.log(
      `[compose] Narration Engine: ${describeVoiceSelection(cleaned, vertical, userTier, language)}`,
    )

    // ── Phase 2: Section-level speed modulation ────────────────────────────
    // When the script has HOOK/MICRO REWARD/ESCALATION/PAYOFF markers, TTS
    // each section at its own speed (hook fast, payoff slow) and concatenate
    // the raw MP3 frames. Falls back to single-pass if no markers detected.
    if (hasViralSections(script)) {
      const sections = splitIntoSections(script, persona)
      if (sections && sections.length >= 2) {
        console.log(
          `[compose] Phase 2 sectioned TTS: ${sections.length} sections`,
          sections.map((s) => `${s.type}×${s.speedMultiplier.toFixed(2)}`).join(', '),
        )
        const { openai } = await import('@/lib/openai')
        const buffers: Buffer[] = []
        for (const [si, section] of sections.entries()) {
          // section speed = persona.defaultSpeed × sectionMultiplier × corrective(speed)
          const sectionSpeed = persona.defaultSpeed * section.speedMultiplier * speed
          const safeSection = Math.max(minProviderSpeed, Math.min(1.3, sectionSpeed))
          // PUSH #93 (FIX 6) — TTS SPLICE. Each section is synthesised
          // independently and the MP3s are then byte-concatenated below. Every
          // section's audio therefore starts and ends on the first/last spoken
          // sample, so the joins land with a zero-length breath (and the abrupt
          // waveform discontinuity that reads as a click). Real audio
          // processing isn't available here, but the pause CAN be created at
          // the TEXT level: a trailing ellipsis makes the model itself render a
          // short falling-cadence pause and emit the corresponding tail silence
          // INSIDE the section's own mp3, so the concat happens across quiet
          // samples instead of mid-syllable. This is the same mechanism
          // lib/narration/section-tts.ts already relies on (it prepends '... '
          // to mystery/conspiracy PAYOFFs for a dramatic pause), so it is a
          // proven-safe transform in this pipeline — OpenAI TTS renders an
          // ellipsis prosodically and never vocalises it. The LAST section is
          // left untouched: nothing is spliced after it, and we don't want to
          // pad the end of the narration (totalDuration is derived from the
          // measured audio length).
          const sectionText = falarNumerosParaTts(section.text.trim(), language).texto // KINEO-NUMEROS-FALADOS-0311
          const isLastSection = si === sections.length - 1
          const pausedText =
            isLastSection || /\.{2,}$/.test(sectionText)
              ? sectionText
              : `${sectionText.replace(/\.+$/, '')}...`
          const input = pausedText.length > 3800 ? pausedText.slice(0, 3800) : pausedText
          // KINEO-OPENAI-HANG-2026-08-05 — TTS overrides the 20s client default.
          const speech = await openai.audio.speech.create(
            {
              model: 'tts-1-hd',
              voice: resolvedVoice,
              input,
              speed: safeSection,
              ...formato2412,
            },
            { timeout: OPENAI_TTS_TIMEOUT_MS, maxRetries: 0 },
          )
          buffers.push(Buffer.from(await speech.arrayBuffer()))
        }
        // PUSH #93 (FIX 6) — the bare byte-concat is kept: re-encoding or
        // frame-level trimming is not possible in this file (no audio deps in
        // the serverless bundle). What the ellipsis above buys us is that each
        // join now falls in a stretch of near-silence rather than immediately
        // after the last voiced sample, which is what made the seam audible.
        return prontos2412(buffers) // KINEO-VOLUME-DA-VOZ-2412 — os trechos se juntam no som, antes do MP3, e sobem juntos
      }
    }
  }

  // ── Single-pass TTS (no vertical, or no sections detected) ────────────────
  const input = falado.length > 3800 ? falado.slice(0, 3800) : falado // KINEO-NUMEROS-FALADOS-0311
  const safeSpeed = Math.max(minProviderSpeed, Math.min(1.3, Number.isFinite(baseSpeed) ? baseSpeed : 1.0))
  const { openai } = await import('@/lib/openai')
  // KINEO-OPENAI-HANG-2026-08-05 — TTS overrides the 20s client default.
  const speech = await openai.audio.speech.create(
    {
      model: 'tts-1-hd',
      voice: resolvedVoice,
      input,
      speed: safeSpeed,
      ...formato2412,
    },
    { timeout: OPENAI_TTS_TIMEOUT_MS, maxRetries: 0 },
  )
  return prontos2412([Buffer.from(await speech.arrayBuffer())])
}

// OpenAI tts-1 emits constant-bitrate MP3 at ~128 kbps — kept as fallback.
const TTS_MP3_BITRATE_BPS = 128_000

// MPEG Layer-3 bitrate lookup: [MPEG1/2 flag][bitrate index] → kbps
// Index 0 = "free", index 15 = "bad" — both invalid.
const MP3_BITRATE_MPEG1: ReadonlyArray<number> =
  [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0]
const MP3_BITRATE_MPEG2: ReadonlyArray<number> =
  [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0]
// MPEG1 sample-rate table (Hz); MPEG2 = half these, MPEG2.5 = quarter.
const MP3_SAMPLERATE_MPEG1: ReadonlyArray<number> = [44100, 48000, 32000, 0]

/**
 * Push #158 / Push #223 — Parse the real playback duration (seconds) of a
 * TTS MP3 buffer by scanning actual MPEG frame headers. This is accurate for
 * both CBR and VBR files and correctly ignores ID3 tag bytes.
 *
 * Falls back to the old byte-rate estimate when no valid frames are found.
 * Returns 0 for empty/unparseable buffers — callers treat 0 as "unknown" and
 * fall back to the requested-duration window.
 */
export function estimateMp3DurationSeconds(buffer: Buffer): number {
  if (!buffer || buffer.length === 0) return 0

  let offset = 0

  // Skip ID3v2 tag — "ID3" + 2-byte version + 1-byte flags + 4-byte syncsafe size.
  if (
    buffer.length > 10 &&
    buffer[0] === 0x49 && buffer[1] === 0x44 && buffer[2] === 0x33
  ) {
    const id3Size =
      ((buffer[6] & 0x7f) << 21) |
      ((buffer[7] & 0x7f) << 14) |
      ((buffer[8] & 0x7f) << 7) |
       (buffer[9] & 0x7f)
    offset = 10 + id3Size
  }

  let totalSamples = 0
  let sampleRate = 0
  let frames = 0
  const MAX_SEARCH_BYTES = 1024 // bytes to scan before giving up on sync

  while (offset + 4 <= buffer.length) {
    // Locate frame-sync word: 0xFF followed by 0xE? (top 11 bits all 1).
    if (buffer[offset] !== 0xff || (buffer[offset + 1] & 0xe0) !== 0xe0) {
      // Fast-forward up to MAX_SEARCH_BYTES if we lose sync.
      const searchEnd = Math.min(offset + MAX_SEARCH_BYTES, buffer.length - 4)
      let found = false
      for (let s = offset + 1; s < searchEnd; s++) {
        if (buffer[s] === 0xff && (buffer[s + 1] & 0xe0) === 0xe0) {
          offset = s
          found = true
          break
        }
      }
      if (!found) break
      continue
    }

    const h = buffer.readUInt32BE(offset)

    const versionBits  = (h >> 19) & 0x3  // 3=MPEG1, 2=MPEG2, 0=MPEG2.5, 1=reserved
    const layerBits    = (h >> 17) & 0x3  // 3=Layer1, 2=Layer2, 1=Layer3, 0=reserved
    const bitrateBits  = (h >> 12) & 0xf
    const srBits       = (h >> 10) & 0x3
    const paddingBit   = (h >>  9) & 0x1

    // Reject reserved/bad combos.
    if (
      versionBits === 1 || layerBits === 0 ||
      bitrateBits === 0 || bitrateBits === 0xf ||
      srBits === 3
    ) {
      offset++
      continue
    }

    // We only handle Layer 3 (most common for TTS output).
    if (layerBits !== 1) { offset++; continue }

    const isMpeg1 = versionBits === 3
    const bitrateKbps = (isMpeg1 ? MP3_BITRATE_MPEG1 : MP3_BITRATE_MPEG2)[bitrateBits]
    if (!bitrateKbps) { offset++; continue }

    const srMpeg1 = MP3_SAMPLERATE_MPEG1[srBits]
    if (!srMpeg1) { offset++; continue }
    const sr = isMpeg1 ? srMpeg1 : (versionBits === 2 ? srMpeg1 / 2 : srMpeg1 / 4)

    // Layer3 samples per frame: 1152 for MPEG1, 576 for MPEG2/2.5.
    const samplesInFrame = isMpeg1 ? 1152 : 576

    // Frame byte size = floor(coeff * bitrate_bps / sample_rate) + padding,
    // where coeff = samplesPerFrame / 8 (144 for MPEG1 Layer3 = 1152/8, 72 for
    // MPEG2/2.5 Layer3 = 576/8). Push #242: this was hardcoded to 144, so for a
    // 24 kHz MPEG2 stream (OpenAI tts-1's output) every frameSize came out 2x too
    // large; the scanner then skipped every other frame and reported HALF the
    // real duration — the "32s audio rendered as a 16s video" bug.
    const frameSizeCoeff = isMpeg1 ? 144 : 72
    const frameSize = Math.floor(frameSizeCoeff * bitrateKbps * 1000 / sr) + paddingBit
    if (frameSize < 4 || offset + frameSize > buffer.length) break

    if (!sampleRate) sampleRate = sr
    totalSamples += samplesInFrame
    frames++
    offset += frameSize
  }

  if (sampleRate && totalSamples > 0) {
    const dur = totalSamples / sampleRate
    if (Number.isFinite(dur) && dur > 0) return dur
  }

  // Fallback: CBR byte-rate estimate (original Push #158 logic).
  const seconds = buffer.length / (TTS_MP3_BITRATE_BPS / 8)
  return Number.isFinite(seconds) && seconds > 0 ? seconds : 0
}

// ---------------------------------------------------------------------------
// Push #175 — Whisper-based caption sync helpers
// ---------------------------------------------------------------------------

export interface WhisperWord {
  word: string
  start: number
  end: number
  // KINEO-SPRINT-12H-2026-07-29 — true when this word is the LAST word of a
  // Whisper SEGMENT whose text ends in `.` `!` `?`. Whisper's word-level
  // tokens carry NO punctuation (verified against production output), which
  // silently broke two things at once:
  //   1. captions ran straight through a full stop — the narration "…think for
  //      it. It's called Fugu" burned on screen as `IT IT'S CALLED`.
  //   2. sentenceStartTimes() tested for `[.!?]$` on those same unpunctuated
  //      tokens, so it ALWAYS returned [] and the Kineo-Beat-2026 cut aligner
  //      below never fired once in production. Dead feature, no error.
  // The SEGMENT stream does carry punctuation, so we ask for both granularities
  // and stamp the boundary back onto the word timeline. Optional so every
  // existing caller and every persisted payload stays valid.
  sentenceEnd?: boolean
  /** KINEO-LEGENDA-FIM-DE-FRASE-2312 — fim de frase do ROTEIRO; só o agrupamento da legenda lê (corte de cena e gancho seguem em sentenceEnd). */
  quebraLegenda?: boolean
}

/**
 * KINEO-SPRINT-12H-2026-07-29
 * Stamp `sentenceEnd` onto the word timeline using the punctuation that only
 * the SEGMENT stream carries.
 *
 * A segment is a contiguous span of audio with a punctuated `text`. If that
 * text ends in `.` `!` or `?`, then the last word falling inside the segment's
 * time range closes a sentence. We match by time, not by string, because the
 * two streams tokenise differently ("63%" is one segment token and three word
 * tokens) — time is the only field that means the same thing in both.
 *
 * Fails open: if segments are missing or malformed, every word comes back
 * unmarked and callers behave exactly as they did before this function existed.
 */
export function markSentenceEnds(
  words: WhisperWord[],
  segments: Array<{ start?: number; end?: number; text?: string }>,
): WhisperWord[] {
  if (!Array.isArray(words) || words.length === 0) return words ?? []
  if (!Array.isArray(segments) || segments.length === 0) return words

  const out = words.map((w) => ({ ...w }))

  for (const seg of segments) {
    const text = (seg?.text ?? '').trim()
    const end = seg?.end
    if (!text || typeof end !== 'number' || !Number.isFinite(end)) continue
    // Trailing closing quote/paren is allowed after the terminator, same shape
    // the old regex in sentenceStartTimes tested for.
    if (!/[.!?…؟۔।。！？]["'”’»)\]」』]?$/.test(text)) continue // KINEO-LEGENDA-PONTO-ALFABETOS — revisor 30/10 (fd0a408e, árabe): ؟ ۔ । 。！？ também fecham frase

    // Last word that STARTS at or before this segment's end. A small epsilon
    // absorbs the sub-frame disagreement between the two streams.
    let idx = -1
    for (let i = 0; i < out.length; i++) {
      if (out[i].start <= end + 0.02) idx = i
      else break
    }
    if (idx >= 0) out[idx].sentenceEnd = true
  }

  // The final word always closes the narration; marking it costs nothing and
  // keeps the last caption chunk from swallowing a trailing fragment.
  out[out.length - 1].sentenceEnd = true
  return out
}

/**
 * Call OpenAI Whisper on the TTS audio buffer to obtain word-level timestamps.
 * Returns an empty array if the call fails so a Whisper outage never blocks
 * the render — proportional distribution is the fallback.
 */
export async function transcribeTTSWithTimestamps(buffer: Buffer): Promise<WhisperWord[]> {
  try {
    const { openai } = await import('@/lib/openai')
    // Push #258 — use openai's `toFile` helper instead of `new File(...)`.
    // `File` is a Web API not available in Node.js 18 (Vercel's default
    // runtime). `toFile` works in both Node.js 18 and 20 and sets the correct
    // filename + MIME type the Whisper API requires.
    // Cast to ArrayBuffer to satisfy TypeScript strict BlobPart typing —
    // buffer.buffer is ArrayBufferLike (ArrayBuffer | SharedArrayBuffer) but
    // Blob only accepts ArrayBuffer. In practice this is always ArrayBuffer here.
    const audioBlob = new Blob(
      [new Uint8Array(buffer.buffer as ArrayBuffer, buffer.byteOffset, buffer.byteLength)],
      { type: 'audio/mpeg' },
    )
    const file = await toFile(audioBlob, 'voiceover.mp3', { type: 'audio/mpeg' })
    // verbose_json + word granularity returns {word, start, end} per token.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const transcription: any = await openai.audio.transcriptions.create({
      model: 'whisper-1',
      file: file as unknown as Parameters<typeof openai.audio.transcriptions.create>[0]['file'],
      response_format: 'verbose_json',
      // KINEO-SPRINT-12H-2026-07-29 — 'segment' added alongside 'word'. Same
      // call, same cost, one extra array in the response. See WhisperWord
      // .sentenceEnd for why: the word stream has no punctuation, the segment
      // stream does. Without this the caption chunker cannot see a full stop
      // and the beat aligner is permanently dead.
      timestamp_granularities: ['word', 'segment'],
    } as Parameters<typeof openai.audio.transcriptions.create>[0],
    // KINEO-OPENAI-HANG-2026-08-05 — Whisper uploads the ENTIRE voiceover mp3
    // (30–90s of audio) and asks for verbose_json with word+segment timestamps.
    // The 20s client default is not enough for a 90s render, and this failure is
    // SILENT: the catch returns [] and captions fall back to proportional
    // distribution, so the symptom is permanently drifting captions on the paid
    // path rather than an error anyone sees.
    { timeout: OPENAI_WHISPER_TIMEOUT_MS, maxRetries: 0 })
    const words: WhisperWord[] = transcription?.words ?? []
    const segments: Array<{ start?: number; end?: number; text?: string }> =
      transcription?.segments ?? []
    const marked = markSentenceEnds(words, segments)
    console.log(
      `[compose] Whisper transcribed ${marked.length} words, ${segments.length} segments, ` +
        `${marked.filter((w) => w.sentenceEnd).length} sentence boundaries`,
    )
    return marked
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.warn('[compose] Whisper transcription failed, using proportional fallback:', msg)
    return []
  }
}

// Push #240 — captions were appearing AHEAD of the narration. The earlier
// Push #209 "lead" subtracted 0.4s from every Whisper timestamp, which
// over-corrected and pushed captions earlier than the spoken word. Whisper's
// word `start` already marks when the word is spoken relative to the audio,
// and Creatomate plays that audio from t=0, so the correct nudge is a small
// POSITIVE offset: it lands each caption with — or a hair after — the voice,
// never before it. Clamped to 0 so the first caption never goes negative.
// Push #263 — reduced from 0.3 → 0.15. Whisper timestamps are accurate to
// ~50ms; 0.3s was visibly lagging captions behind the voice. 0.15s keeps a
// tiny guard without perceptible delay.
const CAPTION_SYNC_OFFSET = 0.15 // seconds, added to each caption start

// LEGENDA-NO-TEMPO-3112 · só a cópia de exibição do falado em inglês.
const LEGENDA_NO_TEMPO_3112: 'public' | 'off' = 'public'

function fimDaFalaNaTela3112(caps: ReturnType<typeof buildCaptionsFromWhisperWords>, fim: number) {
  for (let i = 0; i < caps.length; i++) {
    const c = caps[i], n = c.words.length
    const u = c.words[n - 1], seguinte = caps[i + 1]?.words[0]
    if (!u || !Number.isFinite(u.end) || u.end < u.start || (seguinte && round3(seguinte.start - u.end) < 0.28)) continue
    // O Whisper às vezes põe o início E o fim na cauda da fala. Repartir
    // apenas o último par pelo tamanho, preservando a entrada da penúltima.
    const p = c.words[n - 2]
    const comprimida = round3(u.end - u.start) <= 0.1
    if (p && comprimida) {
      const peso = (w: CaptionChunkWord) => Math.max(1, w.word.trim().length)
      const inicio = Math.max(c.time + 0.06, p.start + 0.06, u.end - 0.45,
        p.start + (u.end - p.start) * peso(p) / (peso(p) + peso(u)))
      if (inicio < u.start) u.start = round3(inicio)
    } else if (!p) {
      // Palavra isolada: dispensar os 150 ms de entrada. Sem duração útil,
      // reservar até 350 ms antes do fim, sem tomar a voz anterior.
      const anterior = caps[i - 1]
      const limite = anterior ? Math.max(anterior.time + 0.06, anterior.words[anterior.words.length - 1].end) : 0
      const t = round3(Math.max(limite, comprimida ? u.end - 0.35 : u.start))
      if (t > c.time) continue
      if (anterior && anterior.time + anterior.duration > t) anterior.duration = round3(t - anterior.time)
      c.duration = round3(c.time + c.duration - t)
      c.time = t
    }
    c.duration = Math.min(c.duration, round3(fim - c.time))
  }
}

/**
 * Map Whisper word-level timestamps to caption segment boundaries.
 *
 * Strategy: sequential word-count assignment.  Each caption segment owns
 * the next N words from the Whisper transcript (N = word count of that
 * segment's text).  The segment starts when its first word starts and ends
 * when the next segment starts (or at the caption-window end for the last).
 *
 * Returns [{time, duration}] aligned 1:1 with `segments`, or [] on failure.
 */

// KINEO-LIPSYNC-CAPTIONS-2026-08-17 — Whisper sobre o CLIPE (mp4) de uma cena
// de fala com audio nativo: o fundador viu a legenda descolar da boca do ator
// no final do video — a distribuicao uniforme nao ouve o ritmo real da fala.
// Whisper aceita mp4 direto; clipes de 5-10s tem 2-6MB (limite da API: 25MB).
// Any failure returns []; the caller must not misrepresent requested text as
// observed speech. Advanced composition preserves the clips and fails its gate.
// ⚠️ KINEO-LEGENDA-MUDA-2026-08-22 — CADA RECUSA AQUI PASSA A DIZER O PORQÊ.
// Auditoria de 22/08: o Kling 3 saiu com ZERO legenda em 6 de 6 frames, e o
// mecanismo de legenda das cenas de fala existe e está completo desde 17/08.
// Ou seja, ele RODOU E DESISTIU — e desistia em silêncio, com `return []`,
// então não havia como saber em qual dos quatro degraus tinha parado.
// O suspeito nº1 é o teto de 24 MB: esta função baixa o MP4 INTEIRO e o manda
// para o Whisper, quando o que interessa são ~160 KB de áudio. Um clipe do
// Kling 3 Pro em alta qualidade encosta nesse teto com facilidade. Mas eu NÃO
// consegui provar (as URLs dos clipes não são guardadas e o log já rotacionou),
// e o resto do arquivo tem cicatriz suficiente de conclusão apressada. Então
// em vez de adivinhar: cada saída passa a registrar o motivo e o tamanho, e o
// próximo render responde a pergunta sozinho.
/** KINEO-DURACAO-REAL-DO-CLIPE-2026-09-14 — mesmo download do Whisper, mais a duração real da mídia (mvhd). `durationSeconds` null = não foi possível ler o cabeçalho. */
export async function transcribeClipWithTimestampsAndDuration(clipUrl: string): Promise<{ words: WhisperWord[]; durationSeconds: number | null }> {
  let durationSeconds: number | null = null
  const words = await transcribeClipWithTimestamps(clipUrl, (ab) => { durationSeconds = probeMp4DurationSeconds(ab) })
  return { words, durationSeconds }
}

export async function transcribeClipWithTimestamps(clipUrl: string, onBytes?: (ab: ArrayBuffer) => void): Promise<WhisperWord[]> {
  return (await lerClipeWhisper(clipUrl, onBytes))?.words ?? []
}

export type MedidasWhisper0101 = { no_speech: number | null; logprob: number | null; compressao: number | null }
type TrechoWhisper0101 = MedidasWhisper0101 & { de: number; ate: number; texto: string }
const numeroWhisper = (valor: unknown) => typeof valor === 'number' && Number.isFinite(valor) ? valor : null

function trechosWhisper0101(segments: unknown): TrechoWhisper0101[] {
  if (!Array.isArray(segments)) return []
  const trechos: TrechoWhisper0101[] = []
  for (const s of segments) {
    const de = numeroWhisper(s?.start), ate = numeroWhisper(s?.end)
    if (de === null || ate === null || de < 0 || ate < de) continue
    const prob = numeroWhisper(s.no_speech_prob)
    trechos.push({
      de, ate, texto: typeof s.text === 'string' ? s.text : '',
      no_speech: prob !== null && prob >= 0 && prob <= 1 ? prob : null,
      logprob: numeroWhisper(s.avg_logprob), compressao: numeroWhisper(s.compression_ratio),
    })
  }
  return trechos
}

export async function contarPalavrasDoClipe0101(clipUrl: string, signal: AbortSignal, medir?: (m: MedidasWhisper0101 & { trechos: TrechoWhisper0101[]; falas: { palavra: string; de: number; ate: number }[] }) => void): Promise<number | null> {
  const leitura = await lerClipeWhisper(clipUrl, undefined, signal)
  if (medir && leitura) {
    let menor: TrechoWhisper0101 | undefined
    for (const t of leitura.trechos) {
      if (t.no_speech !== null && t.no_speech < (menor?.no_speech ?? Infinity)) menor = t
    }
    medir({ no_speech: menor?.no_speech ?? null, logprob: menor?.logprob ?? null, compressao: menor?.compressao ?? null,
      trechos: leitura.trechos, falas: leitura.words.map(w => ({ palavra: w.word, de: w.start, ate: w.end })) })
  }
  if (!leitura || !leitura.inteira) return null
  return Math.max(leitura.palavrasNoTexto, leitura.words.reduce((n, w) => n + w.word.trim().split(/\s+/u).length, 0))
}

/** A bancada confere a duração do próprio MP4 antes do envio, sem outro download. */
export async function ouvirClipe0101(url: string, sinal: AbortSignal, autorizar?: (segundos: number | null) => boolean) {
  let duracao: number | null = null
  const leitura = await lerClipeWhisper(url, undefined, sinal, ab => {
    duracao = probeMp4DurationSeconds(ab)
    return autorizar?.(duracao) ?? true
  })
  if (!leitura) return null
  return {
    texto: leitura.texto,
    palavras: leitura.words.map(w => ({ palavra: w.word, de: w.start, ate: w.end })),
    trechos: leitura.trechos, duracao: leitura.duracao ?? duracao, inteira: leitura.inteira,
  }
}

async function lerClipeWhisper(clipUrl: string, onBytes?: (ab: ArrayBuffer) => void, signal?: AbortSignal, bancada?: (ab: ArrayBuffer) => boolean) {
  try {
    if (!/^https:\/\//.test(clipUrl)) {
      console.warn('[compose] clip whisper: URL nao-https, pulando')
      return null
    }
    const res = await fetch(clipUrl, bancada ? { signal, cache: 'no-store', redirect: 'error' } : signal ? { signal } : undefined)
    if (bancada && (res.status !== 200 || Number(res.headers.get('content-length')) > 24 * 1024 * 1024)) return null
    if (!res.ok) {
      console.warn(`[compose] clip whisper: download falhou HTTP ${res.status}`)
      return null
    }
    const ab = await res.arrayBuffer()
    try { onBytes?.(ab) } catch { /* a sonda de duração nunca derruba a transcrição */ }
    const mb = (ab.byteLength / 1024 / 1024).toFixed(1)
    if (ab.byteLength < 10_000) {
      console.warn(`[compose] clip whisper: clipe pequeno demais (${ab.byteLength}B) — provavelmente erro no download`)
      return null
    }
    if (ab.byteLength > 24 * 1024 * 1024) {
      // ESTE é o degrau que eu suspeito ser o culpado do Kling 3. Se aparecer
      // nos logs, a solução definitiva é mandar só o ÁUDIO ao Whisper em vez
      // do vídeo — o teto de 25 MB é da OpenAI e não sobe.
      console.warn(`[compose] clip whisper: clipe ACIMA do teto do Whisper (${mb}MB > 24MB) — fala nao verificada`)
      return null
    }
    const { openai } = await import('@/lib/openai')
    const file = await toFile(new Blob([ab], { type: 'video/mp4' }), 'clip.mp4', { type: 'video/mp4' })
    if (bancada && (signal?.aborted || !bancada(ab))) return null
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const transcription: any = await openai.audio.transcriptions.create({
      model: 'whisper-1',
      file: file as unknown as Parameters<typeof openai.audio.transcriptions.create>[0]['file'],
      response_format: 'verbose_json',
      timestamp_granularities: ['word', 'segment'],
    } as Parameters<typeof openai.audio.transcriptions.create>[0], { timeout: OPENAI_WHISPER_TIMEOUT_MS, maxRetries: 0, ...(signal ? { signal } : {}) })
    const words: WhisperWord[] = Array.isArray(transcription?.words) ? transcription.words : []
    const validas = words.filter((w) => typeof w?.word === 'string' && Number.isFinite(w?.start) && Number.isFinite(w?.end))
    // A legenda aceita uma leitura parcial. Para liberar som, silêncio precisa de resposta válida e completa.
    const texto = typeof transcription?.text === 'string' ? transcription.text.trim() : null
    const inteira = Array.isArray(transcription?.words) && validas.length === words.length &&
      validas.every(w => w.word.trim() && w.start >= 0 && w.end >= w.start) &&
      texto !== null && (words.length > 0 || !texto)
    return { words: validas, inteira, palavrasNoTexto: texto ? texto.split(/\s+/u).length : 0,
      texto, trechos: trechosWhisper0101(transcription?.segments), duracao: numeroWhisper(transcription?.duration) }
  } catch (e) {
    console.warn('[compose] clip whisper failed (speech unverified)')
    return null
  }
}

export function mapWhisperTimingsToSegments(
  words: WhisperWord[],
  segments: Array<{ text: string }>,
  totalAudioDuration: number,
  ctaTailSeconds: number,
): Array<{ time: number; duration: number }> {
  if (words.length === 0 || segments.length === 0) return []

  const result: Array<{ time: number; duration: number }> = []
  let wIdx = 0

  for (let i = 0; i < segments.length; i++) {
    const nWords = Math.max(1, narrationWordCount(segments[i].text ?? '')) // KINEO-IDIOMAS-FORMATOS-2410

    if (wIdx >= words.length) {
      // Push #244 — Whisper ran out of words before all segments were processed.
      // Previously this returned [] causing full proportional fallback (no sync).
      // Instead: fill remaining segments proportionally from the last mapped
      // timestamp to the caption-window end so Whisper data is not wasted.
      console.warn('[compose] mapWhisperTimings: ran out of words at segment', i, '— filling remainder proportionally')
      const captionWindowEnd = Math.max(0, totalAudioDuration - ctaTailSeconds)
      const lastEntry = result[result.length - 1]
      const fillStart = lastEntry ? lastEntry.time + lastEntry.duration : 0
      const remaining = segments.slice(i)
      const remainWords = remaining.reduce(
        (sum, s) => sum + Math.max(1, narrationWordCount(s.text ?? '')),
        0,
      )
      const fillWindow = Math.max(0.1, captionWindowEnd - fillStart)
      let localElapsed = fillStart
      for (const rem of remaining) {
        const remWords = Math.max(1, narrationWordCount(rem.text ?? ''))
        const slot = Math.max(0.1, (remWords / remainWords) * fillWindow)
        result.push({
          time: Math.round(localElapsed * 1000) / 1000,
          duration: Math.round(slot * 1000) / 1000,
        })
        localElapsed += slot
      }
      return result
    }

    const segStartWord = words[wIdx]
    const captionWindowEnd = Math.max(0, totalAudioDuration - ctaTailSeconds)
    const isLast = i === segments.length - 1
    const nextWordStart =
      !isLast && wIdx + nWords < words.length
        ? words[wIdx + nWords].start
        : captionWindowEnd
    const duration = Math.max(0.1, nextWordStart - segStartWord.start)

    // Push #240 — shift the caption slightly LATER so it never precedes the
    // spoken word (the prior negative lead made captions appear ahead of the
    // voice). Clamped to 0 so the first caption never goes negative.
    const rawTime = segStartWord.start
    const adjustedTime = Math.max(0, rawTime + CAPTION_SYNC_OFFSET)

    result.push({
      time: Math.round(adjustedTime * 1000) / 1000,
      duration: Math.round(duration * 1000) / 1000,
    })
    wIdx += nWords
  }

  return result
}

/**
 * Push #258 — Build caption segments DIRECTLY from Whisper word timestamps.
 *
 * Why this replaces the old script→Whisper mapping approach:
 *   The old flow grouped script words into 7-word chunks then looked up those
 *   chunks' timings from Whisper. Numbers caused drift: "63%" is 1 word in
 *   the script but TTS speaks it as "sixty three percent" (3 Whisper words).
 *   Each such mismatch shifted subsequent captions earlier until by the end
 *   the captions were several beats ahead of the narrator.
 *
 *   This function bypasses the script entirely. It takes Whisper's own words
 *   (the ACTUAL spoken transcript) and groups them into ≤maxWords chunks.
 *   Caption text comes from Whisper, timing comes from Whisper — perfect
 *   sync is guaranteed regardless of how numbers or abbreviations are spoken.
 */
/**
 * KINEO-SPRINT-12H-2026-07-29 — comparison key for the anti-stutter guard.
 *
 * Strips surrounding punctuation and case ONLY, so `the.` and `The` compare
 * equal. It deliberately does NOT stem: an earlier version stripped a trailing
 * `'s`, which made `it` and `It's` compare equal and silently DELETED the word
 * "It's" from the caption of the exact sentence this sprint set out to fix.
 * Caught by the chunker test before it shipped.
 *
 * The guard is a narrow safety net for a genuine repeat ("the the"), nothing
 * more. Sentence boundaries are handled upstream by sentenceEnd and the pause
 * split — this must never be load-bearing, because anything it removes is a
 * word the narrator actually said.
 */
// LEGENDAS-R1 (2026-09-14) — \p{L}\p{N} em vez de [a-z0-9]: a classe ASCII
// apagava letra acentuada nas bordas, e uma palavra feita SÓ de acento ("é",
// "à", "ó") virava "" — dois "" são iguais, e o guard anti-stutter abaixo
// deletava a palavra DIFERENTE do grupo seguinte ("Ela é | à praia" → "praia";
// "óleo" → "leo" ≡ "Leo"). Reproduzido em scripts/test-caption-chunker.mjs.
function normalizeCaptionWord(w: string): string {
  return (w ?? '')
    .toLowerCase()
    .replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '')
    .trim()
}

// KINEO-KARAOKE-2026-08-17 — cada chunk agora carrega também as PALAVRAS com
// seus timestamps individuais (o mesmo Whisper que já sincroniza o chunk).
// É o dado que o caminho karaoke em buildCaptionElements usa pra pintar de
// amarelo exatamente a palavra sendo narrada. Campo opcional: os caminhos
// proporcionais (sem Whisper) seguem sem ele e nada muda pra eles.
export interface CaptionChunkWord {
  word: string
  start: number
  end: number
}

export function buildCaptionsFromWhisperWords(
  words: WhisperWord[],
  totalAudioDuration: number,
  ctaTailSeconds: number,
  maxWords = 7,
): Array<{ text: string; time: number; duration: number; highlight: string | null; words: CaptionChunkWord[] }> {
  if (words.length === 0) return []

  // KINEO-LEGENDA-AM-2026-09-16 — Whisper devolve "A" + "M" (ou "P" + "M", "A." + "M.") para "5 AM"; a legenda
  // do render 7b34db47 mostrou "A M USING THOSE". Junta o par num só token ("AM"/"PM") antes de agrupar,
  // com o início do primeiro e o fim do segundo — o karaoke pinta uma palavra só, como o narrador diz.
  const merged: WhisperWord[] = []
  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    const nx = words[i + 1]
    if (nx && /^[AaPp]\.?$/.test((w.word ?? '').trim()) && /^[Mm]\.?$/.test((nx.word ?? '').trim())) {
      merged.push({ ...nx, word: `${(w.word ?? '').trim()[0].toUpperCase()}M`, start: w.start, end: nx.end, sentenceEnd: nx.sentenceEnd })
      i++
      continue
    }
    merged.push(w)
  }
  // …e cola o número à hora ("5" + "AM" → "5 AM"): o corte de 4 palavras separava "at 5 | AM daily".
  const glued: WhisperWord[] = []
  for (const w of merged) {
    const prev = glued[glued.length - 1]
    if (prev && /^(AM|PM)$/.test((w.word ?? '').trim()) && /^\d{1,2}(:\d{2})?$/.test((prev.word ?? '').trim())) {
      glued[glued.length - 1] = { ...prev, word: `${(prev.word ?? '').trim()} ${(w.word ?? '').trim()}`, end: w.end, sentenceEnd: w.sentenceEnd, ...(w.quebraLegenda ? { quebraLegenda: true } : {}) }
      continue
    }
    glued.push(w)
  }
  // KINEO-LEGENDA-MILHAR-0211 — Whisper parte "2,600" em "2," + "600" (idem "1.500", "3.5", "2,5"); a vírgula de "2," fechava
  // o pedaço e a legenda mostrou "600 TRACKS" com a narração dizendo "2,600 tracks". Algarismo-separador-algarismo vira UM
  // token (início do 1º, fim do 2º). Só cola sem pausa audível, sem fim de frase medido e com 1-3 algarismos no grupo da
  // frente — "In 1999, 600 people" (ano + vírgula) continua cortando como antes.
  const numeros: WhisperWord[] = []
  for (const w of glued) {
    const prev = numeros[numeros.length - 1]
    const a = (prev?.word ?? '').trim()
    const b = (w.word ?? '').trim()
    if (
      prev &&
      prev.sentenceEnd !== true &&
      prev.quebraLegenda !== true && // KINEO-LEGENDA-FIM-DE-FRASE-2312
      w.start - prev.end < 0.28 &&
      // Só cola GRUPO DE MILHAR (3 algarismos depois do separador): "June 6, 1944", "1, 2, and 3" e "only 9. 2 years" continuam
      // separados. Decimal partido ("3." + "5") fica de fora: no meio do segmento o ponto final não é medido e não se distingue.
      ((/^[^\p{L}\p{N}]*\d{1,3}(?:[.,]\d{3})*[.,]$/u.test(a) && /^\d{3}(?!\d)/.test(b))
        || (/^[^\p{L}\p{N}]*\d{1,3}(?:[.,]\d{3})*$/u.test(a) && /^[.,]\d{3}(?!\d)/.test(b)))
    ) {
      numeros[numeros.length - 1] = { ...w, word: `${a}${b}`, start: prev.start, end: w.end, sentenceEnd: w.sentenceEnd }
      continue
    }
    numeros.push(w)
  }
  // KINEO-LEGENDA-NUMERO-CARREGA-0311 [TRAVA 8.2 — fundador 03/11: "Conserta a etnia agora", item 2] — enzojimcua, vídeo 23a1412e: "EN 1945 PERO UN" | "SOLDADO…". O teto era 5 e o pedaço fechou
  // KINEO-LEGENDA-NUMERO-CARREGA-0311 — em 4: uma pausa medida (ou o fim de segmento do Whisper, carimbado por tempo) caiu no artigo, e o fecho "natural" pula a regra da palavra-função.
  // KINEO-LEGENDA-NUMERO-CARREGA-0311 — Aqui a fronteira falsa some antes do corte: o artigo emenda na palavra que ele rege (a próxima em maiúscula continua sendo frase nova).
  for (let i = 0; i + 1 < numeros.length; i++) { // KINEO-LEGENDA-NUMERO-CARREGA-0311
    const w = numeros[i], nx = numeros[i + 1], p = (w.word ?? '').trim(), q = (nx.word ?? '').trim() // KINEO-LEGENDA-NUMERO-CARREGA-0311
    if ((w.sentenceEnd === true || nx.start - w.end >= 0.28) && q && terminaEmPalavraFuncao(p) && /[\p{L}\p{N}']$/u.test(p) && !/^[^\p{L}\p{N}]*\p{Lu}/u.test(q)) numeros[i] = { ...w, sentenceEnd: false, end: Math.max(w.end, nx.start) } // KINEO-LEGENDA-NUMERO-CARREGA-0311 — sem pontuação própria e a próxima em minúscula
  } // KINEO-LEGENDA-NUMERO-CARREGA-0311
  // Only include words that start before the caption window ends (i.e. before the CTA).
  const captionWindowEnd = Math.max(0, totalAudioDuration - ctaTailSeconds)
  const windowWords = numeros.filter((w) => w.start < captionWindowEnd)
  if (windowWords.length === 0) return []

  const result: Array<{ text: string; time: number; duration: number; highlight: string | null; words: CaptionChunkWord[] }> = []

  // KINEO-SPRINT-12H-2026-07-29 — chunk on MEANING, not on a modulo.
  //
  // The old loop sliced every `maxWords` words blind. With maxWords=3 (which is
  // what the 212 users who generated a video actually got, and what the
  // Hollywood builder still used) a slice routinely straddled a full stop and
  // burned nonsense on screen: "…think for it. It's called…" rendered as the
  // caption `IT IT'S CALLED`. That artefact is visible today in the product's
  // own homepage proof reel.
  //
  // Two boundary signals, both fail-open:
  //   (a) sentenceEnd — punctuation recovered from the Whisper segment stream.
  //   (b) an audible pause between consecutive words. Whisper reports real
  //       silence, and TTS puts ~0.25–0.5s at a full stop versus ~0.05s inside
  //       a clause, so 0.28s separates them cleanly without needing (a).
  // If neither ever fires, maxWords still closes the chunk and behaviour is
  // identical to the previous implementation.
  const SENTENCE_GAP_SECONDS = 0.28
  const groups: WhisperWord[][] = []
  {
    let current: WhisperWord[] = []
    // KINEO-LEGENDA-NEGACAO-0911 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — render dc469323 (cliente pagante, 09/11): "BEING CLEVER DOESN'T MEAN" |
    // KINEO-LEGENDA-NEGACAO-0911 — "YOU SHOULD FORGET ALLAH": o teto fechou o pedaço logo depois da negação e o pedaço seguinte, sozinho na tela, disse o contrário da frase.
    // KINEO-LEGENDA-NEGACAO-0911 — Pedaço que bate no teto (sem ponto, vírgula nem pausa) com uma negação dentro: a negação passa a abrir um pedaço que estica até a oração fechar, no máximo
    // KINEO-LEGENDA-NEGACAO-0911 — 3 linhas de pílula e 10 palavras (lib/legendaNegacao, planoDaNegacao), levando junto o que ela nega; o que sobrar da oração volta ao corte normal, com
    // KINEO-LEGENDA-NEGACAO-0911 — as mesmas regras irmãs no fecho (palavra-função, nome antes do número). Sem negação, nada aqui muda: o teto do pedaço continua sendo maxWords.
    let teto = maxWords // KINEO-LEGENDA-NEGACAO-0911 — o teto do pedaço aberto: maxWords, ou o tamanho que o plano deu ao pedaço da negação
    let pedacoDaNegacao = false // KINEO-LEGENDA-NEGACAO-0911 — o pedaço aberto já é o da negação (não se planeja duas vezes)
    const fechaAOracao = (j: number): boolean => { const a = windowWords[j], b = windowWords[j + 1]; return a.sentenceEnd === true || a.quebraLegenda === true || (!!b && b.start - a.end >= SENTENCE_GAP_SECONDS) || /[,;:،؛，、；]$/.test((a.word ?? '').trim()) } // KINEO-LEGENDA-NEGACAO-0911 — o mesmo fecho natural da linha `natural` abaixo, para olhar à frente
    for (let i = 0; i < windowWords.length; i++) {
      const w = windowWords[i]
      current.push(w)
      const next = windowWords[i + 1]
      const gap = next ? next.start - w.end : Number.POSITIVE_INFINITY
      const natural = w.sentenceEnd === true || w.quebraLegenda === true || (Number.isFinite(gap) && gap >= SENTENCE_GAP_SECONDS) || /[,;:،؛，、；]$/.test((w.word ?? '').trim()) // KINEO-LEGENDA-FRASE-3010: vírgula também fecha · KINEO-LEGENDA-PONTO-ALFABETOS: vírgula árabe/chinesa também
      if (maxWords > 1 && !natural && next && !pedacoDaNegacao && current.length >= teto) { // KINEO-LEGENDA-NEGACAO-0911 — maxWords 1 é o uso como tokenizador (lib/filmes/faceless15): nada a planejar
        let fim = i + 1 // KINEO-LEGENDA-NEGACAO-0911 — a oração vai até o primeiro fecho natural (ou o fim da fala)
        while (fim < windowWords.length - 1 && !fechaAOracao(fim)) fim++ // KINEO-LEGENDA-NEGACAO-0911
        const plano = planoDaNegacao(current, windowWords.slice(i + 1, fim + 1), { palavra: (x) => x.word, maxPalavras: LEGENDA_NEGACAO_PALAVRAS, cabe: (itens) => pedacoDaNegacaoCabe(itens.map((x) => x.word), itens[0].start < LEGENDA_GANCHO_ATE_SEGUNDOS), idioma: ACTIVE_CAPTION_IDIOMA, viajaComASeguinte: (x) => terminaEmPalavraFuncao(x.word) }) // KINEO-LEGENDA-NEGACAO-0911
        if (plano) { // KINEO-LEGENDA-NEGACAO-0911
          if (plano.prefixo > 0) { groups.push(current.slice(0, plano.prefixo)); current = current.slice(plano.prefixo) } // KINEO-LEGENDA-NEGACAO-0911 — o que vem antes da negação fecha como pedaço próprio
          teto = plano.tamanho // KINEO-LEGENDA-NEGACAO-0911
          pedacoDaNegacao = true // KINEO-LEGENDA-NEGACAO-0911
        } // KINEO-LEGENDA-NEGACAO-0911
      } // KINEO-LEGENDA-NEGACAO-0911
      const boundary =
        current.length >= teto || // KINEO-LEGENDA-NEGACAO-0911 — era maxWords; sem plano da negação, teto === maxWords
        natural
      if (boundary) {
        // KINEO-LEGENDA-FRASE-3010 — fechou só pelo teto e a última palavra é artigo/preposição: ela abre o próximo chunk.
        // KINEO-LEGENDA-NUMERO-RTL-0111 — idem quando o próximo token é um número preso a esta palavra em escrita RTL: o teto de 4
        // partia "جريمة هزت ألمانيا عام | ١٩٢٢" (render 8d314182); "عام" desce e abre o pedaço junto com o ano. LTR: sempre false.
        const numeroPreso = numeroPresoAPalavraRtl(w.word, next?.word) // KINEO-LEGENDA-NUMERO-RTL-0111
        const nomeAntesDoNumero = !natural && next ? palavrasDoNomeAntesDoNumero(current, next.word) : 0 // KINEO-LEGENDA-NOME-NUMERO-0311
        if (nomeAntesDoNumero > 0) { // KINEO-LEGENDA-NOME-NUMERO-0311 — "World War" desce e abre o pedaço com o "3"
          groups.push(current.slice(0, -nomeAntesDoNumero))
          current = current.slice(-nomeAntesDoNumero)
        } else if (!natural && next && current.length > 1 && (terminaEmPalavraFuncao(w.word) || numeroPreso)) { // KINEO-LEGENDA-NUMERO-RTL-0111
          let desce = 1 // KINEO-LEGENDA-SEM-QUEBRA-1511 — duas palavras-função seguidas ("OF BRONZE FROM | A GREEK…"): descem as duas; o pedaço que fica nunca fica vazio
          while (!numeroPreso && current.length - desce > 1 && terminaEmPalavraFuncao(current[current.length - desce - 1].word)) desce++ // KINEO-LEGENDA-SEM-QUEBRA-1511
          groups.push(current.slice(0, -desce)) // KINEO-LEGENDA-SEM-QUEBRA-1511 — era slice(0, -1)
          current = current.slice(-desce) // KINEO-LEGENDA-SEM-QUEBRA-1511 — era [w]
        } else {
          groups.push(current)
          current = []
        }
        teto = maxWords // KINEO-LEGENDA-NEGACAO-0911 — o pedaço seguinte volta ao teto normal
        pedacoDaNegacao = false // KINEO-LEGENDA-NEGACAO-0911
      }
    }
    if (current.length) groups.push(current)
  }
  // KINEO-LEGENDA-SEM-QUEBRA-1511 — a última palavra da frase não fica sozinha na tela ("THIS IS THE MARY | CELESTE.",
  // "THE LIFEBOAT IS | GONE."): pedaço de 1 palavra que fecha a oração, logo depois de um pedaço fechado só pelo teto, recebe
  // a(s) última(s) palavra(s) dele — e uma palavra-função no fim do anterior desce junto ("THIS IS | THE MARY CELESTE.").
  // O pedaço anterior nunca fica com menos de 2. Pedaço da negação (maior que o teto) e o uso como tokenizador (maxWords ≤ 2): intocados.
  if (maxWords > 2) { // KINEO-LEGENDA-SEM-QUEBRA-1511
    const fechaNatural = (g: WhisperWord[], prox: WhisperWord | undefined): boolean => { // KINEO-LEGENDA-SEM-QUEBRA-1511 — o mesmo fecho natural do laço acima
      const u = g[g.length - 1] // KINEO-LEGENDA-SEM-QUEBRA-1511
      return u.sentenceEnd === true || u.quebraLegenda === true || (!!prox && prox.start - u.end >= SENTENCE_GAP_SECONDS) || /[,;:،؛，、；]$/.test((u.word ?? '').trim()) // KINEO-LEGENDA-SEM-QUEBRA-1511
    } // KINEO-LEGENDA-SEM-QUEBRA-1511
    for (let g = 1; g < groups.length; g++) { // KINEO-LEGENDA-SEM-QUEBRA-1511
      const ant = groups[g - 1], cur = groups[g] // KINEO-LEGENDA-SEM-QUEBRA-1511
      if (cur.length !== 1 || ant.length < 3 || ant.length > maxWords) continue // KINEO-LEGENDA-SEM-QUEBRA-1511
      if (!fechaNatural(cur, groups[g + 1]?.[0])) continue // KINEO-LEGENDA-SEM-QUEBRA-1511 — a palavra sozinha fecha a oração
      if (fechaNatural(ant, cur[0])) continue // KINEO-LEGENDA-SEM-QUEBRA-1511 — o anterior fechou numa vírgula/ponto/pausa: são orações diferentes
      let desce = 1 // KINEO-LEGENDA-SEM-QUEBRA-1511
      while (ant.length - desce > 2 && terminaEmPalavraFuncao(ant[ant.length - desce - 1].word)) desce++ // KINEO-LEGENDA-SEM-QUEBRA-1511
      groups[g] = [...ant.slice(ant.length - desce), ...cur] // KINEO-LEGENDA-SEM-QUEBRA-1511
      groups[g - 1] = ant.slice(0, ant.length - desce) // KINEO-LEGENDA-SEM-QUEBRA-1511
    } // KINEO-LEGENDA-SEM-QUEBRA-1511
  } // KINEO-LEGENDA-SEM-QUEBRA-1511
  if (maxWords > 2) groups.splice(0, groups.length, ...semPiscada2512(groups, { // KINEO-LEGENDA-SEM-PISCADA-2512 — nenhum pedaço fica menos de 0,4 s na tela: junta-se ao vizinho da mesma frase
    fim: captionWindowEnd, atraso: CAPTION_SYNC_OFFSET, maxPalavras: maxWords, cabe: (p) => pedacoDaNegacaoCabe(p.map((x) => x.word), p[0].start < LEGENDA_GANCHO_ATE_SEGUNDOS),
    igual: (x, y) => normalizeCaptionWord(x) !== '' && normalizeCaptionWord(x) === normalizeCaptionWord(y), pausa: SENTENCE_GAP_SECONDS,
    combina: (x, y) => { const t = (p: readonly WhisperWord[]) => joinNarrationTokens(p.map((w) => w.word)), a = t(x), b = t(y), j = t([...x, ...y]); return (j === `${a} ${b}` || j === a + b) && (textDirectionOf(a) ?? ACTIVE_CAPTION_RTL) === (textDirectionOf(b) ?? ACTIVE_CAPTION_RTL) },
  }))

  for (let i = 0; i < groups.length; i++) {
    const chunk = groups[i]
    // KINEO-KARAOKE-2026-08-17 — usedWords acompanha chunkWords 1:1 (inclusive
    // no corte anti-stutter abaixo) pra que o timestamp de cada palavra exibida
    // seja EXATAMENTE o da palavra falada — sem paralelo, o karaoke pintaria a
    // palavra errada sempre que o guard removesse uma repetição.
    let usedWords = chunk
    let chunkWords = chunk.map((w) => w.word)

    // Anti-stutter guard. Even with clean boundaries, TTS repeats ("it. It's")
    // and Whisper hesitation tokens can put the same word at the tail of one
    // chunk and the head of the next. On screen that reads as a broken render.
    const prevGroup = groups[i - 1]
    const prevLast = prevGroup?.[prevGroup.length - 1]?.word ?? ''
    // LEGENDAS-R1 — só é stutter se a forma normalizada NÃO for vazia: dois
    // tokens que o normalizador esvazia (pontuação solta, símbolo) não são a
    // mesma palavra repetida, e apagar um deles some com fala do narrador.
    const prevNorm = normalizeCaptionWord(prevLast)
    // LEGENDA-REPETIDA-2912 — "a girl named Luna. | Luna loved the sea": o fim de frase entre as duas diz que a repetição é do texto,
    // não um gaguejo. Sem isto a segunda frase ia à tela sem o sujeito. O uso como tokenizador (maxWords ≤ 2) fica como era.
    const doTexto = maxWords > 2 && (prevGroup?.[prevGroup.length - 1]?.sentenceEnd === true || /[.!?…؟。！？][\s"'”’»)\]]*$/u.test(prevLast.trim()))
    if (
      chunkWords.length > 1 &&
      prevNorm !== '' && !doTexto &&
      prevNorm === normalizeCaptionWord(chunkWords[0])
    ) {
      chunkWords = chunkWords.slice(1)
      usedWords = usedWords.slice(1)
    }

    const text = joinNarrationTokens(chunkWords).trim() // KINEO-IDIOMAS-FORMATOS-2410
    if (!text) continue

    // Caption starts when its first word is spoken (+ sync offset).
    // PUSH #93 (FIX 4) — the FIRST chunk is exempt from CAPTION_SYNC_OFFSET.
    // The offset exists to stop a caption appearing a hair BEFORE the word it
    // transcribes; that risk doesn't exist at t=0 (there is no earlier caption
    // to be confused with), and on a 1–2s hook +0.15s is 7–15% of the entire
    // attention window burned on a blank frame. Every later chunk keeps it.
    // LEGENDAS-R1 (2026-09-14) — e o offset também é dispensado quando ele
    // empurraria o início para FORA da janela: uma palavra falada em 0,95 s de
    // uma janela de 1,0 s nascia em 1,10 s (duração no piso de 0,1 s), um
    // elemento inteiro depois do áudio — no caminho clássico ele vai para a
    // timeline; no Hollywood invade o bloco seguinte; no caminho por clipe é
    // descartado pelo `continue` do chamador e a palavra some da legenda.
    // Reproduzido em scripts/test-caption-chunker.mjs (controle b).
    const rawStart = chunk[0].start
    const offsetStart = rawStart + CAPTION_SYNC_OFFSET
    const adjustedStart = i === 0 || offsetStart >= captionWindowEnd ? Math.max(0, rawStart) : Math.max(0, offsetStart)

    // Caption ends when next chunk's first word starts, or at window end.
    // KINEO-SPRINT-12H-2026-07-29 — reads the next GROUP, not `windowWords[i +
    // maxWords]`. Groups are now variable length, so the old fixed stride was
    // pointing at an unrelated word the moment any chunk closed early on a
    // sentence boundary — which would have stretched or truncated the caption.
    const nextChunk = groups[i + 1]?.[0]
    const endTime = nextChunk ? nextChunk.start : captionWindowEnd
    // PUSH #93 (FIX 1) — captions may now run to the end of the narration, so
    // clamp the LAST chunk's tail to the window end. Without this the +0.15s
    // sync offset could push the final caption past the audio (and past the
    // timeline) once ctaTailSeconds is 0.
    const duration = Math.max(0.1, Math.min(endTime - rawStart, captionWindowEnd - adjustedStart))

    result.push({
      text,
      time: round3(adjustedStart),
      duration: round3(duration),
      highlight: pickHighlightWord(text),
      // KINEO-KARAOKE-2026-08-17 — timestamps por palavra (ver interface acima).
      words: usedWords.map((w) => ({
        word: (w.word ?? '').trim(),
        start: round3(w.start),
        end: round3(w.end),
      })),
    })
  }

  return result
}

// KINEO-LEGENDA-NEGACAO-0911 (2) — o pedaço da negação cabe na pílula? Até LEGENDA_NEGACAO_LINHAS linhas, pela MESMA conta de letras de fonteDaLegendaQueCabe (0,72 em por letra em caixa
// KINEO-LEGENDA-NEGACAO-0911 — alta; caixa do formato com 8% de respiro). `gancho` = o pedaço pode sair na fonte maior do gancho (a 1ª frase do filme, que vai até 6 s): a conta usa a fonte maior.
const LEGENDA_GANCHO_ATE_SEGUNDOS = 6 // KINEO-LEGENDA-NEGACAO-0911 — o teto de firstSentenceEndsAt (KINEO-HOOK-SENTENCE-2026-07-31)
function pedacoDaNegacaoCabe(palavras: readonly unknown[], gancho: boolean): boolean { // KINEO-LEGENDA-NEGACAO-0911
  const caixa = ACTIVE_ASPECT.width * ((parseFloat(ACTIVE_ASPECT.captionWidth) || 78) / 100) * 0.92 // KINEO-LEGENDA-NEGACAO-0911
  const porLinha = Math.max(1, Math.floor(caixa / ((gancho ? ACTIVE_ASPECT.hookFontSize : ACTIVE_ASPECT.captionFontSize) * LEGENDA_LETRA_EM))) // KINEO-LEGENDA-NEGACAO-0911
  return linhasDaLegenda(palavras, porLinha) <= LEGENDA_NEGACAO_LINHAS // KINEO-LEGENDA-NEGACAO-0911
} // KINEO-LEGENDA-NEGACAO-0911

// KINEO-LEGENDA-NEGACAO-0911 — a mesma regra no corte proporcional (sem Whisper, buildCaptionSegments fatia cada frase do roteiro de N em N palavras): dentro de cada frase, o pedaço que
// KINEO-LEGENDA-NEGACAO-0911 — bate no teto com uma negação dentro passa pelo mesmo plano (a oração vai até a vírgula ou o fim da frase) e o resto da frase volta a ser fatiado de N em N.
// KINEO-LEGENDA-NEGACAO-0911 — Aqui não se sabe o tempo do pedaço: a conta das linhas usa sempre a fonte do gancho (a maior). Frase sem plano = os MESMOS segmentos; nada a mudar = o MESMO array.
export function segmentosSemNegacaoPartida(segmentos: CaptionSegment[], maxWords: number): CaptionSegment[] { // KINEO-LEGENDA-NEGACAO-0911
  if (!(maxWords > 1)) return segmentos // KINEO-LEGENDA-NEGACAO-0911
  const fechaAFrase = (palavra: string): boolean => /[.!?…؟۔।。！？]["'”’»)\]」』]*$/.test(palavra) // KINEO-LEGENDA-NEGACAO-0911
  const fechaAOracao = (palavra: string): boolean => fechaAFrase(palavra) || /[,;:،؛，、；]["'”’»)\]」』]*$/.test(palavra) // KINEO-LEGENDA-NEGACAO-0911
  const saida: CaptionSegment[] = [] // KINEO-LEGENDA-NEGACAO-0911
  let mudou = false // KINEO-LEGENDA-NEGACAO-0911
  for (let i = 0; i < segmentos.length;) { // KINEO-LEGENDA-NEGACAO-0911
    let j = i // KINEO-LEGENDA-NEGACAO-0911 — a frase: os segmentos até o que termina em ponto (buildCaptionSegments nunca atravessa uma frase)
    while (j < segmentos.length - 1 && !fechaAFrase(segmentos[j].text.trim())) j++ // KINEO-LEGENDA-NEGACAO-0911
    const palavras = segmentos.slice(i, j + 1).flatMap((seg) => narrationTokens(seg.text)) // KINEO-LEGENDA-NEGACAO-0911
    const pedacos: string[][] = [] // KINEO-LEGENDA-NEGACAO-0911
    let atual: string[] = [], teto = maxWords, pedacoDaNegacao = false, planejou = false // KINEO-LEGENDA-NEGACAO-0911
    for (let k = 0; k < palavras.length; k++) { // KINEO-LEGENDA-NEGACAO-0911
      atual.push(palavras[k]) // KINEO-LEGENDA-NEGACAO-0911
      const ultima = k === palavras.length - 1 // KINEO-LEGENDA-NEGACAO-0911
      if (!ultima && !pedacoDaNegacao && atual.length >= teto && !fechaAOracao(palavras[k])) { // KINEO-LEGENDA-NEGACAO-0911
        let fim = k + 1 // KINEO-LEGENDA-NEGACAO-0911
        while (fim < palavras.length - 1 && !fechaAOracao(palavras[fim])) fim++ // KINEO-LEGENDA-NEGACAO-0911
        const plano = planoDaNegacao(atual, palavras.slice(k + 1, fim + 1), { palavra: (x) => x, maxPalavras: LEGENDA_NEGACAO_PALAVRAS, cabe: (itens) => pedacoDaNegacaoCabe(itens, true), idioma: ACTIVE_CAPTION_IDIOMA, viajaComASeguinte: (x) => terminaEmPalavraFuncao(x) }) // KINEO-LEGENDA-NEGACAO-0911
        if (plano) { // KINEO-LEGENDA-NEGACAO-0911
          if (plano.prefixo > 0) { pedacos.push(atual.slice(0, plano.prefixo)); atual = atual.slice(plano.prefixo) } // KINEO-LEGENDA-NEGACAO-0911
          teto = plano.tamanho // KINEO-LEGENDA-NEGACAO-0911
          pedacoDaNegacao = true // KINEO-LEGENDA-NEGACAO-0911
          planejou = true // KINEO-LEGENDA-NEGACAO-0911
        } // KINEO-LEGENDA-NEGACAO-0911
      } // KINEO-LEGENDA-NEGACAO-0911
      if (ultima || atual.length >= teto) { pedacos.push(atual); atual = []; teto = maxWords; pedacoDaNegacao = false } // KINEO-LEGENDA-NEGACAO-0911
    } // KINEO-LEGENDA-NEGACAO-0911
    if (planejou) { mudou = true; for (const pedaco of pedacos) { const text = joinNarrationTokens(pedaco).trim(); if (text) saida.push({ text, highlight: pickHighlightWord(text) }) } } // KINEO-LEGENDA-NEGACAO-0911
    else for (let s = i; s <= j; s++) saida.push(segmentos[s]) // KINEO-LEGENDA-NEGACAO-0911 — frase sem negação partida: os segmentos de antes, os mesmos objetos
    i = j + 1 // KINEO-LEGENDA-NEGACAO-0911
  } // KINEO-LEGENDA-NEGACAO-0911
  return mudou ? saida : segmentos // KINEO-LEGENDA-NEGACAO-0911
} // KINEO-LEGENDA-NEGACAO-0911

// ═══ KINEO-LEGENDA-SEM-QUEBRA-1511 — o corte proporcional (sem Whisper) deixa de fatiar de N em N às cegas ═══
// Fundador 15/11 (prints da vitrine: Mary Celeste "NO ONE AT THE" | "WHEEL.", "THE AZORES, SAILS TORN,"): quando a medição
// da voz falha, buildCaptionSegments (lib/openai) corta cada frase a cada N palavras sem olhar vírgula nem artigo — sai
// palavra sozinha no fim da frase e pedaço terminando em "the/at/of". Aqui cada frase é repartida em pedaços equilibrados
// de 2..N palavras: nunca palavra sozinha, nunca terminar em palavra-função (a mesma lista do corte por Whisper), a vírgula
// é o lugar preferido de cortar e nome próprio não se separa do número que o segue. Frase que já cabe em N: intocada.
// Escritas sem espaço (chinês, japonês, tailandês): intocadas. Nada a mudar = o MESMO array (os guardiões comparam).
export function partirFraseDaLegenda(palavras: readonly string[], max: number): number[] { // KINEO-LEGENDA-SEM-QUEBRA-1511
  const n = palavras.length // KINEO-LEGENDA-SEM-QUEBRA-1511
  if (n <= max || max < 2) return n ? [n] : [] // KINEO-LEGENDA-SEM-QUEBRA-1511
  const alvo = n / Math.ceil(n / max) // KINEO-LEGENDA-SEM-QUEBRA-1511
  const custo: number[] = new Array(n + 1).fill(Infinity), de: number[] = new Array(n + 1).fill(-1) // KINEO-LEGENDA-SEM-QUEBRA-1511
  custo[0] = 0 // KINEO-LEGENDA-SEM-QUEBRA-1511
  for (let fim = 2; fim <= n; fim++) { // KINEO-LEGENDA-SEM-QUEBRA-1511
    for (let tam = 2; tam <= max && tam <= fim; tam++) { // KINEO-LEGENDA-SEM-QUEBRA-1511 — nunca 1 palavra sozinha
      const ini = fim - tam // KINEO-LEGENDA-SEM-QUEBRA-1511
      if (!Number.isFinite(custo[ini])) continue // KINEO-LEGENDA-SEM-QUEBRA-1511
      const meio = fim < n, ultima = palavras[fim - 1] ?? '', proxima = palavras[fim] // KINEO-LEGENDA-SEM-QUEBRA-1511
      let c = custo[ini] + 10 + (tam - alvo) ** 2 // KINEO-LEGENDA-SEM-QUEBRA-1511
      if (meio && terminaEmPalavraFuncao(ultima)) c += 100 // KINEO-LEGENDA-SEM-QUEBRA-1511
      if (meio && palavrasDoNomeAntesDoNumero([{ word: 'x' }, { word: ultima }], proxima) > 0) c += 50 // KINEO-LEGENDA-SEM-QUEBRA-1511 — "World War | 3"
      if (meio && /^\p{Lu}[\p{L}'’-]*$/u.test(ultima) && /^\p{Lu}[\p{L}'’-]*[,.;:!?]?$/u.test(proxima ?? '')) c += 40 // KINEO-LEGENDA-SEM-QUEBRA-1511 — nome próprio não se parte ("World | War", "Mary | Celeste"); a 1ª palavra da frase não conta
      if (meio && /[,;:،؛，、；]["'”’»)\]」』]*$/.test(ultima)) c -= 6 // KINEO-LEGENDA-SEM-QUEBRA-1511 — a vírgula é o corte natural
      if (c < custo[fim] - 1e-9) { custo[fim] = c; de[fim] = ini } // KINEO-LEGENDA-SEM-QUEBRA-1511
    } // KINEO-LEGENDA-SEM-QUEBRA-1511
  } // KINEO-LEGENDA-SEM-QUEBRA-1511
  if (!Number.isFinite(custo[n])) return [n] // KINEO-LEGENDA-SEM-QUEBRA-1511
  const tams: number[] = [] // KINEO-LEGENDA-SEM-QUEBRA-1511
  for (let fim = n; fim > 0; fim = de[fim]) tams.unshift(fim - de[fim]) // KINEO-LEGENDA-SEM-QUEBRA-1511
  return tams // KINEO-LEGENDA-SEM-QUEBRA-1511
} // KINEO-LEGENDA-SEM-QUEBRA-1511
export function segmentosSemQuebra(segmentos: CaptionSegment[], maxWords: number): CaptionSegment[] { // KINEO-LEGENDA-SEM-QUEBRA-1511
  if (!(maxWords > 2)) return segmentos // KINEO-LEGENDA-SEM-QUEBRA-1511
  const fechaAFrase = (palavra: string): boolean => /[.!?…؟۔।。！？]["'”’»)\]」』]*$/.test(palavra) // KINEO-LEGENDA-SEM-QUEBRA-1511 — o mesmo fecho de frase de segmentosSemNegacaoPartida
  const semEspaco = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u // KINEO-LEGENDA-SEM-QUEBRA-1511
  const saida: CaptionSegment[] = [] // KINEO-LEGENDA-SEM-QUEBRA-1511
  let mudou = false // KINEO-LEGENDA-SEM-QUEBRA-1511
  for (let i = 0; i < segmentos.length;) { // KINEO-LEGENDA-SEM-QUEBRA-1511
    let j = i // KINEO-LEGENDA-SEM-QUEBRA-1511 — a frase: os segmentos até o que termina em ponto (buildCaptionSegments nunca atravessa uma frase)
    while (j < segmentos.length - 1 && !fechaAFrase(segmentos[j].text.trim())) j++ // KINEO-LEGENDA-SEM-QUEBRA-1511
    const daFrase = segmentos.slice(i, j + 1) // KINEO-LEGENDA-SEM-QUEBRA-1511
    const palavras = daFrase.flatMap((seg) => narrationTokens(seg.text)) // KINEO-LEGENDA-SEM-QUEBRA-1511
    const tams = daFrase.length > 1 && !daFrase.some((seg) => semEspaco.test(seg.text)) ? partirFraseDaLegenda(palavras, maxWords) : null // KINEO-LEGENDA-SEM-QUEBRA-1511
    const antes = daFrase.map((seg) => narrationTokens(seg.text).length) // KINEO-LEGENDA-SEM-QUEBRA-1511
    if (tams && tams.join(',') !== antes.join(',')) { // KINEO-LEGENDA-SEM-QUEBRA-1511
      mudou = true // KINEO-LEGENDA-SEM-QUEBRA-1511
      let k = 0 // KINEO-LEGENDA-SEM-QUEBRA-1511
      for (const tam of tams) { const text = joinNarrationTokens(palavras.slice(k, k + tam)).trim(); k += tam; if (text) saida.push({ text, highlight: pickHighlightWord(text) }) } // KINEO-LEGENDA-SEM-QUEBRA-1511
    } else saida.push(...daFrase) // KINEO-LEGENDA-SEM-QUEBRA-1511 — os mesmos objetos
    i = j + 1 // KINEO-LEGENDA-SEM-QUEBRA-1511
  } // KINEO-LEGENDA-SEM-QUEBRA-1511
  return mudou ? saida : segmentos // KINEO-LEGENDA-SEM-QUEBRA-1511
} // KINEO-LEGENDA-SEM-QUEBRA-1511

function wordCount(s: string): number {
  const t = (s ?? '').trim()
  if (!t) return 0
  return narrationWordCount(t) // KINEO-IDIOMAS-FORMATOS-2410
}

/**
 * Kineo-Beat-2026 — derive sentence-start timestamps (seconds) from the SAME
 * Whisper words the captions use. A sentence start is the `start` time of any
 * word whose PREVIOUS word ended a sentence (`.` `!` `?`, optionally followed by
 * a closing quote/paren). Used to beat-align clip cuts to the narration (esp.
 * the hook→body transition and the pre-payoff beat). Returns [] when there's no
 * usable Whisper data so callers fall open to the fixed cadence.
 */
export function sentenceStartTimes(words: WhisperWord[]): number[] {
  if (!Array.isArray(words) || words.length === 0) return []
  const starts: number[] = []
  for (let i = 1; i < words.length; i++) {
    const prev = words[i - 1]
    const t = words[i]?.start
    if (typeof t !== 'number' || !Number.isFinite(t)) continue
    // KINEO-SPRINT-12H-2026-07-29 — primary signal is the `sentenceEnd` flag
    // stamped from the Whisper SEGMENT stream (see markSentenceEnds). The old
    // regex below is kept ONLY as a fallback for payloads persisted before this
    // change and for the proportional path, where word text may be punctuated.
    // Relying on the regex alone is what kept this function returning [] on
    // every production render since the feature shipped.
    if (prev?.sentenceEnd === true || /[.!?…؟۔।。！？]["'”’»)\]」』]?$/.test((prev?.word ?? '').trim())) { // KINEO-LEGENDA-PONTO-ALFABETOS — revisor 30/10 (fd0a408e, árabe): ؟ ۔ । 。！？ também fecham frase
      starts.push(t)
    }
  }
  return starts
}

// Push #049 — fix voiceover storage on staging.
//
// Root cause of the prior "Could not store the voiceover" failure:
//   1. The raw-fetch upload was missing the `apikey` header that the
//      Supabase Storage REST API requires alongside the Authorization
//      bearer. Supabase rejects auth-bearer-only Storage uploads.
//   2. Node's `Buffer` is not officially a fetch `BodyInit` (TypeScript
//      flags this), and in some Vercel runtimes the body was getting
//      serialised in an unexpected way, producing a 400 from Storage.
//   3. The error was swallowed — only res.status + first 200 chars were
//      surfaced, hiding the actual Supabase error.body the engineer
//      needed to fix the bucket / policy.
//
// Fix: route the upload through @supabase/supabase-js with the service-
// role key. The library sets the correct headers (apikey + Authorization),
// wraps the binary in a Blob, and returns a typed error object we log in
// full. We also auto-create the bucket on first upload if it doesn't
// exist (idempotent — repeat creates return a known error we ignore).
//
// Returns a public URL (the bucket is created as public, matching how
// Creatomate consumes the audio source — it must be reachable without
// auth headers).
let cachedAdminClient: SupabaseClient | null = null
function getAdminClient(): SupabaseClient {
  if (cachedAdminClient) return cachedAdminClient
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL is not configured.')
  }
  if (!serviceKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured.')
  }
  cachedAdminClient = createSupabaseClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return cachedAdminClient
}

/**
 * Best-effort bucket bootstrap. If the bucket already exists we ignore
 * the "Bucket already exists" / 409 response. Any other error is
 * surfaced so the caller can see what's wrong.
 */
async function ensureVoiceoverBucket(admin: SupabaseClient): Promise<void> {
  const { error } = await admin.storage.createBucket(VOICEOVER_BUCKET, {
    public: true,
    fileSizeLimit: 25 * 1024 * 1024, // 25 MB is more than enough for ~3min mp3
    allowedMimeTypes: ['audio/mpeg', 'audio/mp3'],
  })
  if (!error) {
    console.log(`[compose] created storage bucket "${VOICEOVER_BUCKET}"`)
    return
  }
  const msg = (error.message ?? '').toLowerCase()
  // Supabase returns 409 / "already exists" / "duplicate" — all benign.
  if (
    msg.includes('already exists') ||
    msg.includes('duplicate') ||
    msg.includes('resource already')
  ) {
    return
  }
  // Anything else is an actual problem — log the full error and rethrow.
  console.error('[compose] ensureVoiceoverBucket error:', JSON.stringify(error))
  throw new Error(`Could not ensure storage bucket: ${error.message}`)
}

export async function uploadVoiceoverToSupabase(userId: string, buffer: Buffer): Promise<string> {
  console.log(
    `[compose] uploadVoiceoverToSupabase: user=${userId.slice(0, 8)} size=${buffer.length} bytes mime=audio/mpeg bucket=${VOICEOVER_BUCKET}`,
  )

  // Service-role admin client. Throws if env vars are missing — caller
  // converts that into the user-facing "service not configured" error.
  const admin = getAdminClient()

  // 1) Make sure the bucket exists. First upload of the deployment pays
  //    the bucket-create cost; subsequent uploads see "already exists"
  //    and skip.
  try {
    await ensureVoiceoverBucket(admin)
  } catch (bucketErr) {
    // ensureVoiceoverBucket already logged the full error — re-throw the
    // message verbatim so compose/route.ts can put it into its response.
    throw bucketErr
  }

  // 2) Upload. We wrap the Buffer in a Uint8Array view so the storage
  //    SDK serialises it correctly (Buffer is a subclass but the typing
  //    is happier with Uint8Array, which removes the pre-existing
  //    `BodyInit` TypeScript warning).
  const fileName = `vo-${userId.slice(0, 8)}-${Date.now()}.mp3`
  const filePath = fileName
  console.log(`[compose] storage upload path: ${VOICEOVER_BUCKET}/${filePath}`)

  const audioBytes = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength)
  const { data: uploadData, error: uploadError } = await admin.storage
    .from(VOICEOVER_BUCKET)
    .upload(filePath, audioBytes, {
      contentType: 'audio/mpeg',
      cacheControl: '3600',
      upsert: false,
    })

  if (uploadError) {
    // Surface the full Supabase error object so the operator sees the
    // root cause in logs (status / details / hint / code). We keep
    // SECRETS out — only the response from Supabase, never the service
    // key itself.
    console.error('[compose] supabase storage upload failed:', JSON.stringify({
      name: uploadError.name,
      message: uploadError.message,
      ...('statusCode' in uploadError ? { statusCode: (uploadError as { statusCode?: unknown }).statusCode } : {}),
      ...('error' in uploadError ? { error: (uploadError as { error?: unknown }).error } : {}),
    }))
    throw new Error(`Voiceover upload failed: ${uploadError.message}`)
  }

  console.log('[compose] supabase storage upload ok:', JSON.stringify(uploadData))

  // 3) Build the public URL. The bucket is created public above; the
  //    SDK returns the canonical public URL for the object.
  const { data: pub } = admin.storage.from(VOICEOVER_BUCKET).getPublicUrl(filePath)
  if (!pub?.publicUrl) {
    throw new Error('Voiceover upload succeeded but no public URL was returned.')
  }
  console.log(`[compose] voiceover public URL: ${pub.publicUrl}`)
  return pub.publicUrl
}

// ---------------------------------------------------------------------------
// Kineo-AudioCache-2026 — content-hash cache for TTS mp3 + Whisper timestamps.
//
// Every render used to re-synthesize OpenAI tts-1-hd AND re-run Whisper, even
// for byte-identical narration (and the corrective pass could fire a SECOND
// full TTS). This cache keys the produced mp3 + its Whisper word-timing JSON by
// hash(finalScript + voice + speed + model) in the existing `voiceovers` bucket
// (mirroring lib/videoCache.ts's HEAD-check idempotent pattern). On a hit we
// skip TTS AND Whisper entirely. Everything here is FAIL-OPEN: any error is
// swallowed and the caller behaves exactly as it does today (fresh synthesis).
// ---------------------------------------------------------------------------

const VOICEOVER_CACHE_PREFIX = 'cache'

export interface CachedVoiceoverEntry {
  /** Public URL of the cached mp3 (usable directly as the voiceover source). */
  voiceoverUrl: string
  /** Whisper word timestamps stored alongside the mp3 (may be empty). */
  words: WhisperWord[]
  /** Measured mp3 duration in seconds. */
  audioDuration: number
}

/**
 * Stable cache key = sha256(finalScript + voice + speed + model). Speed is
 * rounded to 3dp so trivial float noise doesn't fragment the cache.
 */
// KINEO-PREAQUECER-VOZ-2026-08-28 — a salt da chave do cache de voz morava
// como const LOCAL dentro de app/api/compose/route.ts. Com o pré-aquecimento
// (rota /api/prewarm-voiceover) passando a computar a MESMA chave, a salt
// precisa de fonte única — duplicar a string criaria o dia em que um bump de
// versão no compose deixa o prewarm aquecendo chaves mortas em silêncio.
// KINEO-VOLUME-DA-VOZ-2412 — v3: a voz baixa guardada antes não serve mais ao filme novo (cada roteiro repetido grava uma vez).
export const VOICEOVER_ENGINE_VERSION = 'v3-volume-2412'

export function computeVoiceoverCacheKey(parts: {
  script: string
  voice: string
  speed: number
  model: string
}): string {
  const speed = Number.isFinite(parts.speed) ? Math.round(parts.speed * 1000) / 1000 : 1
  const raw = `${(parts.script ?? '').trim()} ${parts.voice} ${speed} ${parts.model}`
  return createHash('sha256').update(raw).digest('hex')
}

/**
 * Resolve the effective TTS voice + speed the way generateTTS would, so the
 * cache key reflects the actual audio identity. Pure/deterministic given the
 * same inputs; falls back to the legacy onyx/passed-speed identity on any error.
 */
export function resolveTtsVoiceIdentity(
  script: string,
  speed: number,
  vertical: string | undefined,
  userTier: 'free' | 'premium' | 'cinematic',
  language: NarrationLanguage, // KINEO-IDIOMAS-15
  model: string,
  genero?: GeneroDoNarrador | null, // KINEO-FILTROS-2-3-0112 (c) — espelho de generateTTS: a mesma voz, a mesma chave do cache
): { voice: string; speed: number; model: string } {
  const cleaned = stripScriptMarkers(script) || salvageScriptNarration(script) // KINEO-ESTORNO-NARRACAO-2026-10-13 — espelho de generateTTS (mesma persona, mesma chave de cache)
  if (vertical) {
    try {
      const persona = selectPersonaForScript(cleaned, vertical, userTier, language, genero) // KINEO-FILTROS-2-3-0112 (c)
      if (usaVozGemini2212(language)) return { voice: chaveDaVozGemini2212(vozGemini2212(persona.voice), language, `${persona.voice}@${persona.defaultSpeed}`), speed, model } // VOZ-GEMINI-2212
      return { voice: persona.voice, speed: persona.defaultSpeed * speed, model }
    } catch {
      // fall through to legacy identity
    }
  }
  if (usaVozGemini2212(language)) return { voice: chaveDaVozGemini2212(vozGemini2212(vozComGenero('onyx', genero)), language, `${vozComGenero('onyx', genero)}@1`), speed, model } // VOZ-GEMINI-2212
  return { voice: vozComGenero('onyx', genero), speed, model } // KINEO-FILTROS-2-3-0112 (c)
}

/**
 * Look up a cached voiceover by key. Returns null on any miss/error (fail-open).
 * HEAD-checks the mp3 (idempotent, like videoCache.ts), then reads the sidecar
 * metadata (Whisper words + measured duration).
 */
export async function lookupCachedVoiceover(cacheKey: string): Promise<CachedVoiceoverEntry | null> {
  try {
    if (!cacheKey) return null
    const admin = getAdminClient()
    const mp3Path = `${VOICEOVER_CACHE_PREFIX}/${cacheKey}.mp3`
    const metaPath = `${VOICEOVER_CACHE_PREFIX}/${cacheKey}.meta.mp3`
    const { data: mp3Pub } = admin.storage.from(VOICEOVER_BUCKET).getPublicUrl(mp3Path)
    const { data: metaPub } = admin.storage.from(VOICEOVER_BUCKET).getPublicUrl(metaPath)
    if (!mp3Pub?.publicUrl || !metaPub?.publicUrl) return null

    const head = await fetch(mp3Pub.publicUrl, { method: 'HEAD', signal: AbortSignal.timeout(5000) })
    if (!head.ok) return null

    const metaRes = await fetch(metaPub.publicUrl, { signal: AbortSignal.timeout(5000) })
    if (!metaRes.ok) return null
    const meta = (await metaRes.json()) as { words?: WhisperWord[]; audioDuration?: number }
    const audioDuration =
      typeof meta.audioDuration === 'number' && meta.audioDuration > 0 ? meta.audioDuration : 0
    if (audioDuration <= 0) return null
    const words = Array.isArray(meta.words) ? meta.words : []
    console.log(
      `[compose] voiceover cache HIT key=${cacheKey.slice(0, 12)} words=${words.length} dur=${audioDuration.toFixed(1)}s`,
    )
    return { voiceoverUrl: mp3Pub.publicUrl, words, audioDuration }
  } catch (err) {
    console.warn('[compose] voiceover cache lookup failed (treating as miss):', err instanceof Error ? err.message : String(err))
    return null
  }
}

/**
 * Store a synthesized voiceover (mp3 + Whisper word-timing metadata) under the
 * cache key. Returns the mp3 public URL on success, null on any failure. The
 * metadata sidecar is uploaded with an audio/mpeg content-type (parsed by body,
 * not header) so it passes the `voiceovers` bucket's audio-only MIME allowlist.
 * Fully best-effort — never throws.
 */
export async function storeCachedVoiceover(
  cacheKey: string,
  buffer: Buffer,
  words: WhisperWord[],
  audioDuration: number,
): Promise<string | null> {
  try {
    if (!cacheKey || !buffer || buffer.length === 0 || !(audioDuration > 0)) return null
    if (vozesDaReserva2212.has(buffer)) cacheKey = chaveDaReserva2212(cacheKey) // VOZ-GEMINI-2212
    if (vozesApertadas2712.has(buffer)) cacheKey = chaveApertada2712(cacheKey) // FALA-QUE-CABE-2712
    const admin = getAdminClient()
    await ensureVoiceoverBucket(admin)
    const mp3Path = `${VOICEOVER_CACHE_PREFIX}/${cacheKey}.mp3`
    const metaPath = `${VOICEOVER_CACHE_PREFIX}/${cacheKey}.meta.mp3`

    const audioBytes = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength)
    const { error: mp3Err } = await admin.storage
      .from(VOICEOVER_BUCKET)
      .upload(mp3Path, audioBytes, { contentType: 'audio/mpeg', cacheControl: '86400', upsert: true })
    if (mp3Err) {
      console.warn('[compose] voiceover cache mp3 store failed:', mp3Err.message)
      return null
    }

    const metaBytes = new TextEncoder().encode(
      JSON.stringify({ words: words ?? [], audioDuration, createdAt: new Date().toISOString() }),
    )
    const { error: metaErr } = await admin.storage
      .from(VOICEOVER_BUCKET)
      .upload(metaPath, metaBytes, { contentType: 'audio/mpeg', cacheControl: '86400', upsert: true })
    if (metaErr) {
      // mp3 stored but metadata failed → future lookups will miss and re-synth.
      console.warn('[compose] voiceover cache metadata store failed:', metaErr.message)
      return null
    }

    const { data: pub } = admin.storage.from(VOICEOVER_BUCKET).getPublicUrl(mp3Path)
    console.log(`[compose] voiceover cache STORE key=${cacheKey.slice(0, 12)}`)
    return pub?.publicUrl ?? null
  } catch (err) {
    console.warn('[compose] voiceover cache store failed:', err instanceof Error ? err.message : String(err))
    return null
  }
}

interface CreatomateElement {
  type: 'video' | 'audio' | 'text' | 'shape' | 'image' // KINEO-1-HIBRIDO: still gerado
  track: number
  time: number
  duration: number
  source?: string
  text?: string
  x?: string
  y?: string
  width?: string
  height?: string
  fit?: string
  loop?: boolean
  trim_start?: number
  speed?: string // KINEO-FIM-INTEIRO-IMAGEM-LENTA-2412 — documentado: 50% a 200% (creatomate.com/llms/media.md)
  volume?: string
  // Kineo-Audio-2026 — background-music fades (seconds). Creatomate applies
  // these to audio-carrying elements; safe to set only on the music track.
  audio_fade_in?: number
  audio_fade_out?: number
  fill_color?: string
  stroke_color?: string
  stroke_width?: number
  font_family?: string
  font_size?: number
  font_weight?: string
  text_direction?: 'ltr' | 'rtl' // KINEO-LEGENDA-RTL-2710 — propriedade documentada do Creatomate (creatomate.com/llms/text.md); só entra em legenda RTL
  // PUSH #93 — safe-zone layout. `y_anchor: '100%'` pins the element by its
  // BOTTOM edge, so a caption that wraps to 2–3 lines grows upward into empty
  // footage instead of downward into YouTube's bottom chrome. `line_height`
  // makes the per-line height deterministic so the worst-case box height can
  // actually be reasoned about (see the SHORTS SAFE-ZONE LAYOUT block).
  x_anchor?: string
  y_anchor?: string
  line_height?: string
  // PUSH #94 — Creatomate compositing mode for shape overlays ('multiply' /
  // 'screen'). Optional on purpose: only the colour-grade shapes set it.
  blend_mode?: string
  // PUSH #95 — SHAPE GEOMETRY. A `type: 'shape'` element has NO geometry other
  // than this SVG-style path (the API default is `"path": null`). x/y/width/
  // height only position and scale the box the path is drawn into — with no
  // `path` the element has nothing to fill, so it DRAWS NOTHING, and Creatomate
  // silently ignores it rather than erroring. Every shape must set this.
  path?: string
  // Push #256 — caption pill background + rounded corners
  background_color?: string
  background_x_padding?: string
  background_y_padding?: string
  border_radius?: number
  enter_transition?: { type: string; duration: number }
  // Push #292 — Ken Burns slow zoom animation
  animations?: unknown[]
}

// PUSH #95 — the ONE rectangle path every shape in this repo uses. Coordinates
// are Creatomate's unitless 0..100 boxed space (NOT percentages): the path is
// drawn into whatever box x/y/width/height define, so this single string is a
// full-bleed rectangle at ANY size. It is byte-for-byte the path Creatomate's
// own Node SDK injects for its `Rectangle` class (Shape + this path) and the
// path their editor emits for a plain fill-only bar. Never hand-write it.
export const RECT_PATH = 'M 0 0 L 100 0 L 100 100 L 0 100 L 0 0 Z'

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v))
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000
}

/**
 * Push #066 — build the Creatomate text element(s) for a single caption
 * slot. Renders ONE text element so captions never stack on screen.
 *
 * Visual rule (guided captions):
 *   - If the segment carries a highlight word, the whole caption is
 *     rendered in yellow (#FFD700). The viewer's eye locks onto
 *     high-impact moments without us doing fragile per-word positioning.
 *   - Otherwise the caption renders in white.
 *
 * Why not two layers / inline rich text:
 *   Push #064 used a separate floating yellow accent word above the
 *   white caption. In practice this read as two stacked subtitle lines
 *   and the positioning never landed cleanly on top of the matching
 *   word in the white caption. Per-word inline color via Creatomate
 *   rich-text markup is feature-gated across versions, so a malformed
 *   tag would render as literal `[color]` text — unacceptable.
 *   Whole-line color is the simplest path that's guaranteed to render
 *   correctly on every Creatomate template.
 *
 * Safety: the build is wrapped in try/catch and ALWAYS returns at least
 * the plain white caption element — a failed highlight decision can
 * never break the render.
 */
// Push #256 — Caption quality overhaul:
//   1. Larger font (58→76) + heavier stroke (3→4) for mobile readability.
//   2. Lower position (68%→74%) — closer to the bottom where viewers look on Shorts.
//   3. Dark pill background (background_color + padding) so captions read on
//      any footage, removing the need for a dense stroke alone.
//   4. Word-level highlight: instead of coloring the whole line yellow, we keep
//      the base caption in white and emit a SECOND element on track 7 showing
//      just the highlight keyword in large yellow — creating the "word pop"
//      effect seen in high-retention Shorts. (Push #277 reverted the second
//      element — see the docstring above — so captions in fact emit track 5
//      only, and the track-conflict question below is moot either way.)
//      KINEO-ONE-WATERMARK-2026-08-07 — track 6 (the CTA tail) and track 10
//      (the intro lockup) are no longer emitted at all, so the only other
//      overlay track left in a render is 9, the watermark, at y 5%.
export function buildCaptionElements({
  text,
  time,
  duration,
  highlight,
  emphasize = false,
  hook = false,
  karaokeWords,
  captionLanguage,
}: {
  text: string
  time: number
  duration: number
  highlight?: string | null
  captionLanguage?: string
  // Fast Mode v2 (d) — true → whole line renders in HIGHLIGHT_COLOR (yellow
  // pop for money/number/power-word chunks).
  // PUSH #93 — this is now passed on EVERY tier, not just Fast (see FIX 3).
  emphasize?: boolean
  // PUSH #93 — true for caption chunks inside the opening hook window: larger
  // font + a stronger enter transition so the first line reads as a hook.
  hook?: boolean
  // KINEO-KARAOKE-2026-08-17 — palavras do chunk com timestamps ABSOLUTOS da
  // timeline (o chamador soma o offset do bloco no Hollywood). Presente com
  // 2+ palavras → modo karaoke: a linha fica branca e a palavra sendo narrada
  // pinta de amarelo via estilo inline `[color]` do Creatomate (documentado
  // oficialmente em creatomate.com/llms/text.md — o receio antigo de tag
  // quebrada era de uma versão anterior da plataforma). Ausente → comporta-se
  // exatamente como antes (uma linha, ênfase por linha inteira).
  karaokeWords?: CaptionChunkWord[]
}): CreatomateElement[] {
  // KINEO-LEGENDA-SEM-ASPAS-1111 [CEO 11/11] — a legenda não mostra as aspas de abertura/fecho do roteiro (« » “ ” „ "): 24564d97 saiu
  // com "«¿PERO CÓMO NO HABÍA" e "COLOR Y TOP.»". Só a legenda: a fala e o roteiro não passam por aqui.
  // Letter casing belongs to this film. A concurrent render can change the
  // default font language while a caption rebuild is awaiting its source.
  const turkish = /^tr(?:[-_]|$)/i.test(captionLanguage ?? '')
  const captionUpper = (s: string) => turkish ? s.normalize('NFC').toLocaleUpperCase('tr') : s.toUpperCase()
  text = semAspasNaLegenda(text)
  if (highlight) highlight = semAspasNaLegenda(highlight)
  if (Array.isArray(karaokeWords)) karaokeWords = karaokeWords.map((w) => ({ ...w, word: semAspasNaLegenda(w.word) })).filter((w) => w.word !== '')
  // Push #292 — OpusClip/InVideo quality upgrade:
  //   - UPPERCASE text: standard across all professional Shorts tools
  //   - Font 52→70: larger captions are more readable on mobile
  //   - y: 79%→72%: moved up so more footage is visible below captions
  //   - Pop transition (0.08s) instead of fade: snappier, more energetic
  //   - Slightly narrower pill (88%→84%) to look less like a subtitle bar
  // PUSH #93 — SAFE ZONE. Was `y: '72%'` with `width: '84%'`, `font_size: 70`
  // and the default (center) anchor, so the caption box was centered on 72% and
  // grew SYMMETRICALLY: a 3-word chunk containing a long word wraps to 2–3 lines
  // and each extra line pushed ~37px further DOWN, landing the last line at
  // ~80–84% — squarely under YouTube's title/channel/progress chrome. The pill
  // also reached x≈1024px, i.e. under the like/comment button column.
  // Fix: pin the box by its BOTTOM edge at CAPTION_BOTTOM_Y (78%) so wrapping
  // grows upward into empty footage, narrow it to 78% so it clears the right
  // ~90px chrome, and drop the font 70→62 with an explicit line_height so the
  // worst-case height is predictable (see the SHORTS SAFE-ZONE LAYOUT block).
  // KINEO-LEGENDA-RTL-2710 [TRAVA 8.2 — vai do fundador 27/10 "faz todos esses consertos de 1 a 6"] — urdu/árabe/persa/hebraico:
  // o texto fica na ORDEM LÓGICA (nunca invertido), o elemento declara text_direction 'rtl' e fica centralizado; o karaokê // KINEO-LEGENDA-RTL-2710
  // por [color] é DESLIGADO (abaixo), porque é a fronteira do span que o Creatomate dispõe LTR e embaralha as palavras // KINEO-LEGENDA-RTL-2710
  // (render c5e68914). Texto LTR: `rtl` é false e o elemento sai byte a byte como antes. // KINEO-LEGENDA-RTL-2710
  const rtl = textDirectionOf(text) ?? ACTIVE_CAPTION_RTL // KINEO-LEGENDA-RTL-2710
  const baseCaption: CreatomateElement = {
    type: 'text',
    track: 5,
    time,
    duration,
    text: captionUpper(text ?? ''),
    ...(rtl ? { text_direction: 'rtl' as const } : {}), // KINEO-LEGENDA-RTL-2710 — o centro (x_alignment 50 %) já vem do formato em todos os aspectos desde 14/10 (lib/aspect.ts)
    x: '50%',
    // KINEO-MULTIFORMATO-2026-09-02 — em 9:16 estes valores são idênticos aos
    // constantes acima (78%/78%/62/76); nos outros formatos vêm de aspect.ts.
    y: ACTIVE_ASPECT.captionBottomY,
    y_anchor: '100%',
    width: ACTIVE_ASPECT.captionWidth,
    ...(ACTIVE_ASPECT.captionXAlignment ? { x_alignment: ACTIVE_ASPECT.captionXAlignment } : {}), // KINEO-PARCEIRO-EYEBIBLE-1410 — 16:9/1:1/4:5 centralizados; 9:16 sem a chave (byte a byte igual)
    font_family: ACTIVE_CAPTION_FONT, // KINEO-IDIOMAS-15: por idioma
    // PUSH #93 (FIX 4) — the opening chunk is rendered larger so the hook lands
    // with weight. Still bottom-anchored, so the extra height grows upward and
    // the safe-zone floor is unchanged.
    font_size: fonteDaLegendaQueCabe(text, hook ? ACTIVE_ASPECT.hookFontSize : ACTIVE_ASPECT.captionFontSize, ACTIVE_ASPECT.width, ACTIVE_ASPECT.captionWidth), // KINEO-LEGENDA-LARGURA-3010
    font_weight: '800',
    line_height: '105%',
    // Fast Mode v2 (d) — emphasized chunks go whole-line yellow (mobile-safe:
    // same size/stroke/pill, only the fill changes so contrast never drops).
    fill_color: emphasize ? HIGHLIGHT_COLOR : '#ffffff',
    stroke_color: 'rgba(0,0,0,0.98)',
    // PUSH #94 — 5→3. The spec stacked BOTH a heavy black stroke AND a
    // rgba(0,0,0,0.60) pill; tier-1 tools commit to one or the other, and
    // doubling up just thickens the glyphs into mush at the new 86/104 sizes.
    // We keep the PILL (more legible over busy stock footage than a stroke)
    // and keep a THIN stroke, which still buys separation where a light glyph
    // meets the pill edge. Colour deliberately unchanged.
    stroke_width: 3,
    background_color: 'rgba(0,0,0,0.60)',
    // PUSH #93 — 4%→2.5% so the darkened pill stays left of the 990px
    // action-button column even on a line that fills the full box width.
    // PUSH #94 — 2.5%→3%, and NOT the 4% first proposed. Arithmetic: this
    // padding is a percentage of the ELEMENT WIDTH (CAPTION_WIDTH 78% of
    // 1080px = 842.4px), not of the word, so switching to one word per chunk
    // does NOT shrink it — the pill already hugs the word. Worst case is a
    // single long word that fills the box:
    //   3%  → 842.4 + 2*25.3 = 893.0px → centred span [93.5, 986.5]  ✅
    //   4%  → 842.4 + 2*33.7 = 909.8px → centred span [85.1, 994.9]  ❌
    // 4% breaches BOTH guardrails documented in the safe-zone block (the 90px
    // left margin and the 990px like/comment/share column), so 3% is the
    // largest value that still keeps the #93 guarantee. Slightly more generous
    // than 2.5% (0.29em vs 0.24em at font 86), which is the "hug" we wanted.
    background_x_padding: '3%',
    background_y_padding: '2%',
    border_radius: 10,
    // PUSH #93 (FIX 4) — stronger, slightly longer pop on the hook chunk.
    enter_transition: hook ? { type: 'pop', duration: 0.25 } : { type: 'pop', duration: 0.08 },
  }
  // KINEO-LEGENDA-NUMERO-RTL-0111 — legenda RTL: algarismo arábico-índico/persa sai em ASCII (o Creatomate inverte a corrida
  // ٠-٩ com text_direction 'rtl': "١٩٢٢" virou "٢٢٩١" no render 8d314182; ASCII sai na ordem — ver lib/textLanguage.ts).
  if (rtl) baseCaption.text = algarismosDaLegendaRtl(baseCaption.text ?? '') // KINEO-LEGENDA-NUMERO-RTL-0111

  // Push #277 — remove yellow keyword pop (track 7). The two-layer approach
  // (white caption on track 5 + yellow word on track 7) was rendering as two
  // visible subtitle lines which looked like duplicate/random captions to viewers.
  // Single white caption only — clean, no confusion, timing already perfect.

  // ── KINEO-KARAOKE-2026-08-17 — highlight amarelo palavra-a-palavra ────────
  // Pedido do fundador: "o texto mudar de branco pra amarelo na frase em que
  // está sendo narrado". Implementação: em vez de UM elemento por chunk,
  // emitimos um elemento por PALAVRA — todos com texto, posição e pill
  // idênticos, mudando só qual palavra carrega o span [color #FFD700]. Como a
  // troca é instantânea (enter_transition só no primeiro) e o layout é
  // byte-idêntico, o viewer percebe apenas a cor correndo pela frase — o
  // efeito karaoke do Submagic/OpusClip, de graça, em TODOS os motores.
  // Por que isso NUNCA repete o desastre do Push #064: lá eram DOIS elementos
  // SIMULTÂNEOS empilhados (linha branca + palavra amarela flutuante); aqui é
  // sempre UM elemento visível por vez, no mesmo track 5.
  try {
    if (Array.isArray(karaokeWords) && karaokeWords.length > 1 && duration > 0.3 && !rtl) { // KINEO-LEGENDA-RTL-2710 — RTL: um elemento inteiro por chunk, sem span (ordem certa vale mais que a palavra amarela)
      const chunkEnd = round3(time + duration)
      // Fronteiras de exibição: palavra i fica amarela de b[i] até b[i+1].
      // Clampadas ao intervalo do chunk e forçadas monotônicas (Whisper pode
      // reportar starts levemente fora de ordem em tokens colados).
      const bounds: number[] = []
      for (let i = 0; i < karaokeWords.length; i++) {
        const raw = i === 0 ? time : karaokeWords[i].start
        const clamped = Math.min(chunkEnd, Math.max(time, raw))
        bounds.push(round3(Math.max(clamped, bounds[i - 1] ?? time)))
      }
      // Palavras com janela <50ms não ganham elemento próprio (flicker); a
      // anterior simplesmente segue amarela até a próxima fronteira mantida —
      // zero buraco na tela.
      const kept: number[] = [0]
      for (let i = 1; i < karaokeWords.length; i++) {
        const prevStart = bounds[kept[kept.length - 1]]
        if (bounds[i] - prevStart >= 0.05) kept.push(i)
      }
      if (kept.length > 1) {
        const upper = karaokeWords.map((w) => captionUpper(w.word ?? ''))
        const els: CreatomateElement[] = []
        for (let k = 0; k < kept.length; k++) {
          const i = kept[k]
          const segStart = k === 0 ? time : bounds[i]
          const segEnd = k === kept.length - 1 ? chunkEnd : bounds[kept[k + 1]]
          if (segEnd - segStart < 0.04) continue
          const richText = joinNarrationTokens(upper.map((w, j) => (j === i ? `[color ${HIGHLIGHT_COLOR}]${w}[/color]` : w))).trim() // KINEO-IDIOMAS-FORMATOS-2410
          els.push({
            ...baseCaption,
            time: round3(segStart),
            duration: round3(segEnd - segStart),
            text: richText,
            // Linha branca sempre — o amarelo é da palavra corrente. A ênfase
            // de linha inteira (emphasize) só vale no fallback sem karaoke,
            // senão a linha amarela engoliria o highlight da palavra.
            fill_color: '#ffffff',
            // Pop só na ENTRADA do chunk; as trocas internas são cortes secos
            // pra ler como cor correndo, não como legenda piscando.
            ...(k === 0 ? {} : { enter_transition: undefined }),
          })
        }
        if (els.length > 0) return els
      }
    }
  } catch {
    // Karaoke é enfeite; a legenda é obrigação. Qualquer falha aqui cai no
    // elemento único de sempre.
  }

  return [baseCaption]
}

// ═══ KINEO-KLING25-PLANOS-5S-2026-09-28 — linha do tempo com o comprimento REAL de cada clipe ═══════════════════════
// O Kling 2.5 passou a pedir planos de 5 s (lib/cinematic/klingShots). O corte clássico abaixo (slotLen = min(CLIP_LEN,
// total/clipes), CLIP_LEN = 10 no Kling, encaixe de frase até slotLen + 2,5) deixaria um clipe de 5 s ocupar ~9 s com
// loop:true — os mesmos quadros duas vezes na tela, o que o fundador proibiu. Garantia desta função, para TODO trecho:
// trimStart + len + overlap ≤ segundos do clipe. Distribuição: nível d'água (cada clipe leva a sua parte do que falta,
// sem passar do próprio teto; o que um clipe curto não carrega, os seguintes carregam); o corte encaixa no início de
// frase (Whisper) quando cabe no teto E os clipes restantes ainda cobrem o resto. Só se a soma dos tetos não cobrir o
// filme (clipe perdido na fal, voz mais lenta que a régua) um clipe volta — e o reuso também fica dentro do teto.
// Pura e sem dependência (o guardião a executa isolada).
//
// REVISÃO ADVERSARIAL (28/09) — o nível d'água dividia o tempo cego à fronteira da cena: no 06fe798a (185 palavras,
// 78,8 s) o plano 12 ("Follow for more divine stories.") ia ao ar 8 s antes da própria frase, que tocou sobre a
// ABERTURA reusada; 5 de 12 planos mostravam menos de 25 % da própria fala. Com `anchors` (o instante em que a fala de
// cada clipe começa — clipSpeechAnchors) cada clipe termina onde a fala do SEGUINTE começa, dentro do próprio teto; se
// o teto não chega, o seguinte entra antes e volta a alcançar a sua frase no corte dele (o erro não se acumula). Os
// clipes que restam sempre cobrem o resto do filme (limite de trás), e o reuso só existe se a soma dos tetos não cobrir.
export interface CappedClipSlot { clip: number; time: number; len: number; trimStart: number }
export function planCappedClipTimeline(input: {
  totalDuration: number
  clipSeconds: ReadonlyArray<number>
  beatTimes?: ReadonlyArray<number>
  /** Instante em que a fala de cada clipe começa (um por clipe; o do 1º é ignorado — ele abre o filme). */
  anchors?: ReadonlyArray<number> | null
  trimStart: number
  overlap: number
  /** KINEO-OMNI-MULTIBLOCO-FIM-SEM-RECICLAR-0612 — quando true, jamais volta para o clipe 0 no fim da timeline. */
  naoReciclar?: boolean
}): CappedClipSlot[] {
  const r3 = (v: number) => Math.round(v * 1000) / 1000
  const floor3 = (v: number) => Math.floor(v * 1000 + 1e-6) / 1000
  const total = Number.isFinite(input.totalDuration) && input.totalDuration > 0 ? input.totalDuration : 0
  const n = input.clipSeconds.length
  if (n === 0 || total <= 0) return []
  const trim = Math.max(0, input.trimStart)
  const overlap = Math.max(0, input.overlap)
  const caps = input.clipSeconds.map((s) => Math.max(0.5, floor3(s - trim - overlap)))
  const beats = (input.beatTimes ?? []).filter((t) => Number.isFinite(t) && t > 0 && t < total)
  const slots: CappedClipSlot[] = []
  let cursor = 0
  const anchors = Array.isArray(input.anchors) && input.anchors.length === n && input.anchors.every((t) => Number.isFinite(t))
    ? input.anchors
    : null
  if (anchors) {
    // KINEO-KLING25-PLANOS-5S-2026-09-28 — cada corte no início da fala do clipe seguinte, entre dois limites: nunca além
    // do teto do clipe (hi) e nunca tão cedo que os clipes restantes não cubram o resto do filme (lo).
    const MIN_LEN = 0.5
    const suffix = new Array<number>(n + 1).fill(0)
    for (let i = n - 1; i >= 0; i--) suffix[i] = suffix[i + 1] + caps[i]
    for (let i = 0; i < n && cursor < total - 0.001; i++) {
      let end: number
      if (i === n - 1) end = cursor + caps[i]
      else {
        const hi = cursor + caps[i]
        const lo = Math.max(cursor + Math.min(MIN_LEN, caps[i]), total - suffix[i + 1])
        end = lo > hi ? hi : Math.min(hi, Math.max(lo, Math.min(anchors[i + 1], total)))
      }
      const segLen = Math.min(r3(Math.min(end, total) - cursor), caps[i])
      if (!(segLen > 0.001)) continue
      slots.push({ clip: i, time: r3(cursor), len: segLen, trimStart: trim })
      cursor = r3(cursor + segLen)
    }
  }
  for (let i = 0; !anchors && i < n && cursor < total - 0.001; i++) {
    const remaining = r3(total - cursor)
    const rest = caps.slice(i)
    const restAfter = rest.slice(1).reduce((a, c) => a + c, 0)
    // nível d'água: L com Σ min(teto, L) = o que falta — os clipes daqui para frente dividem o resto por igual
    let level = Number.POSITIVE_INFINITY
    if (rest.reduce((a, c) => a + c, 0) > remaining) {
      const sorted = [...rest].sort((a, b) => a - b)
      let left = remaining
      for (let k = 0; k < sorted.length; k++) {
        const share = left / (sorted.length - k)
        if (sorted[k] >= share) { level = share; break }
        left -= sorted[k]
      }
    }
    let segLen = r3(Math.min(caps[i], level, remaining))
    if (i < n - 1 && beats.length > 0 && remaining > segLen + 0.001) {
      // mesma janela do corte clássico (slot − 1,8 … slot + 2,5), mas nunca além do teto do clipe e nunca tão cedo que
      // os clipes restantes não cubram o resto do filme
      const lo = Math.max(cursor + Math.max(1.5, segLen - 1.8), total - restAfter)
      const hi = cursor + Math.min(caps[i], segLen + 2.5)
      const ideal = cursor + segLen
      let best: number | null = null
      let bestDist = Number.POSITIVE_INFINITY
      for (const t of beats) {
        if (t <= lo || t >= hi) continue
        const d = Math.abs(t - ideal)
        if (d < bestDist) { bestDist = d; best = t }
      }
      if (best !== null) segLen = r3(best - cursor)
    }
    if (!(segLen > 0.4)) segLen = r3(Math.min(caps[i], remaining))
    segLen = Math.min(segLen, caps[i])
    slots.push({ clip: i, time: r3(cursor), len: segLen, trimStart: trim })
    cursor = r3(cursor + segLen)
  }
  // Sobra: a imagem não cobre o filme. Reuso em ordem, cada volta entrando mais adiante no clipe — sempre dentro do teto.
  let r = 0
  while (!input.naoReciclar && cursor < total - 0.001 && r < 400) {
    const j = r % n
    const reuse = Math.floor(r / n) + 1
    const len = r3(Math.min(caps[j], total - cursor))
    const room = Math.max(0, floor3(input.clipSeconds[j] - overlap - len - trim))
    const offset = Math.min(reuse * (len + 0.6), room)
    slots.push({ clip: j, time: r3(cursor), len, trimStart: r3(trim + offset) })
    cursor = r3(cursor + len)
    r++
  }
  return slots
}

// ═══ KINEO-KLING25-PLANOS-5S-2026-09-28 — o instante em que a fala de cada clipe começa ═══════════════════════════
// Revisão adversarial (28/09): "cortar no instante do Whisper da 1ª palavra de cada cena". `wordStarts[i]` é o índice
// da 1ª palavra do clipe i em `narrationWords` (a narração ASSINADA). O Whisper nem sempre tem as mesmas palavras
// ("hurricane-force" em uma ou duas, "2013" por extenso), então o índice vira posição proporcional e se ajusta a até 4
// palavras de distância: a mesma palavra ganha, o início de frase ajuda quando a cena abre frase. O corte fica na pausa
// antes da palavra (até 0,15 s antes, nunca antes do fim da palavra anterior). Sem Whisper: posição proporcional sobre a
// fala. Nunca decresce. Pura (o guardião executa isolada).
export function clipSpeechAnchors(input: {
  narrationWords: ReadonlyArray<string>
  wordStarts: ReadonlyArray<number>
  whisperWords?: ReadonlyArray<WhisperWord> | null
  speechSeconds: number
}): number[] {
  const r3 = (v: number) => Math.round(v * 1000) / 1000
  const norm = (w: string) => String(w ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  const N = input.narrationWords.length
  const ww = (input.whisperWords ?? []).filter((w) => w && Number.isFinite(w.start) && Number.isFinite(w.end))
  const M = ww.length
  const speech = Number.isFinite(input.speechSeconds) && input.speechSeconds > 0 ? input.speechSeconds : 0
  const out: number[] = []
  input.wordStarts.forEach((k, i) => {
    let t = 0
    if (i > 0 && N > 0 && Number.isFinite(k) && k > 0) {
      if (M >= 2) {
        const guess = Math.max(1, Math.min(M - 1, Math.round((k * M) / N)))
        const alvo = norm(input.narrationWords[k] ?? '')
        const abreFrase = /[.!?…]["'”’)\]]*$/u.test(input.narrationWords[k - 1] ?? '')
        let best = guess
        let bestScore = Number.POSITIVE_INFINITY
        for (let m = Math.max(1, guess - 4); m <= Math.min(M - 1, guess + 4); m++) {
          let score = Math.abs(m - guess)
          if (alvo && norm(ww[m].word) === alvo) score -= 10
          const prev = ww[m - 1]
          if (abreFrase && (prev.sentenceEnd === true || /[.!?…؟۔।。！？]["'”’»)\]」』]?$/.test(String(prev.word ?? '').trim()))) score -= 6 // KINEO-LEGENDA-PONTO-ALFABETOS — revisor 30/10 (fd0a408e, árabe): ؟ ۔ । 。！？ também fecham frase
          if (score < bestScore) { bestScore = score; best = m }
        }
        t = Math.max(ww[best - 1].end, ww[best].start - 0.15)
      } else {
        t = (speech * Math.min(k, N)) / N
      }
    }
    out.push(r3(Math.max(out.length ? out[out.length - 1] : 0, t)))
  })
  return out
}

// ═══ KINEO-FIM-NAO-VOLTA-0611 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — os cortes do ramo clássico ═══
// Revisor 05/11 (Roland, 54bc40c3: Seedance 1.5, 11 clipes de 10 s, fala de 104,9 s → filme de 105 s): os últimos 3,6 s do filme
// voltaram à cena de ABERTURA. Com 105 s / 11 clipes o slot é 9,545 s e o teto do corte é 10 s: o encaixe no início de frase só
// conseguia ENCURTAR (até −1,8 s), quase nunca alongar (+0,455 s). Quatro cortes encurtados (−1,275 −0,93 −1,12 −0,305) somaram
// 3,63 s; os 11 clipes acabaram em 101,365 s e a sobra foi para cleanClips[11 % 11] = o clipe 0. Irmão do mesmo defeito: no último
// clipe, resto entre o slot e o teto (ou só o arredondamento do slot) deixava um toco que também caía no clipe 0.
// Esta função é a conta dos cortes do ramo (o laço de antes, linha a linha) mais UMA guarda na 1ª passada pelos clipes
// (`guardaDoFim`, fora do fast stock): o que sobra da linha do tempo tem de caber nos clipes que restam, cada um com no máximo o
// teto do corte (maxCut — o mesmo teto de antes: nenhum clipe mostra mais tela do que já podia). O corte de antes que respeita isso
// fica como era (todo plano que não voltava ao clipe 0 sai igual); senão vale o início de frase mais perto do alvo que respeite;
// sem frase que sirva, a cadência fixa ou, se nem ela basta, o mínimo necessário; o último clipe leva o resto. Quando a imagem não
// cobre a fala (clipes × teto < duração) nada muda: o reuso de sempre. Pura e sem dependência (o guardião a executa).
export function planClassicClipCuts(input: {
  totalDuration: number
  clipCount: number
  slotLen: number
  minCut: number
  maxCut: number
  beatTimes: ReadonlyArray<number>
  /** false no fast stock (Kineo 1): lá reciclar clipe é de propósito. */
  guardaDoFim: boolean
}): number[] {
  const { totalDuration, clipCount, slotLen, minCut, maxCut, beatTimes } = input
  const r3 = (v: number) => Math.round(v * 1000) / 1000
  const tetoMs = Math.round(maxCut * 1000)
  const cobre = input.guardaDoFim && clipCount > 0 && clipCount * tetoMs >= Math.ceil(totalDuration * 1000 - 1e-6)
  const cortes: number[] = []
  let cursor = 0
  let i = 0
  while (cursor < totalDuration) {
    const remaining = totalDuration - cursor
    let segLen = r3(Math.min(slotLen, remaining))
    const idealEnd = cursor + slotLen
    const lo = cursor + minCut
    const hi = cursor + maxCut
    const fraseMaisPerto = (piso: number): number | null => {
      let best: number | null = null
      let bestDist = Infinity
      for (const t of beatTimes) {
        if (t <= lo || t >= hi) continue
        if (r3(t - cursor) < piso) continue
        const d = Math.abs(t - idealEnd)
        if (d < bestDist) {
          bestDist = d
          best = t
        }
      }
      return best
    }
    // Snap this cut's END to the nearest sentence start inside [min,max]. Only
    // when there's still more than a full max-slot of timeline left, so the
    // final clip keeps the plain fixed behavior and never leaves a stub.
    if (beatTimes.length > 0 && remaining > maxCut) {
      const best = fraseMaisPerto(0)
      if (best != null) {
        const snapped = r3(best - cursor)
        if (snapped >= minCut && snapped <= remaining) segLen = snapped
      }
    }
    if (!(segLen > 0.4)) segLen = r3(Math.min(slotLen, remaining))
    if (cobre && i < clipCount) {
      // quanto ESTE clipe precisa levar para o resto caber nos clipes que faltam (cada um até o teto), em milissegundos inteiros
      const precisa = (Math.ceil(remaining * 1000 - 1e-6) - (clipCount - 1 - i) * tetoMs) / 1000
      if (segLen < precisa) {
        segLen = Math.max(precisa, r3(Math.min(slotLen, remaining)))
        if (beatTimes.length > 0 && remaining > maxCut) {
          const best = fraseMaisPerto(precisa)
          if (best != null) {
            const snapped = r3(best - cursor)
            if (snapped >= minCut && snapped <= remaining) segLen = snapped
          }
        }
      }
    }
    cortes.push(segLen)
    cursor = r3(cursor + segLen)
    i += 1
  }
  return cortes
}

/**
 * Build a Creatomate source JSON: video clips tiled to fill `duration`,
 * voiceover audio across the full timeline, captions evenly distributed, and —
 * on free renders only — the burnt `usekineo.com/free` watermark across the
 * whole timeline. KINEO-ONE-WATERMARK-2026-08-07: that watermark is the ONLY
 * brand element this builder emits; the CTA tail and both "Made with Kineo"
 * lockups were removed.
 */
export function buildCreatomateSource({
  clipUrls,
  voiceoverUrl,
  voiceoverScript,
  captionLanguage,
  sceneCaptions,
  duration,
  quality,
  realAudioDuration,
  seedanceShortFilm,
  omniMultiBloco = false, // KINEO-OMNI-MULTIBLOCO-FIM-SEM-RECICLAR-0612
  fimDaCasa2612 = false, // KINEO-FIM-CASA-2612
  narracaoPronta2912 = false,
  kling4TrialEngine,
  kling4TrialClipSeconds = null, // KINEO-K4-GRATIS-20S-1711
  falaDoMotor = false, // KINEO-FALA-DOS-PERSONAGENS-2511
  falaLonga = null, // KINEO-FALA-LONGA-30-2412
  falaNivelada = null, // KINEO-VOLUME-DA-FALA-2612
  volumeDaFala = null, // KINEO-VOLUME-DA-FALA-2612
  whisperTimings,
  whisperWords,
  musicUrl,
  watermark = false,
  avatarUrl = null,
  avatarHookSeconds = null,
  aspect,
  clipSeconds = null, // KINEO-KLING25-PLANOS-5S-2026-09-28
  clipSpeech = null, // KINEO-KLING25-PLANOS-5S-2026-09-28 (revisão adversarial)
  corte0101,
}: ComposeInputs): Record<string, unknown> {
  // KINEO-MULTIFORMATO-2026-09-02 — primeira linha do builder, antes de
  // qualquer elemento ser montado. Sem `aspect` no input isto resolve para
  // 9:16 e nada muda (ver a nota de concorrência em ACTIVE_ASPECT).
  const frame = setActiveAspect(aspect)
  // Push #199 — use the REAL TTS audio duration as the master timeline length
  // instead of the user-requested duration. This eliminates both the "black
  // screen at the end" (TTS shorter than requested) and the "narration cut off"
  // (TTS longer than requested) problems. The user-selected duration still
  // influences the word-count target in scaleVoiceoverScript, so "45s" still
  // produces a ~45s video — but the exact length is now always driven by the
  // actual audio, never by an arbitrary integer. We cap at 90s and floor at 5s
  // as a sanity guard, and fall back to the requested duration if the TTS
  // measurement failed or returned an implausible value.
  const hasAvatar = typeof avatarUrl === 'string' && avatarUrl.trim().length > 0
  // Avatar duration fix (02/07, TAAFT reviewer bug) — in avatar mode a SHORT
  // measured audio (a one-sentence verbatim line ≈ 3s) is a legitimate value,
  // not a failed measurement, so the plausibility floor drops 4s → 0.5s and
  // the timeline floor drops 5s → 3s. Non-avatar modes keep the old guards.
  const minPlausibleAudio = hasAvatar ? 0.5 : 4
  const masterDuration =
    realAudioDuration && realAudioDuration > minPlausibleAudio && realAudioDuration < 120
      ? realAudioDuration
      : duration
  // KINEO-ELENCO-ATE-O-FIM-0511 — o corte em 90 s amputava o desfecho: Roland, 238 palavras = ~103 s de fala sobre 110 s de imagem já pagos, e o filme parava em "Silent". A fala manda até o teto de 120 s da medição acima.
  let totalDuration = clamp(Math.ceil(masterDuration * 10) / 10, hasAvatar ? 3 : 5, hasAvatar ? 90 : 120)
  // Three 6s clips supply enough image; short measured TTS used to shrink the film.
  // Preserve all speech and hold the existing final shot/music through the 14s floor.
  if (seedanceShortFilm === true && quality === 'cinematic_ai' && duration === 15 && !hasAvatar) totalDuration = Math.max(14, totalDuration)
  const kling4TrialFilm = !!kling4TrialEngine && quality === 'cinematic_ai' && duration === 15 && (frame.aspect === '9:16' || frame.aspect === '16:9') && !hasAvatar
  if (kling4TrialFilm) totalDuration = Math.max(15, totalDuration)
  // KINEO-FALA-DOS-PERSONAGENS-2511 — o filme falado dura o clipe (15 s): a fala é do motor, nenhuma narração a esperar; nada de sobra repetindo o fim com som
  const falaLongaAtiva = falaDoMotor === true && falaLonga && !hasAvatar && clipUrls.filter((u) => typeof u === 'string' && u.trim().length > 0).length === 2 ? falaLonga : null // KINEO-FALA-LONGA-30-2412
  const falaDoMotorAtiva = falaDoMotor === true && kling4TrialFilm && kling4TrialEngine === 'kling4' && clipUrls.filter((u) => typeof u === 'string' && u.trim().length > 0).length === 1 || falaLongaAtiva !== null
  if (falaDoMotorAtiva) totalDuration = 15
  const somDaFala2612 = falaDoMotorAtiva && Array.isArray(falaNivelada) && falaNivelada.length === (falaLongaAtiva ? 2 : 1) && falaNivelada.every((u) => /^https:\/\//.test(u)) ? falaNivelada : null // KINEO-VOLUME-DA-FALA-2612
  const volumeDoClipe2612 = (k: number): string => volumeDoClipeFalado2612(somDaFala2612 !== null, volumeDaFala, k, falaLongaAtiva ? 2 : 1)
  if (falaLongaAtiva) totalDuration = falaLongaAtiva.total // KINEO-FALA-LONGA-30-2412
  const cleanClips = clipUrls.filter((u) => typeof u === 'string' && u.trim().length > 0)
  // Avatar tail fix (13/06) — in avatar mode the narration IS the master
  // clock: the lip-synced face and the mp3 are the same length, so the
  // timeline must NEVER outlive the audio. This also lets short verbatim
  // videos (e.g. a 5s greeting) end at ~5s instead of being floored to the
  // 45s-era minimums and padded with unrelated clips (Joseph, 13/06).
  // 02/07 — gate loosened 2s → 0.5s so ultra-short lines also cap the tail.
  if (hasAvatar && realAudioDuration && realAudioDuration > 0.5 && realAudioDuration < 120) {
    totalDuration = Math.min(totalDuration, clamp(Math.ceil((realAudioDuration + 0.4) * 10) / 10, 3, 90))
  }
  // KINEO-TIKTOK-61-2026-08-18 (fundador: "pedi 60, entregou 59 — não vai pro
  // Rewards; esses detalhes precisamos consertar AGORA"): duração pedida >= 60
  // é CONTRATO de monetização — o programa de Rewards do TikTok só paga vídeo
  // ACIMA de 1 minuto, então 59.9s vale zero. O corte final nunca sai abaixo
  // de 61.5s: o loop de clipes abaixo preenche o visual até totalDuration e a
  // trilha cobre o rabo (fade-out já existe); a narração pode terminar 1-2s
  // antes sem prejuízo. Não se aplica ao avatar (lá a narração É o relógio do
  // rosto — esticar deixaria a boca congelada).
  // KINEO-FOLGA-NO-FIM-2612 — o filme acaba 0,5 s depois da voz. Fora daqui: o avatar (o rosto acaba com a voz) e o filme falado (o som é do clipe).
  const folga2612 = modoPara2612(FOLGA_NO_FIM_2612, fimDaCasa2612), ordem2612 = vale2612(ORDEM_DO_FIM_2612, fimDaCasa2612) // KINEO-FIM-CASA-2612
  const semFolga2612 = totalDuration
  if (!hasAvatar && !falaDoMotorAtiva) totalDuration = totalComFolga2612(totalDuration, masterDuration === realAudioDuration ? masterDuration : null, folga2612)
  // KINEO-FIM-INTEIRO-IMAGEM-LENTA-2412 — a voz já refeita ainda passa da imagem dos blocos? Os blocos tocam mais devagar (nunca abaixo de 80 %) e o
  // filme acaba depois da última palavra, em vez de no meio da frase. null = nada muda.
  const assinados2612 = !hasAvatar && clipSeconds?.length === clipUrls.length && cleanClips.length === clipUrls.length
  // KINEO-FOLGA-NO-FIM-2612 — nos outros filmes de clipes assinados (Kling 2.5), a voz cabia e só a folga passa da imagem: sem isto, 0,3 s do primeiro clipe voltavam no fim
  const soAFolga2612 = assinados2612 && omniMultiBloco !== true && totalDuration > semFolga2612 && semFolga2612 <= (duracaoUtilFilmagemOmni0612(clipSeconds) ?? 0)
  const blocosInteiros2612 = assinados2612 && (omniMultiBloco === true || soAFolga2612)
  // A duração aprovada inclui imagem com música. A linha do tempo abaixo mantém as entradas da fala e não recicla clipes.
  if (narracaoPronta2912 && blocosInteiros2612 && omniMultiBloco && !falaDoMotorAtiva && typeof duration === 'number' && duration > 15)
    totalDuration = Math.max(totalDuration, duration)
  let velocidadeMaxima2612 = 1
  if (blocosInteiros2612 && totalDuration > semFolga2612 && Array.isArray(clipSeconds) && clipSpeech?.wordStarts?.length === clipSeconds.length && clipSpeech.narrationWords?.length > 0) {
    // KINEO-FOLGA-NO-FIM-2612 — onde cada bloco entraria sem a folga: com ela, nenhum entra mais tarde
    const falas = clipSpeechAnchors({ narrationWords: clipSpeech.narrationWords, wordStarts: clipSpeech.wordStarts, whisperWords, speechSeconds: Math.min(semFolga2612, masterDuration > 0 ? masterDuration : semFolga2612) })
    const semFolga = imagemLentaParaOFim2412({ omniMultiBloco: true, vozSegundos: semFolga2612, clipSeconds, ...(ordem2612 ? { caudaLenta: true } : {}) })
    if (falas && falas.length === clipSeconds.length) {
      const antes = planCappedClipTimeline({ totalDuration: semFolga?.totalDuration ?? semFolga2612, clipSeconds: semFolga?.clipSeconds ?? clipSeconds, anchors: falas, trimStart: 0.1, overlap: 0.06, naoReciclar: true })
      velocidadeMaxima2612 = velocidadeQueGuardaAsEntradas2612(totalDuration, clipSeconds, falas.map((fala, i) => Math.max(i === 0 ? 0 : fala, antes.find((t) => t.clip === i)?.time ?? 0)))
    }
  }
  const imagemLenta2412 = imagemLentaParaOFim2412({ omniMultiBloco: blocosInteiros2612, velocidadeMaxima: velocidadeMaxima2612, vozSegundos: totalDuration, clipSeconds, ...(totalDuration > semFolga2612 ? { respiro: 0 } : {}) /* KINEO-FOLGA-NO-FIM-2612 — a folga já está no total */, ...(ordem2612 ? { caudaLenta: true } : {}) /* KINEO-ORDEM-DO-FIM-2612 */ })
  const arquivos2612 = clipSeconds // o tamanho de verdade de cada bloco, antes da imagem lenta
  if (imagemLenta2412) {
    console.log(`[compose] KINEO-FIM-INTEIRO-IMAGEM-LENTA-2412: voz ${totalDuration}s passa da imagem → blocos a ${Math.round(imagemLenta2412.velocidade * 1000) / 10}% e filme de ${imagemLenta2412.totalDuration}s${imagemLenta2412.cobreTudo ? '' : ' (ainda falta imagem)'}`)
    totalDuration = imagemLenta2412.totalDuration
    clipSeconds = imagemLenta2412.clipSeconds
  }
  const fimOmniMultiBloco0612 = limitarFimOmniMultiBloco0612({ // KINEO-OMNI-MULTIBLOCO-FIM-SEM-RECICLAR-0612 — em multi-bloco Omni termina no fim da filmagem útil ou da voz (o que vier primeiro), sem TIKTOK-61 nem reciclagem
    omniMultiBloco: omniMultiBloco === true && !hasAvatar,
    totalDuration,
    clipSeconds,
  })
  if (fimOmniMultiBloco0612.bloqueiaTikTok61) {
    totalDuration = fimOmniMultiBloco0612.totalDuration
  }
  // KINEO-FIM-ATE-A-IMAGEM-1112 [CEO 11/12 16:30, filme de prova 44ec2f66: 31,2 s para 35 pedidos] — voz mais curta que a imagem útil do multibloco Omni:
  // v2: só o ÚLTIMO bloco toca inteiro (entrada dele pela âncora da fala + o comprimento útil), no máximo 5 s depois da voz, nunca além da filmagem;
  // nenhum bloco entra depois da fala dele (o próprio planejador confere)
  // v2 (revisão da CEO 16:55): as âncoras da fala mandam — as mesmas que a linha do tempo dos clipes assinados usa abaixo (clipSpeechAnchors)
  const ancorasAteAImagem1112 =
    Array.isArray(clipSeconds) && clipSpeech && Array.isArray(clipSpeech.wordStarts) && clipSpeech.wordStarts.length === clipSeconds.length &&
    Array.isArray(clipSpeech.narrationWords) && clipSpeech.narrationWords.length > 0
      ? clipSpeechAnchors({ narrationWords: clipSpeech.narrationWords, wordStarts: clipSpeech.wordStarts, whisperWords, speechSeconds: Math.min(totalDuration, masterDuration > 0 ? masterDuration : totalDuration) })
      : null
  const ateAImagem1112 = esticarAteAImagemOmni1112({ omniMultiBloco: omniMultiBloco === true && !hasAvatar, totalDuration, clipSeconds, anchors: ancorasAteAImagem1112, planejar: planCappedClipTimeline })
  if (ateAImagem1112.esticou) {
    console.log(`[compose] KINEO-FIM-ATE-A-IMAGEM-1112: voz ${totalDuration}s → filme de ${ateAImagem1112.totalDuration}s (último bloco entra em ${ateAImagem1112.entradaUltimo}s e toca inteiro; plano final +${ateAImagem1112.raboSegundos}s com a música)`)
    totalDuration = ateAImagem1112.totalDuration
  }
  if (!hasAvatar && !fimOmniMultiBloco0612.bloqueiaTikTok61 && typeof duration === 'number' && duration >= 60 && totalDuration < 61.5) {
    console.log(`[compose] TIKTOK-61: total ${totalDuration}s abaixo do piso com pedido de ${duration}s — esticado para 61.5s`)
    totalDuration = 61.5
  }
  const duas0101 = typeof corte0101 === 'number' && corte0101 > 0 && cleanClips.length === 2 && arquivos2612?.length === 2 && arquivos2612.every(s => s === 15)
  if (duas0101 && typeof corte0101 === 'number') {
    totalDuration = 30
    whisperWords = whisperWords?.map(w => w.start < corte0101 ? w :
      { ...w, start: 15 + (w.start - corte0101), end: 15 + (w.end - corte0101) })
  }
  // Avatar mode can render with ZERO stock clips (talking head carries the
  // whole video); every other mode still requires clips.
  if (cleanClips.length === 0 && !hasAvatar) {
    throw new Error('No video clips provided to compose.')
  }

  const elements: CreatomateElement[] = []

  // ─── PUSH #95 — SHAPE OVERLAY STACK: READ BEFORE TOUCHING ANY ALPHA ─────────
  // A Creatomate `shape` has no geometry except its `path` (see RECT_PATH and
  // the CreatomateElement.path comment). NOT ONE shape in this file ever set
  // it, which means the ENTIRE overlay stack — background, readability scrim,
  // letterbox bars, niche colour grade, side vignette — has been INERT since
  // the day it was written. Every render shipped so far is raw footage plus
  // text. The alphas that accumulated here across #436 / V4 / #94 were tuned
  // against renders where nothing drew, so they were never design decisions —
  // they were untested guesses.
  //
  // Consequence for this push: the first render after this change is the FIRST
  // TIME any of this has existed. Nobody can eyeball it before it reaches
  // paying users, so every alpha below was deliberately dialled DOWN to a
  // conservative first-light value. The intended failure mode is "so subtle you
  // can barely see it", never "too dark / too tinted" — the videos look fine
  // today, so the bar is "better or identical", never "different and hope".
  // ONCE SOMEONE HAS ACTUALLY WATCHED A RENDERED VIDEO: dial these UP toward
  // the old numbers, one step at a time. Do not restore them blind.
  //
  // Also removed here rather than enabled: the top/bottom letterbox bars and
  // the side vignette bars — see the comments at their former call sites.
  // ────────────────────────────────────────────────────────────────────────────

  // Track 1 — solid background so the video never shows a transparent gap.
  // PUSH #95 — now actually draws (RECT_PATH). It sits BEHIND the track-2
  // footage, so enabling it changes nothing visible; it just finally does what
  // this comment always claimed and covers any sub-second gap.
  // KINEO-BLACK-BASE-2026-08-04 — fill hardened #08080f → #000000. The
  // composition never sets a background colour and Creatomate's default canvas
  // is WHITE, so any frame gap between b-roll clips that this base failed to
  // cover flashed white on screen. This full-canvas pure-black plate is the
  // FIRST element on the LOWEST track (track 1, under the track-2 footage),
  // spans the entire timeline (time 0 → totalDuration), and makes any b-roll
  // gap render as invisible black instead of a white flash.
  elements.push({
    type: 'shape',
    track: 1,
    time: 0,
    duration: totalDuration,
    x: '50%',
    y: '50%',
    width: '100%',
    height: '100%',
    path: RECT_PATH,
    fill_color: '#000000',
  })

  // Track 2 — tile / loop the clips to fill the full duration.
  // Clips are placed back-to-back with cumulative `time` (no gap, no overlap)
  // until we cover totalDuration.
  //
  // fit: 'cover' is the right default for a 9:16 output canvas. Most clips
  // are already vertical 9:16 (Runway 720x1280, Pexels portrait HD), where
  // 'cover' and 'contain' produce identical output. The case that matters
  // is the curated stock-library fallback, which contains landscape clips
  // (Cloudinary 1280x720 etc.) — 'contain' would render those as a small
  // strip on a black canvas (the black-screen bug); 'cover' fills the
  // frame with a centered crop. Track 1 still paints a dark background as
  // a safety net for any decode failure.
  //
  // Push #234 — two black-frame fixes:
  //   1. loop: true — stock clips are NOT all 10s (Pexels/cached clips vary
  //      in length). When a clip is shorter than its slot, Creatomate would
  //      otherwise hold a frozen/black frame for the remainder. Looping the
  //      source fills the whole slot with motion instead of a black tail.
  //   2. Removed the per-clip enter_transition fade (Push #202). Because
  //      consecutive same-track clips do NOT overlap here, that fade animated
  //      each clip in FROM the near-black track-1 background, producing a
  //      visible dark dip at every clip boundary — the "gaps pretos" the user
  //      reported. A clean hard cut has no such dip. We also trim the first
  //      0.25s of each clip so any source fade-in-from-black is skipped.
  // Push #438 — was 10s. Lowered to 6s so the timeline cuts more often and a
  // single clip is never held on screen for ~35s when few unique clips resolve.
  // More cuts = more dynamic pacing (closer to viral edit rhythm) and hides the
  // repetition when the fallback has to reuse a clip.
  // Push #445 — but for AI-GENERATED clips (Seedance/Kling) each clip is a UNIQUE
  // ~10s generation, NOT recycled stock. With CLIP_LEN=6 a 60s video only covered
  // 6×6=36s with its 6 clips, so compose re-cycled clips to fill the rest →
  // visible repetition (Joseph's 60s feedback). For AI Gen we let each clip fill
  // up to 10s (its real length), so 6–9 clips cover a 60–90s video with no repeat.
  // Fast stock keeps the tight 6s cut rhythm.
  // KINEO-HOLLYWOOD-2026-07-09 — cinematic_hollywood included for safety (its
  // renders normally go through buildHollywoodCreatomateSource, but if one ever
  // lands here it must get AI-clip pacing, never Fast's 6s recycling).
  const isAiGen =
    quality === 'cinematic_ai' || quality === 'cinematic_kling' || quality === 'cinematic_veo' || quality === 'cinematic_sora' || quality === 'cinematic_hollywood' || quality === 'basic_ai'
  // Fast Mode v2 (02/07) — single gate for every v2 upgrade in this builder.
  // ONLY quality==='fast' (the free stock pipeline) opts in; absent/legacy
  // quality values keep the exact pre-v2 behavior.
  const isFastStock = quality === 'fast'
  // Push #446 — Fast 60s repetition fix. Fast (stock) makes ~1 clip per script
  // beat (~6-7 clips). At CLIP_LEN=6 those 6-7 clips only cover 36-42s, so a ~55s
  // 60s video recycled/repeated clips to fill the rest (Joseph's feedback). Keep
  // the tight 6s cuts on short videos (≤50s, e.g. the 45s that scored well), but
  // for 60s/90s let each Fast clip run up to ~9s so 6-7 clips spread across the
  // full timeline without recycling (slotLen = min(9, total/clips) lands them
  // naturally; the old 6s cap was artificially low for the 6-7 clip case and
  // forced the repeat). AI Gen (unique 10s gens) stays at 10s (see #445).
  const AI_CLIP_LEN = quality === 'cinematic_veo' || quality === 'cinematic_sora' ? 8 : 10
  const CLIP_LEN = isAiGen ? AI_CLIP_LEN : totalDuration > 50 ? 9 : 6
  // Push #256 — reduced from 0.25→0.1. Pexels/Supabase-cached clips rarely have
  // a source fade-in; 0.1s (3 frames) is enough to skip any brief dark frame
  // at the clip head without eating into useful footage.
  const CLIP_TRIM_START = 0.1
  // Push #256 — micro-overlap to prevent the rendering gap at clip boundaries.
  // Each clip element is made 0.06s longer than its timeline slot, so it
  // slightly overlaps the next clip on the same track. Creatomate renders the
  // later element (higher array index) on top, giving a seamless hard cut with
  // no black flash between clips.
  const CLIP_GAP_OVERLAP = 0.06
  // KINEO-KLING25-PLANOS-5S-2026-09-28 — segundos reais de cada clipe (claim assinado, via /api/compose). Só vale para
  // clipe de IA, fora do avatar, com um valor válido por clipe; qualquer outra coisa = null = montagem de sempre.
  const signedClipSeconds =
    isAiGen && !isFastStock && !hasAvatar && Array.isArray(clipSeconds) && clipSeconds.length > 0 &&
    clipSeconds.length === clipUrls.length && cleanClips.length === clipUrls.length &&
    clipSeconds.every((s) => typeof s === 'number' && Number.isFinite(s) && s > 0.5 && s <= 30)
      ? clipSeconds
      : null
  // Push #241 — size each slot so EVERY clip appears, in order, within the audio
  // window. The old fixed 10s slots overflowed the timeline and silently dropped
  // the later clips: a 7-clip / ~52s verbatim script laid clips across 0–70s, so
  // the video (which ends at the ~52s audio length) never reached its final
  // skyline clip and footage drifted a full beat off the narration. Dividing the
  // timeline by the clip count lands all clips on-screen and roughly on their
  // beats. The CLIP_LEN cap preserves the old behavior when there are too few
  // clips to fill the window (e.g. a 2-clip / 90s GPT-scene video): the loop
  // re-cycles them at 10s each for the remainder instead of stretching one clip.
  // ── AI Avatar mode (feature/ai-avatar) ────────────────────────────────
  // The talking head is the MAIN video, muted (the voiceover on track 4 is
  // the one audio source — VEED lip-synced to that exact mp3, so timeline
  // alignment keeps lips in sync). Stock clips appear as periodic full-frame
  // CUTAWAYS. Rhythm: the HOOK (first 6s) and the PAYOFF (last 6s) always
  // stay on the face; in between, a 4s cutaway every 12s.
  //
  // Checkpoint-1 feedback fix (telas pretas): v1 stacked the cutaways ON TOP
  // of a single full-length avatar element on the SAME track. Creatomate does
  // not reliably render fully-overlapping same-track elements (only the tiny
  // #256 micro-overlap is proven), and the conflict resolution produced black
  // gaps. v2 builds track 2 STRICTLY SEQUENTIALLY — avatar segment → cutaway →
  // avatar segment — with no overlap beyond the #256 micro-overlap. Each
  // avatar segment uses trim_start = its timeline position, so the (muted)
  // talking head resumes exactly where the narration is and lip sync is
  // preserved across every cut. This is the same battle-tested sequential
  // pattern as the standard clip tiling below.
  if (hasAvatar && avatarHookSeconds != null && avatarHookSeconds > 2 && cleanClips.length > 0) {
    // ── Hook Avatar (Face-app wave 1, 12/06) ──────────────────────────────
    // The avatar MP4 only contains the lip-synced HOOK (first ~8s of the
    // narration, byte-sliced from the same mp3 → zero drift). Face on screen
    // for [0, hook], then standard b-roll tiling carries the timeline to the
    // end. Same sequential no-overlap pattern as everywhere else.
    const hookEnd = round3(Math.min(avatarHookSeconds, totalDuration - 1))
    elements.push({
      type: 'video',
      track: 2,
      time: 0,
      duration: round3(hookEnd + CLIP_GAP_OVERLAP),
      source: avatarUrl as string,
      fit: 'cover',
      loop: false,
      x: '50%',
      y: '50%',
      width: '100%',
      height: '100%',
      volume: '0%',
    })
    const remainingWindow = totalDuration - hookEnd
    const hookSlotLen = Math.min(CLIP_LEN, remainingWindow / cleanClips.length)
    let hookCursor = hookEnd
    let hi = 0
    while (hookCursor < totalDuration) {
      const remaining = totalDuration - hookCursor
      const segLen = round3(Math.min(hookSlotLen, remaining))
      const zoomIn = hi % 2 === 0
      elements.push({
        type: 'video',
        track: 2,
        time: round3(hookCursor),
        duration: round3(segLen + CLIP_GAP_OVERLAP),
        source: cleanClips[hi % cleanClips.length],
        fit: 'cover',
        loop: true,
        trim_start: CLIP_TRIM_START,
        x: '50%',
        y: '50%',
        width: '100%',
        height: '100%',
        volume: '0%',
        animations: [
          {
            type: 'scale',
            fade: false,
            start_scale: zoomIn ? '100%' : '108%',
            end_scale: zoomIn ? '108%' : '100%',
            easing: 'linear',
          },
        ],
      })
      hookCursor = round3(hookCursor + segLen)
      hi += 1
    }
    console.log(
      `[compose] hook-avatar mode: face 0–${hookEnd}s, ${cleanClips.length} clip(s) tiling ${round3(remainingWindow)}s, total ${totalDuration}s`,
    )
  } else if (hasAvatar) {
    // 1) Compute the cutaway windows first.
    const CUTAWAY_LEN = 4
    const CUTAWAY_EVERY = 12 // window start → next window start (8s face + 4s b-roll)
    const FACE_HEAD = 6 // hook stays on the face
    const FACE_TAIL = 6 // payoff + CTA stay on the face
    const cutStarts: number[] = []
    // Tail fix (13/06) — short avatar videos (< 16s, e.g. verbatim one-liners)
    // get ZERO cutaways: the face carries the whole thing.
    if (cleanClips.length > 0 && totalDuration >= 16) {
      let t = FACE_HEAD
      while (t + CUTAWAY_LEN <= totalDuration - FACE_TAIL) {
        cutStarts.push(t)
        t += CUTAWAY_EVERY
      }
    }

    // 2) Walk the timeline emitting non-overlapping segments in order.
    const pushAvatarSegment = (from: number, to: number) => {
      const len = to - from
      if (len <= 0.05) return
      elements.push({
        type: 'video',
        track: 2,
        time: round3(from),
        // #256 micro-overlap so the boundary with the NEXT element is a clean
        // hard cut with no rendering gap (black flash).
        duration: round3(len + CLIP_GAP_OVERLAP),
        source: avatarUrl as string,
        fit: 'cover',
        loop: false,
        // Resume the talking head at its own timeline position — keeps the
        // lips locked to the narration after every cutaway.
        trim_start: round3(from),
        x: '50%',
        y: '50%',
        width: '100%',
        height: '100%',
        volume: '0%',
      })
    }

    let cursor = 0
    cutStarts.forEach((cutStart, ci) => {
      pushAvatarSegment(cursor, cutStart)
      const zoomIn = ci % 2 === 0
      elements.push({
        type: 'video',
        track: 2,
        time: round3(cutStart),
        duration: round3(CUTAWAY_LEN + CLIP_GAP_OVERLAP),
        source: cleanClips[ci % cleanClips.length],
        fit: 'cover',
        loop: true, // short stock clips fill the whole 4s window (no black tail)
        trim_start: CLIP_TRIM_START,
        x: '50%',
        y: '50%',
        width: '100%',
        height: '100%',
        volume: '0%',
        animations: [
          {
            type: 'scale',
            fade: false,
            start_scale: zoomIn ? '100%' : '108%',
            end_scale: zoomIn ? '108%' : '100%',
            easing: 'linear',
          },
        ],
      })
      cursor = cutStart + CUTAWAY_LEN
    })
    // Final face segment through the very end of the timeline (payoff + CTA).
    pushAvatarSegment(cursor, totalDuration)

    console.log(
      `[compose] avatar mode v2 (sequential): ${cutStarts.length} cutaway(s), ${cleanClips.length} clip(s), total ${totalDuration}s`,
    )
  } else if (falaLongaAtiva) {
    // KINEO-FALA-LONGA-30-2412 — os dois trechos inteiros, do quadro zero, com o som do motor. O 2º entra por cima do fim do 1º (que já está sem fala): a imagem
    // corta seco nesse ponto e o som de um desce enquanto o do outro sobe, então o ambiente não some na emenda.
    const base = { type: 'video' as const, fit: 'cover' as const, loop: false, trim_start: 0, x: '50%', y: '50%', width: '100%', height: '100%' }
    elements.push({ ...base, volume: volumeDoClipe2612(0), track: 2, time: 0, duration: falaLongaAtiva.clipes[0], source: cleanClips[0], ...(falaLongaAtiva.cruzamento > 0 ? { audio_fade_out: falaLongaAtiva.cruzamento } : {}) }) // sem silêncio: corte seco
    elements.push({ ...base, volume: volumeDoClipe2612(1), track: 3, time: falaLongaAtiva.inicio2, duration: falaLongaAtiva.clipes[1], source: cleanClips[1], ...(falaLongaAtiva.cruzamento > 0 ? { audio_fade_in: falaLongaAtiva.cruzamento } : {}) })
    // KINEO-VOLUME-DA-FALA-2612 — o som nivelado, no mesmo tempo e com a mesma emenda do clipe
    if (somDaFala2612) for (const k of [0, 1] as const) elements.push({ type: 'audio', track: 12 + k, time: k ? falaLongaAtiva.inicio2 : 0, duration: falaLongaAtiva.clipes[k], source: somDaFala2612[k], volume: '100%', ...(falaLongaAtiva.cruzamento > 0 ? (k ? { audio_fade_in: falaLongaAtiva.cruzamento } : { audio_fade_out: falaLongaAtiva.cruzamento }) : {}) })
  } else if (kling4TrialFilm && kling4TrialEngine === 'kling4' && cleanClips.length === 1) {
    if (somDaFala2612) elements.push({ type: 'audio', track: 12, time: 0, duration: 15, source: somDaFala2612[0], volume: '100%' }) // KINEO-VOLUME-DA-FALA-2612
    // Kling multi_prompt already contains every shot. Preserve its entire 15s sequence,
    // starting at frame zero.
    // KINEO-K4-FIM-SEM-VOLTA-0111 — revisor 01/11 (4 de 5 filmes Kling 4 grátis): com a narração mais longa que os 15 s
    // (17,7 s no "planeta de gelo"), o laço ligado voltava ao quadro ZERO — o filme terminava na cena de ABERTURA e o
    // desfecho narrado ("a vida sob o gelo", o avião sumido) passava sobre o começo. Agora o filme toca uma vez e a sobra
    // fica no FIM: os últimos segundos da última cena (o piso de cena é 3 s) com um empurrão lento, nunca a abertura.
    const K4_SEGUNDOS = kling4TrialClipSeconds === 14.95 ? 14.95 : typeof kling4TrialClipSeconds === 'number' && Number.isInteger(kling4TrialClipSeconds) && kling4TrialClipSeconds > 15 && kling4TrialClipSeconds <= 30 ? kling4TrialClipSeconds : 15 // KINEO-K4-FIM-SEM-VOLTA-0111 · KINEO-K4-GRATIS-20S-1711 — o clipe pode nascer do tamanho da voz (16–20 s); sem o campo, 15 como sempre
    const K4_CAUDA = 3 // KINEO-K4-FIM-SEM-VOLTA-0111 — dentro da última cena (kling4TrialSceneDurations: piso de 3 s)
    const k4Base = { type: 'video' as const, track: 2, source: cleanClips[0], fit: 'cover' as const, loop: false, x: '50%', y: '50%', width: '100%', height: '100%', volume: falaDoMotorAtiva ? volumeDoClipe2612(0) : '0%' } // KINEO-K4-FIM-SEM-VOLTA-0111 · KINEO-FALA-DOS-PERSONAGENS-2511: o som do motor
    const k4Lento2612 = falaDoMotorAtiva ? null : velocidadeDoClipe2612(totalDuration, K4_SEGUNDOS, folga2612) // KINEO-FOLGA-NO-FIM-2612 — o clipe cobre o filme todo numa peça só, sem repetir o fim
    const k4Inteiro = k4Lento2612 !== null ? totalDuration : round3(Math.min(totalDuration, K4_SEGUNDOS)) // KINEO-K4-FIM-SEM-VOLTA-0111
    elements.push({ ...k4Base, time: 0, duration: k4Inteiro, trim_start: 0, ...(k4Lento2612 !== null ? { speed: `${Math.round(k4Lento2612 * 1000) / 10}%` } : {}) /* KINEO-FOLGA-NO-FIM-2612 */ }) // KINEO-K4-FIM-SEM-VOLTA-0111
    const k4SobraCurta = totalDuration - k4Inteiro < 1 // KINEO-K4-NARRACAO-CABE-0111 — sobra < 1 s: o empurrão de 6 % da base (o que já rodou em produção), nunca o de 12 %
    for (let t = k4Inteiro, k = 0; totalDuration - t > 0.05; k++) { // KINEO-K4-FIM-SEM-VOLTA-0111
      const len = round3(Math.min(K4_CAUDA, totalDuration - t)) // KINEO-K4-FIM-SEM-VOLTA-0111
      elements.push({ // KINEO-K4-FIM-SEM-VOLTA-0111
        ...k4Base, time: t, duration: len, trim_start: round3(K4_SEGUNDOS - len), // KINEO-K4-FIM-SEM-VOLTA-0111
        // KINEO-K4-NARRACAO-CABE-0111 [TRAVA 8.2 — vai do fundador 02/11 "2 c"] — farol (e8f91bdf): o empurrão
        // de 6 % linear deixava a sobra como quadro quase parado. Agora um movimento de câmera perceptível: empurrão de 12 % ancorado
        // fora do centro (38 % / 62 %, alternando — o mesmo par de âncoras do Ken Burns do Kineo 1, exercitado em produção), que se
        // lê como pan. Escala CONTÍNUA entre trechos: o 1º sai de 100 % (o clipe inteiro termina em 100 %), o seguinte volta de 112 %
        // a 100 % com a MESMA âncora, e só no 100 % (onde a âncora não desloca nada) o par troca de lado — nenhum salto de escala
        // nem de enquadramento no corte. A sobra em si fica em até 0,5 s: a rota MEDE a fala (a TTS desta montagem, antes do
        // POST pago) e só manda ao clipe de 15 s fala de até 15,5 s medidos — acima, o filme vai ao Seedance; o escritor do
        // filme grátis mira o piso do portão de 15 s (lib/kling4TrialScript), mas quem decide é a medição.
        // Revisão 02/11: o empurrão de 12 % nunca foi validado em render — com sobra < 1 s (o caso que a medição deixa passar)
        // fica o empurrão de 6 % linear da base, já exercitado em produção (KINEO-K4-FIM-SEM-VOLTA-0111).
        animations: k4SobraCurta // KINEO-K4-NARRACAO-CABE-0111
          ? [{ type: 'scale', fade: false, start_scale: k % 2 === 0 ? '100%' : '106%', end_scale: k % 2 === 0 ? '106%' : '100%', easing: 'linear' }] // KINEO-K4-FIM-SEM-VOLTA-0111 (a da base)
          : [{ type: 'scale', fade: false, start_scale: k % 2 === 0 ? '100%' : '112%', end_scale: k % 2 === 0 ? '112%' : '100%', x_anchor: Math.floor(k / 2) % 2 === 0 ? '38%' : '62%', y_anchor: '50%', easing: 'ease-out' }], // KINEO-K4-FIM-SEM-VOLTA-0111 · KINEO-K4-NARRACAO-CABE-0111
      }) // KINEO-K4-FIM-SEM-VOLTA-0111
      t = round3(t + len) // KINEO-K4-FIM-SEM-VOLTA-0111
    } // KINEO-K4-FIM-SEM-VOLTA-0111
  } else if (typeof duas0101 !== 'undefined' && duas0101) {
    cleanClips.forEach((source, i) => elements.push({ type: 'video', track: 2, time: i * 15,
      duration: 15, source, fit: 'cover', volume: '0%', loop: false }))
  } else if (signedClipSeconds) {
    // ═══ KINEO-KLING25-PLANOS-5S-2026-09-28 — clipes com comprimento assinado (Kling 2.5: 5 s; 10 s acima do teto) ═══
    // planCappedClipTimeline garante trim_start + duração ≤ segundos do clipe em todo trecho; por isso loop:false — o
    // Creatomate nunca precisa de quadro que o clipe não tem. Mesmo enquadramento (cover, 100%) e o mesmo Ken Burns do
    // corte clássico (#292/#94). Encaixe no início de frase pelas mesmas palavras do Whisper que as legendas usam.
    const beatTimesAssinados =
      Array.isArray(whisperWords) && whisperWords.length > 0
        ? sentenceStartTimes(whisperWords).filter((t) => t > 0 && t < totalDuration)
        : []
    // Revisão adversarial (28/09): com o início de cada fala assinado, o corte vai ao instante da 1ª palavra da cena
    // seguinte (clipSpeechAnchors); sem ele, o nível d'água com encaixe de frase de antes.
    const falaAssinada =
      clipSpeech && Array.isArray(clipSpeech.wordStarts) && clipSpeech.wordStarts.length === signedClipSeconds.length &&
      Array.isArray(clipSpeech.narrationWords) && clipSpeech.narrationWords.length > 0
        ? clipSpeech
        : null
    const ancorasDaFala = falaAssinada
      ? clipSpeechAnchors({
          narrationWords: falaAssinada.narrationWords,
          wordStarts: falaAssinada.wordStarts,
          whisperWords,
          speechSeconds: Math.min(totalDuration, masterDuration > 0 ? masterDuration : totalDuration),
        })
      : null
    const trechos = planCappedClipTimeline({
      totalDuration,
      clipSeconds: signedClipSeconds,
      beatTimes: ancorasDaFala ? [] : beatTimesAssinados,
      anchors: ancorasDaFala,
      trimStart: CLIP_TRIM_START,
      overlap: CLIP_GAP_OVERLAP,
      naoReciclar: fimOmniMultiBloco0612.naoReciclar, // KINEO-OMNI-MULTIBLOCO-FIM-SEM-RECICLAR-0612
    })
    // KINEO-ORDEM-DO-FIM-2612 — o trecho que dura mais que o arquivo vira duas peças: a segunda, no fim, em câmera lenta. Fora disso, a mesma peça de sempre.
    const pecas2612 = trechos.flatMap((trecho, bloco) => {
      const inteiro = { ...trecho, duration: round3(trecho.len + CLIP_GAP_OVERLAP), velocidade: imagemLenta2412?.velocidade ?? 1, bloco, escalas: null as [number, number] | null }
      return imagemLenta2412 && ordem2612 && arquivos2612 ? pecasDoTrecho2612({ time: trecho.time, duration: inteiro.duration, trimStart: trecho.trimStart }, arquivos2612[trecho.clip], imagemLenta2412.velocidade).map((p, _i, todas) => ({ ...inteiro, ...p, escalas: todas.length > 1 ? escalasDaPeca2612(p, trecho.time, inteiro.duration, bloco % 2 === 0) : null })) : [inteiro]
    })
    pecas2612.forEach((trecho) => {
      const zoomIn = trecho.bloco % 2 === 0
      elements.push({
        type: 'video',
        track: 2,
        time: trecho.time,
        duration: trecho.duration, // micro-overlap #256 → corte seco, sem vão preto
        source: cleanClips[trecho.clip],
        fit: 'cover',
        loop: false,
        trim_start: trecho.trimStart,
        ...(imagemLenta2412 ? { speed: `${Math.round(trecho.velocidade * 1000) / 10}%` } : {}), // KINEO-FIM-INTEIRO-IMAGEM-LENTA-2412
        x: '50%',
        y: '50%',
        width: '100%',
        height: '100%',
        volume: '0%',
        animations: [
          {
            type: 'scale',
            fade: false,
            start_scale: trecho.escalas ? `${trecho.escalas[0]}%` : zoomIn ? '100%' : '108%',
            end_scale: trecho.escalas ? `${trecho.escalas[1]}%` : zoomIn ? '108%' : '100%',
            easing: trecho.escalas ? 'linear' : 'ease-out', // KINEO-ORDEM-DO-FIM-2612 — bloco em duas peças: um movimento só, sem salto nem volta na emenda
          },
        ],
      })
    })
    const reusados = trechos.length - signedClipSeconds.length
    console.log(
      `[compose] KLING25-PLANOS-5S: ${signedClipSeconds.length} clipe(s) [${signedClipSeconds.join(',')}] em ${trechos.length} trecho(s) para ${totalDuration}s` +
        (ancorasDaFala ? ` — cortes no início da fala de cada cena [${ancorasDaFala.map((t) => t.toFixed(1)).join(',')}]` : " — sem início de fala assinado: nível d'água") +
        (reusados > 0 ? ` — ${reusados} reuso(s) dentro do teto (a imagem não cobria a fala)` : ' — nenhum clipe repetido'),
    )
  } else {
  // Fast Mode v2 (a) — RITMO: fast stock cuts every 2.5–4s (generate-video-fast
  // now sources 2 ranked clips per scene, so total/count lands inside the band;
  // when few clips resolve, the clamp still forces frequent cuts by cycling).
  // Non-fast modes keep the exact pre-v2 slot math.
  const slotLen = isFastStock
    ? clamp(totalDuration / cleanClips.length, FAST_MIN_CUT_SECONDS, FAST_MAX_CUT_SECONDS)
    : Math.min(CLIP_LEN, totalDuration / cleanClips.length)
  // Kineo-Beat-2026 — beat-align cut points to narration sentence starts (from
  // the SAME Whisper words the captions use), so scene changes land on the
  // hook→body and pre-payoff beats instead of a blind fixed clock. Each cut's
  // end is snapped to the nearest sentence start within a sensible min/max band
  // around the target slot. FAIL-OPEN: no Whisper data (or no beat in range) →
  // the exact fixed cadence used before (segLen = min(slotLen, remaining)).
  const beatTimes =
    Array.isArray(whisperWords) && whisperWords.length > 0
      ? sentenceStartTimes(whisperWords).filter((t) => t > 0 && t < totalDuration)
      : []
  const minCut = isFastStock ? FAST_MIN_CUT_SECONDS : Math.max(1.5, slotLen - 1.8)
  const maxCut = isFastStock ? FAST_MAX_CUT_SECONDS : Math.min(CLIP_LEN, slotLen + 2.5)
  // KINEO-FIM-NAO-VOLTA-0611 — a conta dos cortes (o laço de antes) vive em planClassicClipCuts, com a guarda que não deixa o fim
  // do filme voltar ao clipe 0 quando os clipes cobrem a fala. Fast stock: sem guarda, cortes byte a byte os de antes.
  const cortes = planClassicClipCuts({ totalDuration, clipCount: cleanClips.length, slotLen, minCut, maxCut, beatTimes, guardaDoFim: !isFastStock })
  let cursor = 0
  let i = 0
  while (i < cortes.length) {
    const segLen = cortes[i]
    const url = cleanClips[i % cleanClips.length]
    // KINEO-SPRINT-12H-2026-07-29 — RE-ENTRY OFFSET on recycled footage.
    //
    // A 45s Short cut every 2.5–4s needs 12–18 slots, and the B-roll search
    // routinely returns 5–7 usable clips, so `i % cleanClips.length` shows the
    // viewer the SAME shot, from the SAME first frame, two or three times. That
    // is the single most legible "cheap AI video" tell there is, and it lands
    // on the free tier — the tier whose output decides whether the 82% of users
    // who make exactly one video ever make a second.
    //
    // Stock clips are typically 10–30s while a slot is 2.5–4s, so the later
    // seconds of the file are footage nobody has seen. Entering the same file
    // at a later timestamp on each reuse reads as a different shot, at zero
    // cost and with no new dependency. `trim_start` is already used on this
    // exact element (below), so this adds no new Creatomate surface.
    //
    // Conservative on purpose: the true duration of each clip is not known here
    // (the B-roll search does not return it), so the offset is capped at ~6s.
    // Creatomate clamps a trim_start past the end of a shorter file back to the
    // start, which is the pre-existing behaviour — worst case we are exactly
    // where we were, never broken.
    const reuseIndex = Math.floor(i / cleanClips.length)
    const clipTrimStart =
      reuseIndex > 0
        ? round3(CLIP_TRIM_START + Math.min(reuseIndex * (segLen + 0.6), 6))
        : CLIP_TRIM_START
    // Push #292 — Ken Burns slow zoom. Alternate zoom-in / zoom-out so
    // consecutive clips don't feel like the same motion. start_scale 100%→108%
    // for even clips (zoom in), 108%→100% for odd clips (zoom out). The
    // 8% scale range is subtle enough not to feel fake on stock footage
    // but clearly visible as "alive" motion to the viewer.
    const zoomIn = i % 2 === 0
    // Fast Mode v2 (b) — MOVIMENTO: cycle a 4-step Ken Burns pattern (center
    // push/pull + anchored push-ins that read as lateral pans) so consecutive
    // cuts never repeat the same motion. Fast only; others keep #292 behavior.
    // KINEO-SPRINT-12H-2026-07-29 — the pattern index is offset by the reuse
    // pass as well as the slot index. Without the offset, a clip list whose
    // length is a multiple of 4 (the pattern length) would pair every recycled
    // clip with the identical camera move, undoing half the work of the
    // re-entry offset above.
    const kb = isFastStock
      ? FAST_KEN_BURNS_PATTERN[(i + reuseIndex) % FAST_KEN_BURNS_PATTERN.length]
      : null
    // KINEO-CLIP-COVER-2026-08-04 — INVARIANT, audited after the founder's
    // Fast print ("clip as a smaller centered rectangle with dark margins"):
    // every b-roll element MUST cover 100% of the canvas — fit 'cover',
    // x/y 50%, width/height 100%, and every scale animation (Ken Burns
    // included) must stay >= 100% at all times, or the black track-1 base
    // shows as a margin. The rectangle in that print was NOT this element:
    // it was the partial-canvas 70%x55% 'screen' glow (fixed by
    // KINEO-WASH-FIX-2026-08-04), which the render predated because that
    // commit had not been deployed yet. Clip geometry here was verified
    // correct; do not shrink these values or add sub-100% zooms.
    // KINEO-1-HIBRIDO-2026-09-16 — still gerado (png/jpg/webp do nosso bucket) entra como elemento de
    // IMAGEM: mesmo enquadramento (cover, 100%) e o mesmo Ken Burns; sem loop/trim/volume, que são de vídeo.
    const isStillImage = /\.(png|jpe?g|webp)(\?|#|$)/i.test(url)
    const elem: CreatomateElement = {
      type: isStillImage ? 'image' : 'video',
      track: 2,
      time: round3(cursor),
      // KINEO1-CROSSFADE-2026-09-18 — o clipe fica FAST_CROSSFADE_SECONDS a mais na pista para cruzar com o
      // próximo, que entra com fade (a MESMA receita do caminho hollywood: `overlap = fadeFor(next)` +
      // `enter_transition: fade`, em produção no Kling 3). O #202 removeu o fade por clipe porque NÃO havia
      // sobreposição — o clipe entrava do fundo preto; com a sobreposição é crossfade, não mergulho.
      duration: round3(segLen + CLIP_GAP_OVERLAP + (isFastStock && FAST_CROSSFADE_ENABLED && i < cleanClips.length - 1 ? FAST_CROSSFADE_SECONDS : 0)), // micro-overlap → no gap
      source: url,
      fit: 'cover',
      ...(isStillImage ? {} : { loop: true, trim_start: clipTrimStart }), // KINEO-SPRINT-12H-2026-07-29 — see reuseIndex above
      x: '50%',
      y: '50%',
      width: '100%',
      height: '100%',
      ...(isStillImage ? {} : { volume: '0%' }), // KINEO-1-HIBRIDO: volume é de vídeo
      // KINEO-1-CINEMA-2026-09-02 — o filme abre do preto (so o 1o corte, so
      // fast). KINEO1-CROSSFADE-2026-09-18: os cortes seguintes entram com fade
      // de 0,25 s SOBRE o clipe anterior (que ficou 0,25 s a mais) — fundador:
      // "as imagens estão sem fade". Interruptor KINEO_FAST_CROSSFADE=off.
      ...(isFastStock && i === 0 && reuseIndex === 0
        ? { enter_transition: { type: 'fade', duration: FAST_OPENING_FADE_SECONDS } }
        : isFastStock && FAST_CROSSFADE_ENABLED && i > 0
          ? { enter_transition: { type: 'fade', duration: FAST_CROSSFADE_SECONDS } }
          : {}),
      animations: [
        kb
          ? {
              type: 'scale',
              fade: false,
              start_scale: kb.from,
              end_scale: kb.to,
              x_anchor: kb.xAnchor,
              y_anchor: '50%',
              // PUSH #94 — see the easing note on the sibling branch below.
              easing: 'ease-out',
            }
          : {
              type: 'scale',
              fade: false,
              start_scale: zoomIn ? '100%' : '108%',
              end_scale: zoomIn ? '108%' : '100%',
              // PUSH #94 — 'linear' → 'ease-out'. A constant-velocity zoom is
              // the giveaway that a machine made the move; real camera pushes
              // decelerate, so the shot "settles" instead of being yanked for
              // its whole duration. NOTE: 'linear' is the ONLY easing keyword
              // anywhere in this repo, so there is no in-repo precedent to copy
              // for the non-linear case — 'ease-out' is the CSS-style keyword
              // Creatomate documents. If the API rejects or ignores an unknown
              // keyword it falls back to its default easing, which is no worse
              // than the linear we had; nothing else about the animation
              // changes. Verify on the next render before copying this to the
              // avatar-mode Ken Burns blocks above, which stay 'linear'.
              easing: 'ease-out',
            },
      ],
    }
    elements.push(elem)
    cursor = round3(cursor + segLen)
    i += 1
  }
  } // end avatar/standard track-2 branch

  // Track 3 — soft dark overlay so caption text always reads on any clip.
  // PUSH #95 — first alpha that actually draws: 0.30 → 0.14. This scrim only
  // has to help captions read, and captions already carry their own stroke AND
  // pill background from PUSH #93/#256, so it does not need to be heavy. 0.30
  // over the whole frame would visibly mute every clip.
  elements.push({
    type: 'shape',
    track: 3,
    time: 0,
    duration: totalDuration,
    x: '50%',
    y: '50%',
    width: '100%',
    height: '100%',
    path: RECT_PATH,
    fill_color: 'rgba(0,0,0,0.14)',
  })

  // PUSH #95 — REMOVED: Push #292's top & bottom "letterbox" bars (two
  // rgba(0,0,0,0.65) rectangles, 100%×20%, at y 10% and y 90%). They never had
  // a `path`, so they never drew a pixel and deleting them is a strict no-op
  // today. DO NOT RE-ADD THEM: they are hard-edged (a rectangle path cannot
  // express the dark→transparent gradient #292's comment described), they would
  // black out 40% of a 9:16 frame, and the bottom one would sit directly over
  // the caption safe zone that PUSH #93 exists to protect. If the cinematic
  // band look is ever actually wanted, it needs a real gradient asset, not a
  // shape.

  // Push #436 — CINEMATIC COLOR GRADE + VIGNETTE. Stock clips from Pexels each
  // arrive with their own color temperature and look, so a multi-clip Fast video
  // feels like a patchwork. These low-opacity overlays unify every clip into one
  // graded, premium look (the single biggest "make stock look produced" trick),
  // closing the gap toward AI Generated — for free, applied to every Fast video.
  //
  // KINEO-FAST-V4 (10/07) — NICHE-AWARE GRADE. One fixed teal wash made every
  // niche look the same; real colorists grade money content warm/gold, mystery
  // deep blue, geography teal/orange. Detected from the narration itself —
  // zero new params, works for every caller. Unknown niche keeps #436's grade.
  const gradeText = (voiceoverScript ?? '').toLowerCase()
  // PUSH #94 — REAL GRADE VIA BLEND MODES. A flat-alpha overlay is not a grade:
  // compositing an opaque-ish colour over the frame at constant alpha LIFTS THE
  // BLACKS (a 0% pixel becomes the wash colour) and compresses the range, so
  // the footage ends up hazier and flatter — the opposite of "cinematic". Real
  // split-toning multiplies into the shadows and screens into the highlights.
  // So: wash → 'multiply' (darkens/tints shadows, leaves highlights alone) and
  // glow → 'screen' (lifts highlights only, never touches blacks).
  //
  // Alphas: the wash values are REDUCED ~⅓ (0.15→0.10, 0.17→0.11, 0.14/0.13→
  // 0.09). Multiply darkens far more aggressively than flat alpha at the same
  // number, so keeping the old values would crush the shadows on the honoured
  // path. Glow alphas are untouched — they are already tiny (0.05–0.07) and
  // 'screen' at that strength is a whisper, which is what we want.
  //
  // PUSH #94's note said blend_mode was unverified and the worst case was the
  // old flat-alpha look. PUSH #95 found the real story: `blend_mode` IS a
  // documented base-element property and was never the problem — the SHAPE
  // carrying it had no `path`, so neither the wash nor the glow ever composited
  // at all, in any mode. Both now draw for the first time.
  //
  // PUSH #95 ALPHAS — first-light values, deliberately conservative. Wash
  // 0.10/0.11/0.09/0.09 → 0.07/0.08/0.06/0.06; multiply at a genuinely applied
  // alpha bites much harder than the same number did on paper, and a grade that
  // is too strong is far more damaging than one nobody notices. Glow alphas are
  // unchanged (0.05–0.07): they were already a whisper and 'screen' can only
  // lift. HUES ARE UNCHANGED — only alpha moved. Dial the wash back up toward
  // 0.10 once someone has watched a real render.
  // KINEO-1-CINEMA-2026-09-02 — o passo que PUSH #95 pediu: o fundador
  // assistiu (dezenas de Fast) e a nota foi "stock cru, sem graca". No FAST o
  // wash sobe UM degrau (+0.03 → 0.10/0.11/0.09/0.09, os valores originais de
  // PUSH #94) e o glow +0.02. AI Gen/avatar ficam como estavam: o motor ja
  // entrega graduado. Tons inalterados, so alpha.
  const gradeStep = isFastStock ? 0.03 : 0
  const glowStep = isFastStock ? 0.02 : 0
  const grade = /\b(billionaire|millionaire|wealth|money|invest|luxur|rich|dollar|business)\b/.test(gradeText)
    ? { wash: `rgba(35,26,8,${(0.07 + gradeStep).toFixed(2)})`,  glow: `rgba(255,190,80,${(0.07 + glowStep).toFixed(2)})` }   // wealth: warm gold
    : /\b(mystery|mysterious|unexplained|vanish|disappear|haunted|secret|creepy)\b/.test(gradeText)
    ? { wash: `rgba(8,14,40,${(0.08 + gradeStep).toFixed(2)})`,  glow: `rgba(120,150,255,${(0.05 + glowStep).toFixed(2)})` }  // mystery: deep blue
    : /\b(volcano|desert|island|mountain|ocean|country|village|glacier|jungle|crater)\b/.test(gradeText)
    ? { wash: `rgba(10,32,40,${(0.06 + gradeStep).toFixed(2)})`, glow: `rgba(255,140,50,${(0.06 + glowStep).toFixed(2)})` }   // places: teal/orange doc
    : { wash: `rgba(12,34,51,${(0.06 + gradeStep).toFixed(2)})`, glow: `rgba(255,150,60,${(0.05 + glowStep).toFixed(2)})` }   // default (#436 palette)
  // (a) Niche wash over the whole frame → cohesion + moody cinematic tone.
  elements.push({
    type: 'shape',
    track: 3,
    time: 0,
    duration: totalDuration,
    x: '50%',
    y: '50%',
    width: '100%',
    height: '100%',
    path: RECT_PATH,
    fill_color: grade.wash,
    // PUSH #94 — tint the shadows instead of veiling the whole frame.
    blend_mode: 'multiply',
  })
  // KINEO-1-CINEMA-2026-09-02 — LETTERBOX (so fast). Ver FAST_LETTERBOX_PCT.
  // Track 6: acima do scrim/grade (3) e do VO (4), abaixo das legendas (5)?
  // Nao — legendas ficam na track 5 e terminam em y 78%; as barras ocupam
  // 0-6% e 94-100%, sem cruzar. Track 6 garante que a barra cobre o clipe e
  // o grade, e a marca d'agua (track 9, y 5%) desenha POR CIMA da barra.
  // KINEO-MULTIFORMATO-2026-09-02 — a barra preta só existe em quadro
  // vertical. Em 16:9 e 1:1 o quadro já é cinema: barra ali vira moldura boba
  // e come área útil. `frame.letterboxPct` é 6 em 9:16 e 0 nos outros.
  const letterboxPct = Math.min(FAST_LETTERBOX_PCT, frame.letterboxPct)
  if (isFastStock && !hasAvatar && letterboxPct > 0) {
    for (const yTop of [0, 100 - letterboxPct]) {
      elements.push({
        type: 'shape',
        track: 6,
        time: 0,
        duration: totalDuration,
        x: '50%',
        y: `${yTop + FAST_LETTERBOX_PCT / 2}%`,
        width: '100%',
        height: `${FAST_LETTERBOX_PCT}%`,
        path: RECT_PATH,
        fill_color: '#000000',
      })
    }
  }
  // (b) Complementary highlight lift in the center → reads as "color graded",
  //     not just tinted. Very subtle, center-weighted.
  elements.push({
    type: 'shape',
    track: 3,
    time: 0,
    duration: totalDuration,
    // KINEO-WASH-FIX-2026-08-04 — this glow used to be a 70%x55% shape
    // centered at y 48%. 'screen' at constant alpha lifts BLACKS too (black
    // pixel -> glow color at its alpha), so on dark scenes the partial-canvas
    // shape showed up as a fixed translucent bright rectangle with hard edges.
    // Full-canvas keeps the highlight-lift intent with no visible border.
    x: '50%',
    y: '50%',
    width: '100%',
    height: '100%',
    path: RECT_PATH,
    fill_color: grade.glow,
    // PUSH #94 — lift only the highlights; 'screen' can never darken, so this
    // is the safe half of the split-tone. Alpha unchanged (already a whisper).
    blend_mode: 'screen',
  })
  if (falaLongaAtiva) for (const e of elements) if (e.type === 'shape' && e.track === 3) e.track = 4 // KINEO-FALA-LONGA-30-2412 — o 2º trecho mora na trilha 3: o véu sobe para a 4 (livre, sem narração), acima dos dois clipes e abaixo da legenda
  // (c) PUSH #95 — REMOVED: the left/right "vignette" bars (two
  // rgba(0,0,0,0.40) rectangles, 8%×100%, at x 4% and x 96%). They never had a
  // `path` so they never drew; deleting them is a no-op today. DO NOT RE-ADD
  // THEM AS SHAPES: a vignette needs a radial falloff and a rectangle path has
  // hard edges by definition, so enabling these would put two visible black
  // bands down the sides of the frame — not a vignette, just bars. They also
  // referenced the top/bottom letterbox, which this push deleted too. A real
  // vignette here would need a PNG/gradient overlay asset.

  // Track 4 — voiceover. Duration = actual audio length so Creatomate
  // doesn't pad or truncate the audio file. totalDuration already equals
  // realAudioDuration (see master-duration logic above), so this is a
  // no-op in normal operation; it acts as an explicit guard for edge cases.
  // 02/07 — guard follows minPlausibleAudio (0.5s in avatar mode) so a short
  // verbatim mp3 keeps its own length instead of inheriting totalDuration.
  const audioDuration = round3(
    masterDuration && masterDuration > minPlausibleAudio ? masterDuration : totalDuration
  )
  if (typeof duas0101 !== 'undefined' && duas0101 && typeof corte0101 === 'number') {
    elements.push({ type: 'audio', track: 4, time: 0, duration: Math.min(15, corte0101), source: voiceoverUrl, volume: '100%' },
      { type: 'audio', track: 4, time: 15, trim_start: corte0101, duration: Math.min(15, audioDuration - corte0101), source: voiceoverUrl, volume: '100%' })
  } else {
    if (!falaDoMotorAtiva) elements.push({ // KINEO-FALA-DOS-PERSONAGENS-2511 — o filme falado não leva a narração por cima da fala do motor
      type: 'audio',
      track: 4,
      time: 0,
      duration: audioDuration,
      source: voiceoverUrl,
      volume: '100%',
    })
  }

  // Track 5 (+ Track 7 for keyword pops) — captions.
  //
  // Push #258 — DIRECT WHISPER PATH (primary, drift-free):
  //   When whisperWords are available, captions are built directly from Whisper's
  //   own transcript words grouped into ≤7-word chunks. Caption text + timing both
  //   come from Whisper, so there is zero possibility of desync caused by number
  //   expansion (e.g. script "63%" vs TTS "sixty three percent"). This replaces the
  //   old script-segment → Whisper-timing mapping that drifted on number-heavy scripts.
  //
  // PROPORTIONAL FALLBACK (when Whisper is unavailable):
  //   Falls back to script-text segments with word-count-proportional timing.
  //   This is less accurate but always produces something on screen.
  if (Array.isArray(whisperWords) && whisperWords.length > 0) {
    // Direct path — perfect sync guaranteed.
    // Push #292 — 3 words/chunk (was 4). Shorter, punchier lines match
    // OpusClip/InVideo style — each caption appears and disappears quickly,
    // creating more visual energy and easier mobile readability.
    // PUSH #93 (FIX 1) — was `CTA_TAIL_SECONDS`. Captions were hard-truncated
    // 2.5s before the end of the timeline while the voiceover element ran the
    // FULL audioDuration at 100%. Because totalDuration is DERIVED from the
    // measured audio, the narrator is essentially always still speaking in that
    // window — so the PAYOFF, the single most important line of the video, was
    // spoken with no caption on screen, on every render. Tail is now 0: captions
    // cover the narration to its end. They still cannot run past the audio —
    // captionWindowEnd is the audio length and the last chunk is clamped to it
    // inside buildCaptionsFromWhisperWords. Nothing competes for that band any
    // more — KINEO-ONE-WATERMARK-2026-08-07 deleted the tail CTA outright, so a
    // caption blackout at the end of the timeline would buy nothing.
    // KINEO-LEGENDA-FALADA-2611 [CEO 26/11, 0345902c] — no filme FALADO a fala é do motor e as palavras vêm do Whisper do clipe; o masterDuration é o TTS
    // da narração que NÃO toca (25 palavras ≈ 9,5 s), e a janela min(masterDuration, 15) cortava a legenda no meio ("They can" e a 4ª fala sem legenda).
    // Aqui a janela é o filme (15 s). Fora do falado, a de sempre, byte a byte.
    const janelaDaLegenda2611 = falaDoMotorAtiva ? totalDuration : Math.min(masterDuration, totalDuration)
    const ajustarFim3112 = falaDoMotorAtiva && !falaLongaAtiva && captionLanguage === 'en' && LEGENDA_NO_TEMPO_3112 === 'public'
    // O agrupador exclui start >= fim. Admitir só o carimbo de duração
    // zero exatamente no corte para repartir a última palavra na tela.
    const ultima3112 = whisperWords[whisperWords.length - 1]
    const directCaps = typeof duas0101 !== 'undefined' && duas0101 ? [
      ...buildCaptionsFromWhisperWords(whisperWords.filter(w => w.start < 15), 15, 0, CAPTION_WORDS_PER_CHUNK)
        .map(c => ({ ...c, duration: Math.min(c.duration, 15 - c.time) })),
      ...buildCaptionsFromWhisperWords(whisperWords.filter(w => w.start >= 15), 30, 0, CAPTION_WORDS_PER_CHUNK),
    ] : buildCaptionsFromWhisperWords(
      ajustarFim3112 && ultima3112.start === totalDuration && ultima3112.end === totalDuration
        ? [...whisperWords.slice(0, -1), { ...ultima3112, start: totalDuration - 0.001 }] : whisperWords,
      janelaDaLegenda2611,
      0,
      // PUSH #94 — one word per chunk (was the literal 3). Every caption is now
      // the word being spoken, which IS the tier-1 active-word look.
      CAPTION_WORDS_PER_CHUNK,
    )
    // KINEO-HOOK-SENTENCE-2026-07-31 — the hook treatment now covers the WHOLE
    // first sentence, not a blind 2-second clock.
    //
    // What viewers saw before: CAPTION_HOOK_WINDOW_SECONDS = 2, but a spoken
    // hook line ("What if a tiny ant dreamed of being a superhero?") runs 3-4s.
    // The caption rendered LARGE for the first two seconds and then SHRANK
    // mid-sentence — a visible size pop in the middle of the one line whose
    // entire job is to hold attention. Every production render had this.
    //
    // Now the window ends where the first spoken sentence ends, read from the
    // same sentenceEnd flags the caption chunker already uses (recovered from
    // the Whisper SEGMENT stream on 29/07 — this is the second feature that
    // boundary data pays for). Clamped to [2s, 6s]: never shorter than the old
    // behaviour, never past the attention window even if punctuation is weird.
    // Fail-open: no sentenceEnd found → exactly the old 2s constant.
    const firstSentenceEndsAt = (() => {
      const w = whisperWords.find((x) => x.sentenceEnd === true)
      return w && Number.isFinite(w.end)
        ? Math.min(6, Math.max(CAPTION_HOOK_WINDOW_SECONDS, w.end))
        : CAPTION_HOOK_WINDOW_SECONDS
    })()
    // KINEO-LEGENDA-FALADA-2611 — no filme falado cada plano é de quem fala: a legenda sai 0,35 s depois da última palavra DITA (não espera a próxima), para
    // "THEM LIGHT" não ficar na tela no plano 3. Fora do falado, os pedaços de sempre.
    const capsDaLegenda2611 = falaDoMotorAtiva
      ? directCaps.map((c) => { const ultima = c.words?.[c.words.length - 1]; return ultima && Number.isFinite(ultima.end) ? { ...c, duration: Math.max(0.3, Math.min(c.duration, ultima.end + 0.35 - c.time)) } : c })
      : directCaps
    if (ajustarFim3112) fimDaFalaNaTela3112(capsDaLegenda2611, totalDuration)
    for (const cap of capsDaLegenda2611) {
      elements.push(...buildCaptionElements({
        captionLanguage,
        text: cap.text,
        time: cap.time,
        duration: cap.duration,
        highlight: cap.highlight,
        // PUSH #93 (FIX 3) — was `isFastStock && ...`, which gated the modern
        // highlighted-keyword look to quality==='fast' (the FREE stock tier)
        // and gave every PAYING tier (pro / cinematic / hollywood) flat white
        // captions — exactly backwards. Emphasis now applies on all tiers.
        emphasize: FAST_EMPHASIS_RE.test(cap.text),
        // PUSH #93 (FIX 4) — opening chunks get the hook treatment.
        // KINEO-HOOK-SENTENCE-2026-07-31 — window = first sentence, not 2s.
        hook: cap.time < firstSentenceEndsAt,
        // KINEO-KARAOKE-2026-08-17 — timestamps por palavra (já absolutos na
        // timeline: o Whisper transcreveu a narração inteira).
        karaokeWords: cap.words,
      }))
    }
  } else {
    // Proportional fallback — script segments with word-count proportional slots.
    // Push #292 — 3 words/chunk (was 4). Matches directCaps limit above.
    // PUSH #94 — both paths now read the same constant, so the Whisper and the
    // proportional-fallback renders can never disagree on caption granularity.
    const scriptSegments = segmentosSemNegacaoPartida(segmentosSemQuebra(buildCaptionSegments(voiceoverScript, CAPTION_WORDS_PER_CHUNK), CAPTION_WORDS_PER_CHUNK), CAPTION_WORDS_PER_CHUNK) // KINEO-LEGENDA-NEGACAO-0911 · KINEO-LEGENDA-SEM-QUEBRA-1511
    const captionsClean: CaptionSegment[] = scriptSegments.length > 0
      ? scriptSegments
      : sceneCaptions
          .map((c) => (c ?? '').toString().trim())
          .filter((c) => c.length > 0)
          .map((text) => ({ text, highlight: pickHighlightWord(text) }))
    if (captionsClean.length > 0) {
      const measured = realAudioDuration && realAudioDuration > 0 ? realAudioDuration : totalDuration
      // PUSH #93 (FIX 1) — the `- CTA_TAIL_SECONDS` here was the same defect as
      // on the Whisper path: it deleted the last 2.5s of captions while the
      // narration kept playing. The window is now the full narration length
      // (still capped at totalDuration, so captions never outlive the audio).
      const captionWindow = Math.max(2, Math.min(measured, totalDuration))
      const totalWords = captionsClean.reduce((sum, c) => sum + wordCount(c.text), 0) || captionsClean.length
      let elapsed = 0
      captionsClean.forEach((segment, idx) => {
        const portion = (wordCount(segment.text) || 1) / totalWords
        const isLast = idx === captionsClean.length - 1
        const slot = isLast ? Math.max(0.1, captionWindow - elapsed) : portion * captionWindow
        const time = elapsed
        elapsed += slot
        elements.push(...buildCaptionElements({
          captionLanguage,
          text: segment.text,
          time: round3(time),
          duration: round3(slot),
          highlight: segment.highlight,
          // PUSH #93 (FIX 3) — same tier-inversion fix as the Whisper path:
          // emphasis is no longer gated on quality==='fast'.
          emphasize: FAST_EMPHASIS_RE.test(segment.text),
          // PUSH #93 (FIX 4) — opening chunks get the hook treatment.
          hook: time < CAPTION_HOOK_WINDOW_SECONDS,
        }))
      })
    }
  }

  // Tracks 6, 7 and 10 — DELETED (KINEO-ONE-WATERMARK-2026-08-07).
  //
  // What used to be here, all gated on `endCard`:
  //   • track 6  — "usekineo.com"    y 18%, last 2.5s
  //   • track 7  — "Made with Kineo" y 13%, last 2.5s
  //   • track 10 — "Made with Kineo" y 13%, first 2s (PUSH #100)
  //
  // On a free render those three played on top of track 9, the burnt
  // "usekineo.com/free" watermark that already runs the whole video at y 5%.
  // The founder's screenshot of a free render showed all four at once: the same
  // message, in the same corner, four times. His call was "não precisa de 3
  // falando a mesma coisa" — one brand element.
  //
  // The watermark is the one that stays (see the track 9 block below): it is
  // full-duration, it survives a re-upload of the MP4 (the other three only
  // existed for 2–2.5s), and `usekineo.com/free` is the attributable URL —
  // app/free/route.ts stamps utm_source=watermark. The CTA went too, precisely
  // because it named the SAME domain in the SAME band as the watermark.
  //
  // Paid renders are unaffected: they already passed watermark:false and
  // endCard:false, so they emitted none of these and still emit nothing.
  // `endCard` is now inert everywhere — see the ComposeInputs doc above.

  // Track 8 — background music (Push #293).
  // Phonk / motivational track from Pixabay at low volume, looping under
  // the voiceover. Starts at t=0, runs the full video duration. The loop
  // flag re-cycles the track if the video is longer than the audio file.
  if (musicUrl && !falaDoMotorAtiva) { // KINEO-FALA-DOS-PERSONAGENS-2511 — 1ª entrega: sem música sob a fala do motor (o som ambiente do próprio clipe fica)
    // Kineo-Audio-2026 — brief fade-in + a short fade-out. Fades are clamped to
    // half the timeline so ultra-short videos never fade the whole track.
    // Single looping element (Creatomate can't sidechain-duck).
    // PUSH #93 (FIX 5) — MUSIC_FADE_OUT_SECONDS dropped 2.5→1.2. At 2.5 the
    // fade window was byte-for-byte the CTA window, so the bed was already
    // near-silent the moment the CTA appeared. At 1.2 the bed still carries the
    // first ~1.3s of the outro and only resolves on the last beat; the fade
    // window [totalDuration-1.2, totalDuration] starts and completes inside the
    // timeline (and the /2 clamp keeps that true on very short videos).
    const fadeOut = round3(Math.min(MUSIC_FADE_OUT_SECONDS, totalDuration / 2))
    const fadeIn = round3(Math.min(MUSIC_FADE_IN_SECONDS, totalDuration / 2))
    elements.push({
      type: 'audio',
      track: 8,
      time: 0,
      duration: totalDuration,
      source: musicUrl,
      volume: MUSIC_VOLUME,
      loop: true,
      audio_fade_in: fadeIn,
      audio_fade_out: fadeOut,
    })
    console.log(
      `[compose] background music added @ ${MUSIC_VOLUME} (fade in ${fadeIn}s / out ${fadeOut}s): ${musicUrl.slice(0, 80)}`,
    )
  }

  // Track 9 — #384 free-trial watermark, burned into the final MP4 so it can't
  // be stripped. Text = WATERMARK_TEXT ('usekineo.com/free'). Placed at the TOP,
  // full duration, plated. ONLY added when watermark:true — a server-side
  // free-tier decision (app/api/compose/route.ts:1915), never client input.
  //
  // KINEO-ONE-WATERMARK-2026-08-07 — THIS IS NOW THE ONLY BRAND ELEMENT IN THE
  // WHOLE RENDER. The tail CTA (track 6) and both "Made with Kineo" lockups
  // (tracks 7 and 10) were deleted above, so the old "watermark → end card →
  // CTA" stack is a stack of one. Do not re-add a second one without re-running
  // the arithmetic below.
  //
  // PUSH #93 (FIX 2) — y:5% is outside YouTube's covered bands (bottom ~380px /
  // right ~90px), so the position is kept as-is.
  // TO SWAP FOR A LOGO PNG LATER: replace this text element with an image one:
  //   { type:'image', track:9, time:0, duration:totalDuration, source:<logoUrl>,
  //     x:'50%', y:'6%', width:'30%', opacity:'60%' }
  //
  // ── PUSH #100 — LEGIBILITY PASS + COLLISION ARITHMETIC (1080×1920) ──────────
  // Problem: font 28 @ alpha 0.6 with a 1px 35%-black stroke and NO plate is
  // 1.46% of frame height and effectively disappears over bright footage. So:
  // 28→40, alpha 0.6→0.92, plus a plate at rgba(13,13,20,0.55) (the colour the
  // now-deleted end card used, which was the one reliably legible element here).
  //
  // Vertical band, using THIS FILE'S OWN measured ratios (y_anchor defaults to
  // 50%, i.e. `y` is the element's CENTRE). PLATED text measured at font 44 gave
  // a 205–295px band about a 249.6px centre ⇒ half-height 45px ⇒ 1.023 × font
  // (line box + the plate's y-padding ≈ 2.05 × font). The watermark is plated,
  // so it takes that ratio:
  //   centre    = 5% × 1920                     =  96.0px
  //   half-band = 1.023 × 40                    ≈  41.0px
  //   band      = 96 − 41 … 96 + 41             =  55 … 137px
  // Collision checks (the only two left — the top band holds nothing else):
  //   top of frame     0px   vs band top    55px → 55px clear, never clipped.
  //   caption top   1350px   vs band bottom 137px → 1213px clear.
  // Horizontal: width 80% = 864px centred ⇒ x ∈ [108, 972], left of the 990px
  // action-button column. 'usekineo.com/free' is 17 chars ≈ 0.58em avg advance
  // at font 40 ⇒ ≈395px, so it stays one line and the plate spans ≈[342,738].
  // Conclusion: y stays at 5%; no reposition needed. Duration stays full-video.
  if (watermark) {
    elements.push({
      type: 'text',
      track: 9,
      time: 0,
      duration: totalDuration,
      text: WATERMARK_TEXT,
      x: '50%',
      // KINEO-MULTIFORMATO-2026-09-02 — 5% em 9:16 (idêntico ao valor medido
      // no bloco acima); nos quadros mais largos desce um degrau porque 5% de
      // 1080px de altura são só 54px e a plaqueta encostaria no topo.
      y: frame.watermarkY,
      width: '80%',
      font_family: 'Montserrat',
      font_size: 40,
      font_weight: '700',
      fill_color: 'rgba(255,255,255,0.92)',
      stroke_color: 'rgba(0,0,0,0.35)',
      stroke_width: 1,
      background_color: 'rgba(13,13,20,0.55)',
    })
  }

  return {
    // KINEO-RENDER-PROFILE-2026-08-10 — o literal 1080/1920/30 virou alavanca
    // de custo por env. Defaults idênticos: enquanto KINEO_RENDER_* não
    // existir, este return é equivalente ao anterior.
    // KINEO-MULTIFORMATO-2026-09-02 — a geometria passa a vir do formato
    // pedido; sem `aspect`, devolve exatamente o mesmo de antes.
    ...renderOutputSpecFor(frame.aspect),
    duration: totalDuration,
    elements,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// KINEO-HOLLYWOOD-2026-07-09 — HOLLYWOOD MODE 2.0 source builder.
//
// Differences vs buildCreatomateSource (which stays 100% untouched):
//  - Clips are NOT muted. The engines generated NATIVE audio (Kling3 voice +
//    lip sync on dialogue scenes, ambient sound on the rest). Volume per scene
//    type: dialogue 100%, cinematic 55%, support 35%.
//  - Timeline = the planned per-scene durations (dialogue 10s / cinematic 8s /
//    support = planned seconds), tiled sequentially, last scene trimmed to
//    close the 45-60s target. NOT audio-length driven.
//  - TTS narration comes in per-BLOCK mp3s (one mp3 per contiguous run of
//    narrated scenes), each placed at its block's timeline offset. Dialogue
//    scenes never get narration over them.
//  - Captions: narrated blocks use the Whisper words of THAT block's mp3
//    shifted by the block offset (drift-free); dialogue scenes show the REAL
//    spoken line in ~3-word chunks spread across the scene
//    (KINEO-HOLLYWOOD-21-2026-07-10, bug b), falling back to the old static
//    scene caption when the line is unavailable.
//  - Background music is OFF (the native audio IS the realism).
//  - KINEO-HOLLYWOOD-22-2026-07-10: the niche-aware color grade IS applied
//    (slightly stronger than AI Gen) — it unifies the look across engines.
//  - Watermark follows the exact same rule as everywhere else. The CTA and the
//    "Made with Kineo" end card no longer exist in either builder
//    (KINEO-ONE-WATERMARK-2026-08-07).
// ─────────────────────────────────────────────────────────────────────────────

export interface HollywoodClipInput {
  url: string
  // KINEO-HOLLYWOOD-HOST-2026-07-13 — 'host' added: an anchored dialogue
  // scene rendered on Kling AI Avatar v2 (our TTS baked into the clip, one
  // voice for the whole video). Behaves like 'dialogue' for volume (100%),
  // narration (never TTS over it) and captions (chunks the real line), but
  // its `seconds` are the MEASURED audio duration and are honored EXACTLY
  // (no 5|10 snap) so the montage neither pools silence nor cuts speech.
  engine: 'dialogue' | 'cinematic' | 'support' | 'host'
  seconds: number
  caption: string
  // KINEO-HOLLYWOOD-21-2026-07-10 (bug b) — the EXACT spoken line of a
  // dialogue scene (undefined for cinematic/support). It is the expected
  // script, not proof of speech; speechWords must independently match it.
  dialogueLine?: string
  // KINEO-LIPSYNC-CAPTIONS-2026-08-17 — palavras REAIS do audio nativo do
  // clipe (Whisper sobre o proprio mp4, offsets relativos ao inicio da
  // cena). Matching words supply karaoke timings. Missing/different words
  // fail the speech gate; there is no requested-dialogue caption fallback.
  speechWords?: WhisperWord[]
  // KINEO-FRENTE-A-SEM-LOOP-0311 [TRAVA 8.2 — fundador 03/11: "vamos pegar todos esses defeitos que já são conhecidos e arrumar todos,
  // universalizar"] — duração REAL do arquivo (cabeçalho mvhd, lida no /api/compose). Ausente = desconhecida: a montagem de sempre.
  mediaSeconds?: number | null
}

export interface HollywoodNarrationBlock {
  /** Timeline offset (seconds) where this block's narration starts. */
  time: number
  /** KINEO-HOLLYWOOD-24-2026-07-10 — hard cut for this narration on the
   * timeline: end of ITS OWN scene + 0.5s tolerance. Narration is now one mp3
   * PER SCENE, and it must never bleed into (or displace silence onto) the
   * next scene. Optional for backward compatibility — absent means the old
   * behavior (cap only at the next dialogue scene / timeline end). */
  endCap?: number
  /** Public URL of the block's TTS mp3. */
  url: string
  /** Measured mp3 duration (seconds). */
  audioDuration: number
  /** The narration text (caption fallback when Whisper is unavailable). */
  text: string
  /** Whisper word timestamps for THIS block's mp3 (relative to the mp3). */
  words?: WhisperWord[]
}

const HOLLYWOOD_CLIP_VOLUME: Record<HollywoodClipInput['engine'], string> = {
  dialogue: '100%',
  cinematic: '55%',
  support: '35%',
  // KINEO-HOLLYWOOD-HOST-2026-07-13 — the host clip's audio IS the speech
  // (our TTS lip-synced by Kling Avatar v2): full volume, like dialogue.
  host: '100%',
}

// ═══ KINEO-FRENTE-A-SEM-LOOP-0311 [TRAVA 8.2 — fundador 03/11: "vamos pegar todos esses defeitos que já são conhecidos e arrumar
// todos, universalizar"] — o fim do loop:true no b-roll do hollywood. A cena de b-roll entra com loop:true; quando o clipe que a fal
// devolveu é mais CURTO que a janela da cena (a fal arredonda os segundos: 7,4 s planejados = clipe de 7 s; e o crossfade estende
// a janela 0,25 s por baixo da cena seguinte), o clipe RECOMEÇA e o quadro de abertura reaparece antes do corte — o "mesmo plano de
// novo" do revisor, em todo motor da estrada hollywood (Kling 3, Kling 4 pago, H3, Omni, Seedance 2.5). Com a duração REAL do
// arquivo (mediaSeconds, cabeçalho mvhd lido no /api/compose), o clipe toca UMA vez e a sobra repete só os últimos segundos dele com
// o empurrão lento de 6 % linear — o mesmo mecanismo da sobra do Kling 4 grátis (KINEO-K4-FIM-SEM-VOLTA-0111), já exercitado em
// produção —, mudo (a voz é a narração; o ambiente do clipe não gagueja). Nada muda quando: a duração é desconhecida, o clipe cobre a
// janela, ou a cena tem fala nativa (diálogo/apresentador já entram com loop:false). A fala e os tempos da timeline nunca mudam.
const SOBRA_CAUDA_MAX_S = 3 // KINEO-FRENTE-A-SEM-LOOP-0311 — o trecho final que se repete (≤ o clipe)
// ═══ KINEO-RABO-NAO-PASSA-1811 [CEO 18/11, filme 3ce4d510 de assinante: 2ª metade preta] — num clipe que NÃO é o último, o rabo
// desta regra entrava na faixa 2 DEPOIS da entrada do clipe seguinte (clipe 1 de 15,04 s numa janela de 15 s + 0,25 s de crossfade:
// rabo de 15,042 a 15,25 s, clipe 2 em 15,0 s) e o Creatomate apagou o clipe 2 inteiro: preto de 15,25 s ao fim, com os dois clipes
// da fal perfeitos. Regra nova: nenhum trecho do clipe N começa depois da entrada do clipe N+1 na faixa. Se o clipe já cobre a cena
// até a entrada do seguinte (só falta o crossfade), fica como antes de 03/11 (loop sob o fade); senão o último trecho do rabo começa
// antes da entrada e atravessa o crossfade, como o elemento principal sempre fez. Último clipe (inicioDoProximo nulo): byte a byte o de 03/11.
export function seguraOFimDoClipeCurto(elements: CreatomateElement[], clip: HollywoodClipInput, falaNativa: boolean, inicioDoProximo: number | null = null): void {
  const real = clip.mediaSeconds
  const el = elements[elements.length - 1]
  if (falaNativa || !el || el.type !== 'video' || el.source !== clip.url || el.loop !== true) return
  if (typeof real !== 'number' || !Number.isFinite(real) || real < 0.5 || !(el.duration > real + 0.02)) return
  if (inicioDoProximo !== null && el.time + real >= inicioDoProximo - 0.001) return // KINEO-RABO-NAO-PASSA-1811 — o clipe cobre a cena; falta só o crossfade
  const janela = el.duration
  el.loop = false
  el.duration = round3(real)
  const cauda = Math.min(SOBRA_CAUDA_MAX_S, real)
  const fimDaJanela = round3(el.time + janela)
  for (let t = round3(el.time + real), k = 0; fimDaJanela - t > 0.01; k++) {
    if (inicioDoProximo !== null && t >= inicioDoProximo - 0.001) break // KINEO-RABO-NAO-PASSA-1811 — nada começa depois da entrada do seguinte
    let len = round3(Math.min(cauda, fimDaJanela - t))
    if (inicioDoProximo !== null && t + len >= inicioDoProximo - 0.001) len = round3(Math.min(real, fimDaJanela - t)) // KINEO-RABO-NAO-PASSA-1811 — o último trecho atravessa o crossfade
    elements.push({
      type: 'video', track: el.track, time: t, duration: len, source: clip.url,
      fit: 'cover', loop: false, x: '50%', y: '50%', width: '100%', height: '100%', volume: '0%',
      trim_start: round3(real - len),
      animations: [{ type: 'scale', fade: false, start_scale: k % 2 === 0 ? '100%' : '106%', end_scale: k % 2 === 0 ? '106%' : '100%', easing: 'linear' }],
    })
    t = round3(t + len)
  }
}

export function buildHollywoodCreatomateSource({
  captionLanguage,
  clips,
  requestedDuration,
  narrationBlocks,
  watermark = false,
  musicUrl = null,
  muteClipAudio = false,
  aspect, // KINEO-MULTIFORMATO-2026-09-02 — ausente = '9:16'
}: {
  clips: HollywoodClipInput[]
  captionLanguage?: string
  /** Approved duration, never padded with a loop or silence to meet the floor. */
  requestedDuration?: number
  narrationBlocks: HollywoodNarrationBlock[]
  watermark?: boolean
  endCard?: boolean
  // KINEO-HOLLYWOOD-SCORE-2026-08-17 — trilha por tema em volume de cinema.
  // O Hollywood rodava SEM musica; o fundador ouviu os respiros entre
  // narracoes como "apagoes" e o filme como "sem brilho". Uma cama musical
  // continua (mood-matched, 7%) costura os respiros e da cinema ao conjunto.
  musicUrl?: string | null
  // ⚠️ KINEO-H3-AUDIO-2026-08-20 — o MiniMax H3 IGNORA generate_audio:false e
  // devolve TODO clipe com trilha própria (medido por ffprobe no primeiro
  // render real: pico de −0.2 dB — fala alta e clara). Com o volume ambiente
  // de 35-55% desta tabela, a voz que o MODELO inventou tocava por baixo da
  // nossa narração — o fundador ouviu a legenda dizer uma frase e "o senhor
  // de casaco" repeti-la segundos depois. Era o próprio clipe falando.
  // true = todo clipe entra a 0%: no H3 a única voz é a nossa narração (C1),
  // e a ambiência vem da trilha musical, não do modelo.
  muteClipAudio?: boolean
  /** KINEO-MULTIFORMATO-2026-09-02 — ausente = '9:16', como sempre foi. */
  aspect?: string | null
}): Record<string, unknown> {
  const frame = setActiveAspect(aspect)
  const cleanClips = clips.filter((c) => typeof c.url === 'string' && c.url.trim().length > 0)
  if (cleanClips.length === 0) {
    throw new Error('No video clips provided to compose (hollywood).')
  }

  // Per-scene durations: cinematic fixed at 8s; dialogue follows the plan
  // (KINEO-HOLLYWOOD-21-2026-07-10, bug a: 5s or 10s, sized to the spoken
  // line — default 10); support seconds come from the plan. Trim the LAST
  // scene so the total closes at ≤ 60s; floor the timeline at 8s as a guard.
  // KINEO-HOLLYWOOD-HOST-2026-07-13 — 'host' scenes use their seconds EXACTLY
  // (the route measured the real TTS audio length; snapping to 5|10 here
  // would re-create the very silence/cut-speech defect the host path kills).
  // Clamp 2..20s: a hollywood line is ≤220 chars ≈ ≤13s of speech, so 20 is
  // pure safety. MUST mirror secondsOf in app/api/compose/route.ts or the
  // narration-block offsets drift from the real timeline.
  // KINEO-CONTRATO-C2-2026-08-18 — honra os segundos exatos do plano (MOTORMAX;
  // o molde 5|10/8-fixo/teto-10 encolhia 51s planejados para 44-46s compostos).
  // MUST mirror secondsOf in app/api/compose/route.ts.
  const secondsFor = cinematicSceneSeconds
  assertCinematicTimeline(cleanClips, requestedDuration ?? 0)

  const durations = cleanClips.map(secondsFor)
  let total = durations.reduce((s, d) => s + d, 0)
  // KINEO-HOLLYWOOD-HOST-2026-07-13 — NEVER trim a trailing 'host' clip to fit
  // 60s: its duration IS its speech (the PAYOFF line, after the HOOK/PAYOFF-
  // on-camera rule, usually closes the video), and cutting it mid-word is the
  // worst possible ending. When host lines run the timeline slightly past 60s
  // we ACCEPT the overflow instead (totalDuration is already clamped to ≤90s
  // below, and 61-65s is fine for Shorts — TikTok Creator Rewards even wants
  // >60s). Middle scenes can't be trimmed here either: their narration mp3s
  // were placed at offsets computed from the UNtrimmed durations in
  // app/api/compose/route.ts, and moving earlier scenes would desync them.
  // KINEO-CONTRATO-C2-2026-08-18 — teto de apara 60→64: aparar para 60.0s
  // cravados matava o TikTok Creator Rewards (que exige >60s). 61-64s e a
  // zona perfeita; so aparamos o que passar DISSO.
  const TRIM_CEILING = 64
  // KINEO-CONTRATO-FIT-2026-08-18 — com o C1, TODA cena e dimensionada pela
  // fala (o esticador antigo deixava folga; agora nao ha folga nenhuma).
  // Aparar o ultimo clipe = comer palavras: do PAYOFF nativo (dialogue, regra
  // HOOK/PAYOFF-on-camera poe dialogo no fim) ou da narracao TTS (endCap).
  // Entao a apara so roda quando o ultimo clipe e um b-roll SEM fala — na
  // pratica, filme verbatim entrega 64-73s e isso e FEATURE: TikTok Rewards
  // paga >60s, e 60 pedidos = piso, nao teto (regra do fundador 18/08).
  // No mundo C1 TODA cena carrega fala: dialogue/host tem a voz DENTRO do
  // clipe, e support/cinematic tem narracao TTS dimensionada pela propria
  // fala (o encolhedor do route ja cortou a folga). Nao existe mais "rabo
  // gordo" para aparar — so palavra para perder. A apara fica DESLIGADA para
  // qualquer ultimo clipe com fala; como hoje todos tem, ela e efetivamente
  // um no-op mantido para um futuro clipe mudo (outro/instrumental).
  const HOLLYWOOD_TRIM_ENABLED = false
  while (HOLLYWOOD_TRIM_ENABLED && total > TRIM_CEILING && durations.length > 0 && cleanClips[durations.length - 1].engine !== 'host') {
    const overflow = total - TRIM_CEILING
    const lastIdx = durations.length - 1
    const trimmable = durations[lastIdx] - 2 // never below 2s
    if (trimmable <= 0) break
    const trim = Math.min(overflow, trimmable)
    durations[lastIdx] = round3(durations[lastIdx] - trim)
    total = round3(total - trim)
    if (trim < overflow) break // last scene can't absorb more — accept slight overflow
  }
  // The approved duration is a floor. Do not cut the payoff at an unrelated
  // 90-second ceiling when measured speech runs slightly past the target.
  const totalDuration = Math.max(8, round3(total))

  // Scene start offsets (cumulative).
  const sceneStarts: number[] = []
  {
    let cursor = 0
    for (const d of durations) {
      sceneStarts.push(round3(cursor))
      cursor = round3(cursor + d)
    }
  }

  const elements: CreatomateElement[] = []
  const CLIP_GAP_OVERLAP = 0.06 // same #256 micro-overlap as the standard builder

  // KINEO-HOLLYWOOD-30-2026-07-10 — subtle 250ms crossfade between hollywood
  // scene clips ("UM MUNDO": the anchored scenes share one face + one world;
  // the crossfade makes the cuts read as one continuous film instead of hard
  // engine cuts). Mechanics: each non-last clip EXTENDS 0.25s under the next
  // clip (real footage under the blend — the standard builder's #202 fade was
  // removed exactly because non-overlapping clips faded in from the black
  // track-1 background), and each clip after the first fades in over 0.25s
  // via enter_transition (same property the caption 'pop' already uses).
  // Gate: flip HOLLYWOOD_CROSSFADE to false to kill the effect instantly.
  const HOLLYWOOD_CROSSFADE = true
  const HOLLYWOOD_CROSSFADE_SECONDS = 0.25
  // ═══ KINEO-SHARP-2026-08-20 — ENTRADA DE AVATAR SEM MOSTRAR O "ACORDAR" ═══
  // Fundador no Joyita: cenas de avatar/diálogo ABREM sem nitidez. É o i2v
  // do Kling assentando a textura nos primeiros frames (temporal drift) — o
  // clipe cru de TODO concorrente é igual; quem parece limpo cobre a abertura
  // na edição. Regra: cena com gente falando (dialogue/host) entra com fade
  // de 0.7s (o clipe anterior estende por baixo), então os frames moles
  // passam ESCONDIDOS sob o fim da cena anterior. SÓ IMAGEM: enter_transition
  // não toca o áudio, a primeira palavra continua intacta. Se a cena de
  // avatar for a PRIMEIRA do filme (HOOK-on-camera), não há cena anterior —
  // fade de 0.5s do preto do track 1, que lê como abertura de cinema.
  const AVATAR_FADE_SECONDS = 0.7
  const fadeFor = (c: HollywoodClipInput): number =>
    c.engine === 'dialogue' || c.engine === 'host' ? AVATAR_FADE_SECONDS : HOLLYWOOD_CROSSFADE_SECONDS

  // Track 1 — solid background (never show a transparent gap).
  // PUSH #95 — needs RECT_PATH to draw at all; see the shape-stack block in
  // buildCreatomateSource. Behind the footage, so enabling it is invisible —
  // it just finally covers the sub-second gaps the comments above rely on.
  // KINEO-BLACK-BASE-2026-08-04 — fill hardened #08080f → #000000, same fix as
  // the standard builder: Creatomate's default canvas is WHITE (no background
  // colour is ever set on the composition), so an uncovered frame gap between
  // clips flashed white. First element, lowest track (1), full canvas, full
  // duration — any b-roll gap now reads as invisible black.
  elements.push({
    type: 'shape', track: 1, time: 0, duration: totalDuration,
    x: '50%', y: '50%', width: '100%', height: '100%',
    path: RECT_PATH, fill_color: '#000000',
  })

  // Track 2 — scenes tiled sequentially, NATIVE AUDIO ON (volume per engine).
  // trim_start intentionally 0: trimming a dialogue clip's head would eat the
  // first spoken word. loop:true fills the slot if an engine returned a clip
  // slightly shorter than planned (robustness, zero dead frames).
  // Native dialogue AND host clips contain speech: looping would replay the
  // opening words. Both use loop:false — if
  // the presenter clip runs a hair short of its slot, the dark track-1
  // background covers the sub-second gap (invisible next to repeated speech).
  cleanClips.forEach((clip, i) => {
    const isLast = i === cleanClips.length - 1
    // Non-last clips run long enough to sit under the next clip's fade-in;
    // the last clip keeps the classic micro-overlap (nothing follows it).
    const nativeSpeech = (c: HollywoodClipInput | undefined) => c?.engine === 'dialogue' || c?.engine === 'host'
    const speechBoundary = nativeSpeech(clip) || (!isLast && nativeSpeech(cleanClips[i + 1]))
    // Never extend speech into the next speaker, nor fade in over its first word.
    const overlap = speechBoundary ? 0 : HOLLYWOOD_CROSSFADE && !isLast ? fadeFor(cleanClips[i + 1]) : CLIP_GAP_OVERLAP
    // A narrated scene has exactly one speech source. Do not mix model-invented
    // voices under the approved narrator, regardless of the advanced family.
    // Non-narrated ambience and dialogue/host speech keep their existing mix.
    const hasNarration = narrationBlocks.some((block) =>
      !!block.url && block.audioDuration > 0 && block.time < sceneStarts[i] + durations[i] &&
      Math.min(block.time + block.audioDuration, block.endCap ?? Infinity) > sceneStarts[i],
    )
    elements.push({
      type: 'video',
      track: 2,
      time: sceneStarts[i],
      duration: round3(Math.min(durations[i], totalDuration - sceneStarts[i]) + overlap),
      source: clip.url,
      // KINEO-CLIP-COVER-2026-08-04 — INVARIANT: fit 'cover' at 100%x100%,
      // centered. Any smaller value (or a sub-100% zoom) exposes the black
      // track-1 base as a margin around the footage. See the note on the
      // Fast clip element in buildCreatomateSource.
      fit: 'cover',
      loop: clip.engine !== 'host' && clip.engine !== 'dialogue',
      x: '50%', y: '50%', width: '100%', height: '100%',
      // KINEO-H3-AUDIT2-2026-08-20 — cena 'host' NUNCA entra no mute do H3:
      // o áudio dela é o NOSSO TTS (apresentador), não voz inventada do
      // modelo. Hoje o host path está atrás de flag (desligado), mas se ligar
      // num render H3, mutar o host = cena de apresentador MUDA. Blindado.
      // #281 — KINEO-H3-DIALOGO-2026-08-23: 'dialogue' sai do mute do H3 junto
      // com 'host'. A fala nativa da cena de diálogo agora É dirigida (o
      // planner escreve a linha exata no prompt) — mutá-la seria o defeito que
      // o fundador reportou: boca mexendo sem voz. O mute continua valendo
      // para cinematic/support, onde a voz inventada do modelo briga com a
      // narração (o caso do "senhor de casaco" de 20/08).
      volume: (muteClipAudio || hasNarration) && clip.engine !== 'host' && clip.engine !== 'dialogue' ? '0%' : (HOLLYWOOD_CLIP_VOLUME[clip.engine] ?? '35%'),
      ...(HOLLYWOOD_CROSSFADE && i > 0 && !nativeSpeech(clip) && !nativeSpeech(cleanClips[i - 1])
        ? { enter_transition: { type: 'fade', duration: fadeFor(clip) } }
        : {}), // The hook and first word are visible from frame one, not faded from black.
    })
    seguraOFimDoClipeCurto(elements, clip, nativeSpeech(clip), isLast ? null : sceneStarts[i + 1]) // KINEO-FRENTE-A-SEM-LOOP-0311 · KINEO-RABO-NAO-PASSA-1811
  })

  // Track 3 — readability overlays (same as the standard builder).
  // PUSH #95 — scrim 0.22 → 0.14, matching the standard builder now that it
  // actually composites. Captions carry their own stroke + pill (#93/#256), so
  // the scrim only needs to take the edge off a bright clip.
  elements.push({
    type: 'shape', track: 3, time: 0, duration: totalDuration,
    x: '50%', y: '50%', width: '100%', height: '100%',
    path: RECT_PATH, fill_color: 'rgba(0,0,0,0.14)',
  })
  // PUSH #95 — REMOVED: the top/bottom letterbox bars (rgba(0,0,0,0.55),
  // 100%×20% at y 10% / y 90%). Same reasoning as the standard builder: they
  // never drew (no `path`), so removing them is a no-op, and enabling them
  // would hard-black 40% of the frame including the caption safe zone. Do not
  // re-add as shapes.

  // KINEO-HOLLYWOOD-22-2026-07-10 — UNIFIED COLOR GRADE. The hollywood branch
  // used to SKIP the niche grade on purpose ("realism wants untinted footage").
  // Founder feedback on the 3 real renders overruled that: "é muito visível
  // que está trocando os motores — a qualidade salta entre cenas". Kling 3 and
  // Veo each have their own color science, so a hard cut between engines reads
  // as a quality jump. DECISION: apply the SAME niche-aware grade scheme as
  // AI Gen (#436 + KINEO-FAST-V4) over ALL clips, uniformly (time 0 → total),
  // with the wash ~+0.05 opacity vs AI Gen — strong enough to mask the
  // per-engine look difference, subtle enough to keep the realism. Works with
  // the router's styleSheet (prompt-side); this is the compose-side half.
  // Niche is detected from the video's own words (narration + dialogue lines),
  // since this builder receives no voiceoverScript param.
  const gradeText = [
    ...narrationBlocks.map((b) => b.text ?? ''),
    ...cleanClips.map((c) => `${c.dialogueLine ?? ''} ${c.caption ?? ''}`),
  ]
    .join(' ')
    .toLowerCase()
  // PUSH #95 — these were the most dangerous shapes in the repo: wash at
  // 0.18–0.22 with NO blend_mode, i.e. a flat ~20% dark veil over the entire
  // film, which is what "+0.05 vs AI Gen" bought when nothing was drawing. Now
  // that shapes actually render, that would ship a visibly murky video. Two
  // changes: (1) wash gets blend_mode 'multiply' and glow gets 'screen', so
  // this builder finally split-tones like the standard one instead of veiling;
  // (2) wash 0.20/0.22/0.19/0.18 → 0.07/0.08/0.06/0.06, the same first-light
  // range as the standard builder. Glow alphas and ALL hues are unchanged.
  // The "mask the per-engine look difference" goal above is NOT abandoned — it
  // is deferred until someone has watched a render and can raise the wash on
  // evidence. Raising it blind is how you ship a brown video.
  const grade = /\b(billionaire|millionaire|wealth|money|invest|luxur|rich|dollar|business)\b/.test(gradeText)
    ? { wash: 'rgba(35,26,8,0.07)',  glow: 'rgba(255,190,80,0.07)' }   // wealth: warm gold
    : /\b(mystery|mysterious|unexplained|vanish|disappear|haunted|secret|creepy)\b/.test(gradeText)
    ? { wash: 'rgba(8,14,40,0.08)',  glow: 'rgba(120,150,255,0.05)' }  // mystery: deep blue
    : /\b(volcano|desert|island|mountain|ocean|country|village|glacier|jungle|crater)\b/.test(gradeText)
    ? { wash: 'rgba(10,32,40,0.06)', glow: 'rgba(255,140,50,0.06)' }   // places: teal/orange doc
    : { wash: 'rgba(12,34,51,0.06)', glow: 'rgba(255,150,60,0.05)' }   // default (#436 palette)
  elements.push({
    type: 'shape', track: 3, time: 0, duration: totalDuration,
    x: '50%', y: '50%', width: '100%', height: '100%',
    path: RECT_PATH, fill_color: grade.wash, blend_mode: 'multiply',
  })
  elements.push({
    type: 'shape', track: 3, time: 0, duration: totalDuration,
    // KINEO-WASH-FIX-2026-08-04 — this glow used to be a 70%x55% shape
    // centered at y 48%. 'screen' at constant alpha lifts BLACKS too (black
    // pixel -> glow color at its alpha), so on dark scenes the partial-canvas
    // shape showed up as a fixed translucent bright rectangle with hard edges.
    // Full-canvas keeps the highlight-lift intent with no visible border.
    x: '50%', y: '50%', width: '100%', height: '100%',
    path: RECT_PATH, fill_color: grade.glow, blend_mode: 'screen',
  })

  // PUSH #93 (FIX 1) — same defect as the standard builder: the caption window
  // stopped 2.5s before the timeline end while the final scene's narration /
  // dialogue audio kept playing, so the closing line ran uncaptioned. Captions
  // now run to the very end of the timeline; there is nothing left to reserve a
  // tail for (KINEO-ONE-WATERMARK-2026-08-07 removed the CTA element).
  const captionWindowEnd = totalDuration

  // Track 4 — narration blocks. Each block's mp3 starts at its scene offset.
  // The audio is capped so it can never run over the NEXT dialogue scene
  // (native speech must stay clean) nor past the timeline end.
  // KINEO-HOLLYWOOD-24-2026-07-10 — blocks are now PER SCENE and additionally
  // capped at their own scene's end (+0.5s tolerance, block.endCap): a short
  // TTS can no longer pool 10s of leftover silence onto a later scene, and a
  // long TTS can no longer talk over the following scene's narration.
  // KINEO-HOLLYWOOD-HOST-2026-07-13 — 'host' scenes carry baked-in speech
  // exactly like dialogue: narration must never run over either of them.
  const dialogueStarts = cleanClips
    .map((c, i) => (c.engine === 'dialogue' || c.engine === 'host' ? sceneStarts[i] : null))
    .filter((v): v is number => v !== null)

  for (const block of narrationBlocks) {
    if (!block.url || !(block.audioDuration > 0)) continue
    const nextDialogue = dialogueStarts.find((t) => t > block.time + 0.05)
    const hardEnd = Math.min(
      nextDialogue ?? totalDuration,
      Number.isFinite(block.endCap) && (block.endCap as number) > block.time ? (block.endCap as number) : totalDuration,
      totalDuration,
    )
    const audioDur = round3(Math.max(0.1, Math.min(block.audioDuration, hardEnd - block.time)))
    if (audioDur <= 0.1) continue
    elements.push({
      type: 'audio', track: 4, time: round3(block.time), duration: audioDur,
      source: block.url, volume: '100%',
    })

    // Track 5 — captions for this narrated block.
    if (Array.isArray(block.words) && block.words.length > 0) {
      // Whisper path: timings are relative to the block mp3 → shift by offset.
      const caps = buildCaptionsFromWhisperWords(block.words, block.audioDuration, 0, /* KINEO-SPRINT-12H-2026-07-29: was a hardcoded 3. Hollywood is the most expensive tier and was the last place still slicing captions three-at-a-time, i.e. the only path still able to burn `IT IT'S CALLED` on screen. Track the same knob every other tier uses. */ CAPTION_WORDS_PER_CHUNK)
      for (const cap of caps) {
        const t = round3(block.time + cap.time)
        if (t >= captionWindowEnd) continue
        const d = round3(Math.max(0.1, Math.min(cap.duration, captionWindowEnd - t)))
        // PUSH #93 (FIX 3) — hollywood is the most expensive tier and was
        // passing NO emphasis at all, so it rendered flat white captions while
        // the free 'fast' tier got the highlighted-keyword look. Same
        // tier-inversion defect; same rule now applies here.
        elements.push(...buildCaptionElements({
          captionLanguage,
          text: cap.text, time: t, duration: d, highlight: cap.highlight,
          emphasize: FAST_EMPHASIS_RE.test(cap.text),
          // KINEO-KARAOKE-2026-08-17 — os words do bloco Hollywood são
          // relativos ao mp3 do bloco; soma-se block.time pra virar timeline.
          karaokeWords: cap.words.map((w) => ({
            word: w.word,
            start: round3(w.start + block.time),
            end: round3(w.end + block.time),
          })),
        }))
      }
    } else if (block.text && block.text.trim()) {
      // Proportional fallback within the block window.
      const segments = segmentosSemNegacaoPartida(segmentosSemQuebra(buildCaptionSegments(block.text, /* KINEO-SPRINT-12H-2026-07-29: was a hardcoded 3. Hollywood is the most expensive tier and was the last place still slicing captions three-at-a-time, i.e. the only path still able to burn `IT IT'S CALLED` on screen. Track the same knob every other tier uses. */ CAPTION_WORDS_PER_CHUNK), CAPTION_WORDS_PER_CHUNK), CAPTION_WORDS_PER_CHUNK) // KINEO-LEGENDA-NEGACAO-0911 · KINEO-LEGENDA-SEM-QUEBRA-1511
      const totalWords = segments.reduce((s, seg) => s + Math.max(1, wordCount(seg.text)), 0) || 1
      let elapsed = block.time
      const window = Math.max(1, Math.min(audioDur, captionWindowEnd - block.time))
      for (const seg of segments) {
        const slot = Math.max(0.1, (Math.max(1, wordCount(seg.text)) / totalWords) * window)
        if (elapsed >= captionWindowEnd) break
        elements.push(...buildCaptionElements({
          captionLanguage,
          text: seg.text,
          time: round3(elapsed),
          duration: round3(Math.min(slot, captionWindowEnd - elapsed)),
          highlight: seg.highlight,
          // PUSH #93 (FIX 3) — emphasis applies on every tier, hollywood included.
          emphasize: FAST_EMPHASIS_RE.test(seg.text),
        }))
        elapsed = round3(elapsed + slot)
      }
    }
  }

  // Track 5 — dialogue/host captions come only from observed, matching speech.
  // A requested dialogueLine or a scene label must never impersonate audio.
  cleanClips.forEach((clip, i) => {
    if (clip.engine !== 'dialogue' && clip.engine !== 'host') return
    const t = sceneStarts[i]
    // KINEO-FALA-ALEM-DO-CLIPE-2026-09-14 (auditoria item 7, Board): o montador
    // confere a fala contra os segundos FINAIS da cena (secondsFor), não só o texto.
    const speech = verifyObservedSpeech(clip.dialogueLine, clip.speechWords, { maxEndSeconds: secondsFor(clip) })
    if (!speech.ok) throw new Error(`Scene ${i + 1} has unverified dialogue (${speech.reason}).`)
    if (t >= captionWindowEnd) throw new Error(`Scene ${i + 1}'s dialogue is outside the caption timeline.`)

    const caps = buildCaptionsFromWhisperWords(clip.speechWords!, secondsFor(clip), 0, CAPTION_WORDS_PER_CHUNK)
    let emitted = 0
    for (const cap of caps) {
      const st = round3(t + cap.time)
      if (st >= captionWindowEnd) continue
      const d = round3(Math.max(0.1, Math.min(cap.duration, captionWindowEnd - st)))
      elements.push(...buildCaptionElements({
        captionLanguage,
        text: cap.text, time: st, duration: d, highlight: cap.highlight,
        emphasize: FAST_EMPHASIS_RE.test(cap.text),
        karaokeWords: cap.words.map((w) => ({ word: w.word, start: round3(w.start + t), end: round3(w.end + t) })),
      }))
      emitted++
    }
    if (!emitted) throw new Error(`Scene ${i + 1} has no usable spoken-word captions.`)
  })

  // Tracks 6, 7 and 10 — DELETED, identical to the standard builder
  // (KINEO-ONE-WATERMARK-2026-08-07). The tail CTA "usekineo.com" and both
  // "Made with Kineo" lockups (tail + first 2s) are gone; the burnt watermark
  // on track 9 below is the single brand element. Hollywood renders are paid
  // Studio work anyway, so the only caller that ever set endCard here was the
  // FORCE_WATERMARK_EMAILS self-promo list (app/api/compose/route.ts:1455) —
  // those accounts now get the watermark alone, like every other free render.

  // Track 8 — background music intentionally OMITTED: the engines' native
  // audio (voice + ambience) IS the realism; music on top breaks it.

  // Track 9 — watermark (same rule as the standard builder).
  // Kept byte-identical to the standard builder: font 40, alpha 0.92, plate.
  // Band ≈55–137px; the top band is otherwise empty now, so the only collision
  // checks that matter are the frame top (55px clear) and the caption top.
  // Full arithmetic is in the standard builder's block above.
  // KINEO-HOLLYWOOD-SCORE-2026-08-17 — cama musical continua, track 8.
  // Volume 7% (abaixo dos 12% do classico: aqui existe fala nativa e
  // ambiencia dos motores por baixo), fades de 1.2s/2s nas pontas.
  if (musicUrl) {
    elements.push({
      type: 'audio', track: 8, time: 0, duration: totalDuration,
      source: musicUrl, volume: '7%', loop: true,
      audio_fade_in: 1.2, audio_fade_out: 2,
    })
  }

  if (watermark) {
    elements.push({
      type: 'text', track: 9, time: 0, duration: totalDuration,
      text: WATERMARK_TEXT, x: '50%', y: '5%', width: '80%',
      font_family: 'Montserrat', font_size: 40, font_weight: '700',
      fill_color: 'rgba(255,255,255,0.92)', stroke_color: 'rgba(0,0,0,0.35)', stroke_width: 1,
      background_color: 'rgba(13,13,20,0.55)',
    })
  }

  return {
    // KINEO-RENDER-PROFILE-2026-08-10 — o literal 1080/1920/30 virou alavanca
    // de custo por env. Defaults idênticos: enquanto KINEO_RENDER_* não
    // existir, este return é equivalente ao anterior.
    // KINEO-MULTIFORMATO-2026-09-02 — idem para o builder hollywood.
    ...renderOutputSpecFor(frame.aspect),
    duration: totalDuration,
    elements,
  }
}
// ── end KINEO-HOLLYWOOD-2026-07-09 ───────────────────────────────────────────

// Só após as correções de cauda, fala e legenda. Os dois montadores têm a base preta na faixa 1.
export function anexarTelaDoFim2812(source: Record<string, unknown>, linhas: string[] | null, lingua: string) {
  const fim = Number(source.duration)
  if (!linhas?.length || !Array.isArray(source.elements) || !(fim > 0)) return source
  const segundos = 2.6
  const duration = round3(fim + segundos)
  const elements = source.elements.filter(e => (e.time ?? 0) < fim).map(e => {
    if ((e.type === 'shape' && e.track === 1) || (e.type === 'text' && e.track === 9)) return { ...e, duration }
    if (e.type === 'audio' && e.track === 8) return { ...e, duration, loop: true }
    // O limite antigo do render escondia pequenas sobreposições no último corte.
    const restante = round3(fim - (e.time ?? 0))
    return e.duration > restante ? { ...e, duration: restante } : e
  })
  const largura = Number(source.width), altura = Number(source.height)
  const base = Math.min(largura, altura)
  const em = (c: string) => /^[ ilI.,:]$/.test(c) ? 0.4 : /^[a-hj-kn-vxyz0-9]$/.test(c) ? 0.74 : /^[A-LN-VXYZ]$/.test(c) ? 0.86 : 1.12
  const cabe = (grupo: string[]) => Math.floor(largura * 0.86 / grupo.reduce((s, c) => s + em(c), 0))
  const letras = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  const grupos = linhas.map(l => Array.from(letras.segment(l), g => g.segment))
  const titulo = Math.max(48, Math.min(Math.round(base * 0.078), cabe(grupos[0])))
  const blocos = grupos.map((grupo, i) => {
    const font_size = i ? Math.max(40, Math.min(Math.floor(titulo * 0.69), cabe(grupo))) : titulo
    const partes: string[] = []
    while (grupo.length > 1 && cabe(grupo) < font_size) {
      let max = grupo.length - 1
      while (max > 1 && cabe(grupo.slice(0, max)) < font_size) max--
      const espaco = grupo.lastIndexOf(' ', max - 1) + 1
      partes.push(grupo.splice(0, espaco || max).join(''))
    }
    const h = titulo * 1.55 + partes.length * font_size * 1.3
    return { text: [...partes, grupo.join('')].join('\n'), font_size, h }
  })
  let topo = (altura - blocos.reduce((s, b) => s + b.h, 0)) / 2
  blocos.forEach(({ text, font_size, h }, i) => {
    const y = (topo + h / 2) * 100 / altura + '%'
    topo += h
    elements.push({
      type: 'text', track: 14 + i, time: fim, duration: segundos, text, font_size, line_height: '120%',
      x: '50%', y, width: '90%', x_alignment: '50%', y_alignment: '50%', y_anchor: '50%',
      font_family: captionFontFor(lingua), font_weight: i ? '500' : '700',
      ...(textDirectionOf(text) ? { text_direction: 'rtl' } : {}),
      fill_color: '#ffffff', enter_transition: { type: 'fade', duration: 0.35 },
    })
  })
  return { ...source, duration, elements }
}

export class CreatomateSubmitError extends Error {
  constructor(message: string, public readonly ambiguous: boolean, public readonly status?: number) {
    super(message)
    this.name = 'CreatomateSubmitError'
  }
}

// ═══ KINEO-CAPA-NASCE-NO-RENDER-2026-09-08 ══════════════════════
//
// MEDIDO (08/09 04:50 UTC): `select count(*), count(thumbnail_url) from videos`
// = 1.685 e ZERO. Nenhum filme da história tem capa, e a coluna é LIDA em
// quatro telas (/library, /my-videos, /studio, /generate) e no og:image do
// /v/. 850 pessoas têm filme entregue; todas veem o retângulo vazio.
//
// POR QUE ISTO NÃO É A TENTATIVA DE 28/08 DE NOVO. Naquele dia um
// `snapshot_time: 1.2` morou 3 horas no CORPO do POST /v1/renders, o
// Creatomate o ignorou em silêncio, e a auditoria o removeu com a lição certa:
// "parâmetro não documentado NÃO EXISTE". A lição continua de pé — o que
// estava errado era o LUGAR, não o parâmetro. Na documentação oficial,
// `snapshot_time` é propriedade DE TOPO DO RenderScript, irmã de
// `output_format`/`width`/`height`/`elements` — isto é, vai DENTRO do `source`,
// um nível abaixo de onde ele foi posto. Com ela, o render passa a exportar um
// JPEG junto do MP4 e a resposta traz `snapshot_url`.
//
// TUDO A JUSANTE JÁ EXISTE e não é tocado aqui: `persistRenderAssets` copia o
// snapshot para o nosso bucket (a URL do Creatomate expira) e
// `persistCompletedVideo` grava `thumbnail_url`. Faltava a origem.
//
// `snapshot_location` fica AUSENTE de propósito: ele SUBSTITUI o primeiro ou o
// último quadro do vídeo pela imagem. A gente quer uma capa ao lado do filme,
// nunca um filme alterado.
//
// A PROVA (nunca "não deu erro", que foi exatamente o engano de 28/08):
// `count(thumbnail_url)` sobre os vídeos criados DEPOIS do deploy tem de sair
// de zero. Se sair zero com denominador > 0, o parâmetro não pegou e este
// bloco volta atrás.

/** Segundo do filme que vira capa. Depois da abertura em fade, e sempre
 *  dentro de qualquer filme que a casa entrega. */
export const SNAPSHOT_TIME_SECONDS = 2

/**
 * O instante da capa para uma duração. Função pura: `scripts/test-capa-snapshot.mjs`
 * exercita o contrato real em vez de procurar string em arquivo.
 * Duração desconhecida ou generosa ⇒ 2s. Filme curto demais para 2s (o clamp
 * de 15s do free, ou um avatar de 4s) ⇒ metade dele, para o pedido nunca
 * apontar para depois do fim — snapshot fora da linha do tempo não nasce.
 */
export function snapshotTimeFor(durationSeconds: unknown): number {
  const d = typeof durationSeconds === 'number' && Number.isFinite(durationSeconds) ? durationSeconds : null
  if (d === null || d <= 0) return SNAPSHOT_TIME_SECONDS
  if (d > SNAPSHOT_TIME_SECONDS * 2) return SNAPSHOT_TIME_SECONDS
  return Number((d / 2).toFixed(2))
}

/**
 * O `source` que vai para o Creatomate, com a capa pedida. CÓPIA RASA: o
 * objeto do caller não é mutado. `snapshot_time` já escolhido pelo caller é
 * respeitado — esta função preenche uma ausência, nunca sobrescreve intenção.
 */
export function withSnapshotRequest(source: Record<string, unknown>): Record<string, unknown> {
  if ('snapshot_time' in source && source.snapshot_time !== null && source.snapshot_time !== undefined) {
    return source
  }
  return { ...source, snapshot_time: snapshotTimeFor(source.duration) }
}

export async function submitCreatomateRender(source: Record<string, unknown>, webhook?: string, owner?: { email?: string | null; userId?: string; verifiedHouse?: boolean; seconds?: number | null }): Promise<string> {
  if ((owner?.email || owner?.verifiedHouse) && await import('@/lib/creatomateUsage0101').then(m => m.pauseTest(owner)).catch(() => false)) {
    throw new CreatomateSubmitError('Internal test renders paused to protect capacity.', false, 429)
  }
  const key = process.env.CREATOMATE_API_KEY
  if (!key) throw new Error('CREATOMATE_API_KEY is not configured.')

  // KINEO-CREDIT-STUCK-2026-08-08 — o Creatomate entra em TODO render (Fast ou
  // IA), então ele é o gargalo do pico. Um 429 aqui virava
  // `ambiguous = false` → app/api/compose/route.ts solta o claim e devolve
  // "Render service rejected the job", ou seja: o vídeo da pessoa morre porque
  // o provedor estava ocupado por um segundo. 429 = pedido NÃO aceito, logo
  // repetir o POST não pode criar um segundo render cobrado — a garantia de
  // "submit once" continua valendo. 5xx/408/timeout seguem ambíguos e NÃO são
  // repetidos aqui (o caller trata via claim durável).
  let res: Response
  let rateLimitAttempt = 0
  for (;;) {
    try {
      res = await fetch(`${CREATOMATE_BASE}/renders`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        // AUDITORIA 28/08 — aqui morou por 3 horas um `snapshot_time: 1.2`
        // que EU inventei tentando fazer nascer as thumbnails (0 de 1.129
        // vídeos têm capa). A documentação oficial do POST /v1/renders NÃO
        // tem esse parâmetro; o Creatomate o ignorou em silêncio (dois
        // renders completaram normalmente com ele) e nenhuma capa nasceria.
        // Removido pela minha própria auditoria antes do push. A lição é a
        // regra dos fornecedores: parâmetro não documentado NÃO EXISTE —
        // "funcionou sem erro" não é prova de que funcionou.
        // O plano REAL da capa (pendente): still FLUX dos cinematográficos
        // (já pago, hoje jogado fora) no settle; fast decide depois.
        // KINEO-CAPA-NASCE-NO-RENDER-2026-09-08 — `snapshot_time` vai DENTRO do
        // `source` (propriedade de topo do RenderScript), não no corpo do POST.
        // Ver o bloco sobre a tentativa de 28/08 acima de `snapshotTimeFor`.
        body: JSON.stringify({ source: withSnapshotRequest(source), ...(webhook ? { webhook_url: webhook } : {}) }),
      })
    } catch (error) {
      throw new CreatomateSubmitError(
        `Creatomate submit connection failed: ${error instanceof Error ? error.message : String(error)}`,
        true,
      )
    }
    if (res.status !== 429 || rateLimitAttempt >= CREATOMATE_SUBMIT_RATE_LIMIT.retries) break
    rateLimitAttempt += 1
    const waitMs = rateLimitWaitMs(CREATOMATE_SUBMIT_RATE_LIMIT, rateLimitAttempt, res.headers.get('retry-after'))
    // Drenar o corpo antes de descartar a resposta: no undici (Node 18+) um
    // body não consumido segura o socket do pool.
    await res.text().catch(() => '')
    console.warn(
      `[creatomate] 429 no submit — tentativa ${rateLimitAttempt}/${CREATOMATE_SUBMIT_RATE_LIMIT.retries} em ${waitMs}ms ` +
      '(rate limit e transiente; o render NAO foi criado)',
    )
    await sleep(waitMs)
  }

  let text: string
  try {
    text = await res.text()
  } catch (error) {
    // Once a 2xx/408/5xx response has started, a broken body stream does not
    // prove whether the provider accepted the job. Mark it ambiguous so the
    // caller keeps its distributed claim instead of blindly re-submitting.
    const ambiguous = res.ok || res.status === 408 || res.status >= 500
    throw new CreatomateSubmitError(
      `Creatomate response body failed: ${error instanceof Error ? error.message : String(error)}`,
      ambiguous,
      res.status,
    )
  }
  if (!res.ok) {
    throw new CreatomateSubmitError(
      `Creatomate rejected the render (${res.status}): ${text.slice(0, 300)}`,
      res.status === 408 || res.status >= 500,
      res.status,
    )
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new CreatomateSubmitError('Creatomate returned a non-JSON response.', true, res.status)
  }

  const first = Array.isArray(parsed) ? parsed[0] : parsed
  const obj = first as { id?: string } | null
  if (!obj || typeof obj.id !== 'string' || !obj.id) {
    throw new CreatomateSubmitError('Creatomate returned no render id.', true, res.status)
  }
  void import('@/lib/creatomateUsage0101').then(m => m.scheduleUsage(obj.id!, source, obj, owner?.seconds)).catch(() => console.warn('[creatomate] usage unavailable'))
  return obj.id
}

export async function pollCreatomateRender(renderId: string): Promise<CreatomateRenderState> {
  const key = process.env.CREATOMATE_API_KEY
  if (!key) throw new Error('CREATOMATE_API_KEY is not configured.')

  const res = await fetch(`${CREATOMATE_BASE}/renders/${encodeURIComponent(renderId)}`, {
    headers: { Authorization: `Bearer ${key}` },
    cache: 'no-store',
  })

  if (!res.ok) {
    throw Object.assign(new Error(`Creatomate lookup failed (${res.status})`), { status: res.status })
  }

  const data = (await res.json()) as {
    status?: string
    url?: string
    snapshot_url?: string
    error_message?: string
    progress?: number
    duration?: number
  }

  const raw = (data.status ?? '').toLowerCase()
  let status: CreatomateRenderState['status']
  switch (raw) {
    case 'succeeded':
      status = 'succeeded'
      break
    case 'failed':
      status = 'failed'
      break
    case 'cancelled':
      status = 'cancelled'
      break
    case 'planned':
      status = 'planned'
      break
    case 'waiting':
      status = 'waiting'
      break
    case 'transcribing':
      status = 'transcribing'
      break
    case 'rendering':
      status = 'rendering'
      break
    default:
      status = 'unknown'
  }

  let progress: number
  if (typeof data.progress === 'number' && data.progress >= 0 && data.progress <= 100) {
    progress = Math.round(data.progress)
  } else {
    switch (status) {
      case 'planned':
        progress = 5
        break
      case 'waiting':
        progress = 10
        break
      case 'transcribing':
        progress = 25
        break
      case 'rendering':
        progress = 60
        break
      case 'succeeded':
        progress = 100
        break
      case 'failed':
      case 'cancelled':
        progress = 0
        break
      default:
        progress = 15
    }
  }

  return {
    status,
    progress,
    url: typeof data.url === 'string' ? data.url : null,
    snapshotUrl: typeof data.snapshot_url === 'string' ? data.snapshot_url : null,
    error: typeof data.error_message === 'string' ? data.error_message : null,
    // A duração real do MP4, direto de quem montou o arquivo.
    exactDurationSeconds: typeof data.duration === 'number' && Number.isFinite(data.duration) && data.duration > 0 ? data.duration : null,
    durationSeconds:
      typeof data.duration === 'number' && data.duration > 0
        ? Math.round(data.duration * 10) / 10
        : null,
  }
}
