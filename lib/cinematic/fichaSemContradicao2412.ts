// ═══ KINEO-FICHA-SEM-CONTRADICAO-2412 — a ficha sorteada nunca contradiz o que o pedido diz ═══════════════════════════════════════════
//
// Medido em 24/12 sobre 14 dias de filmes com nota (sem contas da casa): quando a ficha de uma pessoa nasce do sorteio da casa ("in their early
// thirties", jaqueta, casaco de lã), a média do filme cai um ponto contra os outros filmes com gente. A ficha vai à folha, às imagens e a todo plano:
// um erro nela contamina o filme inteiro. As formas do erro, lidas nos pedidos já gravados:
//   1. CRIANÇA → "a woman in her early thirties": a palavra (girls, child) está na pista visual e na história, não colada ao nome.
//   2. GÊNERO trocado: o "she" da frase era de outra pessoa; o primeiro nome diz o contrário.
//   3. NARRAÇÃO como aparência: "Nome, dances joyfully, exactly as the author wrote" — o verbo da história repetido em todo plano.
//      Mesma família: a aparência de OUTRA pessoa do filme ("Leo, An old woman") e o trecho quebrado colado ao nome.
//   4. ROUPA de cidade em história antiga ou na cama.
//   5. TRAÇO ESCRITO na pista visual ("short-haired blonde woman") trocado pelo cabelo sorteado.
//
// A regra: só age com PROVA no próprio texto do pedido e só no que NÓS inventamos (origem 'deterministica' ou 'modelo') ou na narração copiada
// (forma 3). Descrição do autor, figura conhecida, bicho e criatura ficam byte a byte. Sem prova = a ficha de antes.
// Interruptor: FICHA_SEM_CONTRADICAO_2412 = 'off' volta ao de antes. Guardião: scripts/test-ficha-sem-contradicao-2412.mjs.
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { canonicaDeterministica } from '@/lib/cinematic/folhaDePersonagem'
import { generoDoNome } from '@/lib/cinematic/elencoEpoca'

export type ModoFichaSemContradicao2412 = 'off' | 'public'
export const FICHA_SEM_CONTRADICAO_2412: ModoFichaSemContradicao2412 = 'public' // desligar = 'off'
export const FICHA_SEM_CONTRADICAO_2412_VERSAO = 'ficha_sem_contradicao_2412_v1'
/** Gravado quando alguma ficha mudou: generation_id, momento e motivos. É por ele que se mede a nota dos filmes corrigidos. */
export const EVENTO_FICHA_SEM_CONTRADICAO_2412 = 'cinematic_sheet_contradiction'

type Ficha = FichaDePersonagem
export type MotivoDaFicha2412 = 'crianca' | 'genero' | 'narracao' | 'alheia' | 'roupa' | 'traco'

const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()
const escapaRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const inteira = (alt: string, flags = 'iu') => new RegExp(`(?<![\\p{L}\\p{N}])(?:${alt})(?![\\p{L}\\p{N}])`, flags)
const conta = (re: RegExp, t: string) => [...t.matchAll(new RegExp(re.source, 'giu'))].length

