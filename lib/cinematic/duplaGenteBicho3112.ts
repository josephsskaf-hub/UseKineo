import { naoHumano2412 } from './bichoFala2412'
import type { DoisDaIdeia3012, Personagem3012 } from './elencoDaDupla3012'
import { lerAparencia2412 } from './dialogoVira2412'
import { especieExtra3012 } from './modoLeitor3012'
import { CALAR, FALAR, OFICIO, VERBO, acaoReciproca3012 } from './palavrasDaDupla3012'
import { adultoNoTrechoDaIdeia2511 } from './referenciaUnica2411'

// A coordenação tem de vir antes do assunto. "A photo of a fox" não é um falante.
const liga = /\s+(and|&|(?:talks?|speaks?|chats?|argues?|whispers?) (?:to|with)|asks?|tells?|greets?|debates?)\s+/i
const artigo = /^(?:an?|the|his|her|their|my|our)\s+/i
const especie = (s: string) => naoHumano2412(s.split(' ').at(-1)!) ?? especieExtra3012(s)
const titulo = /^(?:king|queen|wizard|witch)$/
const assunto = /^(?:about|over|for|that|why|what|where|when|how|to|on|at|by|near|in|from|with|after|before|beside|under|backstage)$/
const idade = /\b(?:(?:1[89]|[2-9]\d)[ -](?:years?[ -]old|yrs?[ -]old|y\/?o)|aged? (?:1[89]|[2-9]\d))\b/i

export function semConversa3112(t: string) {
  const sujeito = t.toLowerCase().trim()
  const antesDoAssunto = sujeito.split(/\s+(?:about|(?<!voice )over|regarding)\b/, 1)[0]
  // Fala para a câmera ou sobre alguém. O assunto não participa.
  if (/^(?:\w+[ -]){1,6}(?:(?:talks|speaks|jokes|whispers) about|tells (?:a|the) story about)\b/.test(sujeito)) return true
  const acao = /^(?:two \w+|(?:an?|the) \w+ and (?:an?|the) \w+) (\w+)/.exec(sujeito)
  if (acao && (CALAR.has(acao[1]) || /^(?:chase|walk|run|dance|swim|fly|eat|cross)$/.test(acao[1])) &&
      !(sujeito.match(/[a-z]+/g) ?? []).some(v => FALAR.has(v))) return true
  if (/^(?:an?|the) \w+ and (?:an?|the) \w+ and (?:an?|the) \w+\s+(?:talk|argue|chat|speak|debate|discuss)\b/.test(sujeito)) return true
  return /\b(?:narrator|voice[- ]?over|narrates?|in silence|without (?:a word|speaking)|no one (?:speaks|talks)|crowd|chorus|monologue|(?:photo|picture|portrait|painting|statue) of|(?:three|four|five|[3-9]) (?:\w+ ){0,2}(?:talk|argue|chat|speak|debate|discuss))\b/i.test(antesDoAssunto)
    || /\b(?:an?|the) \w+,\s+(?:an?|the) \w+,? and (?:an?|the) \w+/i.test(t)
}

function intercambio(resto: string) {
  const predicado = resto.replace(/^(?:(?:\w+ly|backstage|are|both|start|to) )+/i, '')
  return FALAR.has(predicado.split(/\W/)[0]) || acaoReciproca3012(predicado)
    || /^(?:make (?:a deal|peace)|fight over|converse)\b/.test(predicado)
    || FALAR.has(/\band (?:then )?(\w+)/.exec(predicado)?.[1] ?? '')
}

function grupo(texto: string, ini: number, fim: number) {
  const apresentacao = texto.slice(ini, fim).trim().replace(artigo, '').replace(/\s+/g, ' ')
  const apelido = / (?:named|called) ([A-Z][a-z]+)$/.exec(apresentacao)
  const trecho = apresentacao.slice(0, apelido?.index ?? apresentacao.length).toLowerCase()
  const nome = trecho.replace(idade, '').replace(/\b(?:talking|speaking|old|elderly|retired|adult|male|female)\b/g, '').trim().replace(/\s+/g, ' ')
  if (!/^[a-z0-9-]+(?: [a-z0-9-]+){0,3}$/.test(nome) || /\b(?:of|and|or|with|who|a|the|his|her|named|called)\b/.test(nome)) return null
  const partes = nome.split(' '), nucleo = partes.pop()!
  if (partes.some(x => VERBO.has(x) && !/ing$/.test(x) || assunto.test(x))) return null
  const n = especie(nome)
  const p: Personagem3012 = { ini, fim, nome: n ? apelido?.[1] ?? null : null, especie: nucleo, papel: nucleo, genero: null, traje: '', oficio: '', adjetivos: partes }
  return { p, trecho, n }
}

