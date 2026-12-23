// ═══ KINEO-DURACAO-SEGUE-O-ROTEIRO-2026-09-19 — roteiro da pessoa manda na duração, não o seletor ═══
//
// CASO (Axel, 18/09 23:23 e 00:37 BRT, primeiro filme depois de pagar Creator): colou o próprio roteiro (34 s de
// fala) com o seletor no padrão de 60 s, motor Veo. O portão de narração recusou DUAS vezes com "add about 57 more
// words" (sem cobrar), a tela tentou engordar o texto com IA, não deu, baixou para 35 s sozinha e ficou esperando
// um segundo clique — que não veio. Cliente pagante, roteiro bom para 35 s, zero filme.
//
// A regra do fundador (18/09, "roteiro colado: duração segue as palavras"; 19/09: "Vai, conserta isso") vale
// também aqui: quando o roteiro é da própria pessoa (verbatim) e uma duração do seletor cabe na fala, o servidor
// DESCE para essa duração e renderiza — em vez de recusar e pedir palavras. O `autofitDownAt` antigo só descia com
// `allow_shorter_duration` (que nenhum cliente manda) e ainda exigia cobertura mínima (34/60 = 57% ficava abaixo),
// por isso nunca salvou ninguém. Recusar continua certo só quando NENHUMA duração oferecida cabe (fala < 14 s).

export const DURATION_FOLLOWED_SCRIPT_EVENT = 'duration_followed_script'
export const DURATION_FOLLOWS_SCRIPT_VERSION = 'duration_follows_script_v1'

export type DurationFollowsScript = { from: number; to: number; speechSeconds: number; version: typeof DURATION_FOLLOWS_SCRIPT_VERSION; /** KINEO-FIM-INTEIRO-1112 — a duração foi escolhida para CABER a fala (não para ser enchida por ela): o filme tem rabo de imagem, nunca o fim cortado */ cabePelaVoz?: boolean }

// ═══ KINEO-FIM-INTEIRO-1112 [CEO 11/12, cliente pagante a70e1fd3, b6513e02] — descer NUNCA para baixo da fala ═══
// Pedido de 90 s, roteiro próprio com 51 s de fala: a maior duração que a fala ENCHE (95 %) era 35 s, a rota desceu para 35 s, o Omni fez
// 3 blocos (34,5 s de imagem) e a montagem acabou na imagem: os ~45 finais do roteiro (a ressalva religiosa) sumiram. A régua da descida
// media só "a fala enche o alvo?", nunca "o alvo cabe a fala?". Com a capacidade ligada (o cinematic, onde a imagem tem tamanho fixo):
// a duração de destino tem de caber a fala a no máximo ×1,10 (o teto natural da voz acelerada); se a que a fala enche não cabe, desce só
// até a MENOR duração oferecida que cabe (sempre abaixo da pedida: o preço só volta, nunca sobe). Sem nenhuma que caiba, não desce.
export const CAPACIDADE_NATURAL_DA_VOZ_1112 = 1.10

// ═══ KINEO-FIM-INTEIRO-1112 · RECUSA ANTES DO DÉBITO [CEO 11/12 ~13:00, decisão A] — roteiro próprio que não cabe na duração pedida ═══
// Pedido de 35 s com ~50 s de fala: a voz acelerada vai no máximo a ×1,25 (o teto da montagem em blocos) e a imagem acaba antes da voz — o fim
// sumia. O servidor NÃO cresce o filme cobrando mais (o plugin do ChatGPT, o MCP e a API chegam sem tela: o cliente pagaria a mais sem ver);
// recusa ANTES do custo, do claim e do débito, dizendo a duração que cabe. A tela pode subir o seletor e o preço antes (o pedido então já
// chega com 60 s e passa). 35 s com 40 s de fala (×1,14) segue: a voz acelera e cabe.
export const RECUSA_FALA_MAIOR_FATOR_1112 = 1.25
export function recusaPorFalaMaior1112(a: { speechSeconds: number; requestedSeconds: number; duracoes: readonly number[]; fator?: number }): { precisa: number; falaSegundos: number; nenhumaCabe: boolean } | null {
  const fator = a.fator ?? RECUSA_FALA_MAIOR_FATOR_1112
  const fala = Number(a.speechSeconds)
  const pedida = Number(a.requestedSeconds)
  if (!Number.isFinite(fala) || fala <= 0 || !Number.isFinite(pedida) || pedida <= 0) return null
  if (fala <= pedida * fator) return null // cabe (com a voz acelerada até ×1,25)
  const ofertas = a.duracoes.filter((d) => Number.isFinite(d) && d > 0).sort((x, y) => x - y)
  const cabe = ofertas.find((d) => d > pedida && fala <= d * fator)
  return { precisa: cabe ?? (ofertas[ofertas.length - 1] ?? pedida), falaSegundos: Math.round(fala), nenhumaCabe: cabe === undefined }
}
/** ROTEIRO-LONGO-2312 — a frase só manda escolher uma duração que cabe E que a tela oferece (até MAX_NEW_FILM_SECONDS). Fora disso (`semBotao`), diz o tempo real e as saídas que existem. */
export function mensagemDaRecusaPorFalaMaior1112(precisa: number, semBotao?: { falaSegundos: number; pedida: number }): string {
  if (semBotao) return `Your script takes about ${semBotao.falaSegundos} s to read aloud, too long for a ${semBotao.pedida} s film. Shorten the script or split it into parts. Nothing was charged.`
  return `Your script needs about ${precisa} s — choose ${precisa} s (or shorten the script). Nothing was charged.`
}