// ── gente no texto ─────────────────────────────────────────────────────────────────────────────────────────────────────
const MENINA = inteira('girls?|schoolgirls?|daughters?|meninas?|garotas?|garotinhas?|niñas?|fillettes?|mädchen|bambina|bambine|девочк[аи]')
const MENINO = inteira('boys?|schoolboys?|meninos?|garotos?|garotinhos?|niños?|garçons?|jungen?|bambino|мальчик[аи]?')
const CRIANCA = inteira('child|children|kids?|toddlers?|crianças?|enfants?|kind|kinder|bambini|ребёнок|дети|çocuk|çocuklar|طفل|أطفال|बच्चा|बच्चे')
const BEBE_QUE_ANDA = inteira('toddlers?')
const ADULTO = inteira(
  'm[ae]n|wom[ae]n|lad(?:y|ies)|gentlem[ae]n|guys?|adults?|couples?|teens?|teenagers?|students?|mothers?|moms?|mums?|mamas?|mommy|fathers?|dads?|daddy|husbands?|wi(?:fe|ves)|grandmothers?|grandfathers?|grandma|grandpa|teachers?|boss|doctors?|soldiers?|prince|princess|king|queen|' +
  'homens?|mulher(?:es)?|adultos?|m[ãa]es?|pais?|marido|esposa|senhor|senhora|hombres?|mujer(?:es)?|madres?|padres?|señor|señora|hommes?|femmes?|mères?|pères?|mann|männer|frau|frauen|uom(?:o|ini)|donn[ae]|мужчин[аы]|женщин[аы]|adam|kadın|رجل|امرأة',
)
/** Pai e mãe na cena não tornam adulta a "girl" da pista; "man", "prince", "teacher" tornam a prova duvidosa. */
const FAMILIA = inteira('mothers?|moms?|mums?|mamas?|mommy|fathers?|dads?|daddy|grandmothers?|grandfathers?|grandma|grandpa|m[ãa]es?|pais?|madres?|padres?|mères?|pères?', 'giu')
const BRINCADEIRA = inteira('toys?|play(?:s|ing|time|ground)?|dolls?|teddy|bedtime|stars?|brinqued\\w*|brinca\\w*|juguetes?|juega\\w*')
const MULHER = inteira('wom[ae]n|lad(?:y|ies)|girls?|mulher(?:es)?|mujer(?:es)?|femmes?|frau|frauen|donn[ae]|meninas?|niñas?|garotas?|mädchen')
const HOMEM = inteira('m[ae]n|gentlem[ae]n|guys?|boys?|homens?|hombres?|hommes?|mann|männer|uom(?:o|ini)|meninos?|niños?|garotos?')
/** "girl" também é mulher jovem em pista de banco de imagem, e criança em cena de susto com sangue é recusada pelo motor: com estes sinais nada muda. */
const HISTORIA_DE_ADULTO = inteira(
  'true love|in love|love (?:story|triangle)|jealous\\w*|kiss(?:es|ing|ed)?|romance|romantic|lovers?|girlfriends?|boyfriends?|dating|weddings?|marr(?:y|ied|iage)|brides?|grooms?|pregnan\\w*|divorce\\w*|affairs?|sexy|sensual|bikinis?|lingerie|swimsuits?|nude|naked|nightclubs?|clubs?|bars?|wine|beers?|whisk[e]?y|cigarettes?|smok(?:es|ing)|gym|offices?|jobs?|work(?:s|ing|ed)?|career|salary|university|college|driv(?:es|ing)|makeup|' +
  'bloody?|murder\\w*|kill\\w*|corpses?|guns?|weapons?|kni(?:fe|ves)|stab\\w*|kidnap\\w*|abus\\w*|suicid\\w*|tortur\\w*|' +
  'beij\\w+|namorad[oa]s?|casamento|noiv[oa]|sangue|assassin\\w*|escritório|trabalh\\w+|bes(?:o|a|ó|ando)|novi[oa]s?|boda|sangre|oficina|trabaj\\w+',
)

// ── o que é sorteio nosso ──────────────────────────────────────────────────────────────────────────────────────────────
const IDADE_SORTEADA = /\bin (?:his|her|their) (?:early|mid|late)[- ](?:twenties|thirties|forties)\b|\b(?:thirty|30)[- ]something\b/i
const ROUPA_DE_CIDADE = /\b(?:jackets?|t-shirts?|jeans|hoodies?|(?:grey|gray|black|olive|brown) (?:wool )?coats?|(?:rolled|rolled-up) sleeves|sweaters?|sneakers|trousers|shorts)\b/i
/** As marcas que as outras camadas da casa põem depois da descrição (estilo, origem, época, papel, âncoras): sempre preservadas. */
const MARCAS_DA_CASA = /;\s*(?=(?:a real\b|drawn in\b|origin:|period look:|dressed for the role:|appearance anchors:|facial hair as written:|pronoun from script:|the same character design\b))/i

