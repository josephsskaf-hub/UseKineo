import { apostoDoBicho2412, especieDaFicha2412 } from '@/lib/cinematic/bichoFala2412'

type Apresentacao = { rotulo: string; aposto: string }
const roupa = /^(?:,\s*|\s+)(?:in|with|wearing|wears|sporting)\s+((?:(?!(?:and|with|in|wearing|named|called)\b)[\p{L}-]+\s+){0,5}?(?:scarf|scarves|glasses|spectacles|goggles|tie|bow|bowtie|helmet|hat|cap|apron|sweater|jumper|jacket|coat|vest|shirt|suit|dress|cloak|cape|collar|bandana|pants|trousers|overalls|shoes|boots|belt|bracelet|necklace|ribbon|sunglasses|crown|backpack|badge|watch|mittens|gloves|headphones|umbrella|saddle|tuxedo|monocle|bell|shawl|beret|patch|bag|buckle|brooch|bowler|poncho|sandals|beanie|blazer|raincoat|bangles|suspenders|trenchcoat|spots|stripes|fur|feathers|shell|hair))\b/iu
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

export function direcaoDaDupla2812(historia: string, fichas: Apresentacao[], planos: { cue: string; falas: { nome: string }[] }[]): string[] | null {
  const nomes = fichas.map((f) => f.rotulo)
  const dupla = nomes.join(' and '), sujeitos = '(?:' + nomes.map(aspas).join('|') + '|they|she|he|both)'
  const removeVirgula = new RegExp('(' + nomes.map(aspas).join('|') + '),\\s+', 'giu')
  historia = historia.replace(removeVirgula, '$1 ').replace(new RegExp([dupla, [...nomes].reverse().join(' and ')].map(aspas).join('|'), 'giu'), 'They')
  const lugar = /\b(by|beside|near|at|in|on|down) (?:a|an|the) ((?:[\p{L}-]+ ){0,2}(?:river|bank|lake|garden|kitchen|bakery|hill|park|street|market|beach|dock|forest|bridge|workshop|station|square|village|farm|harbor|wood|cafe|meadow|pond|shop|castle|island))\b/iu.exec(historia)
  const local = lugar ? (lugar[1] === 'down' ? 'on' : lugar[1]) + ' the ' + lugar[2] : /\bbakes?\b/i.test(historia) ? 'in the kitchen' : ''
  const estilo = /\b3D\b/i.test(historia) ? '3D animated film' : /\b2D\b/i.test(historia) ? '2D animated film' : 'animated film'
  const corta = new RegExp('[.;!?]+\\s*|(?:,\\s*(?:(?:and|then) )?| (?:and|then) )(?=' + sujeitos + ' )', 'iu')
  const acao = new RegExp('^' + sujeitos + ' (?!are |is |were |was |talks? |speaks? |smil|nod|looking thoughtful)', 'iu')
  const acoes = historia.split(corta).map((s) => s.trim()).filter((s) => acao.test(s) && !/[:\[\]{}]/.test(s) && s.length <= 115)
    .map(s => s.replace(/^(?:they|both)\b/i, dupla).replace(/^(she|he)\b/i, (p) =>
      fichas.find(f => new RegExp(p.toLowerCase() === 'she' ? '\\bfemale\\b' : '\\bmale\\b').test(f.aposto))?.rotulo ?? p))
  const saida: string[] = []
  for (const [i, plano] of planos.entries()) {
    const fala = plano.falas[0].nome
    const fraca = /\b(?:smil(?:es?|ing)|nod(?:s|ding)?|look(?:s|ing)? thoughtful)(?:[,. ]+(?:in|by|at|near|on|beside|3D|2D)\b.*|[.!]?)$/i.test(plano.cue)
    const posicao = Math.round(i * (acoes.length - 1) / (planos.length - 1))
    let cena = acoes.length >= planos.length ? acoes[posicao] : fraca ? acoes[i] : plano.cue
    if (!cena) return null
    if (!new RegExp('\\b' + aspas(fala) + '\\b', 'iu').test(cena)) cena += ' while ' + fala + ' watches'
    if (lugar && cena.includes(lugar[0]) && lugar[1] !== 'down') cena = cena.replace(lugar[0], local)
    cena = cena.replace(/\bwants to (\w+)\b/i, 'prepares to $1')
    saida.push([cena, local && !cena.includes(local) && !(lugar && cena.includes(lugar[0])) ? local : '', estilo].filter(Boolean).join(', '))
  }
  return saida
}
