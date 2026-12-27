// KINEO-ELENCO-DA-IDEIA-2612 — quem está na história, e só quem está. Numa história nossa ("This knight was the biggest coward… No sword, no armor, not even a horse… pulls out a golden bell"), o
// elenco saiu com o cavalo que não existe, sem o cavaleiro, e com o sino pendurado no pescoço do dragão antes da cena em que ele aparece. Quatro regras de texto, sem rede e sem banco:
//   1. o que a história NEGA não é personagem;   2. quem abre a história é o protagonista, com nome próprio ou sem, e o apelido dele é ele;
//   3. o objeto que a história usa não é enfeite de ficha inventada;   4. no filme narrado, fala entre aspas sai da descrição da cena.
// O que o cliente escreveu sobre a pessoa nunca sai por aqui. Dúvida = fica como estava.
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { ehPalavraDeGente2612 } from '@/lib/cinematic/fichaLimpa2612'
import { generoDoNome } from '@/lib/cinematic/elencoEpoca'
import { ehDaPessoa2612 } from '@/lib/cinematic/retratoFiel2612'
import { listaNaoCabe2612, mostraOutraCoisa2612, nomesDoAssunto2612 } from '@/lib/cinematic/assuntoNaCena2612'
import { DO_PEDIDO_2612 } from '@/lib/cinematic/fichaFielChave2612'

export type ModoElencoDaIdeia2612 = 'off' | 'public'
/** 'off' = o elenco e as cenas de antes, byte a byte. */
export const ELENCO_DA_IDEIA_2612: ModoElencoDaIdeia2612 = 'public'
export const ELENCO_DA_IDEIA_2612_VERSAO = 'elenco_da_ideia_2612_v1'

const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim(), escapa = (s: string) => s.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&')
/** A história sem marcas de cena e sem rótulo de seção. */
export const soAHistoria2612 = (...textos: unknown[]): string => limpa(textos.map((t) => String(t ?? '').replace(/\[[^\]]*\]/g, ' ').replace(/(?:^|\n)\s*[A-Z][A-Z 0-9]{2,}(?:\s*\([^)]*\))?:/g, ' ').trim().replace(/(?<=[\p{L}\p{N}])$/u, '.')).join('\n')) // a ideia sem ponto final não emenda com o roteiro

// ── 1. negado ──
const NEGA = /(?:^|[^\p{L}])(?:no|not\s+even\s+(?:an?|one|his|her)|not\s+(?:an?|one|a\s+single)|without(?:\s+(?:an?|any|his|her|their|even\s+an?))?|(?:never|didn['’]t|doesn['’]t|did\s+not|does\s+not)\s+(?:had?|have|own|owned|see|saw)\s+(?:an?|any)|neither(?:\s+an?)?|nor(?:\s+an?)?|nem\s+(?:um|uma|mesmo\s+um|mesmo\s+uma)|sem(?:\s+(?:um|uma|nenhum|nenhuma))?|nenhuma?|ni\s+(?:un|una|siquiera\s+un|siquiera\s+una)|sin(?:\s+(?:un|una))?|ning[uú]na?|sans(?:\s+(?:un|une))?|kein(?:e|en|em|er)?|ohne(?:\s+(?:ein|eine|einen))?)\s+(?:\p{L}+\s+){0,2}$/iu
/** Toda vez que a história fala deste ser, é para dizer que ele não está? */
export function negadoNaHistoria2612(historia: string, nucleo: string): boolean {
  const n = limpa(nucleo).replace(/^the\s+/iu, '')
  if (!n) return false
  const vezes = [...historia.matchAll(new RegExp('(?<![\\p{L}])' + escapa(n) + '(?:s|es)?(?![\\p{L}])', 'giu'))]
  return vezes.length > 0 && vezes.every((m) => { const antes = historia.slice(Math.max(0, (m.index ?? 0) - 48), m.index).split(/[.!?;,]/u).pop() ?? ''; return NEGA.test(antes.startsWith(' ') ? antes : ' ' + antes) })
}