function partes(canonica: string): { desc: string; cauda: string } {
  const m = MARCAS_DA_CASA.exec(canonica)
  return m ? { desc: canonica.slice(0, m.index), cauda: canonica.slice(m.index) } : { desc: canonica, cauda: '' }
}
const semNomeNaFrente = (f: Ficha, desc: string) => desc.replace(new RegExp(`^${escapaRe(f.nome)}\\s*,?\\s*`, 'i'), '')
const nomeado = (f: Ficha) => /^\p{Lu}/u.test(limpa(f.nome)) && !/^(?:the|a|an)\s/i.test(limpa(f.nome))
const generoDaCabeca = (desc: string): 'man' | 'woman' | null => {
  const c = desc.split(/\bwith\b|\bwearing\b|\.\s/i)[0]
  return /\b(?:woman|girl|lady)\b/i.test(c) ? 'woman' : /\b(?:man|boy|gentleman)\b/i.test(c) ? 'man' : null
}

// ── o texto em seções: a pista visual e a narração que ela ilustra ────────────────────────────────────────────────────────
interface Secao { pista: string; fala: string }
function secoes(texto: string): Secao[] {
  const out: Secao[] = []
  const re = /\[([^\]]*)\]([^[]*)/g
  for (const m of texto.matchAll(re)) out.push({ pista: limpa(m[1].replace(/^\s*(?:pexels|visual|scene)\s*:/i, '')), fala: limpa(m[2]) })
  return out
}
const citaNome = (t: string, nome: string) => inteira(escapaRe(nome)).test(t)

/** "Emma finds a lost girl": a criança da frase é outra pessoa. ("Lily is a girl", "Lily, a little girl" = a própria.) */
function criancaEhOutra(f: Ficha, falas: string): boolean {
  const nome = escapaRe(f.nome)
  const crianca = [MENINA, MENINO, CRIANCA].map((r) => r.source).join('|')
  return falas.split(/(?<=[.!?…])\s+|\n+/).some((x) => citaNome(x, f.nome)
    && new RegExp(`(?<![\\p{L}])(?:an?|the|this|that|her|his|uma?|o|a|la|el|una?|ein|eine|das)\\s+(?:[\\p{L}-]+\\s+){0,2}(?:${crianca})`, 'iu').test(x)
    && !new RegExp(`${nome}(?:,|\\s+(?:is|was|é|era|es|ist|war))\\s+(?:only\\s+)?(?:an?|the|uma?|una?|ein|eine)\\s`, 'iu').test(x))
}
/** A história só tem criança (nenhum adulto citado em lugar nenhum), ou a pista das seções deste nome só mostra criança. */
function provaDeCrianca(f: Ficha, texto: string, ss: ReadonlyArray<Secao>): 'girl' | 'boy' | 'child' | 'toddler' | null {
  if (HISTORIA_DE_ADULTO.test(texto)) return null
  const temCrianca = (t: string) => MENINA.test(t) || MENINO.test(t) || CRIANCA.test(t)
  const minhas = nomeado(f) ? ss.filter((s) => citaNome(s.fala, f.nome) || citaNome(s.pista, f.nome)).map((s) => s.pista).join(' | ') : ''
  if (nomeado(f) && criancaEhOutra(f, ss.length ? ss.map((s) => s.fala).join(' ') : texto)) return null
  const daHistoria = temCrianca(texto) && !ADULTO.test(texto)
  // "girl" sozinha só prova criança se o resto da história não tem adulto fora da família; "child/kid" na pista prova por si
  const daPista = !!minhas && !ADULTO.test(minhas) && (CRIANCA.test(minhas) || (temCrianca(minhas) && !ADULTO.test(texto.replace(FAMILIA, ' '))))
  if (!daHistoria && !daPista) return null
  const fonte = daPista ? minhas : texto
  if (BEBE_QUE_ANDA.test(fonte)) return 'toddler'
  const nome = nomeado(f) ? generoPeloNome(f.nome) : null
  if (nome) return nome === 'woman' ? 'girl' : 'boy'
  const ela = conta(MENINA, fonte), ele = conta(MENINO, fonte)
  return ela > 0 && ele === 0 ? 'girl' : ele > 0 && ela === 0 ? 'boy' : 'child'
}

