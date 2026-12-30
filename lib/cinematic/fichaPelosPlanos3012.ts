// Antes de 'all' — prazo: descontar o tempo gasto da edição e evitar folhas faturadas após o descarte por atraso.
// Antes de 'all' — menores: cobrir escritas não latinas e indicações indiretas de idade.
// Antes de 'all' — pessoas reais: impedir fichas de figuras vivas ou históricas além das reconhecidas hoje.
// Antes de 'all' — nudez: cobrir lingerie e exposição implícita mesmo em textos longos e moderar a imagem da folha.
import { mentionsRealPerson } from '@/lib/hollywood/realPeople'
import { figuraNaReferencia2511, textoDizMenor2511 } from './referenciaUnica2411'
import { generoPeloNome } from './fichaSemContradicao2412'
import { PESSOAS_DA_FOLHA, PERSONAGEM_MAX_PERSONAGENS, type FichaDePersonagem } from './folhaDePersonagem'
import { PALAVRAS_DE_PLANO_ESCRITO_2412 } from './planoPorParte2412'
import { epocaDaHistoria } from './elencoEpoca'
import { lugarDoPedido } from './pessoaDoPedido'

export const FICHA_PELOS_PLANOS_3012: 'off' | 'internal' | 'all' = 'internal'
export const ligada3012 = (casa: boolean, modo: 'off' | 'internal' | 'all' = FICHA_PELOS_PLANOS_3012) =>
  modo === 'all' || (modo === 'internal' && casa)

// O marcador precisa ter sujeito e predicado visíveis. Não completar pistas com a fala.
const papeis = new Set([...PESSOAS_DA_FOLHA.split('|'), ...(
  'scribe baker photographer carpenter smith blacksmith potter weaver tailor seamstress cook butcher vendor ' +
  'fisherwoman courier messenger watchmaker clockmaker lighthouse-keeper diver conductor mechanic cobbler shoemaker ' +
  'glassblower apprentice healer musician violinist pianist gardener sculptor surgeon historian archaeologist ' +
  'shopkeeper worker mapmaker cartographer perfumer beekeeper locksmith jeweler jeweller printer navigator').split(' ')])
const verbos = new Set(('sketches whispers prays greets bows places unrolls trims presses lifts scrapes brushes kneads rolls shapes slides sprinkles dusts scores cuts bakes ' +
  'mixes puts sets breaks tears carries holds turns flips watches checks ties knots pulls pushes catches grabs grips raises lowers ' +
  'pours tilts dips coats exposes covers uncovers reveals develops wipes polishes rinses cleans washes opens closes shuts adjusts ' +
  'loads unloads inserts removes wraps unwraps passes hands gives takes picks folds unfolds drops spreads draws writes paints ' +
  'marks signs seals stamps traces measures weighs fills empties stacks hangs pins tucks fastens carves slices taps touches rubs ' +
  'drags looks walks steps runs climbs kneels sits stands leans bends reaches smiles nods waves points examines inspects reads ' +
  'crosses enters leaves approaches returns lights blows sweeps stirs twists rotates balances threads sews stitches ' +
  'sorts gathers packs fits aligns tightens loosens winds swings spins cracks shakes aims focuses peers hammers builds throws weaves jumps sails unties hoists tosses descends repairs fixes peels grinds plants chisels paddles locks unlocks digs delivers').split(' '))
const normal = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const contem = (s: string, t: string) => (' ' + normal(s) + ' ').includes(' ' + normal(t) + ' ')
const traco = /\b(?:robe|cloak|coat|jacket|apron|shirt|vest|uniform|tunic|sleeves|dress|suit|hood|hat|cap|scarf|hair|braid|beard|eyes|scar|freckles|glasses|boots|gloves|skirt|sweater|veil|shawl|armor|armour|overalls|trousers|belt|bald|bearded|haired)\b/i
const naoHumano = /\b(?:paws?|tail|fur|feathers?|wings?|bark|kitten|puppy|beak|snout|robot|cat|dog|fox|otter|horse|bear|bird|animal|statue|portrait|painting|doll|toy|puppet)\b/i
const oficio = /^(?:an?|the)\s+((?:[\p{L}-]+\s+){0,4})([\p{L}-]+)$/iu
const nome = /^\p{Lu}\p{Ll}{1,24}(?:[- ]\p{Lu}\p{Ll}{1,24})?$/u

