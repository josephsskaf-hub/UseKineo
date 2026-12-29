// KINEO-ELENCO-DO-AUTOR-2912. A pista é prova visual. A ideia pode dar a ficha,
// mas não basta para pôr alguém em cena. A narração nunca fornece aparência.
import { ESPECIES_DA_FOLHA, type FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { ateACena2612, ehPalavraDeGente2612 } from '@/lib/cinematic/fichaLimpa2612'
import { generoDoPapel } from '@/lib/cinematic/elencoSemantico'
import { identidadeDeObra2511 } from '@/lib/cinematic/elencoEFigurino2411'
import { figuraConhecida } from '@/lib/cinematic/personagemAjuste'
import { figuraConhecidaJuiz } from '@/lib/cinematic/juizFicha'
import { mentionsRealPerson } from '@/lib/hollywood/realPeople'
import { APOSTO_DO_AUTOR_2912 } from '@/lib/cinematic/retratoFiel2612'

export const ELENCO_DO_AUTOR_2912: 'off' | 'casa' | 'public' = 'casa'

type Entrada = {
  casa: boolean
  segmentos: readonly { pexelsQuery?: string | null; voiceover?: string }[]
  ideia?: unknown
  lugares?: readonly string[]
}
const chave = (s: string) => s.normalize('NFC').toLowerCase()
const nome = /(?<![\p{L}\p{N}'’-])(?:\p{Lu}[\p{Ll}\p{M}]+(?:['’-]\p{Lu}?[\p{Ll}\p{M}]+)?(?: +\p{Lu}[\p{Ll}\p{M}]+){0,2}|[\u05d0-\u05ea]{2,15})(?![\p{L}\p{N}'’-])/gu
const naoNome = /^(?:the|this|that|there|here|it|he|she|they|we|you|his|her|meet|old|young|in|on|at|by|then|now|and|or|but|one|every|someone|monday|tuesday|wednesday|thursday|friday|saturday|sunday|paris|kineo|apple|amazon|google|god|lord|allah|yahweh|jehovah|el|la|un|una|ella|ele|ela|uma|le|une|elle|il|der|die|das|ein|eine|он|она|הוא|היא)$/iu
const artigo = /^(?:a|an|the|un|una|uno|el|la|um|uma|o|une|le|il|lo|ein|eine|der|die|das)\s+/iu
const copula = /^\s+(?:is|es|é|est|ist|è|это|הוא|היא|[—–])\s+/iu
const naoPessoa = /(?<!\p{L})(?:city|town|village|place|day|brand|company|corporation|agency|organization|logo|product|building|shop|statue|portrait|photo|painting|book|school|street|museum|ciudad|cidade|ville|stadt|città|город|עיר|marca|marque|marke|бренд|מותג)(?!\p{L})/iu
const profissao = /(?<!\p{L})(?:tailor|carpenter|florist|mechanic|gardener|musician|violinist|watchmaker|photographer|potter|weaver|blacksmith|mailman|courier|barista|firefighter|architect|journalist|reporter|magician|diver|boxer|skater|pad[ae]ir[oa]|pescador[a]?|panader[oa]|maestr[oa]|médic[oa]|professor[a]?|artista|boulanger|boulangère|pêcheur|pêcheuse|médecin|bäcker|bäckerin|fischer|fischerin|arzt|ärztin|donna|uomo|panettier[ae]|pescatore|ragazz[oa]|мужчина|женщина|пекарь|рыбак|врач|девочка|мальчик|старик|אישה|איש|אופה|דייג|רופא|רופאה|ילד|ילדה)(?!\p{L})/iu
const animal = new RegExp('(?<![\\p{L}-])(?:' + ESPECIES_DA_FOLHA.animais + '|pigeon|hound|retriever|gato|gata|cão|cachorro|perro|chien|chat|hund|katze|cane|gatto|кот|собака|כלב|חתול)(?![\\p{L}-])', 'iu')
const criatura = new RegExp('(?<![\\p{L}-])(?:' + ESPECIES_DA_FOLHA.criaturas + ')(?![\\p{L}-])', 'iu')
const nucleo = (d: string) => d.split(/\s+(?:with|wearing|dressed|in|from|of|com|de|con|en|avec|aux|mit|im|с|в|עם)(?!\p{L})/iu)[0]
// Também vale o retrato entre parênteses sem profissão. Cor ou tamanho
// isolados não distinguem uma pessoa de um objeto.
const corpo = /(?<!\p{L})(?:hair|beard|freckles|braids?|moustache|bald|bearded|cabelos?|barba|pelo|cabello|cheveux|barbe|haare|bart|capelli|волосы|борода|שיער|זקן)(?!\p{L})/iu

// Mesma régua dos verbos de cena da ficha limpa, mais ações que ali não
// delimitam uma frase (p.ex. "pulls one loaf") e verbos das pistas locais.
const verbo = /^(?:pulls|carves|stands?|sits?|walks?|runs?|bends?|kneels?|holds?|hands?|bakes?|waves?|smiles?|looks?|carries|sails?|plays?|watches|stirs?|turns?|fixes|repairs|ties|cuts|wears|opens?|jumps?|picks|lifts?|reaches|pours|laughs|paints?|draws?|writes?|reads?|dances?|sings?|swims?|walk(?:ing)|running|standing|sitting|holding|carrying|baking|waving|smiling|pulling|camina|cammin[ao]|sorri|sonríe|sourit|sorride|anda|caminha|corre|abre|levanta|segura|sostiene|marche|court|tient|ouvre|geht|läuft|steht|lächelt|hält|öffnet|porta|apre|идёт|идет|бежит|несёт|несет|улыбается|держит|открывает|הולך|הולכת|מחזיק|מחזיקה|פותח|פותחת|מחייך|מחייכת)(?!\p{L})/iu
function acao(resto: string): boolean {
  const t = resto.replace(/^[\s,]+/u, '').replace(/^(?:(?:and|e|y|et|und|и)\s+(?:\p{Lu}\p{Ll}+\s+)?)?(?:(?:is|are|now|then|slowly|gently|quietly)\s+)*/u, '')
  return /^\p{L}/u.test(t) && (verbo.test(t) || ateACena2612('X ' + t.split(/[.,!?;:]/u)[0]) === 'X')
}

/** Só recorta. Não normalizar espaços, acentos ou maiúsculas da ficha. */
function aposto(resto: string, semArtigo: boolean) {
  const parenteses = /^\s*\(([^()[\]\n]{2,220})\)/u.exec(resto)
  if (parenteses) return { descricao: parenteses[1].trim(), depois: resto.slice(parenteses[0].length) }
  const inicio = /^(?:,\s+)/u.exec(resto) ?? copula.exec(resto)
  if (!inicio) return null
  const t = resto.slice(inicio[0].length)
  if (!semArtigo && !artigo.test(t)) return null
  const parte = /^[^,.;:!?…()[\]\n]{2,220}(?=[,.;:!?…()[\]\n]|$)/u.exec(t)?.[0]
  if (!parte) return null
  const descricao = ateACena2612(parte).trim()
  return { descricao, depois: t.slice(descricao.length) }
}

function ficha(n: string, descricao: string): FichaDePersonagem | null {
  const papel = nucleo(descricao.replace(artigo, ''))
  if (!papel || naoPessoa.test(descricao)) return null
  const bicho = animal.exec(papel)?.[0], ser = criatura.exec(papel)?.[0]
  const gente = ehPalavraDeGente2612(papel.replace(/\d+/gu, '')) || profissao.test(papel) || (!bicho && !ser && corpo.test(descricao))
  if (!gente && !bicho && !ser) return null
  const genero = gente ? generoDoPapel(papel) : null
  const canonica = n + ', ' + descricao
  const f: FichaDePersonagem = { nome: n, nucleo: gente ? n.split(' ').pop()! : chave((bicho ?? ser)!), tipo: gente ? 'humano' : bicho ? 'animal' : 'criatura',
    canonica, origem: 'autor', protagonista: false, genero: genero === 'male' ? 'man' : genero === 'female' ? 'woman' : null }
  return Object.assign(f, { [APOSTO_DO_AUTOR_2912]: descricao })
}

export function lerElencoDoAutor2912(a: Entrada): FichaDePersonagem[] {
  if (ELENCO_DO_AUTOR_2912 === 'off' || (ELENCO_DO_AUTOR_2912 === 'casa' && !a.casa)) return []
  const pistas = a.segmentos.map((s) => s.pexelsQuery ?? '')
  const ideia = typeof a.ideia === 'string' ? a.ideia : ''
  const descritos = new Map<string, FichaDePersonagem>(), aparicoes = new Map<string, Set<number>>(), agem = new Map<string, Set<number>>()
  const nomesNaPista = pistas.map(() => new Set<string>())
  const vetados = new Set((a.lugares ?? []).map(chave))
  for (const [i, texto] of [...pistas, ideia].entries()) {
    for (const m of texto.matchAll(nome)) {
      const n = m[0], k = chave(n)
      if (n.length > 40 || vetados.has(k) || naoNome.test(n.split(' ')[0])) continue
      const resto = texto.slice(m.index! + n.length, m.index! + n.length + 300)
      const d = aposto(resto, /^[\p{Script=Cyrillic}\p{Script=Hebrew}]/u.test(n))
      if (d) {
        const f = ficha(n, d.descricao)
        if (f && (!descritos.has(k) || f.canonica.length > descritos.get(k)!.canonica.length)) descritos.set(k, f)
      }
      if (i === pistas.length) continue
      const antes = texto.slice(Math.max(0, m.index! - 50), m.index)
      if (/(?:^|\s)(?:of|about|for|to|photo|portrait|poster|sign|mentions|remembers|named|without)\s+$/iu.test(antes)
        && !/(?:close[- ]?up|shot|view)\s+of\s+$/iu.test(antes)) continue
      if (!aparicoes.has(k)) aparicoes.set(k, new Set())
      aparicoes.get(k)!.add(i)
      nomesNaPista[i].add(k)
      if (acao(d?.depois ?? resto)) {
        if (!agem.has(k)) agem.set(k, new Set())
        agem.get(k)!.add(i)
      }
    }
  }
  const textos = [...pistas, ideia].map((texto) => ({ texto }))
  // Em empate, a primeira aparição na tela, mesmo que a ficha venha da ideia.
  return [...aparicoes].sort(([, a], [, b]) => b.size - a.size).flatMap(([k]) => {
    const f = descritos.get(k)
    if (!f || !agem.has(k) || figuraConhecida(f.nome) || figuraConhecidaJuiz(f.nome)
      || mentionsRealPerson(f.nome) || identidadeDeObra2511(f.nome, textos)) return []
    // Campo de continuação, nunca texto da ficha. Só o pronome sujeito da
    // ação que a pista atribui a este nome, sem outro nome e sem divergência.
    if (f.tipo === 'humano' && !f.genero) {
      const pronomes = new Set<string>()
      for (const i of agem.get(k)!) {
        if (nomesNaPista[i].size !== 1) continue
        const fala = a.segmentos[i].voiceover ?? ''
        const m = /^(?:(?:before|after|at|in|on|by)\s+[^,.!?]{1,30},\s*)?(she|he)\s+(\p{L}{2,30})(?!\p{L})/iu.exec(fala.trim())
        if (m && new RegExp('(?<!\\p{L})' + m[2] + '(?!\\p{L})', 'iu').test(pistas[i])) pronomes.add(chave(m[1]))
      }
      if (pronomes.size === 1) f.genero = pronomes.has('she') ? 'woman' : 'man'
    }
    return [f]
  })
}