/** A ficha de criança do gerador da casa, com a roupa e o cabelo dele. */
function fichaDeCrianca(f: Ficha, quem: 'girl' | 'boy' | 'child' | 'toddler', usados: Set<string>, pequena: boolean): string {
  const papel = quem === 'girl' ? 'little girl she' : quem === 'boy' ? 'little boy he' : 'little child'
  const c = canonicaDeterministica(f.nome, 'humano', null, `${papel} | `, usados)
  if (quem === 'toddler') return c.replace(/\ba (?:child|girl|boy) about nine years old\b/, 'a toddler about two years old')
  return pequena ? c : c.replace('about nine years old', 'about twelve years old')
}

// nomes inequívocos que a tabela da casa (elencoEpoca) não tem; lidos só aqui
const MAIS_ELAS = new Set('maya lili aninha nina vera nora eva stella hazel violet scarlett victoria natalie katherine megan lauren amy karen lisa linda barbara nancy sandra monica veronica ingrid greta heidi claudia renata adriana carolina natalia irina olga svetlana tatiana'.split(' '))
const MAIS_ELES = new Set('leo leonardo elias adam ryan kevin mark marcus eric victor hugo theo oscar henrique diogo andre ricardo eduardo jake luke nathan aaron andrew alexander anthony christopher brian jason jonathan joshua justin kyle mason nicholas patrick paul philip simon stephen steven timothy tyler walter finn hans klaus stefan sergei ivan dmitri vladimir ronaldo messi'.split(' '))
export function generoPeloNome(nome: string): 'man' | 'woman' | null { // KINEO-FOTO-COM-FICHA-2612 — a leitura da folha e a da foto usam a mesma lista de nomes
  const p = limpa(nome).split(' ')[0].toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  return generoDoNome(nome) ?? (MAIS_ELAS.has(p) ? 'woman' : MAIS_ELES.has(p) ? 'man' : null)
}
/** Quem é a pessoa nomeada, pelo primeiro nome ou pela única pessoa que a pista das seções dela mostra. */
function generoProvado(f: Ficha, ss: ReadonlyArray<Secao>): 'man' | 'woman' | null {
  const doNome = generoPeloNome(f.nome)
  if (doNome) return doNome
  const minhas = ss.filter((s) => citaNome(s.fala, f.nome) || citaNome(s.pista, f.nome)).map((s) => s.pista).join(' | ')
  const ela = MULHER.test(minhas), ele = HOMEM.test(minhas)
  return ela === ele ? null : ela ? 'woman' : 'man'
}

