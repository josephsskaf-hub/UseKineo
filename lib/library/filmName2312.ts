// O nome que a pessoa lê na Library. O título gravado muitas vezes é o pedido inteiro ("Create a 15-second video about…") ou um nome vazio
// de sentido ("Your film"). Aqui ele vira um nome curto tirado das próprias palavras do filme: nada é inventado e o título inteiro segue nos detalhes.

import { semFalante } from './nomeSemFalante2412'

export const NOME_MAXIMO = 60

const GENERICO = /^(?:(?:your|my|the|a|new|latest|first|untitled|kineo|ai|short|meu|minha|novo|mi|nuevo)\s+)*(?:untitled|film|filme|video|vídeo|cartoon|movie|short|story|episode|project|clip|película)s?\s*#?\s*\d*$/i
/** Restos de roteiro e de pedido que não fazem parte da história. */
const MARCAS = /\[[^\]]*\]|https?:\/\/\S+|[*_#`]+/g
const ETIQUETA = /^\s*(?:hook|scene\s*\d*|title|topic|idea|prompt|script|narrator|voiceover|micro[\s-]?reward\s*\d*|escalation|payoff)(?:\s*\(\s*\d{1,3}[^()]{0,20}\))?\s*[:\-–—]\s*/i
const PEDIDO = /^(?:please\s+)?(?:create|make|generate|produce|write|crie|faça|gere|crea|haz|genera)\s+(?:me\s+)?[^.!?\n]{0,70}?\b(?:about|showing|where|in which|of|sobre|de|donde|onde)\s+(?=\S)/i

/** Palavrinha pendurada no fim do corte. */
const SOLTA = /(?:[\s,;:–—-]+(?:a|an|the|for|of|to|and|or|with|in|on|at|from|that|by|de|da|do|e|o|la|el|en|y|un|una|le|les|et|der|die|das|und|mit|von))+$/i

/** Sem nome de verdade. "Short story" e "My cartoon 2" foram escritos pela pessoa: valem quando não há nada melhor. */
const SEM_NOME = /^(?:(?:your|untitled|new|latest|kineo|ai|the|a)\s+)*(?:untitled|film|filme|video|vídeo|movie|clip|project)?s?\s*#?\s*\d*$/i

export const nomeGenerico = (texto: string) => !texto.trim() || GENERICO.test(texto.trim())

function limpo(texto: string): string {
  let t = texto.replace(MARCAS, ' ').replace(/\s+/g, ' ').trim()
  for (let antes = ''; antes !== t;) { antes = t; t = t.replace(ETIQUETA, '').trim() }
  t = t.replace(PEDIDO, '').replace(/^["'“”‘’«»\s]+|["'“”‘’«»\s]+$/g, '').trim()
  return t && t[0].toLocaleUpperCase() + t.slice(1)
}

/** A primeira frase; se ainda for longa, para na última pausa ou na última palavra inteira. */
function curto(texto: string): string {
  const frase = texto.split(/(?<=[.!?…。！？])\s+/u)[0].replace(/[.。…]+$/u, '').trim()
  if (frase.length <= NOME_MAXIMO) return frase
  const corte = frase.slice(0, NOME_MAXIMO)
  const pausa = Math.max(...[', ', '; ', ': ', ' – ', ' — ', ' - '].map(p => corte.lastIndexOf(p)))
  if (pausa >= 22) return corte.slice(0, pausa).trim()
  const espaco = corte.lastIndexOf(' ')
  return corte.slice(0, espaco > 20 ? espaco : NOME_MAXIMO).trim().replace(SOLTA, '') + '…'
}

/** Vazio quando o filme não tem palavra nenhuma: a tela diz "Untitled film" na língua dela. */
export function nomeDoFilme(filme: { title: string; topic?: string | null }): string {
  // KINEO-NOME-SEM-FALANTE-2412 — vale também para os filmes que já foram gravados com quem fala na frente.
  const semQuemFala = (t: string) => semFalante(t, { tema: filme.topic })
  const titulo = semQuemFala(filme.title.trim())
  if (!nomeGenerico(titulo) && titulo.length <= NOME_MAXIMO && !/[[\]*#`]/.test(titulo) && !ETIQUETA.test(titulo) && !PEDIDO.test(titulo)) return titulo
  for (const fonte of [nomeGenerico(titulo) ? '' : titulo, ...(filme.topic ?? '').split(/\n+/)]) {
    const nome = curto(limpo(semQuemFala(fonte)))
    if (nome.length > 2 && !nomeGenerico(nome)) return nome
  }
  return SEM_NOME.test(titulo) ? '' : titulo.slice(0, NOME_MAXIMO)
}
