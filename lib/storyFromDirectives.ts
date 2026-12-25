// KINEO-PRIMEIRO-FILME-2026-10-13 — CONSERTO 3 do diagnóstico do 1º filme (docs/DIAGNOSTICO-PRIMEIRO-FILME-2026-10-13.md).
//
// O DEFEITO: 6 pessoas recentes viram "The writer could not turn this idea into a script (the AI declined the topic)" —
// sempre com prompts-mestre colados de outras IAs: planos de cena com tempos ("SCENE 1 — 00:00–00:03"), "Exact duration:
// 60 seconds", "Camera: slow dolly", "Use my uploaded photo", "Aspect ratio 9:16". O roteirista lê aquilo como pedido de
// operar uma câmera/um vídeo que ele não pode fazer e recusa. A HISTÓRIA dentro do texto quase sempre é inofensiva.
//
// O CONSERTO: antes de mostrar a recusa, a rota /api/generate-script tenta UMA vez de novo só com a parte de história
// (este módulo tira as linhas de diretiva e os marcadores de cena/tempo). Sem crédito extra (a rota não cobra), e nunca
// quando a moderação aponta conteúdo proibido de verdade (a rota confere antes de tentar).
//
// MÓDULO PURO, SEM IMPORT (executado por scripts/test-primeiro-filme-1310.mjs).

/** Rótulos de linha que são DIRETIVA de produção, não história (en/pt/es/id + alguns ar/ur). */
const ROTULOS_DE_DIRETIVA = [
  'style', 'visual style', 'art style', 'camera', 'camera angle', 'camera movement', 'shot', 'shots', 'shot type', 'angle', 'lens',
  'duration', 'exact duration', 'length', 'total length', 'runtime', 'format', 'aspect ratio', 'aspect', 'ratio', 'resolution',
  'quality', 'fps', 'frame rate', 'voice', 'voice style', 'voice type', 'tone of voice', 'music', 'background music', 'soundtrack',
  'sound', 'sfx', 'sound effects', 'audio', 'lighting', 'light', 'color', 'colour', 'color grade', 'color grading', 'colour grading',
  'transitions', 'transition', 'editing', 'edit', 'pacing', 'captions', 'subtitles', 'text overlay', 'on-screen text', 'platform',
  'negative prompt', 'mood', 'vibe', 'output', 'render', 'model', 'engine', 'language', 'cta', 'call to action', 'hashtags',
  // pt / es
  'estilo', 'câmera', 'camara', 'cámara', 'plano', 'planos', 'ângulo', 'angulo', 'ángulo', 'lente', 'duração', 'duracao', 'duración',
  'duracion', 'formato', 'proporção', 'proporcao', 'proporción', 'resolução', 'resolucao', 'resolución', 'voz', 'tipo de voz',
  'música', 'musica', 'trilha', 'trilha sonora', 'som', 'sonido', 'efeitos sonoros', 'iluminação', 'iluminacao', 'iluminación',
  'luz', 'cor', 'cores', 'edição', 'edicao', 'edición', 'transições', 'transicoes', 'transiciones', 'legendas', 'legenda',
  'subtítulos', 'subtitulos', 'plataforma',
  // id
  'gaya', 'kamera', 'sudut kamera', 'durasi', 'suara', 'musik', 'pencahayaan', 'resolusi', 'transisi',
  // ar / ur (rótulos mais comuns)
  'الأسلوب', 'النمط', 'الكاميرا', 'المدة', 'الصيغة', 'التنسيق', 'الصوت', 'الموسيقى', 'الإضاءة',
  'انداز', 'کیمرہ', 'دورانیہ', 'فارمیٹ', 'آواز', 'موسیقی', 'روشنی',
]