/** "Nome, dances joyfully…, exactly as the author wrote": o trecho vem colado ao nome na história (predicado, possessivo ou fala), não o descreve. */
export function narracaoComoAparencia(f: Pick<Ficha, 'nome' | 'canonica' | 'tipo' | 'origem'>, texto: string): boolean {
  if (f.tipo !== 'humano' || f.origem !== 'autor') return false
  const m = new RegExp(`^${escapaRe(f.nome)},\\s*(.+?),\\s*exactly as the author wrote(?!\\s*:)`, 'iu').exec(limpa(f.canonica))
  if (!m) return false
  const trecho = m[1]
  if (/^['’]s\b/u.test(trecho)) return true
  // aposto e idade são descrição mesmo colados ao nome ("Leo the prince", "Zoe 6yo", "Ivy six years old", "Sam wearing a red cap")
  if (/^(?:the|a|an|o|a|os|as|um|uma|el|la|un|una|le|der|die|das|ein|eine|il|lo|\d)/iu.test(trecho.split(' ')[0]) && /^(?:the|a|an|o|os|as|um|uma|el|la|un|una|le|der|die|das|ein|eine|il|lo|\d\S*)$/iu.test(trecho.split(' ')[0])) return false
  if (/\b(?:years?|months?|weeks?)[- ]old\b|\banos\b|\baños\b/iu.test(trecho) || /^(?:wearing|dressed|with|aged)\b/iu.test(trecho)) return false
  const t = limpa(texto.replace(/\[[^\]]*\]/g, ' ').replace(/\*\*/g, ''))
  return new RegExp(`(?<![\\p{L}\\p{N}])${escapaRe(f.nome)}(?:['’]s)?\\s+${escapaRe(trecho)}(?![\\p{L}\\p{N}])`, 'iu').test(t)
    || new RegExp(`(?<![\\p{L}\\p{N}])${escapaRe(f.nome)}\\s*:\\s*["“«]\\s*${escapaRe(trecho)}(?![\\p{L}\\p{N}])`, 'iu').test(t)
}

/** A ficha 'do autor' que não é desta pessoa: o texto quebrado colado ao nome (`MayaNobody" tag"`) ou a aparência de gênero contrário ao nome,
 *  escrita numa frase que nem cita a pessoa ("An old woman stands crying" na ficha do Leo). */
export function aparenciaAlheia(f: Pick<Ficha, 'nome' | 'canonica' | 'tipo' | 'origem'>, texto: string): boolean {
  if (f.tipo !== 'humano' || f.origem !== 'autor' || !nomeado(f as Ficha)) return false
  const c = limpa(f.canonica)
  if (new RegExp(`^${escapaRe(f.nome)}\\p{L}[^;]*["”]`, 'iu').test(c)) return true
  const desc = semNomeNaFrente(f as Ficha, partes(c).desc)
  const lido = generoDaCabeca(desc), certo = generoPeloNome(f.nome)
  if (!lido || !certo || lido === certo || desc.split(' ').length > 6) return false
  const frases = limpa(texto.replace(/\[[^\]]*\]/g, '. ')).split(/(?<=[.!?…])\s+/).filter((x) => x.toLowerCase().includes(desc.toLowerCase()))
  return frases.length > 0 && !frases.some((x) => citaNome(x, f.nome))
}
const ADULTA = inteira('wom[ae]n|lad(?:y|ies)|mothers?|moms?|wi(?:fe|ves)|grandmothers?|queens?|princess|mulher(?:es)?|m[ãa]es?|mujer(?:es)?|madres?')
const ADULTO_HOMEM = inteira('m[ae]n|gentlem[ae]n|guys?|fathers?|dads?|husbands?|grandfathers?|kings?|princes?|homens?|homem|pais?|hombres?|padres?')
/** Ficha a refazer: o pedido só mostra pessoa deste gênero como criança ("boy walks through frozen city" e o Leo). */
function criancaDoGenero(texto: string, genero: 'man' | 'woman' | null): 'girl' | 'boy' | null {
  if (!genero || HISTORIA_DE_ADULTO.test(texto)) return null
  if (genero === 'woman') return MENINA.test(texto) && !ADULTA.test(texto) ? 'girl' : null
  return MENINO.test(texto) && !ADULTO_HOMEM.test(texto) ? 'boy' : null
}

