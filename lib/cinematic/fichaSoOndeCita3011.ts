// ═══ KINEO-FICHA-SO-ONDE-CITA-3011 [CEO semana 3, 30/11: pacote "Direção do filme", item 1 — auditoria 1 do diretor Gemini] ═══════════════════════
// A ficha inventada saiu em 4 de 10 filmes da amostra (02, 03, 09, 10) e nos casos da fila (North Sentinel dab56674, ZA c9272ee9, Shiro e3864c10,
// Alcatraz 7fabc95b). Causa por etapa, conferida nos claims de 26-29/11 (docs/semana-3/DIRECAO-DO-FILME-DIAGNOSTICO-3011.md):
//   (a) a ficha vai a TODO plano: protagonistaEmTodaCena (lib/filmes/filme15Elenco) força "The only person in this shot is the same main character (…)"
//       em toda cena que não cita o elenco, e a metade de cena fundida do Kling 4 (promptDaSecao) herda "Identity: …" da cena-mãe. O plano aéreo da
//       ilha (02) e o museu de fósseis (10) ganharam um homem de jaqueta;
//   (b) roteiro SEM protagonista ganha ficha: "Home to the Sentinelese tribe" virou "the sentinelese warrior" (elenco determinístico, sem nome
//       próprio, nenhum pronome de pessoa no roteiro) e foi às 4 cenas do documentário;
//   (c) ser não humano tipado como humano: "Kevin la banane" (03, tipo humano, origem autor) e "the top hunter" (10, o Alossauro: "made it the top
//       hunter") levaram a ficha de gente — homem de jaqueta no lugar da banana, jaqueta e calça no dinossauro.
// Aqui, num passe FINAL sobre os prompts que vão ao still e ao motor (depois de toda injeção de ficha):
//   1. a ficha de um personagem só fica no plano cujo texto do AUTOR (a fala do plano e o marcador [Pexels: …]) o cita — pelo nome próprio, pelo
//      núcleo do papel ("warrior", "hunter"), pelo pronome de pessoa da 3ª pessoa (o protagonista) ou pela 1ª pessoa (o narrador protagonista);
//   2. roteiro sem protagonista (ninguém do elenco citado em plano nenhum, elenco só determinístico e sem nome próprio): a ficha sai de todo plano;
//   3. ser que o roteiro diz não humano ("Kevin la banane", "the pineapple boss", "made it the top hunter" com o Alossauro na frase): a ficha de gente
//      sai do plano; para comida personificada entra a ficha da própria coisa com rosto (descricaoDoSerPersonificado).
// Cego por língua (o nome do papel em inglês e a fala em outra língua, ninguém citado em plano nenhum) com personagem do AUTOR = nada muda (hoje).
// Descrever em positivo o que ocupa o quadro: nada de "no protagonist" — o plano fica com a ação e o sujeito que já tem.
// Puro e determinístico; sem rede. Guardião com mutantes: scripts/test-ficha-so-onde-cita-3011.mjs. 'off' = byte a byte.
import { semFichaDoPlano, trechosDaFichaDoPlano } from '@/lib/cinematic/fichaReprovada1911'
import { descricaoDoSerPersonificado } from '@/lib/cinematic/seresFieis'
import { ESPECIES_DA_FOLHA } from '@/lib/cinematic/folhaDePersonagem'

export type ModoFichaSoOndeCita = 'off' | 'internal' | 'all'
/** CEO 30/11: 'internal' = só a conta exata do ensaio (isDryRunAccount); 'all' só com revisor independente, prova e o sim da CEO. */
export const FICHA_SO_ONDE_CITA_3011: ModoFichaSoOndeCita = 'all' // KINEO-VIRAR-FICHA-3011 [dono 30/11 ~15:45 "Pode virar", filme 10 refeito a4ac405f]: todo cliente; a casa exata só com o pedido explícito (na rota)
export const fichaSoOndeCitaLigada = (modo: ModoFichaSoOndeCita, contaDoEnsaio: boolean): boolean => modo === 'all' || (modo === 'internal' && contaDoEnsaio)
/** O evento do passe (só a casa): o relato, o início do roteiro (para casar com o claim do dia) e os prompts das cenas depois do passe. */
export const FICHA_SO_ONDE_CITA_EVENTO = 'ficha_so_onde_cita_3011'
export const FICHA_SO_ONDE_CITA_VERSAO = 'ficha_so_onde_cita_3011_v4' // v4 [revisor 30/11, volta 3]: sobrenome de bicho ("Megan Fox") é gente; frase clivada não é predicado; "the banana guy" é gente // v3 [revisor 30/11]: espécie só no núcleo; pronome por quem já foi citado; 2ª pessoa // v2: a trava e a folha não devolvem a ficha tirada; comida personificada vira a ficha do elenco

