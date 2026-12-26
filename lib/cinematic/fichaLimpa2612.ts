// KINEO-FICHA-LIMPA-2612 — a última conferência da ficha de GENTE, antes do retrato, das cenas e do snapshot. Vários leitores escrevem a ficha, e três enganos passavam:
//   1. a cena entrava na ficha: "Marin, a young woman with an auburn braid…, kneels on a gray beach and lifts a bottle] 1" → para no verbo da cena e no colchete;
//   2. o papel não era gente: "Marin, a letter, exactly as the author wrote", "June, Alone at a desert radio station, …" (4 a 7 de 78 filmes de cliente em 21 dias) → o papel sai, a aparência fica;
//   3. em filme com estilo de FOTO, palavra de desenho: "freckles and a small nose" e "big expressive eyes" são sorteio NOSSO; dos filmes com criança olhados em 26/12, os dois que tinham "small nose" deram criança desenhada.
// O que o cliente escreveu no pedido nunca sai pela regra 3. Dúvida = a ficha fica como está.
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { PESSOAS_DA_FOLHA } from '@/lib/cinematic/folhaDePersonagem'
import { aparenciaNaFrase0312 } from '@/lib/cinematic/fichaDoPedido'

export const FICHA_LIMPA_2612: 'off' | 'public' = 'public'
export const FICHA_LIMPA_2612_VERSAO = 'ficha_limpa_2612_v1'
const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim(), escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** Verbo de cena na 3ª pessoa. "watches", "looks" e "plays" também são nome de coisa: só contam com o que vem depois. */
const VERBO_DA_CENA = 'trembles|shivers|crawls|hides|waves|nods|cowers|crouches|limps|stumbles|wanders|paces|kneels|stands|sits|walks|runs|holds|lifts|opens|closes|reads|writes|rides|drives|climbs|leans|waits|smiles|cries|laughs|reaches|picks|carries|pulls|pushes|turns|enters|leaves|grabs|hugs|pedals|delivers|bakes|cooks|washes|cleans|finds|discovers|sees|hears|brings|gives|takes|puts|places|raises|lowers|touches|stares|gazes|whispers|shouts|speaks|says|tells|asks|answers|wakes|sleeps|lies|falls|jumps|dances|sings|swims|flies|lands|arrives|follows|chases|throws|catches|pours|drinks|eats|lights|digs|paints|draws|types|checks|counts|meets|loves|hates|keeps|makes|gets|goes|comes|becomes|begins|starts|stops|steps|crouches|bends|rests|hides|escapes|fights|wins|loses|remembers|forgets|dreams|works'
const DEPOIS_DO_VERBO = '(?=\\s+(?:on|at|in|into|onto|to|toward|towards|through|over|under|up|down|out|off|away|back|across|along|around|beside|behind|near|by|from|with|for|and|as|while|the|an?|his|her|their|its|it|him|them|alone|slowly|quietly|\\p{L}+ly)(?![\\p{L}])|\\s*$)'
const CENA = new RegExp(`(?:,\\s+|\\s+)(?:(?:and|then|who|slowly|quietly|now|\\p{L}+ly)\\s+)*(?:(?:${VERBO_DA_CENA})${DEPOIS_DO_VERBO}|(?:looks|points)\\s+(?:at|up|down|out|toward|into|through|over)(?![\\p{L}])|(?:watches|plays)\\s+(?:the|an?|his|her|their|with|as|over)(?![\\p{L}]))`, 'iu')
/** A ficha até onde a cena começa. Precisa sobrar descrição depois do nome. */
function semCena(parte: string, nome: string): string {
  let p = parte
  const marca = /\[|\bpexels\s*:/iu.exec(p)
  if (marca) { const i = p.indexOf(nome, marca.index); p = i >= 0 ? p.slice(i) : p.slice(0, marca.index) }
  else if (p.includes(']') && !p.startsWith(nome) && p.includes(nome)) p = p.slice(p.indexOf(nome)) // "at dawn Marin, a young woman…] 1"
  p = p.split(']')[0]
  const inicio = p.startsWith(nome) ? nome.length : 0, v = CENA.exec(p.slice(inicio))
  if (v && (p.slice(inicio, inicio + v.index).match(/\p{L}+/gu) ?? []).length >= 2) p = p.slice(0, inicio + v.index)
  return p.replace(/[\s,;:.–—-]+$/u, '')
}

const GENTE = new RegExp(`(?<![\\p{L}])(?:${PESSOAS_DA_FOLHA}|men|women|people|person|lady|ladies|guys?|gentleman|mom|mum|dad|grandma|grandpa|wife|husband|aunt|uncle|cousin|nephew|niece|boss|twins?|couple|baker|waiter|waitress|clerk|judge|lawyer|coach|nurse|spy|clown|butler|nanny|maid|cop|police|medic|host|guide|victim|saint|lord|emperor|pharaoh|orphan|heir|ceo|founder|owner|leader|worker|member|expert|menin[oa]|garot[oa]|homem|mulher|filh[oa]|irmã[o]?|pai|mãe|av[óô]|niñ[oa]|hombre|mujer|hij[oa]|herman[oa]|padre|madre|abuel[oa]|jef[ea]|senhora?|señora?|garçon|fille|homme|femme|junge|mädchen|mann|frau|sohn|tochter)s?(?![\\p{L}])|\\d|(?<![\\p{L}])(?:years?|anos?|años?|ans|jahre)(?![\\p{L}])`, 'iu')
/** O trecho até onde a cena começa: "a red coat and walks into the storm" → "a red coat". */
export const ateACena2612 = (t: string): string => { const v = CENA.exec(t); return (v && v.index > 0 ? t.slice(0, v.index) : t).replace(/[\s,;:.–—-]+$/u, '') }
/** Fala de gente? (papel, parentesco, homem, mulher, criança, nas línguas da casa) */
export const ehPalavraDeGente2612 = (t: string): boolean => GENTE.test(t)
/** Coisa e lugar: nunca é papel, mesmo com adjetivo ("the old lighthouse"). Roupa fica fora: "red dress" é aparência. */
const COISA_OU_LUGAR = new Set(('letter bottle boat ship box key book door window car truck train plane bicycle bike map phone radio message secret note photo photograph picture painting song story dream storm rain snow wind fire light night day morning year beach sea ocean river lake forest desert mountain island city town village street road house home room kitchen garden farm school church castle tower station lighthouse bridge market shop store hospital office world country planet moon star sun sky door magic love hope fear war money gold treasure clock watch lamp mirror table chair bed tree flower stone sword crown voice sound silence idea plan truth lie life death time '
  + 'letra carta praia mar noite dia casa cidade magia amor segredo playa noche casa ciudad secreto plage nuit maison ville').split(' '))
/** Estado: não é papel sozinho. */
const ESTADO = new Set(('alone silent quiet elusive lame lost late ready gone afraid asleep awake missing broken empty famous free happy sad angry hungry tired sick dead alive safe rich poor lucky special different sozinh[oa] solo sola seul seule allein').split(' '))
/** O que o papel É: a última palavra antes da ligação. "Alone at a desert radio station" → "alone"; "a letter" → "letter". */
const nucleoDe = (papel: string): string => (limpa(papel).toLowerCase().split(/\s+(?:at|in|on|of|with|who|that|and|from|for|to|by|under|near|inside|outside|de|da|do|del|en|em|com|con|qui|que|mit|von)(?![\p{L}])/u)[0].replace(/[^\p{L}\s'-]/gu, '').trim().split(' ').pop() ?? '')
const PARTICIPIO = /^(?:stood|sat|went|came|saw|found|left|took|gave|made|knew|ran|fell|woke|told|said|heard|lost|won|met|brought|kept|held)$/u
/** Só RECUSA o que reconhece como coisa, lugar, estado ou verbo, e só quando nada no papel fala de gente, idade ou aparência. Palavra que não conheço fica. */
export function papelNaoEGente2612(papel: string): boolean {
  const p = limpa(papel)
  if (!p || GENTE.test(p)) return false
  const n = nucleoDe(p)
  if (COISA_OU_LUGAR.has(n)) return true
  if (aparenciaNaFrase0312(p)) return false
  return ESTADO.has(n) || PARTICIPIO.test(n) || (/^\p{L}{4,}ing$/u.test(n) && !/^(?:king|viking|being|sibling|darling|hireling|offspring)$/u.test(n)) || new RegExp(`^(?:${VERBO_DA_CENA})$`, 'u').test(n)
}
function semPapelErrado(primeira: string, f: Pick<FichaDePersonagem, 'nome' | 'genero'>): string {
  const quem = f.genero === 'woman' ? 'a woman' : f.genero === 'man' ? 'a man' : 'a person', nome = escapa(f.nome)
  const papel = new RegExp(`^(${nome}),\\s+(.*?),?\\s*exactly as the author wrote(?!:)`, 'u').exec(primeira)
  if (papel && papelNaoEGente2612(papel[2])) { const resto = primeira.slice(papel[0].length); return /^\s*[—–-]\s*an?\s/u.test(resto) ? `${f.nome}, ${resto.replace(/^\s*[—–-]\s*/u, '')}` : `${f.nome}, ${quem}${resto}` }
  const frase = new RegExp(`^(${nome}),\\s*exactly as the author wrote:\\s*"([^"]*)"`, 'u').exec(primeira)
  // a marca inteira entre aspas: vale só o aposto do nome, até a cena
  if (frase && /[[\]]/u.test(frase[2])) { const so = semCena(frase[2], f.nome); return `${so.startsWith(`${f.nome}, `) ? so : `${f.nome}, ${quem}`}${primeira.slice(frase[0].length)}` }
  // "sea brings Marin": o verbo entre a coisa e o nome diz que a frase é da cena, não da pessoa
  if (frase && !aparenciaNaFrase0312(frase[2].replace(new RegExp(nome, 'gu'), ' ')) && !GENTE.test(frase[2]) && new RegExp(`(?<![\\p{L}])(?:${VERBO_DA_CENA})(?![\\p{L}])`, 'iu').test(frase[2])) return `${f.nome}, ${quem}${primeira.slice(frase[0].length)}`
  return primeira
}

/** Só o traço de desenho sai, e o vizinho fica: "a small nose and green eyes" → "green eyes". A proteção é derivada do PRÓPRIO trecho [voltas do GPT 26/12]: palavra que o pedido do cliente escreve não sai, qualquer que seja. */
const EXAGERO = '(?:big|large|huge|enormous|oversized|wide|bright|expressive|round|curious|sparkling|shiny|shining|twinkling|innocent)', DONO = '(?:(?:an?|his|her|their)\\s+)?'
const ITENS = ['(?:small|tiny|little|cute|button)(?:\\s+button)?\\s+nose', '(?:youthful|boyish|girlish|childlike|innocent)\\s+charm', 'rosy\\s+cheeks'] as const
/** Tira UM item da lista de traços e emenda a frase: "with X, y and z" → "with y and z"; "y, X and z" → "y and z"; "y and X" → "y"; "with X" → "". */
const DE_LISTA = ITENS.flatMap((item) => { const x = DONO + '(' + item + ')\\b'; return ([['(?:\\s*,)?\\s*(?:and\\s+)?\\b' + x + '\\s+(?:adds?|gives?|makes?|lends?|brings?)\\b[^,;.]*', ''],
  ['\\b(?<com>with|has)\\s+' + x + '(?:\\s*,)?\\s+and\\s+', '$<com> '], ['\\b(?<com>with|has)\\s+' + x + '\\s*,\\s*(?!wearing\\b|dressed\\b)', '$<com> '], [',\\s*' + x + '(?:\\s*,)?\\s+and\\s+', ' and '], ['(?:\\s*,)?\\s+and\\s+' + x, ''], ['\\s*,\\s*' + x, ''], ['\\s+(?:with|has)\\s+' + x, ''], ['\\b' + x, ''],
] as const).map(([re, por]) => ({ re: new RegExp(re, 'giu'), por, item: new RegExp(item, 'iu') })) })
/** Só em filme de foto. O que está no pedido do cliente fica. */
function semDesenho(c: string, pedido: string): string {
  const dele = new Set(pedido.toLowerCase().match(/[\p{L}-]+/gu) ?? []), 
    // do traço fica o que o cliente escreveu, se ele escreveu o traço: "small button nose" com pedido "button nose" vira "button nose"
    dita = (w: string): boolean => dele.has(w.toLowerCase()), doTraco = (t: string): string => { const ws = t.match(/[\p{L}-]+/gu) ?? [], fica = ws.filter(dita); return fica.length >= 2 && dele.has((ws[ws.length - 1] ?? '').toLowerCase()) ? fica.join(' ') : '' }
  let s = c
  for (const { re, por, item } of DE_LISTA) s = s.replace(re, (m: string, ...g: unknown[]) => { const t = item.exec(m)?.[0] ?? '', fica = doTraco(t); return fica ? m.replace(t, () => fica) : por.replace('$<com>', String((g[g.length - 1] as { com?: string } | undefined)?.com ?? '')) })
  const poupa = (lista: string, fim: string): string => { const fica = (lista.match(/[\p{L}-]+/gu) ?? []).filter((w) => dele.has(w.toLowerCase())); return fica.length ? fica.join(', ') + fim : '' }
  s = s.replace(new RegExp('\\b(' + EXAGERO + '(?:,?\\s+' + EXAGERO + ')*),?\\s+(?=(?:(?!' + EXAGERO + '\\b)[\\p{L}-]+\\s+){0,2}eyes\\b)', 'giu'), (_m, l: string) => poupa(l, ' ')).replace(/\b(oversized|chunky),?\s+(?=(?:[\p{L}-]+\s+){0,2}(?:sneakers|shoes|boots|glasses|head|hands|sweater|hoodie)\b)/giu, (_m, l: string) => poupa(l, ' ')).replace(/\b(adorable|cute|charming|whimsical|cartoonish|doll-like|mischievous)\s+/giu, (_m, l: string) => poupa(l, ' '))
  if (s === c) return c
  // "round face and big expressive eyes" sem o exagero deixa "and eyes", que não diz nada
  return limpa(s).replace(/\s+and\s+eyes\b(?=\s*(?:[,;.]|$))/giu, '').replace(/\b(with|and|wearing)\s*(?=[,;.]|$)/giu, '').replace(/\bwith\s+(?=(?:wearing|with)\b)/giu, '').replace(/\s+([,;.])/gu, '$1').replace(/(?:,\s*){2,}/gu, ', ').replace(/,\s*(?=[;.]|$)/gu, '')
}

/** a PESSOA é criança? Lido só no que ela é (até a 1ª vírgula, "with", "wearing" ou "in"): "a woman wearing a baby blue coat" e "a baby-faced man" são adultos. A idade escrita manda na palavra. */
export function ehCrianca2612(f: Pick<FichaDePersonagem, 'nome' | 'canonica'>): boolean {
  const c = limpa(f.canonica), resto = c.startsWith(f.nome) ? c.slice(f.nome.length).replace(/^\s*,\s*/, '') : c, cabeca = (resto || c).split(/,|;|\s(?:with|wearing|in|holding|and|who|from)\s/i)[0]
  const n = /\b(\d{1,3})[- ]?(?:years?[- ]?old|yo|yrs?)\b/i.exec(cabeca)?.[1], extenso = /\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[- ]years?[- ]old\b/i.test(cabeca)
  if (n) return Number(n) <= 12
  if (/\b(?:man|woman|men|women|adult|lady|gentleman|elderly|teen|teenager|teenage)\b/i.test(cabeca)) return false
  return extenso || /\b(?:boy|girl|child|kid|toddler|baby)\b(?!-)/i.test(cabeca)
}
/** Entra na ficha de criança em filme de foto: vale para o retrato e para as cenas. */
export const CRIANCA_DE_VERDADE_2612 = 'a real child in a real photograph: natural skin, real proportions, eyes of normal size'
export function fichaLimpa2612<F extends Pick<FichaDePersonagem, 'nome' | 'tipo' | 'canonica' | 'genero' | 'origem'>>(f: F, a: { foto: boolean; pedido: string }): F {
  if (f.tipo !== 'humano' || (f.origem as string) === 'mitica' || !limpa(f.canonica)) return f
  const [primeira, ...resto] = f.canonica.split('; ')
  const partes = [semCena(semPapelErrado(primeira, f), f.nome), ...resto.map((p) => (/[[\]]/u.test(p) ? semCena(p, f.nome) : p)).filter(Boolean)]
  const junta = partes.join('; '), semTraco = a.foto ? semDesenho(junta, a.pedido) : junta
  const canonica = a.foto && ehCrianca2612({ nome: f.nome, canonica: semTraco }) && !semTraco.includes(CRIANCA_DE_VERDADE_2612) ? `${semTraco}; ${CRIANCA_DE_VERDADE_2612}` : semTraco
  return canonica === f.canonica.replace(/[\s,;:.–—-]+$/u, '') || !canonica.startsWith(f.nome) ? f : { ...f, canonica }
}
export function elencoLimpo2612<F extends Pick<FichaDePersonagem, 'nome' | 'tipo' | 'canonica' | 'genero' | 'origem'>>(elenco: ReadonlyArray<F>, a: { foto: boolean; pedido: string; modo?: 'off' | 'public' }): { elenco: F[]; mudou: string[] } {
  if ((a.modo ?? FICHA_LIMPA_2612) === 'off') return { elenco: [...elenco], mudou: [] }
  const novo = elenco.map((f) => fichaLimpa2612(f, a))
  return { elenco: novo, mudou: novo.flatMap((f, k) => (f === elenco[k] ? [] : [f.nome])) }
}
