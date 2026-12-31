// A câmera muda as imagens, nunca o roteiro de quatro falas.
export const cameraAmbiente3112 = (movimento: boolean, ensaio: boolean, campo: unknown) =>
  movimento && ensaio && campo === 'ambiente'

const vida = [
  'rain runs down the window', 'steam rises from the kettle', 'curtains move in the breeze',
  'rain taps the window', 'shadows move across the wall', 'the clock pendulum swings',
  'a candle flame flickers', 'dust drifts in the light', 'leaves sway in the breeze',
  'steam curls above the stove', 'water ripples in the pond', 'waves roll onto the beach',
  'snow falls outside the window', 'clouds drift across the sky', 'the ceiling fan turns slowly',
]
const frase = { type: ['string', 'null'], pattern: '^[a-z]+( [a-z]+){2,7}$' }
export const camposAmbiente3112 = {
  life: { type: ['string', 'null'], enum: [...vida, null] },
  insert: frase, insert_line: { type: 'integer', enum: [2, 3] }, corner: frase,
}
export const pedirAmbiente3112 = ' At the root include "life" (one visible background motion, 3-7 words), "insert" (a single unoccupied detail or object mentioned in line 2 or 3, 3-8 words), "insert_line" (2 or 3, matching that line), and "corner" (another spot in this same place, 3-8 words). Use plain lowercase English. No people, body parts, brands, lettering or added characters. Use null for unsupported details. The four shots in the JSON are four uninterrupted lines of dialogue.'

// Só substantivos inanimados e modificadores concretos. Uma cena colada passa pela mesma leitura.
const substantivos = new Set(('hallway corridor door doorway entrance apartment room kitchen bakery cafe office window table shelf counter sofa couch chair corner wall floor rug sink stove oven fridge cupboard pantry stairs staircase garden porch river bank bridge park shore tree bench path roof workshop shop street beach forest ' +
  'plate platter crumbs frosting icing cake candle candles bowl dish key box lamp clock tin kettle cup mug glass spoon pie dough cheese bread cookie cookies book basket curtain curtains handle lock light shadow puddle moon sky rain water steam vase flowers pot pan tray napkin mat bag pillow blanket carpet mirror fireplace').split(' '))
const detalhes = new Set('the an a of in on at by near beside behind beyond along under above next to inside from with same empty open closed dark quiet narrow long deep wooden bright warm cold low high tall far front back red white yellow blue orange green black brown gray silver gold brass metal round large small ceramic glass dim lit cracked half broken locked clean striped birthday chocolate vanilla living dining night'.split(' '))
const local = /^(?:in|at|on|by|near|beside|behind|under|next to|along|inside) /
const locais = /\b(?:apartment|kitchen|bakery|cafe|office|garden|park|beach|forest|workshop|shop|street)\b/g
export type Ambiente3112 = { life: string; insert: string; insert_line: 2 | 3 | null; corner: string }
type Dados = Partial<Record<keyof Ambiente3112, unknown>>
export function lerAmbiente3112(d: Dados, barra: (s: string) => boolean = () => false): Ambiente3112 {
  const trecho = (s: unknown, canto: boolean) => {
    if (typeof s !== 'string' || s.length > 78 || !/^[a-z]+( [a-z]+){2,7}$/.test(s) || barra(s)) return ''
    const ws = s.split(' ')
    if (canto && !local.test(s)) return ''
    if (!substantivos.has(ws[ws.length - 1]) || !ws.every(p => detalhes.has(p) || substantivos.has(p))) return ''
    return s
  }
  const life = typeof d.life === 'string' && vida.includes(d.life) && !barra(d.life) ? d.life : ''
  const linha = d.insert_line === 2 || d.insert_line === 3 ? d.insert_line : null
  const insert = linha ? trecho(d.insert, false) : ''
  return { life, insert, insert_line: insert ? linha : null, corner: trecho(d.corner, true) }
}
export function marcarAmbiente3112(a: Ambiente3112) {
  return (a.life ? '; life ' + a.life : '') + (a.insert ? '; insert ' + a.insert_line + ' ' + a.insert : '') + (a.corner ? '; corner ' + a.corner : '')
}
export function extrairAmbiente3112(t: string, barra?: (s: string) => boolean) {
  const [cena, ...partes] = t.split(/;\s*(?=(?:life|insert|corner)\b)/i)
  const campo = (nome: string) => partes.find(p => p.startsWith(nome + ' '))?.slice(nome.length + 1).trim()
  const m = /^([23]) (.+)$/.exec(campo('insert') ?? '')
  return { cena, dados: lerAmbiente3112({ life: campo('life'), corner: campo('corner'), insert_line: Number(m?.[1]), insert: m?.[2] }, barra) }
}