export interface PersonagemDaFicha { nome: string; nucleo?: string | null; origem?: string | null; tipo?: string | null; protagonista?: boolean | null; genero?: string | null }
/** O texto do AUTOR de um plano: a fala que toca nele e o marcador do roteiro ([Pexels: …]). Nada do texto que nós escrevemos. */
export interface TextoDoPlano { fala?: string | null; marcador?: string | null }
export interface RelatoFichaSoOndeCita {
  versao: string
  /** planos (1-based) que perderam a ficha, e de quem */
  sem_ficha: Array<{ plano: number; nomes: string[]; motivo: 'nao_citado' | 'sem_protagonista' | 'nao_humano' | 'outro_age' /* KINEO-FICHA-FORA-DO-OUTRO-0312 */ }>
  /** planos (1-based) em que a ficha de gente virou a ficha da coisa personificada */
  ser_personificado: Array<{ plano: number; nome: string; especie: string }>
  /** personagens que o roteiro diz não humanos, com a espécie */
  nao_humanos: Array<{ nome: string; especie: string; comida: boolean }>
  /** roteiro sem protagonista: ninguém do elenco ganha ficha nem folha */
  sem_protagonista: boolean
  /** os trechos de ficha de quem não ganha folha (sem protagonista; bicho tipado como gente) — vão ao registro fichaCortada1311 da rota */
  trechos_sem_folha: string[]
  /** personagens cegos por língua (ninguém citado e ficha do autor): ficaram como hoje */
  cegos: string[]
  mudou: boolean
}