// null = outra construção, false = há dois sujeitos mas nenhuma troca.
export function duplaMista3112(texto: string, adultoDeOficio: RegExp) {
  const inicio = /^\s*(?:(?:a |an )?(?:dialogue|conversation|argument|debate) between\s+)?/i.exec(texto)![0]
  const elo = liga.exec(texto.slice(inicio.length))
  if (!elo) return null
  const fim = inicio.length + elo.index, ini = fim + elo[0].length
  const x = grupo(texto, inicio.length, fim)
  if (!x) return null
  const cauda = texto.slice(ini), prefixo = artigo.exec(cauda)?.[0] ?? ''
  const palavras = [...cauda.slice(prefixo.length).toLowerCase().matchAll(/[\w/-]+|[.,!?:;]/g)]
  const limite = palavras.find((m, i) => {
    const w = m[0]
    if (!i || /^(?:named|called|age|aged)$/.test(w) || /^(?:named|called)$/.test(palavras[i-1][0])) return false
    return assunto.test(w) || /^(?:and|are|make|fight|converse|finally)$|^[.,!?;:]$/.test(w)
      || FALAR.has(w) || (VERBO.has(w) && !especie(w) && !OFICIO.has(w))
      || acaoReciproca3012(cauda.slice(prefixo.length + m.index))
  })
  const ate = limite ? ini + prefixo.length + limite.index : texto.length
  const y = grupo(texto, ini, texto.slice(0, ate).trimEnd().length)
  if (!y) return null
  // Wizard e witch também estão no vocabulário de criaturas. Diante de um bicho, são o adulto.
  if ((!x.n && !y.n) || (x.n && y.n && titulo.test(x.p.especie) === titulo.test(y.p.especie))) return null
  const [h, b] = !x.n || y.n && titulo.test(x.p.especie) ? [x, y] : [y, x]
  if (!b.n || b.n.palavra !== b.p.especie || h.p.adjetivos.some(w => especie(w))) return null
  const resto = texto.slice(y.p.fim).trim().toLowerCase()
  if (/^(?:and|,)\s+(?:an?|the|his|her)\s/.test(resto)) return false
  if (!inicio.trim() && /^(?:and|&)$/i.test(elo[1]) && !intercambio(resto)) return false
  const papel = h.p.especie
  // Um estado passageiro não faz parte do papel nem da roupa da folha.
  h.p.adjetivos = h.p.adjetivos.filter(w => !/^(?:angry|tired|sleepy|grumpy)$/.test(w))
  const explicita = idade.exec(h.trecho)?.[0].match(/\d+/)?.[0]
  const conhecido = explicita || adultoDeOficio.test(h.trecho) || adultoNoTrechoDaIdeia2511(h.trecho) || OFICIO.has(papel) || titulo.test(papel)
  // Nome solto não é papel: 'Minnie and a turtle' segue pela regra de nomes e personagens conhecidos.
  if (!conhecido && !artigo.test(texto.slice(h.p.ini, h.p.fim).trimStart())) return null
  const genero = /\b(?:king|male)\b/.test(h.trecho) ? 'man' : /\b(?:queen|female)\b/.test(h.trecho) ? 'woman' : null
  const ficha = lerAparencia2412({ age: 45, gender: genero }, h.trecho)
  h.p.idade = explicita ? Number(explicita) : ficha.idade
  h.p.genero = ficha.genero
  h.p.traje = papel === 'baker' ? 'a white apron' : 'a blue scarf'
  const par: DoisDaIdeia3012 = { a: x.p, b: y.p, iguais: false }
  return { par, humano: h.p, consultar: !conhecido }
}
