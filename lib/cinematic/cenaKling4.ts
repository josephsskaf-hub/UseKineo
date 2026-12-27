// KINEO-CENA-PEDIDO-3010 — pedido do revisor de vídeos (29/10, rodada 23:17): no Kling 4 multi-cena a cena saía SEM a ação da fala
// (Arca de Noé sem arca, dilúvio nem arco-íris; Serafina andando de costas em 5 de 8 quadros, a luta e o resgate só na legenda).
// Medido com o texto real: cada cena do Kling 4 tem 512 caracteres, e o prompt clássico chega com ~240 de moldura que não é cena —
// "Opening shot: show the described subject…", o "photorealistic, ultra-detailed." repetido, o enquadramento 9:16 com faixa de
// legenda e "characters act naturally…". promptCurtoDoFilmeKling4 corta no orçamento e a cena 1 ficava só com moldura + ficha.
// Aqui, ANTES do corte: (1) a moldura sai (o meio, a época, a ficha do elenco, a proteção de texto e o "Mouth closed" ficam — quem
// cuida deles continua sendo promptCurtoDoFilmeKling4); (2) cada cena ganha um eixo de câmera determinístico (o mesmo rodízio do
// Kling 2.5, vizinhos sempre diferentes), curto, logo depois do meio — só se couber nos 512; senão a cena sai sem o eixo, nunca cortada.
import { promptCurtoDoFilmeKling4, type OpcoesPromptCurtoKling4 } from '@/lib/cinematic/filmQuality'
import { TETO_DO_PLANO_2612 } from '@/lib/cinematic/planoDoGemini2612' // KINEO-PLANO-DO-GEMINI-2612
import { kling25ShotAxis } from '@/lib/cinematic/klingShots'
import type { StyleAnchor } from '@/lib/cinematic/sceneStyle'
import { fraseUnicaDeSuperficie } from '@/lib/cinematic/superficieSemTexto'
import { ENQUADRAMENTO_CABE_2612, enquadramentoCabe2612 } from '@/lib/cinematic/enquadramento2612' // KINEO-ENQUADRAMENTO-CABE-2612

export const CENA_KLING4_VERSAO = 'cena_kling4_3010_v1' as const
/** Teto do KlingV4Shot.prompt (code points), o mesmo que buildKling4TrialInput respeita. */
export const KLING4_PROMPT_MAX = 512
/** O que esta camada pode ocupar: o teto menos a instrução de imagem-chave que buildKling4TrialInput/o filme pago prefixam
 *  ("Scene 8: use middle keyframe 7. " ≈ 34) com folga — o eixo e a superfície só entram se couberem AQUI. */
export const KLING4_ORCAMENTO_DA_CAMADA = KLING4_PROMPT_MAX - 48

const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const MOLDURAS: ReadonlyArray<RegExp> = [
  /Opening shot: show the described subject and action immediately in the first frame, clearly readable; no unrelated establishing landscape or slow fade-in\.\s*/i,
  /,?\s*\b(?:9:16|16:9|1:1|4:5)\s+\w+\s+(?:framing|composition)\b[^.]*?\bno logo\b/i,
  /,?\s*characters act naturally within the scene without addressing the viewer/i,
  /,\s*\b(?:9:16|16:9|1:1|4:5)\s+\w+\s+(?:framing|composition)\b(?!,)/i,
  // KINEO-K4-SEM-MOLDURA-3010 — revisão de 30/10 (Kling 4, 1º filme): a moldura do documentário enchia os 512 e o eixo da cena e a tela
  // descrita em positivo não cabiam — 2 cenas com o MESMO prompt (REPETICAO) e tela de site com letras falsas (TEXTO_INVENTADO, grego).
  /,?\s*faceless cinematic b-roll, focus on the described subject and its environment, no foreground human faces/i,
  /,?\s*subject clearly framed with the lower third clear for captions/i,
  /,?\s*energetic, natural, documentary, consistent color grade across all scenes/i,
  /,\s*no watermark, no logo(?=,)/i,
]