const norm = (s: unknown) => String(s ?? '').normalize('NFC')
const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const ARTIGO_RE = /^(?:the|a|an|o|a|os|as|el|la|los|las|le|les|l'|der|die|das)\s+/iu
const palavra = (w: string) => new RegExp(`(?<![\\p{L}\\p{N}])${escapa(w)}(?:'s|’s)?(?![\\p{L}\\p{N}])`, 'iu')

/** As chaves com que o autor cita o personagem: as palavras de nome próprio (maiúscula) ou, sem nome próprio, o núcleo do papel (a última palavra). */
export function chavesDoPersonagem(p: PersonagemDaFicha): string[] {
  const nome = norm(p.nome).trim().replace(ARTIGO_RE, '')
  const palavras = nome.split(/[\s,]+/u).filter(Boolean)
  const proprias = palavras.filter((w) => /^\p{Lu}/u.test(w) && w.length >= 2)
  const chaves = new Set<string>()
  if (proprias.length) for (const w of proprias) chaves.add(w.toLowerCase())
  else {
    const nucleo = (norm(p.nucleo).trim() || palavras[palavras.length - 1] || '').toLowerCase().split(/\s+/u).pop() ?? ''
    if (nucleo.length >= 2) { chaves.add(nucleo); chaves.add(`${nucleo}s`); if (/(?:s|x|ch|sh)$/u.test(nucleo)) chaves.add(`${nucleo}es`); if (nucleo.endsWith('man')) chaves.add(`${nucleo.slice(0, -3)}men`) }
  }
  return [...chaves]
}
const temNomeProprio = (p: PersonagemDaFicha) => norm(p.nome).trim().replace(ARTIGO_RE, '').split(/\s+/u).some((w) => /^\p{Lu}/u.test(w) && w.length >= 2)

// pronomes de PESSOA (não "it"/"its"/"they"): 3ª pessoa do singular e 1ª pessoa do singular, nas línguas dos roteiros dos clientes.
// Ambíguo (fr "il"/"elle" também é coisa; de "sie" também é "eles") só AUMENTA a citação: o plano fica com a ficha, como hoje.
const TERCEIRA_RE = /(?<![\p{L}\p{N}'’])(?:he|she|him|her|his|hers|himself|herself|ele|ela|dele|dela|él|ella|il|elle|lui|lei|egli|er|sie|ihm|ihn|ihr|sein|seine|o|ona|onu|onun|ona)(?![\p{L}\p{N}'’])/iu
// "I" só maiúsculo (o resto sem caixa: "My", "Je", "Mi" abrem frase)
const PRIMEIRA_RE = /(?<![\p{L}\p{N}'’])I(?![\p{L}\p{N}'’])|(?<![\p{L}\p{N}'’])(?:me|my|mine|myself|eu|meu|minha|meus|minhas|comigo|yo|mi|mí|mis|conmigo|je|moi|mon|ma|mes|ich|mich|mir|mein|meine|io|mio|mia|ben|beni|benim|bana)(?![\p{L}\p{N}'’])|(?<![\p{L}\p{N}])[jJ]['’]/u
const PRIMEIRA_SEM_CAIXA_RE = new RegExp(PRIMEIRA_RE.source.replace('(?<![\\p{L}\\p{N}\'’])I(?![\\p{L}\\p{N}\'’])|', ''), 'iu')
const primeiraPessoa = (t: string) => /(?<![\p{L}\p{N}'’])I(?![\p{L}\p{N}'’])/u.test(t) || PRIMEIRA_SEM_CAIXA_RE.test(t)
// 2ª pessoa ("You wake up at 3am", "Você acorda"): o roteiro fala com o protagonista — conta como citação dele, como a 1ª pessoa do narrador.
// Ambíguo (fr "du" artigo, pt/es "te") só AUMENTA a citação: a ficha fica, como hoje.
const SEGUNDA_RE = /(?<![\p{L}\p{N}'’])(?:you|your|yours|yourself|você|vocês|teu|tua|contigo|tú|tu|usted|toi|ton|tes|vous|votre|vos|du|dich|dir|dein|deine|tuo|sen|seni|senin|sana)(?![\p{L}\p{N}'’])/iu
const MASCULINO_RE = /(?<![\p{L}\p{N}'’])(?:he|him|his|himself|ele|dele|él|il|lui|egli|er|ihm|ihn|sein|seine)(?![\p{L}\p{N}'’])/iu
const FEMININO_RE = /(?<![\p{L}\p{N}'’])(?:she|her|hers|herself|ela|dela|ella|elle|lei|sie|ihr)(?![\p{L}\p{N}'’])/iu
// a pessoa sem nome do texto do autor ("An 18-year-old leaves home", "A wealthy man wakes up", "Someone was standing outside"): conta como o
// protagonista quando ele é a ÚNICA pessoa do elenco — é ele, dito por outra palavra.
const PESSOA_SEM_NOME_RE = /(?<![\p{L}\p{N}])(?:\d{1,2}[- ]year[- ]old|man|woman|boy|girl|guy|lady|teen|teenager|student|kid|child|person|someone|somebody|homem|mulher|menino|menina|rapaz|moça|jovem|alguém|hombre|mujer|chico|chica|niño|niña|joven|alguien|homme|femme|garçon|fille|quelqu'un|mann|frau|junge|mädchen|jemand|adam|kadın|kız|oğlan|biri)(?![\p{L}\p{N}])/iu
// "o"/"ona" (turco "ele/ela") e "o" (pt artigo) — o artigo português "o" daria citação falsa em todo plano: só conta com a fala em turco (ı, ş, ğ, ü).
const TURCO_RE = /[ıİşŞğĞ]/u
function citaPorPronome(texto: string, re: RegExp): boolean {
  if (re === PRIMEIRA_RE) return primeiraPessoa(texto)
  if (re !== TERCEIRA_RE) return re.test(texto)
  const t = TURCO_RE.test(texto) ? texto : texto.replace(/(?<![\p{L}\p{N}'’])(?:o|ona|onu|onun)(?![\p{L}\p{N}'’])/giu, ' ')
  return re.test(t)
}

// ═══ KINEO-FICHA-FORA-DO-OUTRO-0312 [dono 03/12: "deixe os motores nota média 8, 8,5"; diagnóstico docs/semana-3/MOTORES-NOTA-8-CAUSAS-0312.md, C2, filme nº 2] ═══
// O pronome possessivo ou objeto da fala ("her tomb", "his kingdom"; o sujeito "He meets…" não entra: ele é quem age) mantinha a ficha num plano em que OUTRAS pessoas agem: nº 2, plano 4 "A group of scientists examines a mummy"
// com "Identity: the egyptian woman" (a egípcia na sala de cirurgia). Agora, o plano em que o personagem é citado SÓ por pronome de 3ª pessoa (nem nome,
// nem papel, nem 1ª/2ª pessoa, nem pessoa sem nome) e cuja AÇÃO (o nosso texto do plano, sem a ficha e sem as nossas cláusulas) nomeia outro sujeito
// humano por papel ("scientists", "king", "adviser") sem citar o personagem (nem pelo papel, nem por pronome, nem por "woman"/"man") perde a ficha dele.
// "She meets the king" com a ação "The young woman bows to the king" fica (a ação cita a mulher). false = byte a byte o de 02/12.
export const FICHA_FORA_DO_OUTRO_0312: boolean = true // desligar = false
const OUTRO_HUMANO_0312_RE = /(?<![\p{L}\p{N}])(scientists?|archaeologists?|archeologists?|researchers?|doctors?|surgeons?|nurses?|kings?|queens?|princes?|princess(?:es)?|advis[eo]rs?|counsel(?:l)?ors?|ministers?|guards?|soldiers?|warriors?|knights?|police(?:m[ae]n|wom[ae]n)?|officers?|detectives?|priests?|monks?|workers?|villagers?|crowds?|tourists?|explorers?|students?|teachers?|pharaohs?|emperors?|servants?|merchants?|sailors?|pirates?|hunters?|farmers?|engineers?|astronauts?|pilots?|reporters?|journalists?|courtiers?|nobles?|spectators?|onlookers?)(?![\p{L}\p{N}])/giu
/** Pronome SUJEITO de 3ª pessoa no texto do autor ("He meets new friends"): o personagem é quem age; a regra não vale. */
const SUJEITO_3_0312_RE = /(?<![\p{L}\p{N}'’])(?:he|she|ele|ela|él|ella|il|elle|er|egli|lei)(?![\p{L}\p{N}'’])/iu
const PRONOME_EM_INGLES_0312_RE = /(?<![\p{L}\p{N}'’])(?:he|she|him|her|his|hers|himself|herself)(?![\p{L}\p{N}'’])/iu
/** A AÇÃO do plano para a regra: sem a ficha (semFichaDoPlano) e sem as nossas cláusulas de luz, época, origem, lugar e a cauda de proteção. */
export function acaoDoPlano0312(plano: string): string {
  let t = semFichaDoPlano(String(plano ?? ''))
  for (const re of [/Light: [^.]+\./gu, /Period setting: [^.]+\./gu, /Everyone shown has the natural features of [^.]+ people\./gu, /People: [^.]+\./gu, /People in the shot wear [^.]+\./gu, /Setting: [^.]*?(?:\([^)]*\))?\./gu, /,?\s*no readable text[\s\S]*$/u, /\s*Mouth closed, no speaking\.?/gu]) t = t.replace(re, ' ')
  return t.replace(/\s+/gu, ' ').trim()
}
/** A ação nomeia outro humano por papel (que não é o papel do próprio personagem) e não cita o personagem de jeito nenhum. */
export function outroAgeSemOPersonagem0312(plano: string, p: PersonagemDaFicha): boolean {
  const acao = acaoDoPlano0312(plano)
  if (!acao) return false
  const chaves = chavesDoPersonagem(p)
  if (chaves.some((c) => palavra(c).test(acao)) || PRONOME_EM_INGLES_0312_RE.test(acao) || PESSOA_SEM_NOME_RE.test(acao)) return false
  if (ALVO_PASSIVO_0312_RE.test(acao)) return false // [revisão Gemini 03/12, bloqueador 3] "handcuff the captive", "over the patient": o personagem está na cena, sofrendo a ação
  const proprias = new Set([...chaves, ...formasDoNucleo0312(p)]) // [revisão Gemini 03/12, bloqueador 3] o papel do próprio personagem nomeado ("Dr. Elena", nucleo scientist) não é "outro"
  return [...acao.matchAll(OUTRO_HUMANO_0312_RE)].some((m) => !proprias.has(m[1].toLowerCase()))
}
// ═══ [revisão Gemini 03/12, bloqueador 3] o "her"/"him" OBJETO ("the guards arrested her at the bridge", "operated on him") põe o personagem NA cena. A regra
// só vale quando a citação por pronome é POSSESSIVA em inglês ("her tomb", "his kingdom", o caso nº 2) e nenhum pronome de 3ª pessoa é objeto; fora do
// inglês (dele, dela, seu, su, son…) a regra não vale e a ficha fica como em 02/12.
const POSSESSIVO_3_0312_RE = /(?<![\p{L}\p{N}'’])(?:his|her)(?![\p{L}\p{N}'’])/iu
const OBJETO_3_0312_RE = /(?<![\p{L}\p{N}'’])(?:him|himself|herself)(?![\p{L}\p{N}'’])|(?<![\p{L}\p{N}'’])her(?:(?=\s*(?:[.,;:!?…)"”]|$))|(?=\s+(?:at|in|on|to|from|with|by|for|into|onto|through|as|and|or|but|the|a|an|again|away|back|down|up|out|off|over|before|after|until|when|while|that|so|too|now|there|here|forever|alone|free|go|home|inside|outside|across|around|under|toward|towards|about|this|these|those)(?![\p{L}\p{N}])))/iu
/** A fala cita o personagem só por possessivo de 3ª pessoa em inglês ("her tomb"), sem pronome objeto ("arrested her", "on him"). */
export const possessivoSemObjeto0312 = (texto: string): boolean => POSSESSIVO_3_0312_RE.test(texto) && !OBJETO_3_0312_RE.test(texto)
/** Quem sofre a ação na cena é uma pessoa sem nome (o cativo, o paciente, a vítima, o corpo): pode ser o personagem. */
const ALVO_PASSIVO_0312_RE = /(?<![\p{L}\p{N}])(?:captives?|prisoners?|patients?|victims?|targets?|suspects?|hostages?|bod(?:y|ies)|figures?|silhouettes?)(?![\p{L}\p{N}])/iu
/** O núcleo do papel do personagem, com o plural ("scientist" → scientist, scientists). */
function formasDoNucleo0312(p: PersonagemDaFicha): string[] {
  const n = norm(p.nucleo).trim().toLowerCase().split(/\s+/u).pop() ?? ''
  if (n.length < 2) return []
  const f = [n, `${n}s`]
  if (/(?:s|x|ch|sh)$/u.test(n)) f.push(`${n}es`)
  if (n.endsWith('man')) f.push(`${n.slice(0, -3)}men`)
  return f
}

// ── (c) o roteiro diz que o personagem NÃO é gente ───────────────────────────────────────────────────────────────────────────────────────────
/** Comida e bicho nas línguas dos roteiros, para o nome da espécie em inglês (a ficha da coisa é escrita em inglês). */
const ESPECIE_TRADUZIDA: Record<string, string> = {
  banane: 'banana', banana: 'banana', plátano: 'banana', platano: 'banana', banano: 'banana',
  ananas: 'pineapple', piña: 'pineapple', pina: 'pineapple', abacaxi: 'pineapple', pineapple: 'pineapple',
  pomme: 'apple', maçã: 'apple', manzana: 'apple', apple: 'apple', tomate: 'tomato', tomato: 'tomato', carotte: 'carrot', cenoura: 'carrot', zanahoria: 'carrot', carrot: 'carrot',
  brocoli: 'broccoli', brócolis: 'broccoli', brócoli: 'broccoli', broccoli: 'broccoli', avocat: 'avocado', abacate: 'avocado', aguacate: 'avocado', avocado: 'avocado',
  citron: 'lemon', limão: 'lemon', limón: 'lemon', lemon: 'lemon', fraise: 'strawberry', morango: 'strawberry', fresa: 'strawberry', strawberry: 'strawberry',
  pastèque: 'watermelon', melancia: 'watermelon', sandía: 'watermelon', watermelon: 'watermelon', oignon: 'onion', cebola: 'onion', cebolla: 'onion', onion: 'onion',
  'pomme de terre': 'potato', batata: 'potato', patata: 'potato', potato: 'potato', œuf: 'egg', ovo: 'egg', huevo: 'egg', egg: 'egg',
}
const COMIDA_EN = new Set(['broccoli', 'avocado', 'banana', 'tomato', 'carrot', 'potato', 'cabbage', 'lettuce', 'onion', 'garlic', 'cucumber', 'eggplant', 'pumpkin', 'apple', 'lemon', 'lime', 'grape', 'strawberry', 'pear', 'pineapple', 'watermelon', 'melon', 'coconut', 'kiwi', 'mushroom', 'egg', 'bread', 'toast', 'donut', 'cookie', 'cupcake', 'pizza', 'burger', 'taco', 'cheese', 'muffin', 'croissant', 'pancake', 'pickle', 'peanut', 'sausage', 'hotdog'])
const BICHO_RE = new RegExp(`^(?:${ESPECIES_DA_FOLHA.animais}|${ESPECIES_DA_FOLHA.criaturas}|tyrannosaurus|allosaurus|velociraptor|triceratops|stegosaurus|brachiosaurus|spinosaurus|predator|beast|creature|animal)s?$`, 'iu')
const GENERO_DE_DINO_RE = /^\p{Lu}?\p{Ll}{2,}(?:saurus|sauros|raptor|ceratops|odon|therium|pithecus|mimus|titan|venator|suchus|pteryx|nychus)$/iu
const especieDaPalavra = (w: string): { especie: string; comida: boolean } | null => {
  const b = w.toLowerCase()
  const t = ESPECIE_TRADUZIDA[b]
  if (t) return { especie: t, comida: true }
  if (COMIDA_EN.has(b)) return { especie: b, comida: true }
  if (BICHO_RE.test(b) || GENERO_DE_DINO_RE.test(w)) return { especie: b === 't-rex' || b === 'trex' ? 'tyrannosaurus' : /(?:us|ss)$/u.test(b) ? b : b.replace(/s$/u, ''), comida: false }
  return null
}
const AGENTE_RE = /^(?:\p{Ll}[\p{L}-]*(?:er|ers|or|ors|ist|ists|ian|ians|eur|euse|eiro|eira|ero|era|ista|man|men)|guy|guys|gal|dude|lady|person|people|fan|kid|boy|girl|vendor|seller|chef|cook|owner)$/u
const NAO_AGENTE = new Set(['never', 'ever', 'after', 'over', 'under', 'together', 'whether', 'either', 'neither', 'rather', 'other', 'later', 'forever', 'however', 'whenever', 'wherever', 'whatever', 'faster', 'sooner', 'entera', 'era', 'para', 'pero', 'sobre', 'entre'])
const frases = (t: string) => norm(t).replace(/\[[^\]]*\]/gu, ' ').split(/(?<=[.!?…])\s+|\n+/u).map((x) => x.trim()).filter(Boolean)

/** A espécie, quando o ROTEIRO diz que o personagem é comida, bicho ou criatura; senão null (gente, como hoje). */
export function especieNaoHumana(roteiro: string, p: PersonagemDaFicha): { especie: string; comida: boolean } | null {
  const nome = norm(p.nome).trim().replace(ARTIGO_RE, '')
  if (!nome) return null
  // 1. o NÚCLEO do papel é a coisa: "the dinosaur", "the old fox" (o modificador não basta: "the apple farmer", "the lion tamer" são gente)
  const pal = nome.split(/\s+/u)
  // nome próprio com sobrenome de bicho ("Megan Fox", "Daniel Wolf") é gente: a palavra com maiúscula só vale se for gênero de dinossauro
  { const u = pal[pal.length - 1]; const e = /^\p{Lu}/u.test(u) && !GENERO_DE_DINO_RE.test(u) ? null : especieDaPalavra(u); if (e) return e }
  const texto = norm(roteiro).replace(/\[[^\]]*\]/gu, ' ')
  // 1b. o papel com a espécie E o roteiro com o núcleo seguido dela, como as línguas românicas dizem ("the pineapple boss" ← "Le boss ananas")
  if (pal.length >= 2) {
    const daCoisa = pal.slice(0, -1).map(especieDaPalavra).filter((x): x is { especie: string; comida: boolean } => !!x)
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapa(pal[pal.length - 1])}\\s+([\\p{L}-]+)`, 'giu')
    if (daCoisa.length) for (const m of texto.matchAll(re)) { const e = especieDaPalavra(m[1]); if (e && daCoisa.some((d) => d.especie === e.especie)) return e }
  }
  // 2. aposto colado ao nome: "Kevin la banane", "Kevin the banana", "Kevin, a banana", "Kevin o abacaxi"
  // a espécie é o núcleo do aposto: "Kevin, a banana seller" (o agente vem depois) é gente
  const ap = new RegExp(`(?<![\\p{L}\\p{N}])${escapa(nome)}\\s*,?\\s+(?:the|a|an|la|le|l'|el|o|um|uma|un|une|der|die|das)\\s+([\\p{L}-]+)(?:\\s+([\\p{L}-]+))?`, 'giu')
  for (const m of texto.matchAll(ap)) { const e = especieDaPalavra(m[1]); if (e && !(m[2] && AGENTE_RE.test(m[2]) && !NAO_AGENTE.has(m[2].toLowerCase()))) return e }
  // 3. papel sem nome próprio dito com "it/its" (inglês) e uma espécie na mesma frase ou na anterior: "the Allosaurus. Its agility … made it the top hunter"
  // só quando o papel é PREDICADO do "it" ("made it the top hunter", "it was the king of …") e o roteiro não tem pronome de gente em inglês
  if (!temNomeProprio(p) && !/(?<![\p{L}])(?:he|she|him|her|his|hers|himself|herself)(?![\p{L}])/iu.test(texto)) {
    const nucleo = chavesDoPersonagem(p)[0] ?? ''
    const predicado = new RegExp(`(?<![\\p{L}])(?:made it|it (?:was|is|became|becomes|remains|remained)|it['’]s)\\s+(?:the|a|an)\\s+(?:[\\p{L}-]+\\s+){0,2}${escapa(nucleo)}(?![\\p{L}])(?!,?\\s+(?:who|that|which|whom)(?![\\p{L}])|['’]s(?![\\p{L}]))`, 'iu') // a frase clivada ("It was the detective who heard it", "…, who had heard it") e a posse ("the detective's case") não são o papel
    const fs = frases(texto)
    for (let i = 0; i < fs.length; i++) {
      if (!nucleo || !predicado.test(fs[i])) continue
      for (const f of [fs[i], fs[i - 1] ?? '']) for (const w of f.split(/[^\p{L}-]+/u)) { const e = especieDaPalavra(w); if (e) return e }
    }
  }
  return null
}

// ── o dono de cada trecho de ficha do plano ──────────────────────────────────────────────────────────────────────────────────────────────────
const ROTULO_RE = /^(?:The only person in this shot is the same main character \(|The same main character appears in this scene, consistent design:\s*|(?:Identity|Visible(?:, seen from behind)?):\s*|(?:Named )?[Cc]haracters? in this shot:\s*|Recurring characters, identical face, hair and costume in every scene where they appear:\s*|Character in this scene:\s*)/u
const semArtigo = (s: string) => norm(s).trim().toLowerCase().replace(ARTIGO_RE, '')
/** Os personagens do elenco cuja ficha está neste trecho (o nome vem antes da 1ª vírgula de cada pessoa do trecho). */
export function donosDoTrecho(trecho: string, elenco: readonly PersonagemDaFicha[]): PersonagemDaFicha[] {
  const corpo = norm(trecho).replace(ROTULO_RE, '')
  const nomes = corpo.split(/;\s*/u).map((x) => semArtigo(x.split(',')[0] ?? ''))
  return elenco.filter((p) => nomes.some((n) => n && (n === semArtigo(p.nome) || n.startsWith(`${semArtigo(p.nome)} `))))
}

/**
 * O passe final. `planos` = os prompts que vão ao still e ao motor; `textos` = o texto do autor de cada plano (mesma ordem); `roteiro` = o roteiro
 * inteiro (para o aposto e o "it"). Devolve os prompts (iguais quando nada muda) e o relato.
 */
export function fichaSoOndeCita(a: { planos: readonly string[]; textos: readonly TextoDoPlano[]; elenco: readonly PersonagemDaFicha[]; roteiro: string; /** false no plano do Kling 4 (teto de 512): a ficha da coisa já veio da cena; aqui só sai a de gente */ acrescentarSer?: boolean }): { planos: string[]; relato: RelatoFichaSoOndeCita } {
  const planos = a.planos.map((p) => String(p ?? ''))
  const relato: RelatoFichaSoOndeCita = { versao: FICHA_SO_ONDE_CITA_VERSAO, sem_ficha: [], ser_personificado: [], nao_humanos: [], sem_protagonista: false, trechos_sem_folha: [], cegos: [], mudou: false }
  if (!planos.length || !a.elenco.length || a.textos.length !== planos.length) return { planos, relato }
  const textos = a.textos.map((t) => `${norm(t.fala)} ${norm(t.marcador)}`.trim())
  const primeiraNoFilme = textos.some((t) => citaPorPronome(t, PRIMEIRA_RE))
  const segundaNoFilme = textos.some((t) => SEGUNDA_RE.test(t))
  const protagonista = a.elenco.find((p) => p.protagonista) ?? a.elenco[0]
  const humanos = a.elenco.filter((p) => (p.tipo ?? 'humano') === 'humano')
  const naoHumano = new Map<string, { especie: string; comida: boolean }>()
  for (const p of a.elenco) { const e = especieNaoHumana(a.roteiro, p); if (e) { naoHumano.set(p.nome, e); relato.nao_humanos.push({ nome: p.nome, especie: e.especie, comida: e.comida }) } }
  // quem cada plano cita: pelo nome; o pronome de 3ª pessoa vale para quem já foi citado pelo nome até ali (com o gênero, quando há), e para o
  // protagonista antes de alguém ser citado; a pessoa sem nome, para o único protagonista humano; a 1ª e a 2ª pessoa, para o protagonista.
  const peloNome = new Map(a.elenco.map((p) => { const ch = chavesDoPersonagem(p); return [p.nome, textos.map((t) => ch.some((c) => palavra(c).test(t)))] as const }))
  const pronomeVale = (p: PersonagemDaFicha) => !naoHumano.has(p.nome) || naoHumano.get(p.nome)!.comida
  const protCitavel = !!protagonista && pronomeVale(protagonista)
  const unicoHumano = humanos.length <= 1 && (protagonista?.tipo ?? 'humano') === 'humano'
  const citados = new Map<string, boolean[]>(a.elenco.map((p) => [p.nome, textos.map(() => false)]))
  const forte0312 = new Map<string, boolean[]>(a.elenco.map((p) => [p.nome, textos.map(() => false)])) // KINEO-FICHA-FORA-DO-OUTRO-0312 — citado por nome, pessoa sem nome, 1ª ou 2ª pessoa
  const jaCitados: PersonagemDaFicha[] = []
  textos.forEach((t, k) => {
    const marca = (p: PersonagemDaFicha) => { citados.get(p.nome)![k] = true }
    for (const p of a.elenco) if (peloNome.get(p.nome)![k]) marca(p)
    if (citaPorPronome(t, TERCEIRA_RE)) {
      const masc = MASCULINO_RE.test(t), fem = FEMININO_RE.test(t)
      const cabe = (p: PersonagemDaFicha) => pronomeVale(p) && (!p.genero || (masc && p.genero === 'man') || (fem && p.genero === 'woman') || (!masc && !fem))
      const alvos = jaCitados.filter(cabe)
      if (alvos.length) alvos.forEach(marca); else if (protCitavel && !jaCitados.length) marca(protagonista)
    }
    if (protCitavel && unicoHumano && PESSOA_SEM_NOME_RE.test(t)) marca(protagonista)
    if (protCitavel && primeiraNoFilme && citaPorPronome(t, PRIMEIRA_RE)) marca(protagonista)
    if (protCitavel && segundaNoFilme && SEGUNDA_RE.test(t)) marca(protagonista)
    // KINEO-FICHA-FORA-DO-OUTRO-0312 — a citação FORTE (nome, pessoa sem nome, 1ª ou 2ª pessoa); o resto é só pronome de 3ª pessoa
    for (const p of a.elenco) if (peloNome.get(p.nome)![k]) forte0312.get(p.nome)![k] = true
    if (protCitavel && ((unicoHumano && PESSOA_SEM_NOME_RE.test(t)) || (primeiraNoFilme && citaPorPronome(t, PRIMEIRA_RE)) || (segundaNoFilme && SEGUNDA_RE.test(t)))) forte0312.get(protagonista.nome)![k] = true
    for (const p of a.elenco) if (peloNome.get(p.nome)![k] && !jaCitados.includes(p)) jaCitados.push(p)
  })
  const semProtagonista = a.elenco.every((p) => p.origem === 'deterministica' && !temNomeProprio(p)) && [...citados.values()].every((c) => c.every((x) => !x))
  relato.sem_protagonista = semProtagonista
  const semFolha = (p: PersonagemDaFicha) => semProtagonista || (naoHumano.has(p.nome) && !naoHumano.get(p.nome)!.comida)
  for (const p of a.elenco) if (!semProtagonista && !naoHumano.has(p.nome) && (citados.get(p.nome) ?? []).every((x) => !x)) relato.cegos.push(p.nome)
  // KINEO-FICHA-FORA-DO-OUTRO-0312 — depois dos cegos e do sem protagonista (que leem a citação de antes): o plano citado só por pronome em que outro humano age
  const porOutro0312 = planos.map(() => new Set<string>())
  if (FICHA_FORA_DO_OUTRO_0312) for (const p of a.elenco) { if (naoHumano.has(p.nome) || relato.cegos.includes(p.nome)) continue; const c = citados.get(p.nome)!, f = forte0312.get(p.nome)!; planos.forEach((plano, k) => { if (c[k] && !f[k] && !SUJEITO_3_0312_RE.test(textos[k]) && possessivoSemObjeto0312(textos[k]) && outroAgeSemOPersonagem0312(plano, p)) { c[k] = false; porOutro0312[k].add(p.nome) } }) }
  const saida = planos.map((plano, k) => {
    const trechos = trechosDaFichaDoPlano(plano)
    if (!trechos.length) return plano
    const donos = trechos.map((t) => donosDoTrecho(t, a.elenco))
    if (donos.some((d) => d.length === 0)) return plano // ficha de alguém que não está no elenco: não é nossa para julgar
    const todos = [...new Set(donos.flat())]
    // a ficha que JÁ é da coisa (a banana com rosto que a cena recebeu) é do personagem certo: fica onde ele é citado
    const jaEDaCoisa = (p: PersonagemDaFicha) => { const e = naoHumano.get(p.nome); return !!e && trechos.filter((_t, i) => donos[i].includes(p)).every((t) => palavra(e.especie).test(t) && /not a human|anthropomorphic|no clothes/iu.test(t)) }
    const fica = (p: PersonagemDaFicha) => !semProtagonista && (!naoHumano.has(p.nome) || jaEDaCoisa(p)) && (relato.cegos.includes(p.nome) || (citados.get(p.nome)?.[k] ?? false))
    if (todos.some(fica)) return plano // alguém citado no plano: a ficha fica inteira (v1 não separa a ficha de duas pessoas)
    trechos.forEach((t, i) => { if (donos[i].every(semFolha)) relato.trechos_sem_folha.push(t) })
    let novo = semFichaDoPlano(plano).replace(/\s{2,}/gu, ' ').trim()
    const motivo = semProtagonista ? 'sem_protagonista' : todos.some((p) => naoHumano.has(p.nome)) ? 'nao_humano' : todos.some((p) => porOutro0312[k].has(p.nome)) ? 'outro_age' : 'nao_citado'
    relato.sem_ficha.push({ plano: k + 1, nomes: todos.map((p) => p.nome), motivo })
    // a coisa personificada citada no plano ganha a ficha DELA (a banana com rosto), na forma da cláusula de sempre
    for (const p of todos) {
      const e = naoHumano.get(p.nome)
      if (a.acrescentarSer === false || !e || !e.comida || !(citados.get(p.nome)?.[k] ?? false)) continue
      const ficha = descricaoDoSerPersonificado(norm(p.nome).trim(), e.especie)
      novo = `${novo.replace(/\s+$/u, '')} The same main character appears in this scene, consistent design: ${ficha}.`
      relato.ser_personificado.push({ plano: k + 1, nome: p.nome, especie: e.especie })
    }
    return novo
  })
  relato.mudou = saida.some((p, k) => p !== planos[k])
  if (!relato.mudou) relato.trechos_sem_folha = []
  return { planos: relato.mudou ? saida : planos, relato }
}

/** O elenco depois do passe: a comida personificada (o Kevin banana) passa a ter a ficha da coisa e o tipo criatura — a folha dela sai banana, e a
 *  trava devolve a ficha certa. O resto fica igual (quem não ganha folha sai pelo registro da rota, com os trechos_sem_folha). */
export function elencoDepoisDoPasse<T extends PersonagemDaFicha & { canonica?: string | null }>(elenco: readonly T[], relato: RelatoFichaSoOndeCita): T[] {
  if (!relato.mudou) return [...elenco]
  return elenco.map((f) => {
    const n = relato.nao_humanos.find((x) => x.nome === f.nome && x.comida)
    return n ? ({ ...f, tipo: 'criatura', canonica: descricaoDoSerPersonificado(norm(f.nome).trim(), n.especie) } as T) : f
  })
}