// ── a roupa da história ──────────────────────────────────────────────────────────────────────────────────────────────────
const EPOCAS: ReadonlyArray<{ re: RegExp; roupa: string }> = [
  { re: inteira('jesus|christ|cristo|jésus|lazarus|lázaro|bible|biblical|bíblia|bíblic[oa]|moses|moisés|apostles?|apóstolos?|disciples?|discípulos?|jerusalem|jerusalém|jerusalén|nazareth|nazaré|bethlehem|belém|galilee|galileia'), roupa: 'a long plain linen tunic, a woven wool mantle and leather sandals of biblical times' },
  { re: inteira('pharaohs?|faraós?|faraones?|tutankha[mn]\\w*|ancient egypt|egito antigo|antiguo egipto|cleopatra|cleópatra'), roupa: 'white pleated linen, a broad gold collar and sandals of ancient Egypt' },
  { re: inteira('gladiators?|gladiador(?:es)?|ancient rome|roman empire|império romano|imperio romano|ancient greece|grécia antiga|spartans?|espartanos?'), roupa: 'a belted wool tunic, a cloak and leather sandals of the ancient world' },
  { re: inteira('medieval|middle ages|idade média|edad media|mittelalter'), roupa: 'a laced wool tunic, a long cloak and leather boots of medieval times' },
]
const REALEZA = inteira('kings?|queens?|princes?|princess(?:es)?|pharaohs?|emperors?|rei|rainha|príncipe|princesa|rey|reina')
/** Século XXI escrito na história: não é filme de época (o museu, o viajante do tempo). */
const HOJE = inteira('phones?|smartphones?|internet|laptops?|computers?|cars?|tourists?|museums?|time travel\\w*|celular|computador|carro|turistas?|museu|museo|teléfono|coche')
/** Lido só nas PISTAS visuais e em metade delas: "sleep" solto na narração não põe ninguém de pijama. */
const NA_CAMA = inteira('beds?|pillows?|pyjamas?|pajamas?|asleep|sleeping|cama|travesseiro|almohada|dormindo|durmiendo')
const FORA_DE_CASA = inteira('streets?|city|forests?|woods|driv(?:es|ing)|cars?|office|school|park|beach|train|airport|rua|cidade|floresta|calle|ciudad|bosque')

function roupaDaHistoria(f: Ficha, texto: string, ss: ReadonlyArray<Secao>): string | null {
  const epoca = EPOCAS.find((e) => e.re.test(texto))
  if (epoca && !HOJE.test(texto)) return REALEZA.test(f.nome) ? `${epoca.roupa}, richly embroidered as royalty` : epoca.roupa
  const naCama = ss.filter((s) => NA_CAMA.test(s.pista)).length
  if (naCama >= 2 && naCama * 2 >= ss.length && !FORA_DE_CASA.test(texto)) return 'soft plain cotton pajamas'
  return null
}
/** Troca só a roupa de cidade da descrição sorteada: "wearing X" (o gerador) ou a frase "He wears X." (o modelo). */
function comRoupa(desc: string, roupa: string): string {
  if (!ROUPA_DE_CIDADE.test(desc)) return desc
  const pron = /\bShe\b/.test(desc) ? 'She' : /\bHe\b/.test(desc) ? 'He' : 'They'
  const frases = desc.split(/(?<=\.)\s+/)
  const i = frases.findIndex((s) => ROUPA_DE_CIDADE.test(s))
  if (i < 0) return desc
  const s = frases[i]
  const k = s.search(/,?\s*(?:and\s+)?\b(?:wearing|wears?|dressed in)\b/i)
  if (k < 0) return desc
  const ponto = /\.$/.test(s) ? '.' : ''
  frases[i] = k === 0 || /^\s*(?:he|she|they)$/i.test(s.slice(0, k).trim()) ? `${pron} wear${pron === 'They' ? '' : 's'} ${roupa}${ponto}` : `${s.slice(0, k)}, wearing ${roupa}${ponto}`
  return frases.filter((x, j) => j === i || !ROUPA_DE_CIDADE.test(x)).join(' ')
}