/** Rótulos cujo CONTEÚDO é a história (narração): o rótulo sai, o texto fica. */
const ROTULOS_DE_FALA = ['narration', 'narrator', 'voiceover', 'voice over', 'voice-over', 'vo', 'script', 'story', 'dialogue',
  'narração', 'narracao', 'narración', 'narracion', 'roteiro', 'história', 'historia', 'guion', 'guión', 'cerita', 'narasi']

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const PREFIXO = String.raw`^\s*(?:[-*•>#]+\s*)?(?:\*\*|__)?\s*`
const ROTULO_DIRETIVA_RE = new RegExp(`${PREFIXO}(?:${ROTULOS_DE_DIRETIVA.map(escapar).join('|')})\\s*(?:\\*\\*|__)?\\s*[:：\\-–—=]`, 'iu')
/** Rótulos cujo valor é só medida: o que sobrar além dela é assunto ("Format: vertical, a girl who paints the sea"). */
const ROTULO_DE_MEDIDA_RE = new RegExp(`${PREFIXO}(?:format|aspect ratio|aspect|ratio|resolution|duration|exact duration|length|total length|runtime|quality|fps|frame rate|platform|formato|proporção|proporcao|proporción|resolução|resolucao|resolución|duração|duracao|duración|duracion|plataforma|durasi|resolusi)\\s*(?:\\*\\*|__)?\\s*[:：\\-–—=]\\s*`, 'iu')
const ROTULO_DE_CENA_RE = new RegExp(`${PREFIXO}(?:shots?|planos?)\\s*(?:\\*\\*|__)?\\s*[:：=]\\s*`, 'iu') // KINEO-HISTORIA-INTEIRA-2512
const ROTULO_FALA_RE = new RegExp(`${PREFIXO}(?:${ROTULOS_DE_FALA.map(escapar).join('|')})\\s*(?:\\*\\*|__)?\\s*[:：\\-–—=]\\s*`, 'iu')

