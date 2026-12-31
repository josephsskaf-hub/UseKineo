import { DUPLA_GENTE_BICHO_3112 } from './modoLeitor3012'
import { apoioAnimal3112, fixos3112, quebraCena3112 } from './continuidade3112'

type Barra = (s: string) => boolean
const fora = /\b(?:muttering|exit door|closet|swap places|leaves|then dances|says?|shouts?|speak(?:s|ing)?|talk(?:s|ing) (?:loudly|softly|quietly|angrily)|whispers?|yells?|screams?|mutters?|sings?|singing|replies|answers|knife)\b/i
const forma = /[\r\n\[\]"“”«»;.!?]|(?:^|\s)['‘]|['’](?:\s|$)/
const separador = /(,\s*|\s+and\s+)/i
function aparar(s: string) {
  if (s.length <= 110) return s
  const inicio = s.slice(0, 111)
  const corte = [...inicio.matchAll(/,|\s+and\s+/gi)].at(-1)?.index
  return inicio.slice(0, corte || inicio.lastIndexOf(' ')).trimEnd().slice(0, 110)
}

// Cada trecho tem de passar sozinho e o resultado inteiro é conferido de novo.
export function gesto3112(acao: string, eu: string, outro: string, barra: Barra, contexto = '', letra = '') {
  const neutra = eu + ' talks to ' + outro
  if (/[\r\n]/.test(acao)) return neutra
  let frase = acao.trim().replace(/\.$/, '')
  const dupla = [eu + ' and ' + outro + ' ', outro + ' and ' + eu + ' '].some(p => frase.startsWith(p))
  // action de A/B descreve só o falante. Uma cena já dirigida pode mostrar os dois.
  if (letra && dupla) return neutra
  if (!dupla) for (const nome of [eu, 'the ' + eu, letra]) {
    if (nome && frase.toLowerCase().startsWith(nome.toLowerCase() + ' ')) { frase = frase.slice(nome.length + 1); break }
  }
  if (!frase || forma.test(frase) || /^(?:point|ignore|show|write|add)\s/i.test(frase)) return neutra
  // Não invente um acessório isolado que não consta da história.
  const avulso = /^holds an? ([a-z]+)$/i.exec(frase)
  if (avulso && contexto && !contexto.toLowerCase().split(/\W+/).includes(avulso[1].toLowerCase())) return neutra
  const seguro = (x: string) => !quebraCena3112(x) && !fora.test(x) && !barra(x)
  const partes = frase.split(separador)
  let limpa = ''
  for (let i = 0; i < partes.length; i += 2) {
    const p = partes[i].trim()
    if (!p || !seguro(p) || (!dupla && (p.startsWith(outro + ' ') || [eu, outro].some(n => p.includes(' while ' + n + ' '))))) continue
    limpa += (limpa ? partes[i - 1] : '') + p
  }
  const curta = aparar(!dupla && limpa.startsWith(eu + ' ') ? limpa.slice(eu.length + 1) : limpa) // a primeira parte caiu: não repete o nome
  const cue = dupla ? curta : eu + ' ' + curta
  return curta && seguro(cue) ? cue : neutra
}

// A identidade é a primeira descrição do roteiro. O traje segue os 12 termos de lerAparencia2412.
function fichaSegura(ficha: string, barra: Barra, titular?: string) {
  const [identidade, traje, extra] = ficha.split(/ with /i)
  if (extra !== undefined || !/^(?:a|an|the) (?:[\p{L}\d'-]+ ){0,7}[\p{L}\d'-]+$/u.test(identidade) ||
      /\b(?:holding|shouting|saying|wearing|while|shows?|waves?|screaming|talking)\b/i.test(identidade) ||
      quebraCena3112(titular && /^(?:waiter|soldier)$/i.test(titular) ? identidade.replace(new RegExp(' ' + titular + '$', 'i'), '') : identidade) || barra(identidade)) return ''
  if (!traje || traje.length > 71 || !/^[\p{L}'-]+(?: [\p{L}'-]+){0,11}$/u.test(traje) || quebraCena3112(traje) ||
      /\b(?:while|instructions?|shouting|saying|speaking|he|she|they|says?|like)\b/i.test(traje) || barra(ficha)) return identidade
  return ficha
}

export function cenaSegura3112(cena: string, eu: string, outro: string, barra: Barra, contexto: string, humano?: string) {
  const partes = cena.split(/,\s*/).map(p => p.trim())
  // Quem edita escreve depois do estilo: 'animated film near the box'. O estilo fica; o resto é da cena e passa pelo mesmo crivo.
  const marca = /^((?:[23]D )?animated film)\b\s*(.*)$/i.exec(partes.at(-1) ?? '')
  if (marca) partes.pop()
  const estilo = marca ? marca[1] : ''
  if (marca?.[2]) partes.push(marca[2])
  const lugar = partes.length > 1 && /^(?:in|at|on|by|near|beside|behind|under|inside|outside|next to|along) /i.test(partes.at(-1)!)
    ? fixos3112({ place: partes.pop() }, barra).place : ''
  const fichas: string[] = []
  while (partes.length >= 3 && [eu, outro].includes(partes[0]) && fichas.length < 4) {
    const [nome, ficha] = partes.splice(0, 2)
    const segura = fichaSegura(ficha, barra, DUPLA_GENTE_BICHO_3112 === 'public' && humano === nome ? nome : undefined)
    if (segura) fichas.push(nome, segura)
  }
  // A história pode pôr quem escuta em ação: 'Lila wants to jump' enquanto Orim fala. A cena pedida fica, com o mesmo crivo.
  const inteira = partes.join(', ')
  const olhar = [eu, outro].map(n => ' while ' + n + ' watches').find((s, i) => inteira.endsWith(s) && inteira.startsWith([outro, eu][i] + ' ')) ?? '' // a direção da casa mostra quem olha
  const pedida = olhar ? inteira.slice(0, -olhar.length) : inteira
  const conferir = (a: string, b: string) => {
    const mista = DUPLA_GENTE_BICHO_3112 === 'public' && humano
    const g = gesto3112(pedida, a, b, s => barra(s) || (mista === a && apoioAnimal3112(s)), contexto + ' ' + lugar)
    if (mista && [a + ' ' + b, b + ' ' + a].some(par => g.toLowerCase().includes(par.toLowerCase()))) return ''
    return g === a + ' talks to ' + b ? '' : g + olhar
  }
  const acao = (pedida.startsWith(outro + ' ') && conferir(outro, eu)) || conferir(eu, outro) || eu + ' talks to ' + outro
  return [...fichas, acao, lugar, estilo].filter(Boolean).join(', ')
}

// A edição do Studio preserva a identidade da ficha aprovada. O servidor ainda
// confere o roteiro completo, inclusive quando o texto chega colado, sem origem.
export function preservarFichas3112(roteiro: string, aprovado?: string) {
  if (!aprovado || aprovado === roteiro || !/; (?:listener|place|stays|life|insert|corner) /.test(aprovado)) return roteiro
  const fichas = new Map<string, string>()
  const marca = /\[Pexels:\s*([^\]]+)\]/gi
  const pares = /^((?:[\p{L}.'’-]+ ){0,2}[\p{L}.'’-]+),\s*((?:a|an|the) [^,;]+),\s*/iu
  function ler(cena: string, gravar: boolean) {
    let prefixo = ''
    for (let i = 0; i < 2; i++) {
      const m = pares.exec(cena)
      if (!m) break
      const [trecho, nome, ficha] = m
      cena = cena.slice(trecho.length)
      if (gravar && !fichas.has(nome)) fichas.set(nome, ficha)
      const original = fichas.get(nome)
      if (!original) return prefixo + trecho + cena
      const [base] = original.split(/ with /i)
      const roupa = ficha.split(/ with /i)[1]
      const troca = roupa && fichaSegura(base + ' with ' + roupa, () => false)
      prefixo += nome + ', ' + (troca && troca !== base ? troca : original) + ', '
    }
    return prefixo + cena
  }
  for (const m of aprovado.matchAll(marca)) ler(m[1], true)
  if (fichas.size !== 2) return roteiro
  return roteiro.replace(marca, (trecho, cena: string) => {
    const segura = ler(cena, false)
    return segura === cena ? trecho : '[Pexels: ' + segura + ']'
  })
}