// ── o traço escrito na pista ─────────────────────────────────────────────────────────────────────────────────────────────
const TRACO = '(?:blond|blonde|brunette|red-haired|redhead|dark-haired|black-haired|white-haired|gr[ae]y-haired|silver-haired|short-haired|long-haired|curly-haired|bald|bearded|elderly|middle-aged|obese|muscular|freckled|veiled|hijabi)'
const TRACO_RE = new RegExp(`(?<![\\p{L}-])${TRACO}(?![\\p{L}-])`, 'iu')
const DE_CABELO = /blond|brunette|hair|redhead|bald/i
/** O único conjunto de traços que o pedido escreve antes do papel sem nome ("the same short-haired blonde woman" → "short-haired blonde"). */
function tracoEscrito(f: Ficha, texto: string): string | null {
  if (nomeado(f)) return null
  const nucleo = limpa(f.nucleo || f.nome.split(' ').pop()).toLowerCase()
  if (!/^(?:man|woman|boy|girl|person|child)$/.test(nucleo)) return null
  const achados = new Set<string>()
  for (const m of texto.matchAll(new RegExp(`((?:(?<![\\p{L}-])[\\p{L}-]+,?\\s+){1,4})${nucleo}(?![\\p{L}])`, 'giu'))) {
    const t = m[1].toLowerCase().replace(/,/g, '').split(/\s+/).filter((w) => new RegExp(`^${TRACO}$`, 'iu').test(w))
    if (t.length) achados.add(t.join(' '))
  }
  const lista = [...achados].sort((a, b) => b.length - a.length)
  // duas pessoas diferentes ("an elderly woman", "a blonde woman") = não se sabe quem é: nada muda
  return lista.length && lista.every((t) => t.split(' ').every((w) => lista[0].split(' ').includes(w))) ? lista[0] : null
}
function comTraco(f: Ficha, desc: string, traco: string): string {
  const d = semNomeNaFrente(f, desc)
  if (traco.split(' ').every((w) => d.toLowerCase().includes(w))) return desc
  const artigo = /^[aeiou]/i.test(traco) ? 'an' : 'a'
  let novo = d.replace(/^an?\s+(?=(?:elderly\s+)?(?:woman|man|girl|boy|person|child)\b)/i, `${artigo} ${traco} `)
  if (novo === d) return desc
  if (DE_CABELO.test(traco)) novo = novo.replace(/\bwith (?:short dark|messy brown|curly black|straight sandy-blond|wavy chestnut|short reddish|curly) hair,\s*/i, 'with ')
  if (/elderly/i.test(traco)) novo = novo.replace(IDADE_SORTEADA, 'in their seventies')
  if (/middle-aged/i.test(traco)) novo = novo.replace(IDADE_SORTEADA, 'about fifty years old')
  return `${f.nome}, ${novo}`
}