export function decideDurationFollowsScript(args: {
  /** o portão já mediu e a fala NÃO enche o alvo pedido */
  fitOk: boolean
  /** roteiro da própria pessoa (verbatim / colado) — só ele manda na duração */
  ownScript: boolean
  requestedSeconds: unknown
  speechSeconds: unknown
  /** a maior duração do seletor que a fala enche (largestFittingDuration), ou null */
  largestFitting: number | null | undefined
  /** piso do motor: hollywood 30 s, clássico 15 s */
  floorSeconds: number
  /** KINEO-FIM-INTEIRO-1112 — liga a régua "o destino cabe a fala": o fator (×1,10) e as durações oferecidas. Ausente = a régua de antes. */
  capacidade?: { fator: number; duracoes: readonly number[] }
}): DurationFollowsScript | null {
  if (args.fitOk) return null
  if (!args.ownScript) return null
  const from = Number(args.requestedSeconds)
  const speech = Number(args.speechSeconds)
  let to = Number(args.largestFitting)
  if (!Number.isFinite(from) || from <= 0) return null
  if (!Number.isFinite(speech) || speech <= 0) return null
  if (!Number.isFinite(to) || to <= 0) return null
  if (to >= from) return null // descer, nunca subir
  if (to < args.floorSeconds) return null // abaixo do piso do motor é recusa honesta
  const cap = args.capacidade
  if (cap && Number.isFinite(cap.fator) && cap.fator >= 1 && speech > to * cap.fator) { // KINEO-FIM-INTEIRO-1112 — a duração que a fala enche não a cabe
    const cabe = cap.duracoes.filter((d) => Number.isFinite(d) && d < from && d >= args.floorSeconds && speech <= d * cap.fator).sort((a, b) => a - b)[0]
    if (cabe === undefined) return null // nenhuma oferecida abaixo da pedida cabe a fala: não desce (o filme fica na pedida)
    to = cabe
    return { from, to, speechSeconds: Math.round(speech), version: DURATION_FOLLOWS_SCRIPT_VERSION, cabePelaVoz: true }
  }
  return { from, to, speechSeconds: Math.round(speech), version: DURATION_FOLLOWS_SCRIPT_VERSION }
}

// ═══ KINEO1-VERBATIM-ESTICA-2026-09-22 — o espelho: o roteiro próprio também SOBE a duração ═══
// Fundador (22/09): "Estica então" — em "Use my script as is" o filme segue o roteiro (até 90 s), nunca é reescrito.
// Regra: com a fala maior que o seletor, a duração passa a ser a MAIOR do seletor que a fala enche (a mesma régua
// `largestFittingDuration` do portão: cobertura ≥ 95 %); o compose já acaba o filme quando o texto acaba. Acima do
// teto (90 s × tolerância) é recusa honesta: cortar o texto ou deixar a IA estruturar.
export const DURATION_FOLLOWS_SCRIPT_CEILING_SECONDS = 90
export const DURATION_FOLLOWS_SCRIPT_CEILING_TOLERANCE = 1.15
export type DurationFollowsScriptUp =
  | { kind: 'up'; from: number; to: number; speechSeconds: number; version: typeof DURATION_FOLLOWS_SCRIPT_VERSION }
  | { kind: 'too_long'; speechSeconds: number; maxSeconds: number; version: typeof DURATION_FOLLOWS_SCRIPT_VERSION }

export function decideDurationFollowsScriptUp(args: {
  ownScript: boolean
  requestedSeconds: unknown
  speechSeconds: unknown
  /** a maior duração do seletor que a fala enche (largestFittingDuration), ou null */
  largestFitting: number | null | undefined
  ceilingSeconds?: number
}): DurationFollowsScriptUp | null {
  if (!args.ownScript) return null
  const from = Number(args.requestedSeconds)
  const speech = Number(args.speechSeconds)
  if (!Number.isFinite(from) || from <= 0 || !Number.isFinite(speech) || speech <= 0) return null
  const ceiling = args.ceilingSeconds ?? DURATION_FOLLOWS_SCRIPT_CEILING_SECONDS
  if (speech > ceiling * DURATION_FOLLOWS_SCRIPT_CEILING_TOLERANCE) {
    return { kind: 'too_long', speechSeconds: Math.round(speech), maxSeconds: ceiling, version: DURATION_FOLLOWS_SCRIPT_VERSION }
  }
  const to = Number(args.largestFitting)
  if (!Number.isFinite(to) || to <= from) return null // subir, só quando a fala enche uma duração MAIOR
  return { kind: 'up', from, to, speechSeconds: Math.round(speech), version: DURATION_FOLLOWS_SCRIPT_VERSION }
}
