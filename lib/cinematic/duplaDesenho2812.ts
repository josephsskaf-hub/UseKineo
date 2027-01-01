import { apostoDoBicho2412, especieDaFicha2412 } from '@/lib/cinematic/bichoFala2412'

type Apresentacao = { rotulo: string; aposto: string }
const roupa = /^(?:,\s*|\s+)(?:in|with|wearing|wears|sporting)\s+((?:(?!(?:and|with|in|wearing|named|called)\b)[\p{L}-]+\s+){0,5}?(?:scarf|scarves|glasses|spectacles|goggles|tie|bow|bowtie|helmet|hat|cap|apron|sweater|jumper|jacket|coat|vest|shirt|suit|dress|cloak|cape|collar|bandana|pants|trousers|overalls|shoes|boots|belt|bracelet|necklace|ribbon|sunglasses|crown|backpack|badge|watch|mittens|gloves|headphones|umbrella|saddle|tuxedo|monocle|bell|shawl|beret|patch|bag|buckle|brooch|bowler|poncho|sandals|beanie|blazer|raincoat|bangles|suspenders|trenchcoat|spots|stripes|fur|feathers|shell|hair))\b/iu
export const roupaDoPapel0101 = (depois: string) => roupa.exec(depois)?.[1] ?? ''
const aspas = (s: string) => s.replace(/[.*+?^$()|[\]{}\\]/g, '\\$&')

// A apresentação termina na roupa. Cada nome fica ligado ao próprio substantivo, inclusive para duas espécies iguais.
function apresentar(texto: string, f: Apresentacao) {
  const especie = especieDaFicha2412(f.aposto)?.palavra
  const nome = aspas(f.rotulo), papel = aspas(especie ?? f.rotulo)
  const corpo = '((?:(?!(?:an?|the|in|with|and|to|named|wearing|meets?|talks?|speaks?) )[\\p{L}-]+ ){0,4}?)' + papel + '\\b'
  const titulo = '(?:(?:Mrs|Ms|Mr|Dr)\\.? )?'
  const antes = titulo + nome + ',? (?:the |an? )'
  const comArtigo = '(?:an? |the )' + corpo
  const formas = f.rotulo.toLowerCase() === papel.toLowerCase() ? [comArtigo, '()' + papel + '\\b'] : [antes + corpo, comArtigo + ' (?:(?:named|called) )?' + titulo + nome + '\\b']
  for (const forma of formas) {
    const m = new RegExp('(?<![\\p{L}])' + forma, 'iu').exec(texto)
    if (!m) continue
    const resto = texto.slice(m.index + m[0].length)
    const traje = roupa.exec(resto) ?? /^(?:,\s*|\s+)(?:wearing|wears|sporting)\s+((?:[\p{L}-]+\s+){0,5}[\p{L}-]+)(?=[,.;!?]| and )/iu.exec(resto)
    const extra = traje && /^ and /i.test(resto.slice(traje[0].length))
      ? roupa.exec(resto.slice(traje[0].length).replace(/^ and /i, ' with '))?.[1] : ''
    const complemento = extra ? ' and ' + extra : ''
    const trecho = m[0] + (traje?.[0] ?? '') + complemento
    const adjetivos = m[1].trim().toLowerCase().split(/\s+/).filter(w => w && !/^(?:a|an|the|male|female|adult)$/.test(w))
    return { ...f, especie, trecho, adjetivos, traje: (traje?.[1] ?? '') + complemento }
  }
  return { ...f, especie, trecho: '', adjetivos: [] as string[], traje: '' }
}

export function aparenciaDaDupla2812(ideia: string, apostos: Apresentacao[]): string {
  let historia = ideia.replace(/\s+/g, ' ')
  let fichas = apostos.map((f) => apresentar(historia, f))
  if (fichas.every(f => f.especie && !f.trecho)) {
    const trocadas = apostos.map((f, i) => apresentar(historia, { ...f, aposto: apostos[1 - i].aposto }))
    if (trocadas.every(f => f.trecho)) fichas = trocadas
  }
  const descrita = fichas.some(f => f.traje || f.adjetivos.length) || new Set(fichas.map(f => f.aposto.split(' with ')[1])).size === 1
  for (const [i, f] of fichas.entries()) {
    if (f.trecho) historia = historia.replace(f.trecho, f.rotulo)
    if (!descrita) continue
    if (!f.especie) {
      apostos[i].aposto = f.aposto.split(' with ')[0] + (f.traje ? ' with ' + f.traje : '')
      continue
    }
    const genero = /^(?:Mrs|Ms)\b/i.test(f.trecho) || /\bfemale\b/.test(apostos[i].aposto) ? 'woman' : /\bmale\b/.test(apostos[i].aposto) ? 'man' : null
    const ficha = apostoDoBicho2412(f.rotulo, f.especie, { adjetivos: f.adjetivos, genero, traje: f.traje })
    apostos[i].aposto = f.traje ? ficha : ficha.split(' with ')[0]
  }
  return historia
}