/** UMA ficha. `mudou` vazio = a mesma ficha, o mesmo objeto. */
export function fichaSemContradicao2412(f: Ficha, texto: string, usados: Set<string> = new Set()): { ficha: Ficha; mudou: MotivoDaFicha2412[] } {
  if (f.tipo !== 'humano' || (f.origem as string) === 'mitica') return { ficha: f, mudou: [] }
  const t = String(texto ?? '')
  const ss = secoes(t)
  const { desc, cauda } = partes(limpa(f.canonica))

  const alheia = aparenciaAlheia(f, t)
  if (alheia || narracaoComoAparencia(f, t)) {
    const provado = generoProvado(f, ss) ?? (alheia ? null : f.genero)
    const quem = provaDeCrianca(f, t, ss) ?? criancaDoGenero(t, provado), genero = quem ? null : provado
    const roupa = roupaDaHistoria(f, t, ss)
    // criança: a ficha inteira da casa. Adulto: só quem é — sem cabelo escrito, a leitura da folha (fichaRala + âncoras) dá cabelo, rosto e roupa
    // iguais em todo plano; a roupa de época vai pela marca que a casa já lê e que vence a roupa lida da imagem.
    const nova = quem ? fichaDeCrianca(f, quem, usados, CRIANCA.test(t) || BRINCADEIRA.test(t)) : `${f.nome}${genero ? `, a ${genero}` : ''}${roupa && !/dressed for the role:/i.test(cauda) ? `; dressed for the role: ${roupa}` : ''}`
    return { ficha: { ...f, canonica: `${nova}${cauda}`, genero: quem === 'girl' ? 'woman' : quem === 'boy' ? 'man' : genero }, mudou: [alheia ? 'alheia' : 'narracao'] }
  }
  if (f.origem === 'autor') return { ficha: f, mudou: [] }

  const mudou: MotivoDaFicha2412[] = []
  let nova = desc, genero = f.genero
  const idadeNossa = IDADE_SORTEADA.test(desc)
  const quem = idadeNossa ? provaDeCrianca(f, t, ss) : BEBE_QUE_ANDA.test(f.nome) && /nine years old/i.test(desc) ? 'toddler' as const : null
  if (quem && (nomeado(f) || CRIANCA.test(f.nome) || MENINA.test(f.nome) || MENINO.test(f.nome))) {
    nova = fichaDeCrianca(f, quem, usados, CRIANCA.test(t) || BRINCADEIRA.test(t))
    genero = quem === 'girl' ? 'woman' : quem === 'boy' ? 'man' : genero
    mudou.push('crianca')
  } else if (idadeNossa && nomeado(f)) {
    const certo = generoPeloNome(f.nome), lido = generoDaCabeca(semNomeNaFrente(f, desc))
    if (certo && lido && certo !== lido) { nova = canonicaDeterministica(f.nome, 'humano', null, `${certo} ${certo === 'woman' ? 'she' : 'he'} | `, usados); genero = certo; mudou.push('genero') }
  }
  if (!mudou.includes('crianca')) {
    const traco = tracoEscrito(f, t)
    if (traco) { const c = comTraco(f, nova, traco); if (c !== nova) { nova = c; mudou.push('traco') } }
  }
  const roupa = roupaDaHistoria(f, t, ss)
  if (roupa) { const c = comRoupa(nova, roupa); if (c !== nova) { nova = c; mudou.push('roupa') } }
  return mudou.length ? { ficha: { ...f, canonica: `${nova.replace(/[\s.;,]+$/, '')}${cauda}`, genero }, mudou } : { ficha: f, mudou }
}

export interface ElencoSemContradicao2412 { elenco: Ficha[]; trocas: Array<[string, string]>; motivos: MotivoDaFicha2412[] }
/** O elenco inteiro. Nada provado, ou 'off' = o mesmo array. Nunca lança. */
export function elencoSemContradicao2412(elenco: ReadonlyArray<Ficha>, texto: string, intocaveis: ReadonlyArray<string> = [], modo: ModoFichaSemContradicao2412 = FICHA_SEM_CONTRADICAO_2412): ElencoSemContradicao2412 {
  const igual = { elenco: elenco as Ficha[], trocas: [], motivos: [] }
  if (modo === 'off' || !elenco.length) return igual
  try {
    const usados = new Set<string>()
    const fora = new Set(intocaveis.map((n) => limpa(n).toLowerCase())) // personagem próprio do cliente ou herdado do filme anterior: o desenho dele manda
    const r = elenco.map((f) => (fora.has(limpa(f.nome).toLowerCase()) ? { ficha: f, mudou: [] as MotivoDaFicha2412[] } : fichaSemContradicao2412(f, texto, usados)))
    if (!r.some((x) => x.mudou.length)) return igual
    return { elenco: r.map((x) => x.ficha), motivos: r.flatMap((x) => x.mudou), trocas: r.flatMap((x, i): Array<[string, string]> => (x.ficha.canonica !== elenco[i].canonica ? [[elenco[i].canonica, x.ficha.canonica]] : [])) }
  } catch { return igual }
}