// ── 2. o protagonista e o apelido ──
const ADJ = '(?:[\\p{Ll}-]+\\s+){0,3}?'
/** Quem abre a história: "This knight was…", "A young baker finds…", "The boy…". O papel, ou null. */
export function protagonistaDaAbertura2612(historia: string): string | null {
  const m = /^\W*(?:(?:once|one\s+\p{L}+|every\s+\p{L}+|meet|imagine|in\s+[^,.]{2,30}),?\s+)?(?:this|the|an?)\s+((?:[\p{L}-]+(?:\s+|(?=[.,;!?]|$))){1,5})/iu.exec(historia)
  const papel = m?.[1].trim().split(/\s+/).find((w) => ehPalavraDeGente2612(w))
  return papel && !(/(?:s|men|women|people|children|family|couple|crew|team)$/iu.test(papel) && !/(?:ss|boss)$/iu.test(papel)) ? papel.toLowerCase() : null
}
/** Xingamento, elogio e papel solto que só apontam para quem já está em cena. */
const APELIDOS = 'coward|hero|heroine|fool|idiot|loser|winner|champion|legend|noob|rookie|newbie|genius|liar|thief|traitor|rebel|outcast|loner|dreamer|poor\\s+(?:guy|man|boy|girl|thing)|guy|kid|man|woman|boy|girl|lad|fellow|warrior|player|gamer'
/** "Her father cries in the front row": a filha é quem já está na história. Cada parente aponta para o par dele. */
const PARES: ReadonlyArray<readonly [RegExp, readonly string[]]> = [
  [/^(?:father|mother|dad|mom|mum|parents?|stepfather|stepmother|pai|mãe|padre|madre|père|mère|vater|mutter)$/iu, ['daughter', 'son', 'child', 'stepdaughter', 'stepson']], [/^(?:daughter|son|child|children|baby)$/iu, ['father', 'mother', 'dad', 'mom', 'parent']],
  [/^(?:husband|wife|fiancée?|spouse)$/iu, ['wife', 'husband']], [/^(?:grandfather|grandmother|grandpa|grandma)$/iu, ['granddaughter', 'grandson', 'grandchild']], [/^(?:granddaughter|grandson|grandchild)$/iu, ['grandfather', 'grandmother', 'grandpa', 'grandma']],
  [/^(?:brother|sister)$/iu, ['brother', 'sister']], [/^(?:uncle|aunt)$/iu, ['niece', 'nephew']], [/^(?:niece|nephew)$/iu, ['uncle', 'aunt']],
]
/** A história cita outra pessoa além do protagonista (e dos parentes "her father")? Aí "her" pode ser dela. Nome próprio no meio da frase também conta. */
function temOutraPessoa(historia: string, papel: string, iguais: readonly string[]): boolean {
  const eu = [papel.toLowerCase(), ...iguais], frases = historia.split(/[.!?\n]+/u)
  for (const m of historia.matchAll(/(?<![\p{L}])(?:an?|the|another|this|that|two|three|some)\s+(?=((?:[\p{L}-]+\s*){1,3}))/giu)) if (m[1].toLowerCase().trim().split(/\s+/).some((w) => (ehPalavraDeGente2612(w) || new RegExp('^(?:' + APELIDOS + ')$', 'iu').test(w)) && !eu.includes(w))) return true
  return frases.some((s) => limpa(s).split(' ').some((w, i) => { const n = w.replace(/[^\p{L}]/gu, ''); return /^\p{Lu}\p{Ll}+/u.test(n) && !eu.includes(n.toLowerCase()) && (i > 0 || generoDoNome(n) !== null) }))
}
const MULHER = /^(?:(?:step|grand)?(?:daughter|mother)|mom|wife|grandma|sister|niece|aunt)$/iu, HOMEM = /^(?:(?:step|grand)?(?:son|father)|dad|husband|grandpa|brother|nephew|uncle)$/iu
/** O que o protagonista é para o parente que a história cita: "her father" faz dela a filha, nunca o filho. A palavra que a própria história já usa fica de fora: aí ela pode ser outra pessoa. */
export function parentescoDe2612(historia: string, papel: string, iguais: readonly string[] = []): string[] {
  if (temOutraPessoa(historia, papel, iguais)) return []
  const donos = [...historia.matchAll(/(?<![\p{L}])(her|his|their|my)\s+(?:[\p{Ll}-]+\s+){0,2}?([\p{Ll}]+)(?![\p{L}])/giu)], achados = new Set(donos.flatMap(([, de, d]) => PARES.filter(([re]) => re.test(d)).flatMap(([, v]) => v.filter((x) => !(/^her$/iu.test(de) ? HOMEM : /^his$/iu.test(de) ? MULHER : /^$/u).test(x)))))
  return [...achados].filter((a) => !new RegExp('(?<![\\p{L}])' + a + '(?:s|ren)?(?![\\p{L}])', 'iu').test(historia))
}
/** "The girl next door", "the kid from the future": o complemento diz que é outra pessoa. */
const COM_COMPLEMENTO = '\\s+(?:next|from|across|who|whom|whose|that|with|without|behind|beside|near|named|called|upstairs|downstairs|he|she|they|in|on|at|of|by|under|over|inside|outside|wearing|holding|carrying|standing|sitting)(?![\\p{L}])'
/** "Girl", "man", "kid" servem para qualquer pessoa. Só apontam para o protagonista como sujeito da frase, sem complemento nem adjetivo: "She follows the girl in red" é outra menina. */
const GENERICO = /^(?:girl|boy|man|woman|kid|child|guy|lady|gentleman|lad|fellow|person|teenager|teen|baby|toddler)$/iu, COMECO = '^\\W*(?:(?:(?!(?:she|he|they|it)\\s)[^,.!?]){2,30},\\s+)?'
const outroIgual = (frase: string, a: string): boolean => { const x = escapa(a); return new RegExp('(?<![\\p{L}])the\\s+' + x + COM_COMPLEMENTO, 'iu').test(frase) || (GENERICO.test(a) && (new RegExp('(?<![\\p{L}])(?:the|this|that)\\s+(?:[\\p{L}-]+\\s+){1,2}' + x + '(?![\\p{L}-])|(?<![\\p{L}])' + (a.toLowerCase() === 'man' ? 'men' : a.toLowerCase() === 'woman' ? 'women' : a.toLowerCase() === 'child' ? 'children' : x + 's') + '(?![\\p{L}-])', 'iu').test(frase) || (new RegExp('(?<![\\p{L}])the\\s+' + x + '(?![\\p{L}-])', 'iu').test(frase) && !new RegExp(COMECO + 'the\\s+' + x + '(?![\\p{L}-])', 'iu').test(frase)))) }
const naFrase = (s: string, w: string) => new RegExp('(?<![\\p{L}])' + escapa(w) + '(?![\\p{L}-])', 'iu').test(s)
/** As palavras que a história usa para o protagonista: só o que ela DIZ que ele é ("This knight was the biggest coward"). "The girl", "the champion" soltos podem ser outra pessoa, e juntar dois papéis
 *  estraga a cena ("the knight rescues the knight"): sem a frase que diz, ficam os dois. */