/** O prompt clássico sem a moldura que não é cena; meio ("Film visual medium: …"), elenco, época e proteções ficam. */
export function semMolduraParaKling4(prompt: string, style: StyleAnchor): string {
  const lock = /^Film visual medium: .+?\. /.exec(prompt)?.[0] ?? ''
  let corpo = prompt.slice(lock.length)
  for (const re of MOLDURAS) corpo = corpo.replace(re, '')
  corpo = corpo.replace(new RegExp(`^\\s*${escapa(style.lookPhrase)}[.,]?\\s*`, 'i'), '')
  corpo = corpo.replace(/\.\s*,\s*/g, '. ').replace(/\s{2,}/g, ' ').replace(/\s+([,.])/g, '$1').replace(/^[\s,.;]+/, '').trim()
  return lock + corpo
}

/** O eixo de câmera da cena, curto (até 2 trechos, ≤ 70 caracteres): "Low-angle shot looking up at the subject, slow upward tilt". */
export function eixoCurtoKling4(index: number): string {
  const partes = kling25ShotAxis(index).split(', ')
  let eixo = partes[0]
  if (partes[1] && (eixo + ', ' + partes[1]).length <= 70) eixo += ', ' + partes[1]
  return eixo
}

// ═══ KINEO-REPETICAO-FREE15-1011 [aval permanente do fundador 01/11 (laço do revisor)] ═══════════════════════════════════
// Revisor 09/11: 4 de 4 primeiros filmes grátis de 15 s "mostram a mesma coisa" (mão no mapa em 3 quadros, rapaz escrevendo
// em 4 de 8). Provado no claim (cinematic_submission_claim.response): o vetor classicScenePrompts — que desenha as 3
// imagens-chave FLUX do Kling 4 grátis (MESMA seed nas 3) e é o prompt dos 3 clipes da reserva Seedance 1.5 — só tinha
// plano quando o descritor escrevia um ("A close-up of an ancient map"); nas outras cenas a única câmera era o "smooth camera
// motion" da moldura, igual em todas. O rodízio de klingShots só entra no Kling 2.5, e o eixo curto acima só no texto do
// clipe, depois da imagem-chave, e cai quando não cabe nos 512.
// v2 (revisão adversária 10/11): o plano é decidido para o FILME, não por índice cego —
//  (a) cena cujo texto JÁ diz plano/câmera (PLANO_DA_CENA_RE: só construção de câmera; objeto não conta) fica
//      INTOCADA; (b) a última cena nunca recebe close nem "subject small": mostra o momento final com o sujeito reconhecível; nenhuma
//      cena recebe "subject small" (personagem nomeado viraria figura pequena); (c) nenhuma cena recebe plano da mesma família
//      de um que o filme já tem. 3 cenas já com plano = nada muda. Prefixo depois da trava de estilo ("Film visual medium: …. "
//      continua a 1ª coisa do prompt); nada é cortado nem normalizado. Guardião: scripts/test-repeticao-free15-1011.mjs.
const TRAVA_DO_ESTILO_1011 = /^Film visual medium: .+?\. /
/** Os planos do filme grátis: [família, frase]. A frase curta do clipe do Kling 4 = os 2 primeiros trechos (como eixoCurtoKling4). */
export const PLANOS_DO_FILME_GRATIS: ReadonlyArray<readonly [string, string]> = [
  ['medio', 'Medium shot, subject centered and clearly readable, slow push-in'],
  ['close', 'Close-up on a telling detail of the action, shallow depth of field, gentle rack focus'],
  ['final', 'Clear well-lit shot of the final moment with the subject fully recognizable, slow pull-back'],
  ['lateral', 'Tracking shot gliding alongside the subject, steady lateral travelling'],
  ['baixo', 'Low-angle shot looking up at the subject, slow upward tilt'],
  ['alto', 'High-angle shot looking down over the scene, slow descending crane move'],
]
const FRASE: Record<string, string> = Object.fromEntries(PLANOS_DO_FILME_GRATIS)
/** KINEO-CAMERA-DO-MOLDE-2712 — o molde do último plano, como ele entra e sem a câmera parada: a limpeza do fim (lib/acaoAteOFim3011.ts) tira só ela. Quem reconhece o molde no plano pronto aceita as duas formas. */
export const MOLDE_DO_FIM_2712 = FRASE.final
export const MOLDE_DO_FIM_SEM_CAMERA_2712 = MOLDE_DO_FIM_2712.replace(/, slow pull-back$/, '')
const CLOSE_CURTO_2612 = FRASE.close.split(', ').slice(0, 2).join(', ').length
/** Preferência por posição: abertura médio; meio detalhe; fecho o momento final com o sujeito reconhecível (nunca close, nunca encolhe objeto pequeno). */
const PREFERENCIA: Record<'abertura' | 'meio' | 'fecho', ReadonlyArray<string>> = {
  abertura: ['medio', 'lateral', 'baixo', 'final', 'alto'],
  meio: ['close', 'medio', 'lateral', 'baixo', 'alto', 'final'],
  fecho: ['final', 'medio', 'lateral', 'baixo'],
}
// v3: só conta construção de CÂMERA — "a cast-iron pan", "in orbit", "a Zoom call", "a delivery drone", "a crane bird", "an old camera"
// são objetos, não plano (a cena ficaria sem plano). "seen from above", "overhead", "bird's-eye", "over the shoulder" contam.
const PLANO_DA_CENA_RE = /\b(?:extreme\s+close-up|close-up|closeup|close\s+up|macro\s+shot|detail\s+shot|medium(?:[- ]close)?\s+shot|medium\s+close-up|full\s+shot|long\s+shot|wide\s+(?:shot|angle|view|establishing)|wide-angle|establishing\s+shot|aerial\s+(?:shot|view|footage)|drone\s+(?:shot|view|footage)|camera\s+[a-z]+\s+overhead|(?<!\b(?:fl(?:y|ies|ying|ew)|pass(?:es|ing|ed)?|soar(?:s|ing|ed)?|circl(?:e|es|ing|ed)|hover(?:s|ing|ed)?|roar(?:s|ing|ed)?|drift(?:s|ing|ed)?|glid(?:e|es|ing|ed)|hang(?:s|ing)?|hung|swing(?:s|ing)?|sway(?:s|ing)?|flicker(?:s|ing|ed)?|buzz(?:es|ing|ed)?|glow(?:s|ing|ed)?|light|lights|lamp|lamps|bulb|bulbs|sky|stars|clouds|birds|plane|planes)\s+)overhead(?!\s+(?:lights?|lamps?|bulbs?|wires?|cables?|compartments?|bins?|lockers?|fans?|pipes?|beams?|fluorescents?)\b)|bird'?s[- ]eye|top-down|seen\s+from\s+above|from\s+above|over[- ]the[- ]shoulder|tracking\s+shot|dolly\s+(?:shot|in|out|zoom)|push-in|push\s+in|pull-back|pull\s+back|pan(?:ning)?\s+shot|crane\s+shot|orbiting\s+shot|slow\s+zoom|zooms?\s+(?:in|out)|camera\s+(?:pans|tilts|orbits|zooms|tracks|follows|moves|pushes|pulls|glides|circles|rises|descends|cranes|dollies)|low[- ]angle|high[- ]angle|point[- ]of[- ]view|pov\s+shot|two-shot|handheld\s+(?:shot|camera))\b/i
const corpoDoPrompt = (texto: string) => { const trava = TRAVA_DO_ESTILO_1011.exec(texto)?.[0] ?? ''; return { trava, corpo: texto.slice(trava.length) } }
/** A família do plano que o texto da cena JÁ pede (null = a cena não diz plano nem câmera). */
export function planoQueACenaJaTem(prompt: string, style?: StyleAnchor | null): string | null {
  let t = corpoDoPrompt(String(prompt ?? '')).corpo
  if (style?.suffix) t = t.split(style.suffix).join(' ') // o estilo do cliente ("aerial shots") vale para todas as cenas: não é plano de uma cena
  const m = PLANO_DA_CENA_RE.exec(t)?.[0].toLowerCase()
  if (!m) return null
  if (/close|macro|detail/.test(m)) return 'close'
  if (/wide|establishing|aerial|drone|long/.test(m)) return 'aberto'
  if (/medium/.test(m)) return 'medio'
  if (/full/.test(m)) return 'inteiro'
  if (/low/.test(m)) return 'baixo'
  if (/overhead|bird|top-down|above|high/.test(m)) return 'alto'
  if (/tracking|dolly/.test(m)) return 'lateral'
  return 'camera'
}
/** Reconhece o plano como nasceu e também o do fim já sem o recuo da câmera (lib/acaoAteOFim3011). A frase devolvida é a que está no texto. */
const planoGratisDe = (corpo: string): readonly [string, string] | null => {
  for (const [nome, f] of PLANOS_DO_FILME_GRATIS) for (const v of [f, f.replace(/, slow pull-back$/, '')]) if (corpo.startsWith(`${v}. `)) return [nome, v]
  return null
}

/** Os planos do filme grátis inteiro: cena com plano próprio fica intocada; as outras ganham um plano de família que o filme ainda não tem. */
export function eixosDoFilmeGratis(prompts: ReadonlyArray<string>, style?: StyleAnchor | null): string[] {
  const textos = prompts.map((p) => String(p ?? ''))
  const n = textos.length
  const proprio = textos.map((p) => planoGratisDe(corpoDoPrompt(p).corpo)?.[0] ?? planoQueACenaJaTem(p, style))
  const usadas = new Set(proprio.filter((f): f is string => !!f))
  return textos.map((p, i) => {
    if (proprio[i]) return p
    const lista = n > 1 && i === n - 1 ? PREFERENCIA.fecho : i === 0 ? PREFERENCIA.abertura : PREFERENCIA.meio
    const cabem = lista.filter((f) => enquadramentoCabe2612(FRASE[f], p)) // KINEO-ENQUADRAMENTO-CABE-2612 — "close-up on a telling detail" não cai em cima de quem se vira ou da luz que apaga
    if (!cabem.length) return p // o roteiro já disse de onde se olha
    const familia = cabem.find((f) => !usadas.has(f)) ?? cabem[0]
    usadas.add(familia)
    const { trava, corpo } = corpoDoPrompt(p)
    return `${trava}${FRASE[familia]}. ${corpo}`
  })
}

/** O inverso exato: devolve o prompt de antes (o texto do clipe do Kling 4 e a cópia do juiz de coerência nascem dele). */
export function semEixoDoFilmeGratis(prompt: string): string {
  const texto = String(prompt ?? '')
  const { trava, corpo } = corpoDoPrompt(texto)
  const plano = planoGratisDe(corpo)
  return plano ? trava + corpo.slice(plano[1].length + 2) : texto
}
/** A frase curta (≤ 2 trechos) do plano do filme grátis que o prompt carrega, ou null. */
export function eixoCurtoDoFilmeGratis(prompt: string): string | null {
  const plano = planoGratisDe(corpoDoPrompt(String(prompt ?? '')).corpo)
  return plano ? plano[1].split(', ').slice(0, 2).join(', ') : null
}

/** O prompt final da cena do Kling 4: sem moldura, cortado pelo adaptador de sempre e com o eixo de câmera se couber. */
export function promptDaCenaKling4(prompt: string, style: StyleAnchor, index: number, gratis = false, opcoes?: OpcoesPromptCurtoKling4): string {
  if (opcoes?.gemini) { // KINEO-PLANO-DO-GEMINI-2612 — o plano maior não ganha câmera nova: só a que o plano de hoje já levava, e nunca por cima da que a cena pede
    const { gemini: _gemini, ...doKling } = opcoes
    const hoje = promptDaCenaKling4(prompt, style, index, gratis, doKling)
    const eixo = gratis ? eixoCurtoDoFilmeGratis(prompt) : eixoCurtoKling4(index)
    const comCamera = !!eixo && hoje.includes(`${eixo}. `) && !planoQueACenaJaTem(gratis ? semEixoDoFilmeGratis(prompt) : prompt, style)
    const plano = promptDaCenaKling4Com((p, s) => promptCurtoDoFilmeKling4(p, s, opcoes), prompt, style, index, gratis, TETO_DO_PLANO_2612 - 100, comCamera)
    // o lugar deduzido do filme (não o que o cliente pediu) só entra na cena em que já entrava: "a gray beach" não vai para dentro do farol
    return !hoje.includes('Place: ') && !/Setting as the customer asked:/.test(prompt) ? plano.replace(/^((?:[^.]+\. ){1,3}?)Place: [^.]+\. /u, '$1') : plano
  }
  return promptDaCenaKling4Com(opcoes ? (p, s) => promptCurtoDoFilmeKling4(p, s, opcoes) : promptCurtoDoFilmeKling4, prompt, style, index, gratis)
}

/** O mesmo, com o adaptador de corte injetado (os guardiões de texto rodam o adaptador antigo/mutante por aqui). */
export function promptDaCenaKling4Com(compactar: (p: string, s: StyleAnchor) => string, prompt: string, style: StyleAnchor, index: number, gratis = false, camada = KLING4_ORCAMENTO_DA_CAMADA, comCamera = true): string { // KINEO-PLANO-DO-GEMINI-2612: + a camada
  // KINEO-REPETICAO-FREE15-1011 — filme grátis: o clipe pede SÓ o plano que a imagem-chave pediu (cena com plano próprio: nenhum
  // eixo; o rodízio antigo nunca entra). Pago (gratis=false): byte a byte o de antes.
  const eixoGratis = gratis ? eixoCurtoDoFilmeGratis(prompt) : null // KINEO-REPETICAO-FREE15-1011
  if (gratis) prompt = semEixoDoFilmeGratis(prompt) // KINEO-REPETICAO-FREE15-1011
  const curto = compactar(semMolduraParaKling4(prompt, style), style)
  const medio = /^[^.]+\. /.exec(curto)?.[0] ?? ''
  const eixo = gratis ? eixoGratis : eixoCurtoKling4(index) // KINEO-REPETICAO-FREE15-1011
  // KINEO-ENQUADRAMENTO-CABE-2612 — no filme pago o rodízio não lia a cena: sai quando ela já diz o plano ou quando não cabe na ação. No grátis quem escolhe é eixosDoFilmeGratis
  const cabe = gratis || ENQUADRAMENTO_CABE_2612 !== 'public' || (!!eixo && !planoQueACenaJaTem(prompt, style) && enquadramentoCabe2612(eixo, prompt))
  const comEixo = eixo && comCamera && cabe ? `${medio}${eixo}. ${curto.slice(medio.length)}` : curto // KINEO-REPETICAO-FREE15-1011
  // KINEO-ENQUADRAMENTO-CABE-2612 — o que entra no lugar do "close-up" cabe exatamente onde ele cabia (a diferença é de poucas letras, dentro da folga da camada): a troca não muda quais cenas levam enquadramento nem o espaço das proteções
  const folga = gratis && eixo && ENQUADRAMENTO_CABE_2612 === 'public' && /^(?:Tracking|Low-angle|High-angle)/.test(eixo) ? CLOSE_CURTO_2612 - eixo.length : 0
  const base = Array.from(comEixo).length + folga <= camada ? comEixo : curto
  // KINEO-CENA-PEDIDO-3010 — defeito 3: a superfície que costuma ganhar letra (lousa, tela, página, placa) vai descrita em positivo,
  // antes da cauda "Mouth closed", só se couber nos 512 (lib/cinematic/superficieSemTexto).
  const superficie = fraseUnicaDeSuperficie(prompt)
  const cauda = ' Mouth closed, no speaking.'
  if (!superficie || !base.endsWith(cauda) || base.includes(superficie)) return base
  const comSuperficie = `${base.slice(0, -cauda.length).replace(/[\s,.]+$/, '')}. ${superficie}${cauda}`
  return Array.from(comSuperficie).length <= camada ? comSuperficie : base
}