/** Marcador de cena/tempo no começo da linha: "SCENE 1 — 00:00–00:03:", "Shot 2:", "[0:03-0:06]", "0-3s:", "Cena 1 -". */
const MARCADOR_DE_CENA_RE = new RegExp(
  PREFIXO + String.raw`(?:(?:scene|shot|cena|escena|plano|adegan|clip|frame|beat|part|parte)\s*#?\s*\d+[a-z]?\s*(?:\((?:[^)]*)\))?\s*` +
    String.raw`(?:[-–—:|.]\s*)?)?(?:\[?\(?\s*\d{1,2}(?::\d{2})?(?:\.\d+)?\s*s?\s*(?:[-–—~]|to|a|até|hasta)\s*\d{1,2}(?::\d{2})?(?:\.\d+)?\s*(?:s|sec|secs|seconds|segundos)?\s*\]?\)?\s*)?(?:\*\*|__)?\s*[-–—:|.]?\s*`,
  'iu',
)
const SO_MARCADOR_RE = /^\s*(?:[-*•>#]+\s*)?(?:\*\*|__)?\s*(?:scene|shot|cena|escena|plano|adegan|clip|frame|beat|part|parte)\s*#?\s*\d+/iu
const TEMPO_NO_COMECO_RE = /^\s*\[?\(?\s*\d{1,2}(?::\d{2})?(?:\.\d+)?\s*s?\s*(?:[-–—~]|to)\s*\d{1,2}(?::\d{2})?/iu

/** Frases que são PEDIDO de produção, em qualquer lugar da linha → a linha inteira sai. */
const PEDIDO_DE_PRODUCAO_RE = new RegExp(
  [
    String.raw`\b(?:make|create|generate|produce|render)\s+(?:me\s+)?(?:a|an|the|this)?\s*(?:\d+\s*-?\s*(?:s|sec|second)s?\s+)?(?:short\s+|vertical\s+|cinematic\s+|viral\s+)*(?:video|short|reel|tiktok|clip|film)\b`,
    String.raw`\buse\s+my\s+(?:uploaded\s+)?(?:photo|image|picture|face|selfie)\b`,
    String.raw`\b(?:aspect\s+ratio|9\s*:\s*16|16\s*:\s*9|1\s*:\s*1|4k|1080p|720p|fps)\b`,
    String.raw`\b(?:exact|total)\s+duration\b`,
    String.raw`\b(?:fa[çc]a|crie|gere|faz)\s+(?:um|uma)\s+(?:v[íi]deo|filme|short|reels?)\b`,
    String.raw`\b(?:haz|crea|genera)\s+(?:un|una)\s+(?:v[íi]deo|pel[íi]cula|short|reel)\b`,
    String.raw`\b(?:buat(?:kan)?)\s+(?:sebuah\s+)?video\b`,
    String.raw`\buse\s+(?:a\s+)?(?:slow|fast|smooth)\s+(?:zoom|pan|dolly|tracking)\b`,
  ].join('|'),
  'iu',
)

// KINEO-HISTORIA-INTEIRA-2512 — a linha que pede a produção costuma trazer a história junto ("Create a 9:16 film where a baker saves a puppy. He…"), e o texto colado numa linha
// só é TODO ele uma linha dessas. Ela saía inteira: sobrava uma instrução solta, e o escritor inventava outro assunto. A regra agora: uma frase só sai se, sem a ordem e sem as
// medidas, não sobrar assunto nenhum. Palavra que esta lista não conhece FICA: levar uma instrução a mais ao escritor não estraga o filme; perder o assunto estraga.
const MEDIDA_RE = /\b(?:aspect\s+ratio|9\s*:\s*16|16\s*:\s*9|1\s*:\s*1|4k|8k|1080p|720p|\d+\s*fps)\b/giu
/** A ordem no começo da frase: do verbo até a palavra do que se pede, ou "use my photo". */
const ORDEM_RE = /^[^\p{L}]*(?:please\s+|por favor,?\s+)?(?:(?:make|create|generate|produce|render|fa[çc]a|crie|gere|faz|haz|crea|genera|erstelle?|cr[ée]e[rz]?|fais|buat(?:kan)?)(?![\p{L}])[^.!?]{0,90}?(?<![\p{L}])(?:videos?|shorts?|reels?|tiktoks?|clips?|films?|movies?|cartoons?|animations?|v[íi]deos?|filmes?|pel[íi]culas?|cortos?|desenhos?|vid[ée]os?)|use\s+my\s+(?:uploaded\s+)?(?:photo|image|picture|face|selfie)s?)(?![\p{L}])/iu
/** Palavras que, sozinhas, não são assunto: ligação, medida, plataforma, formato e acabamento. */
const SEM_ASSUNTO = new Set(('a an the for in on with to of and as is be must it this that my your please main character youtube short shorts tiktok instagram reel reels facebook vertical horizontal portrait landscape ' +
  'about sobre über format ratio aspect second seconds sec secs s minute minutes min mins long exactly exact total duration quality high full hd ultra cinematic professional complete video film clip animated animation realistic ' +
  'photorealistic style only use slow fast smooth zoom pan dolly tracking shot um uma o os as de do da dos das para por em no na com e que el la los las un una en con y al formato duração duracao duración duracion ' +
  'segundo segundos minuto minutos exato exatos qualidade calidad alta cinematográfico cinematográfica profissional profesional ein eine einen für im mit und sekunden une des pour avec et secondes').split(' '))
const palavrasDeAssunto = (t: string): number => (t.toLowerCase().match(/\p{L}+/gu) ?? []).filter((p) => !SEM_ASSUNTO.has(p)).length
const temAssunto = (t: string): boolean => palavrasDeAssunto(t) > 0
/** A frase de produção sem a ordem e sem as medidas; vazia = era só isso. */
function assuntoDoPedido(frase: string): string {
  const resto = frase.replace(MEDIDA_RE, ' ').replace(/\s+/g, ' ').replace(/(?:\s*,)+/g, ',').replace(ORDEM_RE, '').replace(/^[\s,;:.()\-–—]+/, '').trim()
  return temAssunto(resto) ? resto : ''
}
/** "Format: 9:16 video about lost puppies": o rótulo e a diretiva saem, o assunto depois de "about" fica. */
const SOBRE_RE = /(?<![\p{L}])(?:about|sobre|acerca de|über|à propos de|tentang)(?![\p{L}])\s+\p{L}.*$/iu
const frasesDaLinha = (linha: string): string[] => linha.split(/(?<=[.!?…])\s+/u)

export interface HistoriaDoTexto {
  /** O texto só com a história (linhas de diretiva fora, marcadores de cena/tempo tirados, rótulos de fala tirados). */
  story: string
  /** Quantas linhas inteiras saíram por serem diretiva/pedido de produção. */
  removedLines: number
  /** Quantas linhas perderam só o marcador de cena/tempo ou o rótulo de fala. */
  strippedMarkers: number
  /** O texto mudou (há o que tentar de novo). */
  changed: boolean
  words: number
  /** Palavras de assunto na maior frase de rótulo que saiu ("Style: watercolor, following a snail…"). */
  duvida: number
  /** Havia narração escrita com rótulo ("Narration: …") do tamanho de uma história: ela é a palavra final da pessoa. */
  spoken: boolean
}

const contarPalavras = (t: string) => t.split(/\s+/).filter(Boolean).length

/** Tira as diretivas de um prompt colado e devolve só a história. Nunca lança. */
export function historiaSemDiretivas(texto: string | null | undefined): HistoriaDoTexto {
  const original = String(texto ?? '').replace(/\r\n?/g, '\n')
  const out: string[] = []
  const sobrasDeRotulo = new Set<number>()
  let removedLines = 0
  let strippedMarkers = 0
  let spoken = false
  let duvida = 0
  for (const linha of original.split('\n')) {
    if (!linha.trim()) { out.push(''); continue }
    let l = linha
    // 1) rótulo de fala ("Narration: …") — o texto é a história.
    const fala = l.match(ROTULO_FALA_RE)
    if (fala) { l = l.slice(fala[0].length); strippedMarkers++; if (contarPalavras(l) >= HISTORIA_MIN_WORDS) spoken = true }
    // 2) marcador de cena/tempo no começo ("SCENE 1 — 00:00–00:03:") — sai o marcador, fica o resto.
    if (SO_MARCADOR_RE.test(l) || TEMPO_NO_COMECO_RE.test(l)) {
      const m = l.match(MARCADOR_DE_CENA_RE)
      if (m && m[0].length > 0) { l = l.slice(m[0].length); strippedMarkers++ }
      const fala2 = l.match(ROTULO_FALA_RE)
      if (fala2) l = l.slice(fala2[0].length)
    }
    // "Shot: the baker lifts the puppy": é cena, não diretiva — sai só o rótulo.
    const cena = l.match(ROTULO_DE_CENA_RE)
    if (cena) { l = l.slice(cena[0].length); strippedMarkers++ }
    // 3) linha com rótulo de diretiva — sai a frase do rótulo; o que vier depois dela na mesma linha fica (sai no fim, se a pessoa escreveu a narração com rótulo).
    if (ROTULO_DIRETIVA_RE.test(l)) {
      const [primeira, ...resto] = frasesDaLinha(l), medida = ROTULO_DE_MEDIDA_RE.exec(primeira)
      const doRotulo = medida ? assuntoDoPedido(primeira.slice(medida[0].length)) : SOBRE_RE.exec(primeira)?.[0] ?? ''
      const sobra = [doRotulo, ...resto].filter(temAssunto).join(' ')
      if (!doRotulo) duvida = Math.max(duvida, palavrasDeAssunto(primeira))
      removedLines++
      if (sobra) { sobrasDeRotulo.add(out.length); out.push(sobra) }
      continue
    }
    // Linha com pedido de produção — sai a ordem de cada frase, fica o assunto e o resto da linha.
    if (!fala && PEDIDO_DE_PRODUCAO_RE.test(l)) {
      l = frasesDaLinha(l).map((frase) => (PEDIDO_DE_PRODUCAO_RE.test(frase) ? assuntoDoPedido(frase) : frase)).filter(Boolean).join(' ')
      if (!l) { removedLines++; continue }
      strippedMarkers++
    }
    const limpa = l.replace(/^[\s\-–—:|.*_]+/, '').trim()
    if (!limpa) { removedLines++; continue }
    out.push(limpa)
  }
  const story = out.filter((_, i) => !spoken || !sobrasDeRotulo.has(i)).join('\n').replace(/\n{3,}/g, '\n\n').trim()
  return { story, removedLines, strippedMarkers, changed: story !== original.trim(), words: contarPalavras(story), spoken, duvida }
}

/** Mínimo de palavras de história para valer a nova tentativa (menos que isso não é história, é rótulo). */
export const HISTORIA_MIN_WORDS = 6
/** O embrulho de lib/meta95/ideiaNoEscritor e lib/escritorCondensa: a ordem na primeira linha e o texto da pessoa entre colchetes. */
const NOSSA_ORDEM_DE_CONDENSAR_2512 = /^Condense this whole story[^\n]*:\s*\n\[([\s\S]+)\]$/

export type DecisaoNovaTentativa =
  | { tentar: true; story: string; removedLines: number; strippedMarkers: number; words: number }
  | { tentar: false; motivo: 'no_directives' | 'story_too_short'; removedLines: number; words: number }

/** Vale tentar de novo só com a história? Só se havia diretiva/marcador para tirar e sobrou história de verdade. */
export function decidirNovaTentativaDoRoteiro(texto: string | null | undefined): DecisaoNovaTentativa {
  const daPessoa = NOSSA_ORDEM_DE_CONDENSAR_2512.exec(String(texto ?? '').trim())?.[1] ?? texto
  const h = historiaSemDiretivas(daPessoa)
  if (!h.changed || (h.removedLines === 0 && h.strippedMarkers === 0)) return { tentar: false, motivo: 'no_directives', removedLines: h.removedLines, words: h.words }
  // Sobrou pouco, e um rótulo comprido levou o resto: a história pode estar nele. Sem narração escrita, vai o texto inteiro (resgateDaRecusa).
  if (h.words < HISTORIA_MIN_WORDS || (!h.spoken && h.words < 15 && h.duvida >= 4)) return { tentar: false, motivo: 'story_too_short', removedLines: h.removedLines, words: h.words }
  return { tentar: true, story: h.story, removedLines: h.removedLines, strippedMarkers: h.strippedMarkers, words: h.words }
}

/** Evento da nova tentativa (servidor, /api/generate-script). metadata.outcome: ok | failed | skipped. */
export const SCRIPT_DECLINED_RETRY_EVENT = 'script_declined_retry' as const