// Cada plano chega sozinho. Só resolvemos o objeto direto de uma ação vizinha,
// sem atravessar outra oração nem confundir o lugar ("under a hat") com o objeto.
function objetoAnterior(cena: string, anterior: string, sujeitos: string): string {
  const uso = /\b(finds?|takes?|grabs?|eats?|catch(?:es)?|returns?|opens?|hides?|drops?|holds?|lifts?|brings?|sees?|carries|picks? up) it\b/i
  if (!uso.test(cena) || /\b(and|or|but|then|while|who|which|that)\b|[,:"“”]/i.test(anterior)) return cena
  const objeto = new RegExp('^' + sujeitos + ' (?:bakes?|makes?|hides?|drops?|loses?|finds?|holds?|buys?|takes?|catch(?:es)?|places?|puts?|opens?|picks? up|cleans?) (?:an?|the) ([a-z-]+(?: [a-z-]+){0,2}?)(?: (?:under|behind|inside|beside|on|in) (?:an?|the) [a-z-]+)?$', 'i').exec(anterior)?.[1]
  if (!objeto || !/^[a-z-]+(?: [a-z-]+)*$/.test(objeto) || /(?:s|ly)$|\b(the|an?|of|with|for|from|to|at|on|in|under|behind|inside|beside|now|here|there|again|today|away|outside|up|down|out)\b/.test(objeto)) return cena
  return cena.replace(uso, '$1 the ' + objeto)
}

export function direcaoDaDupla2812(historia: string, fichas: Apresentacao[], planos: { cue: string; falas: { nome: string }[] }[]): string[] | null {
  const nomes = fichas.map((f) => f.rotulo)
  const dupla = nomes.join(' and '), sujeitos = '(?:' + nomes.map(aspas).join('|') + '|they|she|he|both)'
  const removeVirgula = new RegExp('(' + nomes.map(aspas).join('|') + '),\\s+', 'giu')
  historia = historia.replace(removeVirgula, '$1 ').replace(new RegExp([dupla, [...nomes].reverse().join(' and ')].map(aspas).join('|'), 'giu'), 'They')
  const lugar = /\b(by|beside|near|at|in|on|down) (?:a|an|the) ((?:[\p{L}-]+ ){0,2}(?:river|bank|lake|garden|kitchen|bakery|hill|park|street|market|beach|dock|forest|bridge|workshop|station|square|village|farm|harbor|wood|cafe|meadow|pond|shop|castle|island))\b/iu.exec(historia)
  const local = lugar ? (lugar[1] === 'down' ? 'on' : lugar[1]) + ' the ' + lugar[2] : /\bbakes?\b/i.test(historia) ? 'in the kitchen' : ''
  const estilo = /\b3D\b/i.test(historia) ? '3D animated film' : /\b2D\b/i.test(historia) ? '2D animated film' : 'animated film'
  const corta = new RegExp('[.;!?]+\\s*|(?:,\\s*(?:(?:and|then) )?| (?:and|then) )(?=' + sujeitos + ' )', 'iu')
  const acao = new RegExp('^' + sujeitos + ' (?!are |is |were |was |talks? |speaks? )', 'iu')
  const gesto = new RegExp('^(?:(?:Character|' + sujeitos + ')(?: the [\\p{L}-]+)?[, ]+)?(?:(?:is|are) )?(?:smil(?:es?|ing)|nod(?:s|ding)?|wav(?:es?|ing)|look(?:s|ing)? thoughtful)(?:[,. ]+(?:in|by|at|near|on|beside|3D|2D)\\b(?: (?!and\\b|then\\b|while\\b)[\\p{L}-]+){0,4})?[.!]?$', 'iu')
  const frases = historia.split(corta).map(s => s.trim()).filter(Boolean)
  const acoes = frases.map((s, i) => objetoAnterior(s, frases[i - 1] ?? '', sujeitos))
    .filter(s => acao.test(s) && !gesto.test(s) && !/[:\[\]{}]/.test(s) && s.length <= 115)
    .map(s => s.replace(/^(?:they|both)\b/i, dupla).replace(/^(she|he)\b/i, (p) =>
      fichas.find(f => new RegExp(p.toLowerCase() === 'she' ? '\\bfemale\\b' : '\\bmale\\b').test(f.aposto))?.rotulo ?? p))
  const saida: string[] = []
  for (const [i, plano] of planos.entries()) {
    const fala = plano.falas[0].nome
    const fraca = gesto.test(plano.cue.trim())
    const posicao = Math.round(i * (acoes.length - 1) / (planos.length - 1))
    let cena = (acoes.length >= planos.length ? acoes[posicao] : fraca ? acoes[i] : undefined) || plano.cue
    if (!cena) return null
    if (cena === plano.cue && /\bit\b/i.test(cena)) {
      const frase = cena.trim().replace(/[.!?]$/, '')
      const pos = frases.indexOf(frase)
      if (pos > 0 && pos === frases.lastIndexOf(frase)) cena = objetoAnterior(cena, frases[pos - 1], sujeitos)
    }
    if (!new RegExp('\\b' + aspas(fala) + '\\b', 'iu').test(cena)) cena += ' while ' + fala + ' watches'
    if (lugar && cena.includes(lugar[0]) && lugar[1] !== 'down') cena = cena.replace(lugar[0], local)
    cena = cena.replace(/\bwants to (\w+)\b/i, 'prepares to $1')
    saida.push([cena, local && !cena.includes(local) && !(lugar && cena.includes(lugar[0])) ? local : '', estilo].filter(Boolean).join(', '))
  }
  return saida
}