export function citaObjeto3112(objeto: string, texto: string) {
  const principal = objeto.split(/ (?:of|in|on|at|by|near|beside|behind|beyond|along|under|above|next|inside|from|with) /)[0].split(' ').at(-1)
  return !!principal && (texto.toLowerCase().match(/[a-z]+/g) ?? []).some(p => p.replace(/s$/, '') === principal.replace(/s$/, ''))
}

export function ambienteDoFilme3112(marcas: { extras?: Ambiente3112 }[], fixos: { place: string; stays: string[] }, textos: string[]) {
  const dados = marcas.flatMap(m => m.extras ? [m.extras] : [])
  const life = dados.find(a => a.life)?.life ?? ''
  const canto = dados.find(a => a.corner)?.corner ?? ''
  const onde: string[] = fixos.place.match(locais) ?? []
  const corner = (canto.match(locais) ?? []).some(p => onde.length && !onde.includes(p)) ? '' : canto
  const insercao = dados.find(a => a.insert && a.insert_line && citaObjeto3112(a.insert, textos[a.insert_line - 1]))
  if (insercao) return { ...insercao, life, corner }
  // Um objeto da marca editada só vira detalhe se for citado por uma das falas centrais.
  for (const objeto of fixos.stays) for (const n of [2, 3] as const) {
    if (!citaObjeto3112(objeto, textos[n - 1])) continue
    const candidato = lerAmbiente3112({ insert: objeto, insert_line: n })
    if (candidato.insert) return { ...candidato, life, corner }
  }
  return { life, corner, insert: '', insert_line: null }
}

export function enquadrarAmbiente3112(a: Ambiente3112, k: number, fala: string, outro: string) {
  return [
    'Very wide establishing shot of the whole location. Both characters small in frame. Slowly glide forward. Begin the first line within 0.6 seconds.' + (a.life ? ' Background motion: ' + a.life + '.' : ''),
    `Over-the-shoulder close-up of ${fala}, with ${outro}'s shoulder at the edge and the surroundings softly blurred behind.`,
    (a.corner ? `Track ${fala} moving on the same side to a different spot ${a.corner}. ` : '') + `Side view with ${fala} in the foreground and ${outro} visible in the background.`,
    'Fresh high three-quarter angle, both together with the surroundings clearly visible.',
  ][k]
}

export type Corte3112 = { fala: number; segundos: number; tipo: 'inicio' | 'aproxima' | 'detalhe' | 'volta' }
export function cortes3112(tempos: readonly number[], a: Ambiente3112) {
  const cortes: Corte3112[] = []
  tempos.forEach((d, i) => {
    const fala = i + 1
    if (a.insert && a.insert_line === fala) {
      const detalhe = d >= 4 ? 1.5 : 1
      const antes = Math.ceil(d - detalhe) / 2
      cortes.push({ fala, segundos: antes, tipo: 'inicio' }, { fala, segundos: detalhe, tipo: 'detalhe' },
        { fala, segundos: d - detalhe - antes, tipo: 'volta' })
    } else if (!a.insert && i === 0) {
      cortes.push({ fala, segundos: 1.5, tipo: 'inicio' }, { fala, segundos: d - 1.5, tipo: 'aproxima' })
    } else cortes.push({ fala, segundos: d, tipo: 'inicio' })
  })
  return cortes
}

// O juiz lê cada corte com a fala correspondente. Uma fala repartida não vira três narrações.
export function planosAmbiente3112(linhas: readonly string[], cortes: readonly Corte3112[], falas: readonly string[]) {
  return linhas.map((prompt, i) => {
    const fala = cortes[i].fala
    return { prompt, fala: falas[fala - 1] ?? '', junta: cortes.filter(c => c.fala === fala).length > 1 }
  })
}

export function linhasAmbiente3112(cortes: Corte3112[], a: Ambiente3112, linhas: string[], nomes: string[]) {
  let t = 0
  return cortes.map(({ fala, segundos, tipo }, i) => {
    const inicio = t
    t += segundos
    const nome = nomes[fala - 1]
    const duracao = cortes.filter(c => c.fala === fala).reduce((s, c) => s + c.segundos, 0)
    const audio = duracao > segundos ? `One continuous line across the cuts from ${inicio} to ${inicio + duracao} s. ` : ''
    const texto = tipo === 'inicio' ? audio + linhas[fala - 1]
      : tipo === 'detalhe' ? `Insert only: ${a.insert}. No characters, faces, mouths, reflections or lettering in frame. Continue the same voice off screen without a pause or new words.`
      : (tipo === 'volta' ? 'Cut back to the same speaker in a tighter framing.' : 'Move closer to the speaker in a medium shot.') +
        ` ${nome} finishes the same uninterrupted line in lip sync, preserving pose and screen side. No new dialogue.`
    return `${inicio}-${t} s (shot ${i + 1}, hard cut): ${texto}`
  })
}