export function apelidosDe2612(historia: string, papel: string): string[] {
  const p = escapa(papel), achados = new Set<string>(), DIZ_QUE_E = new RegExp('(?<![\\p{L}])(?:(?:this|the|an?)\\s+' + ADJ + ')?' + p + '\\s+(?:is|was|became|becomes)\\s+(?:an?|the)\\s+(?:[\\p{L}-]+\\s+){0,3}?([\\p{Ll}-]+)(?=\\s+(?:of|in|on|who|that|and|ever|alive|around)(?![\\p{L}])|\\s*[,.;!?]|$)', 'giu')
  for (const m of historia.matchAll(DIZ_QUE_E)) if (ehPalavraDeGente2612(m[1]) || new RegExp('^(?:' + APELIDOS + ')$', 'iu').test(m[1])) achados.add(m[1].toLowerCase())
  // os dois na mesma frase, fora da que diz que são um só ("The knight fights the coward"): são dois
  const frases = historia.split(/[.!?\n]+/u).map((s) => s.replace(DIZ_QUE_E, ' '))
  for (const a of [...achados]) if (frases.some((s) => (naFrase(s, papel) && naFrase(s, a)) || outroIgual(s, a) || new RegExp('(?<![\\p{L}])(?:he|she|they)\\s[^.!?]*(?<![\\p{L}])the\\s+' + escapa(a) + '(?![\\p{L}-])', 'iu').test(s))) achados.delete(a) // "He meets the hero": quem ele encontra é outro
  for (const k of parentescoDe2612(historia, papel, [...achados])) for (const x of [k, 'her ' + k, 'his ' + k, 'their ' + k]) achados.add(x) // "his daughter" é ela; mas "Nina is a new mom. Her mom visits" são duas mães
  // "a", "another", "two", "her" na frente apresentam OUTRA pessoa: aí a palavra não é apelido
  return [...achados].filter((a) => a !== papel && !new RegExp('(?<!(?:is|was|became|becomes|such|like|as)\\s)(?<![\\p{L}])(?:an?|another|other|one|two|three|some|every|each|her|his|their|my|our|your)\\s+' + ADJ + escapa(a) + 's?(?![\\p{L}])', 'iu').test(historia))
}
const semCabecalho = (t: string) => t.replace(/^[^\n]*\(shot \d+[^)]*\):\s*/u, '').trim()
/** A cena com um nome só: "The coward pulls out…" vira "The knight pulls out…". A frase que já cita o protagonista fica como está: trocar daria "the knight chases the knight". */
export function comUmNomeSo2612(texto: string, papel: string, apelidos: readonly string[]): string {
  if (!apelidos.length) return texto
  return texto.split(/(?<=[.!?\n])/u).map((frase) => (naFrase(frase, papel) ? frase : apelidos.reduce((t, a) => GENERICO.test(a) && outroIgual(semCabecalho(t), a) ? t : t.replace(new RegExp('(?<![\\p{L}])(' + (/^(?:her|his|their)\s/u.test(a) ? a.split(' ')[0] : 'the') + ')\\s+' + escapa(a.replace(/^(?:her|his|their)\s/u, '')) + '(?![\\p{L}-])(?!' + COM_COMPLEMENTO + ')', 'giu'), (_m, the: string) => (/^\p{Lu}/u.test(papel) ? papel : (/^\p{Lu}/u.test(the) ? 'The ' : 'the ') + papel)), frase))).join('')
}

