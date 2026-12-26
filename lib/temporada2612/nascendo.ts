// TEMPORADA-2612 — a temporada enquanto nasce: do texto pela metade, só o que já está inteiro. Puro: serve ao servidor e à tela.
// O segredo nunca entra aqui: ele é o primeiro campo que o escritor escreve, e a tela não é lugar dele.
import { LIMITES } from './regras'

export type Nascendo = { nome: string; elenco: { nome: string; papel: string }[]; episodios: { titulo: string; linha: string; fim: string; pergunta: string }[] }

/** Fecha um JSON cortado no último valor inteiro: campo do primeiro nível que terminou, ou item de lista que terminou. null = ainda não há nada inteiro. */
export function fecharJson(texto: string): unknown {
  const pilha: string[] = []
  let dentro = false, valor = false, antes = '', corte = 0, fechos = ''
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]
    if (dentro) {
      if (c === '\\') i++
      else if (c === '"') { dentro = false; if (valor && pilha.length === 1) { corte = i + 1; fechos = '}' } }
      continue
    }
    if (/\s/.test(c)) continue
    if (c === '"') { dentro = true; valor = antes === ':' }
    else if (c === '{' || c === '[') pilha.push(c === '{' ? '}' : ']')
    else if (c === '}' || c === ']') { pilha.pop(); if (pilha.length <= 2) { corte = i + 1; fechos = [...pilha].reverse().join('') } }
    antes = c
  }
  if (!corte) return null
  try { return JSON.parse(texto.slice(0, corte) + fechos) } catch { return null }
}

const curto = (v: unknown, teto: number) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, teto) : ''
const itens = (v: unknown) => Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object') : []
/** Aceita o texto que está saindo do escritor ou o objeto que o servidor guardou. Só os campos que a tela mostra passam. */
export function lerNascendo(v: unknown): Nascendo | null {
  const o = (typeof v === 'string' ? fecharJson(v) : v) as Record<string, unknown> | null
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null
  return {
    nome: curto(o.nome, LIMITES.nome), elenco: itens(o.elenco).map(p => ({ nome: curto(p.nome, LIMITES.personagem), papel: curto(p.papel, LIMITES.papel) })).filter(p => p.nome).slice(0, LIMITES.elenco),
    episodios: itens(o.episodios).map(e => ({ titulo: curto(e.titulo, LIMITES.titulo), linha: curto(e.linha, LIMITES.linha), fim: curto(e.fim, LIMITES.fim), pergunta: curto(e.pergunta, LIMITES.pergunta) })).filter(e => e.titulo && e.linha).slice(0, 12),
  }
}
/** Todo o texto que apareceria na tela, para passar pelos crivos antes. */
export const textoDoNascendo = (n: Nascendo): string[] => [n.nome, ...n.elenco.map(p => p.nome + ', ' + p.papel), ...n.episodios.map(e => [e.titulo, e.linha, e.fim, e.pergunta].join('. '))].filter(Boolean)
