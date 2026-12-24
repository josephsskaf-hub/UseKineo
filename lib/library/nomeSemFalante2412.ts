// KINEO-NOME-SEM-FALANTE-2412 — o filme falado se chamava "Otter: This shell is mine…": o nome nasce da 1ª linha do roteiro, e a 1ª
// linha de um roteiro falado começa por quem fala. Aqui o nome perde só esse prefixo.
//
// Dois-pontos não provam que alguém fala ("The Bermuda Triangle: what we know"). Só conta como falante quando há prova:
//   · o mesmo nome abre duas ou mais falas do tema; ou
//   · o filme foi enviado como falado E a fala gravada também tem esse nome na frente.
// Sem prova, o título sai idêntico. MÓDULO PURO: sem rede, sem React.

/** Rótulos que se repetem num roteiro sem serem pessoas. */
const ROTULOS = new Set(('q a question questions answer answers fact facts myth myths tip tips step rule rules reason lesson note notes warning truth lie pro pros con cons ' +
  'before after then now problem solution scene hook title topic idea prompt script part chapter episode visual music sound voice style narrator voiceover ' +
  'pergunta resposta fato mito dica passo regra motivo lição nota aviso verdade mentira problema solução cena título parte capítulo narrador ' +
  'pregunta respuesta dato consejo paso regla razón lección verdad solución escena capítulo narradora ' +
  'frage antwort fakt mythos tipp schritt regel grund szene erzähler vérité mythe conseil étape règle raison scène narrateur réponse').split(' '))

const FALANTE = /^[\s*_"“]*(\p{L}[\p{L}\p{M}.'’-]*(?:\s+[\p{L}\p{M}][\p{L}\p{M}.'’-]*){0,3})[*_]*\s*(?:\([^)\n]{1,40}\))?\s*(?::[*_]*\s+|：\s*)(?=\S)/u
const chave = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase()
const seguro = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')

/** Quantas falas deste texto o nome abre (no começo da linha ou logo depois de um fim de frase). */
function falasDe(nome: string, texto: string | null | undefined): number {
  return (String(texto ?? '').normalize('NFC').match(new RegExp(`(?:^|\\n|[.!?…।؟۔]["'”’»)\\]]*\\s|\\]\\s*)[\\s*_"“]*${seguro(nome)}[*_]*\\s*(?:\\([^)\\n]{1,40}\\))?\\s*[:：]`, 'giu')) ?? []).length
}

export type ProvaDaFala = { tema?: string | null; falado?: boolean; fala?: string | null }

/** O título sem quem fala na frente. Sem prova de que é fala, devolve o mesmo texto. */
export function semFalante(titulo: string, prova: ProvaDaFala): string {
  const m = titulo.match(FALANTE)
  if (!m) return titulo
  const nome = m[1].normalize('NFC')
  if (ROTULOS.has(chave(nome))) return titulo
  if (falasDe(nome, prova.tema) < 2 && !(prova.falado && falasDe(nome, prova.fala) > 0)) return titulo
  const resto = titulo.slice(m[0].length).replace(/^["'“”‘«»\s]+|["“”»\s]+$/gu, '')
  return resto.length > 2 ? resto[0].toLocaleUpperCase() + resto.slice(1) : titulo
}

/** Títulos que a tela usa quando não conseguiu escrever um de verdade. */
const DE_RESERVA = /^(?:the truth nobody told you|the story nobody wanted you to hear.*|(?:my|your|untitled|new)\s+(?:kineo\s+)?(?:short|film|video|movie|story))$/i

/** O título que o plano já mostrou à pessoa, se for um título mesmo. */
export function tituloDoPlano(plano: unknown): string | null {
  const t = typeof plano === 'string' ? plano.replace(/\s+/g, ' ').trim() : ''
  return t.length >= 3 && t.length <= 80 && !DE_RESERVA.test(t) && !/[[\]<>{}]|https?:/.test(t) ? t : null
}

/** O nome que o filme grava: só muda quando o título de hoje começa por quem fala. Aí vale o título do plano; sem ele, a fala sem o nome. */
export function nomeDoFilmeFalado(titulo: string | null, prova: ProvaDaFala & { plano?: unknown }): string | null {
  if (!titulo) return titulo
  const sem = semFalante(titulo, prova)
  if (sem === titulo) return titulo
  const plano = tituloDoPlano(prova.plano)
  return plano && semFalante(plano, prova) === plano ? plano : sem
}