// Para um ofício desconhecido, movimento sozinho não basta. Exigir gesto deliberado,
// ou roupa/traço humano no sujeito. O mesmo sujeito ainda precisa agir em outro bloco.
function evidenciaHumana(sujeito: string, acao: string): boolean {
  return traco.test(sujeito) || /^(?:unrolls|kneads|stitches|sews|writes|reads|sketches|carves|chisels|nods|kneels|smiles|whispers|prays|greets|bows|inspects)$/.test(acao)
}

function agente(frase: string) {
  if (/\b(?:often|usually|always|sometimes|every day|for a living|by trade|in general)\b/i.test(frase)) return null
  const acao = [...frase.matchAll(/\b[a-z]+\b/g)].find(m => verbos.has(m[0]))
  if (!acao) return null
  const sujeito = frase.slice(0, acao.index).trim().replace(/(?:^|\s)\w+ly$/, '').replace(/[, ]+$/, '')
  const cabeca = sujeito.split(/,|\s+(?:in|with|wearing|dressed|clad)\s/i, 1)[0]
  const detalhe = sujeito.slice(cabeca.length)
  const papel = oficio.exec(cabeca)
  const chave = (papel?.[2] ?? cabeca).toLowerCase()
  const desconhecido = !!papel && !papeis.has(chave)
  if (desconhecido && (/s$/.test(chave) || /\b(?:boat|ship|train|car|machine|camera|knife|clock|pen|crowd|team|group|flock|pair|herd|of)\b/i.test(cabeca))) return null
  if (papel ? papel[1].trim().split(/\s+/).some(w => papeis.has(w.toLowerCase())) : !nome.test(cabeca)) return null
  if (naoHumano.test(sujeito) || /\b(?:hands?|fingers?|crowd|group|other|another|second|different|no|not|never|every|each|can|may|must|will|would|who|that|and then)\b/i.test(sujeito)) return null
  if (detalhe && !traco.test(sujeito) && !/,\s*(?:an? )?(?:man|woman)\b/i.test(detalhe)) return null
  const genero = papel ? (chave === 'woman' || chave === 'man' ? chave : null) : generoPeloNome(cabeca)
  return { chave, sujeito, nome: papel ? chave : cabeca, genero, humano: desconhecido ? evidenciaHumana(sujeito, acao[0]) : !!papel || !!genero ||
    /^(?:Mara|Nia|Ivo|Lina|Nora|Mira)$/.test(cabeca) || traco.test(sujeito) || /\b(man|woman)\b/i.test(sujeito),
    trecho: frase.slice(0, acao.index! + acao[0].length) }
}

type Plano = { imagem: string; fala: string; cena: number; parte: number | null }
type Bloco = { planosCurtos: readonly { cenaIndice: number; prompt: string }[] }
export type Pessoa3012 = { ficha: FichaDePersonagem; cenas: Set<number>; partes: Set<number>; blocos: number[] }

/** Conta apenas ações do marcador que sobreviveram à montagem. Uma parte repetida
 * pelo corte de voz não é uma nova descrição escrita. A foto é da abertura da cena. */
