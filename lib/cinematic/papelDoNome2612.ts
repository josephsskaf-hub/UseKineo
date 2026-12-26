// KINEO-PAPEL-DO-NOME-2612 — "a young man named Ali walks along a dusty path": o "man" é o Ali, e a conferência de quem está na cena punha junto o outro personagem, "the man". A foto e o filme saíam com dois
// rapazes iguais (filme de cliente, 26/12). A palavra que já descreve alguém COM nome não apresenta mais ninguém: aqui ela sai da cópia em que se procura o personagem sem nome. Sobrou outra ("a man in a
// black cloak"), ele está na cena. Texto puro: o plano que vai ao motor não muda.
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'

export type ModoPapelDoNome2612 = 'off' | 'public'
export const PAPEL_DO_NOME_2612: ModoPapelDoNome2612 = 'public'

type Pessoa = Pick<FichaDePersonagem, 'nome' | 'nucleo'>
const escapa = (s: string) => s.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&')
export const temNomeProprio2612 = (f: Pick<FichaDePersonagem, 'nome'>): boolean => /^\p{Lu}/u.test(f.nome) && !/^(?:The|A|An|O|Os|As|El|La|Los|Las|Der|Die|Das|Le|Les|Un|Una|Um|Uma)\s/u.test(f.nome)
/** Um nome pode vir inteiro ou pela primeira parte ("Ali Hassan" → "Ali"). */
const grafias = (nome: string): string[] => [...new Set([nome, ...nome.split(/\s+/).filter((w) => /^\p{Lu}[\p{L}'’-]{1,}$/u.test(w))])].sort((a, b) => b.length - a.length)

const ADJ = "(?:[\\p{Ll}'’-]+,?\\s+){0,6}?", CHAMADO = '(?:named|called|known\\s+as|nicknamed|by\\s+the\\s+name\\s+of|whose\\s+name\\s+is|chamad[oa]|de\\s+nome|llamad[oa]|de\\s+nombre|namens|genannt|nommée?|appelée?|di\\s+nome|chiamat[oa])'
/** Antes do nome, isto diz que ele é só o ponto de referência: "Next to Ali, a man in a black cloak waits" são dois. */
const REFERENCIA = /(?:^|[^\p{L}])(?:to|beside|behind|near|with|facing|toward|towards|before|after|from|at|by|past|against|around|over|above|opposite|like|unlike|without|and|or|ao|do|da|de|com|perto|junto|atrás|para|e|al|del|con|cerca|detrás|hacia|y|neben|hinter|mit|vor|zu|bei|und|avec|près|derrière|vers|et)\s+(?:the\s+)?$/iu

/** O que um aposto diz depois da palavra: nada, ou "in a white tunic", "with a grey beard", "in his thirties". Termina em roupa, cor, traço ou idade; qualquer outro fim ("in black ran past the alley") pode ser outra pessoa agindo. */
const FIM_DE_APOSTO = 'tunic|robes?|cloak|coat|jacket|shirt|t-shirt|blouse|dress|skirt|suit|tie|vest|sweater|hoodie|cardigan|uniform|armou?r|cape|hood|hat|cap|turban|helmet|scarf|gloves|boots|shoes|sandals|jeans|trousers|pants|shorts|apron|gown|kimono|clothes|clothing|rags|glasses|mask|crown|beard|mustache|moustache|hair|eyes|face|skin|build|curls|braids|scar|freckles|smile|lamp|lantern|bag|backpack|cane|stick|sword|black|white|red|blue|green|yellow|brown|gr[ea]y|gold|silver|purple|orange|pink|beige|teens|twenties|thirties|forties|fifties|sixties|seventies|eighties|old'
const E_APOSTO = new RegExp('^(?:\\s+from\\s+(?:the\\s+)?\\p{L}+|\\s+(?:in|with|wearing|dressed|of|from|holding|carrying|facing)\\s+[^.,;:!?()]*?(?:' + FIM_DE_APOSTO + '))?\\s*$', 'iu')

/** O texto sem as palavras que só dizem o que alguém com nome é. `nucleo` = a palavra do personagem sem nome ("man"). */
export function semPapelDeQuemTemNome2612(texto: string, nucleo: string, elenco: readonly Pessoa[], modo: ModoPapelDoNome2612 = PAPEL_DO_NOME_2612): string {
  const nomes = elenco.filter(temNomeProprio2612).flatMap((f) => grafias(f.nome))
  if (modo !== 'public' || !nomes.length || !nucleo.trim()) return texto
  const N = '(?:' + nomes.map(escapa).join('|') + ')(?![\\p{L}\\p{N}])', K = '(?<![\\p{L}\\p{N}])' + escapa(nucleo) + '(?![\\p{L}\\p{N}])', tira = (m: string) => m.replace(new RegExp(K, 'giu'), '—')
  // só UMA palavra é dele: a mais perto do nome. "A man in black approaches a young man named Ali": o de preto fica
  const tiraPrimeira = (m: string) => { const x = new RegExp(K, 'iu').exec(m); return x ? m.slice(0, x.index) + '—' + m.slice(x.index + x[0].length) : m }
  let t = texto
  // "a young man named Ali", "a man in a white tunic called Ali"
  t = t.replace(new RegExp(K + '(?:\\s+(?:in|with|wearing|de|com|con|mit|en|avec)\\s+(?:(?!' + K + ')[^.,;:!?]){1,50}?)?,?\\s+' + CHAMADO + '\\s+' + N, 'giu'), (m) => (new RegExp(CHAMADO + '\\s+' + N, 'u').test(m) ? tira(m) : m))
  // "the young man Ali", "King Ali"
  t = t.replace(new RegExp(K + '\\s+' + N, 'giu'), (m: string, i: number, toda: string) => { const segue = toda.slice(i + m.length); return new RegExp('\\s' + N, 'u').test(m) && (/^\s*(?:[.,;:!?)'’]|$|and\s|(?:is|was)\s|\p{Ll}+ing\s)/u.test(segue) || (/^\s+\p{Ll}+s(?![\p{L}])/u.test(segue) && !/^\s+\p{Ll}+s\s+(?:\p{Ll}+\s+)?\p{Ll}{2,}s(?:\s|[.,]|$)/u.test(segue))) ? tira(m) : m }) // o nome é quem age logo depois; "The man Ali met yesterday returns" fala de outro homem
  // a nossa própria ficha: `Ali, exactly as the author wrote: "young man in white"`, "Ali, as the request describes: a young man, …"
  t = t.replace(new RegExp('(?<![\\p{L}\\p{N}])' + N + ',\\s+(?:exactly\\s+as\\s+the\\s+author\\s+wrote|as\\s+the\\s+request\\s+describes)[^:.]{0,20}:\\s*(?:"[^"\\n]{1,200}"|[^.;\\n]{1,200})', 'gu'), tira)
  // "Ali is a young man", "Ali the merchant"
  t = t.replace(new RegExp('(?<![\\p{L}\\p{N}])' + N + '\\s+(?:(?:is|was|é|era|es|ist|war|est|était|è)\\s+(?:(?:now|once|still|already|just|only)\\s+)?(?:an?|the|um|uma|o|a|un|una|el|la|ein|eine|der|die|une|le)|the)\\s+' + ADJ + K, 'giu'), (m) => (new RegExp('^' + N, 'u').test(m) ? tira(m) : m))
  // "Ali, a young man in a white tunic, walks", "Ali (a young man)": o aposto fecha, e o nome não é só referência do lugar de outro
  t = t.replace(new RegExp('(?<![\\p{L}\\p{N}])' + N + '\\s*[,(]\\s*(?:(?:now|once|still|already)\\s+)?(an?|the|um|uma|o|a|un|una|el|la|ein|eine|der|die|une|le)\\s+' + ADJ + K + '([^.,;:!?()]{0,60})([.,;:!?)]|$)', 'giu'), (m, artigo: string, depois: string, fecha: string, i: number, toda: string) => {
    if (!new RegExp('^' + N, 'u').test(m) || REFERENCIA.test(toda.slice(Math.max(0, i - 24), i))) return m
    const segue = toda.slice(i + m.length)
    if (fecha === ',' && /^\s*(?:and|or|e|y|und|et)\s(?!(?:his|her|its|their)\s)/iu.test(segue)) return m // "Ali, the man, and a dog": uma lista
    if (!E_APOSTO.test(depois)) return m // "Ali, a man in black waves", "…ran past the alley": pode ser outro; fica como estava
    return tiraPrimeira(m)
  })
  return t
}
/** Este personagem sem nome divide a palavra com alguém de nome? Só aí a cópia é feita. */
export const textoParaAchar2612 = (texto: string, ficha: Pessoa, elenco: readonly Pessoa[]): string => (temNomeProprio2612(ficha) ? texto : [...new Set([ficha.nucleo, ficha.nome.replace(/^(?:the|an?)\s+/iu, '')])].filter(Boolean).reduce((t, k) => semPapelDeQuemTemNome2612(t, k, elenco), texto))

/** O bloco "Recurring characters" (sceneStyle) procura o papel por conta própria: aqui saem da lista os papéis cuja única citação nesta cena descreve quem tem nome. O nome vem do começo da ficha do
 *  protagonista ("Ali, a man in…") e dos outros do elenco que o texto escreve com maiúscula. */
export function semQuemSoEmprestaAPalavra2612<P extends { papel: string }>(visual: string, papeis: readonly P[], protagonista: string | null | undefined): P[] {
  const comMaiuscula = (papel: string) => papel.split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' '), doProtagonista = /^(\p{Lu}[\p{L}'’-]*(?:\s\p{Lu}[\p{L}'’-]*){0,3}),/u.exec(String(protagonista ?? ''))?.[1] ?? null
  const nomes = [doProtagonista, ...papeis.map((p) => comMaiuscula(p.papel)).filter((n) => new RegExp('(?<![\\p{L}\\p{N}])' + escapa(n) + '(?![\\p{L}\\p{N}])', 'u').test(visual))].filter((n): n is string => !!n && temNomeProprio2612({ nome: n })).map((nome) => ({ nome, nucleo: nome }))
  if (!nomes.length) return [...papeis]
  return papeis.filter((p) => { const k = p.papel.split(/\s+/).pop() ?? '', limpo = semPapelDeQuemTemNome2612(visual, k, nomes.filter((n) => n.nome.toLowerCase() !== p.papel.toLowerCase())); return limpo === visual || new RegExp('(?<![\\p{L}\\p{N}])' + escapa(k) + '(?![\\p{L}\\p{N}])', 'iu').test(limpo) })
}