// ── 3. o objeto da história ──
const NEUTRA = new Set(('with and the his her its their from hangs hanging around neck belt chest back side waist wearing wears wear distinctive detail small large long short thin round one single over under made that which has have having body face eyes hair skin fur scales tail wings head hands feet arms legs ears nose'
  + ' red blue green yellow orange purple pink brown black white grey gray golden gold silver dark light pale bright deep soft old young tall big tiny').split(' '))
const palavras = (t: string) => (t.toLowerCase().match(/[\p{L}-]{3,}/gu) ?? []).map((w) => w.replace(/(?<=\p{L}{3})s$/u, ''))
/** Neste pedaço a palavra é a coisa em si ("a golden bell hangs from its neck"), e não o tipo de outra ("wavy chestnut hair" numa história com "a wavy river"). Roupa, cabelo e corpo são da pessoa: nunca saem. */
const ehACoisa = (pedaco: string, w: string): boolean => !ehDaPessoa2612(w) && new RegExp('(?<![\\p{L}])' + escapa(w) + 's?(?=\\s*(?:$|[,.;])|\\s+(?:hang|dangl|rest|tuck|slung|pinned|strapp|clipp|attach|tied|around|on|in|at|from|of|with|and|over|under|by|that|which)\\p{L}*)', 'iu').test(pedaco)
/** ", a courier": o que a pessoa é. Vale o trecho que é só isso ("a lantern in hand" já é uma coisa em algum lugar) ou o que a história diz que ela é ("Nico is a courier"). */
const ehOPapel = (p: string, historia: string): boolean => { const m = /^,\s(?:an?|the)\s((?:[\p{L}'’-]+\s?){1,4})/iu.exec(p), nome = m?.[1].trim() ?? '', nu = nome.split(/\s+(?:in|on|at|from|of|by|under|over|around|near|inside|behind|\p{L}{3,}ing|hangs|tied|strapped|pinned|clipped|tucked|slung|attached)(?![\p{L}])/iu)[0]; return !!m && ((nu === nome && p.trim() === m[0].trim()) || new RegExp('(?<![\\p{L}])(?:is|was|as|became|becomes)\\s+(?:an?|the)\\s+(?:[\\p{L}-]+\\s+){0,3}?' + escapa(nu) + '(?![\\p{L}-])', 'iu').test(historia)) }
/** Cada coisa num pedaço: "a silver whistle and black trousers" são duas, "a red and silver whistle" é uma (o começo só tem cor). */
const emPedacos = (descricao: string): string[] => descricao.split(/(?=,\s)|(?=\s(?:with|and|wearing|holding|carrying)\s)/u).reduce<string[]>((l, p) => { const ultimo = l[l.length - 1]; if (l.length > 1 && /^\sand\s/u.test(p) && !ehDaPessoa2612(ultimo) && palavras(ultimo).every((w) => NEUTRA.has(w))) l[l.length - 1] += p; else l.push(p); return l }, [])
/** A ficha que NÓS inventamos, sem o pedaço que fala de uma coisa da história. */
export function semObjetoDaHistoria2612<F extends Pick<FichaDePersonagem, 'nome' | 'nucleo' | 'canonica' | 'origem' | 'tipo'>>(f: F, historia: string): F {
  if (f.origem === 'autor' || f.canonica.includes(DO_PEDIDO_2612)) return f
  // só COISA da história conta: palavra que ela usa com artigo ou dono ("a golden bell"). "late again" não tira "in their late sixties"
  const coisas = [...historia.matchAll(/(?<![\p{L}])(?:an?|the|his|her|their|its|my|your|this|that|one|two|no|um|uma|o|a|os|as|un|una|el|la|seu|sua|su)\s+(?=((?:[\p{L}-]+\s*){1,3}))/giu)] /* olha sem consumir: "The courier finds a whistle" tem duas coisas */.flatMap((m) => palavras(m[1])), daHistoria = new Set(coisas.filter((w) => !NEUTRA.has(w))), dele = new Set(palavras(f.nome + ' ' + f.nucleo)), [descricao, ...resto] = f.canonica.split('; ')
  const pedacos = emPedacos(descricao), fica = pedacos.map((p, i) => i === 0 || /* "Nico, a courier with…": o que ele é, logo depois do nome */ (i === 1 && f.tipo === 'humano' && ehOPapel(p, historia)) || palavras(p).some((w) => dele.has(w)) || ehPalavraDeGente2612(p) || /(?<![\p{L}])(?:years?\s+old|teens|twenties|thirties|forties|fifties|sixties|seventies|eighties)(?![\p{L}])/iu.test(p) || !palavras(p).some((w) => daHistoria.has(w) && !dele.has(w) && !ehPalavraDeGente2612(w) && ehACoisa(p, w)))
  if (fica.every(Boolean)) return f
  // "with a satchel and a red scarf" sem a bolsa: "with a red scarf"
  const comLigacao = pedacos.flatMap((p, i) => { if (!fica[i]) return []; let k = i - 1, liga: string | undefined; while (k >= 0 && !fica[k]) { liga = /^\s(with|wearing|holding|carrying)\s/iu.exec(pedacos[k])?.[1] ?? liga; k-- } return [liga ? p.replace(/^\sand\s/iu, ' ' + liga + ' ') : p] })
  return { ...f, canonica: [comLigacao.join('').replace(/[\s,]+$/u, '').replace(/\s+(?:with|and|wearing)$/iu, ''), ...resto].join('; ') }
}

// ── 4. a fala entre aspas ──
const DIZER = '(?:exclaim|say|shout|whisper|yell|cry(?:\\s+out)?|call(?:\\s+out)?|ask|declare|murmur|mutter|scream|announce|repl[yi]|answer|beg|plead|roar|sing|utter|speak|laugh)(?:s|es|ing|ed|d)?|cries(?:\\s+out)?|crying(?:\\s+out)?|cried(?:\\s+out)?|says|said|replies|replied|mouthing|mouths|with\\s+the\\s+words?'
const ASPAS = '(?:"[^"\\n]{1,200}"|“[^”\\n]{1,200}”|«[^»\\n]{1,200}»|(?<=[\\s,:(])[\'‘](?=\\p{L})[^\\n]{1,160}?[.!?,…][\'’](?![\\p{L}]))'
const COM_VERBO = new RegExp('(?:,\\s*|\\s+)(?:(?:and|while|as\\s+(?:he|she|it|they))\\s+)?(?:(?:he|she|it|they)\\s+)?(?:\\p{L}+ly\\s+)?(?:' + DIZER + ')\\s*[,:]?\\s*' + ASPAS + '([.!?])?', 'giu'), SO_A_FALA = new RegExp('(?:,\\s*|:\\s*|\\s+)' + ASPAS + '(?=\\s*(?:[.,;!?]|$|\\p{Lu}))([.!?])?', 'gu')
/** ASPAS-DA-FICHA-2612 — `Nilo, exactly as the author wrote: "pequeño zorro"`: aspas da descrição, nunca fala. Sem elas a foto de referência nascia só do nome, e o bicho saía outro. */
const DESCRICAO_ENTRE_ASPAS_2612 = /(?<=exactly as the author wrote:\s?)"[^"\n]*"/gu
/** No filme narrado ninguém fala: "exclaiming, 'Master!'" sai, e o gesto fica. Texto escrito em objeto ("a sign that says…") tem regra própria e passa. */
export function semFalaNaCena2612(cenaInteira: string): string {
  const descricoes: string[] = [], cena = cenaInteira.replace(DESCRICAO_ENTRE_ASPAS_2612, (m) => `\u0002${descricoes.push(m) - 1}\u0002`), volta = (t: string) => t.replace(/\u0002(\d+)\u0002/gu, (_m, i: string) => descricoes[Number(i)])
  if (!/["“«'‘]/u.test(cena) || /(?<![\p{L}])(?:sign|label|letter|note|poster|banner|book|page|screen|headline|title|plaque|card)s?\s+(?:that\s+)?(?:say|read|show)/iu.test(cena)) return cenaInteira
  // "He whispers 'run' to the boy": sem o verbo a frase fica sem gesto. A frase só ganha ponto quando acaba ali: "whispers "Wait!" and grabs his hand" continua
  const fecho = (p: string | undefined, antes: string, resto: string) => p ?? (/^\s*(?:$|\p{Lu})/u.test(resto) && antes.trim() && !/[.!?]\s*$/u.test(antes) ? '.' : '')
  const t = cena.replace(COM_VERBO, (m: string, p: string | undefined, i: number, toda: string) => (/^\s*[,]|^\s*(?:and|while|as)\s|ing\b/iu.test(m.split(/["“«'‘]/u)[0]) ? (/^\s*,.*ing\b/iu.test(m.split(/["“«'‘]/u)[0]) && /^\s*,/u.test(toda.slice(i + m.length)) ? '\u0001' : '') : ' gestures') + fecho(p, toda.slice(0, i), toda.slice(i + m.length))).replace(SO_A_FALA, (m: string, p: string | undefined, i: number, toda: string) => fecho(p, toda.slice(0, i), toda.slice(i + m.length))).replace(/\u0001\s*,/gu, '') // "The crowd, screaming "Help!", runs": as duas vírgulas saem
  return t === cena ? cenaInteira : volta(t.replace(/\.(?=\s*[,.;])/gu, '').replace(/\s+(?=[.,;!?])/gu, '').replace(/([.!?])(?:\s*[.,])+/gu, '$1').replace(/[^\S\n]{2,}/gu, ' '))
}

/** O elenco sem quem a história nega e com a ficha inventada sem o objeto dela. */
export function elencoDaIdeia2612<F extends Pick<FichaDePersonagem, 'nome' | 'nucleo' | 'canonica' | 'origem' | 'tipo'>>(elenco: readonly F[], historia: string, apelidos: readonly string[] = [], modo: ModoElencoDaIdeia2612 = ELENCO_DA_IDEIA_2612): { elenco: F[]; negados: string[]; semObjeto: string[]; fundidos: string[] } {
  const r = { elenco: [...elenco], negados: [] as string[], semObjeto: [] as string[], fundidos: [] as string[] }
  if (modo !== 'public') return r
  const temNome = (f: F) => /^\p{Lu}/u.test(f.nome)
  r.elenco = elenco.filter((f) => { if (temNome(f) || f.canonica.includes(DO_PEDIDO_2612)) return true; const papel = limpa(f.nucleo || f.nome).toLowerCase().replace(/^the\s+/, ''); if (negadoNaHistoria2612(historia, papel)) { r.negados.push(f.nome); return false } if (f.tipo === 'humano' && apelidos.includes(papel)) { r.fundidos.push(f.nome); return false } return true })
    .map((f) => { const g = semObjetoDaHistoria2612(f, historia); if (g !== f) r.semObjeto.push(f.nome); return g })
  return r
}

// ── 5. o assunto adiantado ──
const ASSUNTO = /\s*Main subject clearly visible in frame:\s*([^.\n]+)\.(?=\s|$)/u
/** "Main subject clearly visible in frame: a giant dragon" numa cena em que o dragão ainda não chegou: sai, se alguma outra cena o mostra. Se nenhuma mostra, fica (é o que garante o assunto no filme). */
export function semAssuntoAdiantado2612(plano: string, todos: readonly string[], modo: ModoElencoDaIdeia2612 = ELENCO_DA_IDEIA_2612): string {
  const m = modo === 'public' ? ASSUNTO.exec(plano) : null, nomes = m ? nomesDoAssunto2612(m[1]) : []
  if (!m || nomes.length === 0) return plano
  const mostra = (t: string) => new RegExp('(?<![\\p{L}])(?:' + nomes.map(escapa).join('|') + ')(?:s|es)?(?![\\p{L}])', 'iu').test(t.replace(new RegExp(ASSUNTO.source, 'gu'), ' ').replace(/(?:Identity|consistent design):[^\n]*?\.(?=\s|$)/gu, ' '))
  if (listaNaoCabe2612(plano, m[1])) return plano.replace(ASSUNTO, '').replace(/^\s+/u, '') // "five unusual animals" na cena que já mostra um deles
  return !mostra(plano) && todos.some(mostra) && mostraOutraCoisa2612(plano, m[1]) ? plano.replace(ASSUNTO, '').replace(/^\s+/u, '') : plano
}