export function fichasPelosPlanos3012(planos: readonly Plano[], elenco: readonly FichaDePersonagem[],
  pedido: string, montar: () => readonly Bloco[]): Pessoa3012[] {
  const vagas = PERSONAGEM_MAX_PERSONAGENS - elenco.length
  if (vagas <= 0) return []
  const historia = [pedido, ...planos.map(p => p.fala), ...planos.map(p => p.imagem)].join('\n')
  if (mentionsRealPerson(historia) || textoDizMenor2511(historia) || /\b(?:Einstein|Marie Curie|Leonardo da Vinci|Nikola Tesla)\b/i.test(historia)) return []
  const fala = planos.map(p => p.fala).join(' ')
  const atores = new Map<string, Array<NonNullable<ReturnType<typeof agente>> & { plano: Plano }>>()
  for (const plano of planos) {
    const imagem = plano.imagem.trim().replace(/\s+/g, ' ')
    if (normal(imagem).split(' ').length < PALAVRAS_DE_PLANO_ESCRITO_2412 || contem(fala, imagem) ||
      (normal(plano.fala).split(' ').length >= 5 && contem(imagem, plano.fala))) continue
    for (const frase of imagem.split(/(?:[.;]|,\s*(?:while|as)|\bwhile\b)\s*/i)) {
      const a = agente(frase.trim().replace(/^(?:(?:medium|wide|tight|close|tracking|overhead|low.angle) (?:shot|view)|close.up)(?: of| shows|:|,)?\s+/i, ''))
      if (!a || elenco.some(f => contem(f.nome, a.chave) || contem(f.nucleo, a.chave) || contem(f.canonica, a.chave))) continue
      const lista = atores.get(a.chave) ?? []
      lista.push({ ...a, plano })
      atores.set(a.chave, lista)
    }
  }
  let blocos: readonly Bloco[] | undefined
  const resultado: Pessoa3012[] = []
  for (const [chave, lista] of atores) {
    if (lista.length < 2 || !lista.some(a => a.humano)) continue
    if (figuraNaReferencia2511({ nome: lista[0].nome, canonica: lista[0].sujeito }, historia)) continue
    blocos ??= montar()
    const vistos = new Set<number>()
    for (const a of lista) {
      const b = blocos.findIndex(b => b.planosCurtos.some(p => p.cenaIndice === a.plano.cena && contem(p.prompt, a.trecho)))
      if (b >= 0) vistos.add(b)
    }
    if (vistos.size < 2) continue
    const { nome, sujeito, genero } = lista[0]
    const contexto = pedido + '\n' + fala + '\n' + lista[0].plano.imagem
    const data = epocaDaHistoria(contexto)
    const epoca = data?.ano ?? data?.rotulo ?? contexto.match(/\b(?:medieval|ancient (?:Rome|Egypt|Greece|Pompeii)|Roman|Victorian|Renaissance|Edwardian|\d{1,2}(?:st|nd|rd|th)[ -]century|\d+ (?:BC|AD))\b/i)?.[0]
    const cidade = contexto.match(/\b(?:in|of|at|near) (?:ancient |medieval )?(\p{Lu}\p{Ll}{2,}(?: \p{Lu}\p{Ll}+)?)(?=[ .,\n]|$)/u)?.[1]
    const lugar = cidade ?? lugarDoPedido(pedido) ?? lugarDoPedido(lista[0].plano.imagem)
    const onde = [epoca, lugar && !String(epoca).includes(lugar) ? lugar : null].filter(Boolean).join(', ')
    const canonica = sujeito + (onde ? ', period clothing and appearance (' + onde + ')' : '')
    const ficha: FichaDePersonagem = { nome, nucleo: chave, canonica, genero, tipo: 'humano', origem: 'autor', protagonista: !elenco.length && !resultado.length }
    resultado.push({ ficha, blocos: [...vistos], cenas: new Set(lista.filter(a => planos.find(p => p.cena === a.plano.cena) === a.plano).map(a => a.plano.cena)),
      partes: new Set(lista.flatMap(a => a.plano.parte === null ? [] : [a.plano.parte])) })
    if (resultado.length >= vagas) break
  }
  return resultado
}
