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
import { ehCrianca2612 } from './fichaLimpa2612'
import { DO_PEDIDO_2612 } from './fichaFielChave2612'
import type { Leitura2812 } from './quemAparece2812'
import type { ForaDoCurto2912, PlanoCurto2912 } from './quemNoPlanoCurto2912'
import { descricaoDoSerPersonificado } from '@/lib/cinematic/seresFieis'
import { ESPECIES_DA_FOLHA } from '@/lib/cinematic/folhaDePersonagem'
import { PESSOA_AMPLA_0112_RE } from '@/lib/cinematic/elencoCanonico0112' // KINEO-UM-ROSTO-POR-PAPEL-1012

export type ModoFichaSoOndeCita = 'off' | 'internal' | 'all'
/** CEO 30/11: 'internal' = só a conta exata do ensaio (isDryRunAccount); 'all' só com revisor independente, prova e o sim da CEO. */
export const FICHA_SO_ONDE_CITA_3011: ModoFichaSoOndeCita = 'all' // KINEO-VIRAR-FICHA-3011 [dono 30/11 ~15:45 "Pode virar", filme 10 refeito a4ac405f]: todo cliente; a casa exata só com o pedido explícito (na rota)
export const fichaSoOndeCitaLigada = (modo: ModoFichaSoOndeCita, contaDoEnsaio: boolean): boolean => modo === 'all' || (modo === 'internal' && contaDoEnsaio)
/** O evento do passe (só a casa): o relato, o início do roteiro (para casar com o claim do dia) e os prompts das cenas depois do passe. */
export const FICHA_SO_ONDE_CITA_EVENTO = 'ficha_so_onde_cita_3011'
export const FICHA_SO_ONDE_CITA_VERSAO = 'ficha_so_onde_cita_3011_v4' // v4 [revisor 30/11, volta 3]: sobrenome de bicho ("Megan Fox") é gente; frase clivada não é predicado; "the banana guy" é gente // v3 [revisor 30/11]: espécie só no núcleo; pronome por quem já foi citado; 2ª pessoa // v2: a trava e a folha não devolvem a ficha tirada; comida personificada vira a ficha do elenco

export interface PersonagemDaFicha { nome: string; nucleo?: string | null; origem?: string | null; tipo?: string | null; protagonista?: boolean | null; genero?: string | null; /** KINEO-FICHA-INTEIRA-2912 — a ficha escrita: diz onde a dele acaba no plano */ canonica?: string | null }
/** KINEO-FICHA-INTEIRA-2912 — as fichas do elenco, para achar cada uma inteira no plano. */
const fichasDe2912 = (elenco: readonly PersonagemDaFicha[]): string[] => elenco.flatMap((p) => (p.canonica ? [p.canonica] : []))
/** O texto do AUTOR de um plano: a fala que toca nele e o marcador do roteiro ([Pexels: …]). Nada do texto que nós escrevemos. */
export interface TextoDoPlano { fala?: string | null; marcador?: string | null; /** a imagem do plano como foi escrita, sem o que a casa põe em volta */ imagem?: string | null }
export interface RelatoFichaSoOndeCita {
  versao: string
  /** planos (1-based) que perderam a ficha, e de quem */
  sem_ficha: Array<{ plano: number; nomes: string[]; motivo: 'nao_citado' | 'sem_protagonista' | 'nao_humano' | 'outro_age' | 'leitor' }>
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
  /** KINEO-UM-ROSTO-POR-PAPEL-1012 — só com a chave ligada (ausente = o relato de antes, byte a byte) */
  um_rosto_por_papel?: RelatoUmRostoPorPapel1012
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
export function acaoDoPlano0312(plano: string, elenco: readonly PersonagemDaFicha[] = [] /* KINEO-FICHA-INTEIRA-2912 */): string {
  let t = semFichaDoPlano(String(plano ?? ''), fichasDe2912(elenco))
  for (const re of [/Light: [^.]+\./gu, /Period setting: [^.]+\./gu, /Everyone shown has the natural features of [^.]+ people\./gu, /People: [^.]+\./gu, /People in the shot wear [^.]+\./gu, /Setting: [^.]*?(?:\([^)]*\))?\./gu, /,?\s*no readable text[\s\S]*$/u, /\s*Mouth closed, no speaking\.?/gu]) t = t.replace(re, ' ')
  return t.replace(/\s+/gu, ' ').trim()
}
/** A ação nomeia outro humano por papel (que não é o papel do próprio personagem) e não cita o personagem de jeito nenhum. */
export function outroAgeSemOPersonagem0312(plano: string, p: PersonagemDaFicha): boolean {
  const acao = acaoDoPlano0312(plano, [p])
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

// ═══ NOME-NAO-E-PRESENCA-2812 — a fala pode citar o NOME sem pôr a pessoa na cena: "the evidence in Crane's truck", "linked to a man named Victor Crane" ═══
// Num filme de crime, o suspeito ganhou a ficha no plano dos cientistas e no dos detetives, e apareceu sorrindo no laboratório. Quando TODA menção do nome na
// fala é posse ou assunto, e a AÇÃO do plano é de outras pessoas sem citar a personagem, a ficha dela sai do plano. "Police arrested Crane", "Crane walks in",
// um "he" ou qualquer dúvida mantém a ficha. Só o inglês, que é a língua destas construções; nas outras nada muda.
export const NOME_NAO_E_PRESENCA_2812: boolean = true // false = letra por letra o de antes
// "Crane's truck" é posse: uma coisa, um lugar ou um assunto que existe sem ele por perto. Fora desta lista ("Crane's cheek", "Crane's scarf", "takes Crane's photo"), ele pode estar na cena.
const COISA_2812 = 'trucks?|pickups?|cars?|vans?|motorcycles?|bikes?|boats?|ships?|planes?|vehicles?|garages?|houses?|homes?|apartments?|cabins?|farms?|barns?|yards?|gardens?|graves?|tombs?|offices?|shops?|stores?|compan(?:y|ies)|factor(?:y|ies)|labs?|laborator(?:y|ies)|desks?|phones?|computers?|laptops?|letters?|diar(?:y|ies)|journals?|notebooks?|notes?|books?|maps?|accounts?|records?|files?|stor(?:y|ies)|cases?|trials?|alibis?|lawyers?|evidence|theor(?:y|ies)|ideas?|inventions?|discover(?:y|ies)|deaths?|murders?|disappearance|money|weapons?|guns?|kniv(?:es)|knife'
const POSSE_2812_RE = new RegExp("^(?:['’]s|['’])\\s+(?:(?!(?:in|on|at|of|and|with|near|by|from|to|the|a|an)\\s)[\\p{L}-]+\\s+){0,2}(?:" + COISA_2812 + ')(?![\\p{L}])', 'iu')
const ASSUNTO_2812_RE = /(?<![\p{L}])(?:(?:link|connect|trac|point|belong|tie|tied|lead|led)\p{L}*(?:\s+(?!to\b)[\p{L}'’-]+){0,4}\s+to|(?:evidence|case|charges?|proof|clues?|warrants?)\s+(?:against|on|about)|about|registered to|owned by)\s+(?:(?:an?|the)\s+[\p{L}-]+\s+(?:named|called)\s+)?(?:(?:Mr|Mrs|Ms|Dr)\.?\s+)?$/iu
/** Os pedaços do nome próprio, como a pessoa escreveu. Sem nome próprio a regra não vale. */
const nomeProprio2812 = (p: PersonagemDaFicha): string[] => norm(p.nome).trim().replace(ARTIGO_RE, '').split(/[\s,]+/u).filter((w) => /^\p{Lu}/u.test(w) && w.length >= 2)
export function nomeSoDeAssunto2812(texto: string, p: PersonagemDaFicha): boolean {
  const nome = nomeProprio2812(p).map(escapa)
  if (!nome.length) return false
  const mencoes = [...norm(texto).matchAll(new RegExp('(?<![\\p{L}\\p{N}])(?:' + nome.join('|') + ')(?:\\s+(?:' + nome.join('|') + '))*(?![\\p{L}\\p{N}])', 'gu'))]
  return mencoes.length > 0 && mencoes.every((m) => {
    const antes = norm(texto).slice(Math.max(0, m.index! - 70), m.index!), depois = norm(texto).slice(m.index! + m[0].length)
    return POSSE_2812_RE.test(depois) || ASSUNTO_2812_RE.test(antes)
  })
}
/** O plano fala de alguém já na cena ("he waits", "the guard follows her"). A posse ("his truck") não conta. */
export const pronomeDePresenca2812 = (texto: string): boolean => SUJEITO_3_0312_RE.test(texto) || OBJETO_3_0312_RE.test(texto)
/** "where Alma Reyes's body was found": o corpo é de outra pessoa, e não a personagem sofrendo a ação. */
const semCorpoDeOutro2812 = (plano: string, p: PersonagemDaFicha): string => plano.replace(/((?:\p{Lu}[\p{L}-]+\s+){0,2}\p{Lu}[\p{L}-]+)['’]s?\s+(?:body|remains)(?![\p{L}])/gu, (m, dono: string) => (nomeProprio2812(p).some((w) => dono.split(/\s+/u).includes(w)) ? m : 'the ground'))

// ═══ KINEO-UM-ROSTO-POR-PAPEL-1012 [CEO 09/12 ~23:40, conserto nº 1 da nota: "um rosto para dois papéis"; docs/semana-3/FILMES-ABAIXO-DE-8-0912.md] ═══════
// Dois filmes reais com DUAS pessoas na história e UMA ficha no elenco, a ficha em todo plano:
//   b9c26fdd (pescador, conta pagante, Kling 4 com referência): "[man fishing at sea sunrise] A year of fishing... no fish caught." e "[young man fishing
//     catches fish] Nearby, a young man catches plenty of fish." O elenco tinha só "the young man"; o "man" do plano 1 contava como ele (núcleo e pessoa
//     sem nome) e o "he" do plano 2 também. Com a ficha e o @Image1 nos dois, o pescador e o rapaz saíram a MESMA pessoa.
//   bd6f2e69 (faroeste, image-to-video): a camada da época leu "the mayor" como o protagonista sem nome e pôs a ficha dele nas cenas; o passe a deixava
//     ("ficha de alguém que não está no elenco") e o forasteiro dos planos 1-3 saiu com o rosto do prefeito do plano 4.
// Com a chave ligada, no passe final, pelo texto do AUTOR de cada plano (fala + marcador):
//   (a) o marcador nomeia OUTRO papel humano (PESSOA_RE de elencoCanonico0112, a lista larga, + os compostos -man/-woman/-ologist/-keeper/-maker/-worker/
//       -fighter + prefeito, conselho, xerife…) e a fala não tem o personagem como sujeito (nome, pronome sujeito, 1ª/2ª pessoa, pessoa sem nome): a ficha
//       dele sai do plano;
//   (b) o MESMO núcleo com OUTRO modificador: com o personagem "the young man", o "man" nu ou com artigo ANTES da 1ª menção "young man" do filme, ou com
//       outro modificador ("old man", "another man"), é outra pessoa — não cita o personagem nem como núcleo, nem como pessoa sem nome;
//   o pronome de 3ª pessoa sem objeto ("he", "his"; "her"/"him" objeto põe o personagem na cena) cujo antecedente é essa outra pessoa — a última citada
//   antes dele no plano, ou o plano anterior em que só ela aparece — não cita o personagem;
//   a ficha SEM dono no elenco (o "the mayor" da época) fica só no plano que cita o papel dela; o papel que o filme nunca cita fica como hoje.
// O plano que perde a ficha fica com a ação do autor (em positivo); o @Image do personagem sai pela presença (presencaSemUmRosto1012, na rota).
// Desligada, ou sem outra pessoa no texto do autor = byte a byte o de antes. Guardião com mutantes: scripts/test-um-rosto-por-papel-1012.mjs.
export type ModoUmRostoPorPapel1012 = 'off' | 'internal' | 'public'
/** CEO 09/12: 'internal' até a prova paga. Dono 10/12 ~01:00 ("A recomedada"), prova faroeste 888155c5 → 33fc57ec: 'public'. Voltar: 'internal' ou 'off'. */
export const UM_ROSTO_POR_PAPEL_1012: ModoUmRostoPorPapel1012 = 'public'
export const umRostoPorPapelLigado = (modo: ModoUmRostoPorPapel1012, casa: boolean): boolean => modo === 'public' || (modo === 'internal' && casa)
export const UM_ROSTO_POR_PAPEL_1012_VERSAO = 'um_rosto_por_papel_1012_v1'
export type RegraUmRosto1012 = 'a' | 'b' | 'pronome' | 'sem_dono'
export interface RelatoUmRostoPorPapel1012 {
  versao: string
  /** a outra pessoa lida no texto do autor, por plano (1-based): o papel e a regra que a achou */
  outros: Array<{ plano: number; papel: string; regra: 'a' | 'b' }>
  /** os planos que perderam a ficha por esta regra, e de quem (a rota tira o @Image desses) */
  sem_ficha: Array<{ plano: number; nome: string; regra: RegraUmRosto1012 }>
}
const PAPEIS_EXTRA_1012 = 'mayor|council|councilor|councillor|sheriff|deputy|judge|jury|governor|president|senator|politician|banker|bartender|outlaw|bandit|gunslinger|villain|coworker|co-worker|stranger|leader|commander|emperor|pharaoh|scientist|researcher|reporter|journalist|courtier|servant|maid|butler|priest|townsfolk|townspeople'
const COMPOSTO_1012 = '\\p{L}{2,}(?:man|men|woman|women|ologists?|icians?|ographers?|keepers?|makers?|workers?|fighters?)'
/** Gente por papel: a lista larga da casa + o que ela não tem + os compostos. Nunca uma lista fechada de "outros" (o 0312 era). */
const PAPEL_1012_RE = new RegExp(`${PESSOA_AMPLA_0112_RE.source}|(?<![\\p{L}\\p{N}])(?:(?:${PAPEIS_EXTRA_1012})s?|${COMPOSTO_1012})(?![\\p{L}\\p{N}])`, 'giu')
/** Palavra de gente que pode ser o PRÓPRIO personagem dito de outro jeito (a pessoa sem nome, o grupo, o herói): nunca é "outra pessoa" por (a). */
const AMBIGUO_1012 = new Set(['man', 'men', 'woman', 'women', 'boy', 'boys', 'girl', 'girls', 'guy', 'guys', 'lady', 'ladies', 'kid', 'kids', 'child', 'children', 'person', 'persons', 'people', 'someone', 'somebody', 'everyone', 'anyone', 'teen', 'teens', 'teenager', 'teenagers', 'student', 'students', 'baby', 'babies', 'toddler', 'toddlers', 'human', 'humans', 'gentleman', 'gentlemen', 'youth', 'crowd', 'crowds', 'family', 'families', 'audience', 'staff', 'narrator', 'hero', 'heroes', 'heroine', 'heroines'])
/** Compostos em -man que não são papel de gente. */
const NAO_PAPEL_1012 = new Set(['talisman', 'talismans', 'caiman', 'caimans', 'cayman', 'ottoman', 'ottomans', 'roman', 'romans', 'german', 'germans'])
/** Coletivo: nunca é o antecedente de "he"/"she". */
const COLETIVO_1012 = new Set(['council', 'jury', 'committee', 'board', 'government', 'police', 'army', 'troops', 'townsfolk', 'townspeople'])
const plural1012 = (w: string) => /(?:men|ies|ren)$/u.test(w) || (/s$/u.test(w) && !/(?:ss|us)$/u.test(w))
const singular1012 = (w: string) => w.replace(/men$/u, 'man').replace(/ies$/u, 'y').replace(/(?<=(?:s|x|ch|sh))es$/u, '').replace(/(?<!s)s$/u, '')
/** Artigo, demonstrativo e possessivo antes do núcleo: não mudam quem é ("the man", "his man"). */
const DETERMINANTE_1012 = new Set(['the', 'a', 'an', 'this', 'that', 'these', 'those', 'same', 'his', 'her', 'their', 'our', 'my', 'your', 'its', 'one', 'each', 'every', 'no', 'any', 'some', 'said'])
/** O núcleo do papel: a última palavra do `nucleo`, ou do nome sem artigo. */
const nucleo1012 = (p: PersonagemDaFicha): string => norm(p.nucleo).trim().toLowerCase().split(/\s+/u).pop() || (norm(p.nome).trim().toLowerCase().replace(ARTIGO_RE, '').split(/[\s,]+/u).filter(Boolean).pop() ?? '')
type Ocorrencia1012 ={ pos: number; fim: number; outro: boolean }
/** (b) As menções do núcleo do personagem de papel com modificador ("the young man" → "man") no texto do autor de cada plano: `outro` = outra pessoa (o núcleo
 *  nu/com artigo antes da 1ª menção com o modificador, ou com outro modificador). null = a regra não vale para ele (nome próprio, papel de uma palavra, ou
 *  o filme nunca diz o modificador dele — sem a 1ª menção não há como separar). */
export function nucleoComOutroModificador1012(p: PersonagemDaFicha, textos: readonly string[]): Ocorrencia1012[][] | null {
  if (temNomeProprio(p) || (p.tipo ?? 'humano') !== 'humano') return null
  const pal = norm(p.nome).trim().toLowerCase().replace(ARTIGO_RE, '').split(/[\s,]+/u).filter(Boolean)
  const nucleo = nucleo1012(p)
  const iN = pal.lastIndexOf(nucleo)
  if (nucleo.length < 2 || iN < 1) return null
  const mods = new Set(pal.slice(0, iN))
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:([\\p{L}'’-]+)\\s+)?(${escapa(nucleo)})(?:'s|’s)?(?![\\p{L}\\p{N}])`, 'giu')
  const achadas = textos.map((t) => [...norm(t).matchAll(re)].map((m) => { const prev = (m[1] ?? '').toLowerCase(); const pos = (m.index ?? 0) + m[0].toLowerCase().lastIndexOf(nucleo, m[0].length - 1); return { pos, fim: pos + nucleo.length, prev } }))
  const primeiraEu = achadas.findIndex((l) => l.some((o) => mods.has(o.prev)))
  if (primeiraEu < 0) return null
  // [teste do faroeste] "mysterious stranger" ao lado de "skilled stranger" é a MESMA pessoa com outro adjetivo: só o CONTRASTE separa ("another man", "an old man"
  // contra "the young man"); o núcleo nu/com artigo separa só num plano ANTES do plano da 1ª menção com o modificador (no mesmo plano fica ambíguo: fica ele)
  const contraste = new Set(['another', 'other', 'second', 'third', 'different', ...[...mods].flatMap((m) => OPOSTO_1012[m] ?? [])])
  return achadas.map((l, k) => l.map((o) => {
    const neutro = !o.prev || DETERMINANTE_1012.has(o.prev)
    return { pos: o.pos, fim: o.fim, outro: !mods.has(o.prev) && (contraste.has(o.prev) || (neutro && k < primeiraEu)) }
  }))
}
/** O modificador que diz OUTRA pessoa contra o do personagem (idade e tamanho). */
const OPOSTO_1012: Record<string, string[]> = {
  young: ['old', 'older', 'elderly', 'aged', 'grey-haired', 'gray-haired'], younger: ['old', 'older', 'elderly'], youthful: ['old', 'older', 'elderly'], teenage: ['old', 'older', 'elderly', 'grown'],
  old: ['young', 'younger', 'teenage', 'youthful'], older: ['young', 'younger'], elderly: ['young', 'younger', 'teenage', 'youthful'], aged: ['young', 'younger'],
  tall: ['short'], short: ['tall'], big: ['little', 'small'], little: ['big', 'tall'], small: ['big', 'tall'],
}
/** Os papéis de OUTRA gente num texto (a regra a): fora o próprio elenco, as palavras ambíguas e os falsos compostos. */
function papeisDeOutros1012(t: string, proprias: ReadonlySet<string>): Array<{ pos: number; papel: string; antecedente: boolean }> {
  const out: Array<{ pos: number; papel: string; antecedente: boolean }> = []
  for (const m of norm(t).matchAll(PAPEL_1012_RE)) {
    const w = m[0].toLowerCase()
    if (proprias.has(w) || proprias.has(singular1012(w)) || AMBIGUO_1012.has(w) || NAO_PAPEL_1012.has(w)) continue
    out.push({ pos: m.index ?? 0, papel: singular1012(w), antecedente: !plural1012(w) && !COLETIVO_1012.has(w) })
  }
  return out
}
/** A ficha sem dono no elenco ("Named character in this shot: the mayor, a man in his thirties…"): o papel dela, quando é UM papel de gente sem nome próprio. */
export function donoDePapel1012(trecho: string): PersonagemDaFicha | null {
  const corpo = norm(trecho).replace(ROTULO_RE, '')
  const cabecas = corpo.split(/;\s*/u).map((x) => (x.split(',')[0] ?? '').trim()).filter((x) => x && !/^(?:appearance anchors|origin)\b/iu.test(x))
  const papeis = cabecas.filter((c) => { const u = c.split(/\s+/u).pop() ?? ''; return new RegExp(`^(?:${PAPEL_1012_RE.source})$`, 'iu').test(u) })
  if (papeis.length !== 1 || cabecas[0] !== papeis[0]) return null
  const nome = papeis[0], semA = nome.replace(ARTIGO_RE, '')
  const ultima = (semA.split(/\s+/u).pop() ?? '').toLowerCase()
  if (semA.split(/\s+/u).length > 4 || semA.split(/\s+/u).some((w) => /^\p{Lu}/u.test(w)) || AMBIGUO_1012.has(ultima) || NAO_PAPEL_1012.has(ultima)) return null
  return { nome, tipo: 'humano', origem: 'ficha_sem_dono' }
}
/** A presença do @Image por plano: o plano que perdeu a ficha do personagem da referência por esta regra não leva a frase dele (false); o resto, a leitura de
 *  antes (a presença já dada, ou null = a regra do montador). Sem plano desta regra = a MESMA referência. */
export function presencaSemUmRosto1012<R extends { nomes: readonly string[]; presenca?: ReadonlyArray<boolean | null>; segundo?: { nomes: readonly string[]; presenca?: ReadonlyArray<boolean | null> } }>(ref: R, relato: { sem_ficha: readonly { plano: number; nome: string }[] } | null | undefined, nPlanos: number): R {
  if (!relato || !relato.sem_ficha.length || nPlanos < 1) return ref
  const fora = (nomes: readonly string[]) => new Set(relato.sem_ficha.filter((x) => nomes.some((n) => semArtigo(n) === semArtigo(x.nome))).map((x) => x.plano - 1))
  const nova = (nomes: readonly string[], antes: ReadonlyArray<boolean | null> | undefined): ReadonlyArray<boolean | null> | null => {
    const f = fora(nomes)
    if (!f.size) return null
    return Array.from({ length: nPlanos }, (_x, i) => (f.has(i) ? false : Array.isArray(antes) && antes.length === nPlanos ? antes[i] ?? null : null))
  }
  const p1 = nova(ref.nomes, ref.presenca), p2 = ref.segundo ? nova(ref.segundo.nomes, ref.segundo.presenca) : null
  if (!p1 && !p2) return ref
  return { ...ref, ...(p1 ? { presenca: p1 } : {}), ...(p2 && ref.segundo ? { segundo: { ...ref.segundo, presenca: p2 } } : {}) }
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
export function fichaSoOndeCita(a: { planos: readonly string[]; textos: readonly TextoDoPlano[]; elenco: readonly PersonagemDaFicha[]; roteiro: string; /** false no plano do Kling 4 (teto de 512): a ficha da coisa já veio da cena; aqui só sai a de gente */ acrescentarSer?: boolean; /** KINEO-UM-ROSTO-POR-PAPEL-1012 — a chave decidida pela rota (umRostoPorPapelLigado); ausente/false = byte a byte o de antes */ umRosto?: boolean }): { planos: string[]; relato: RelatoFichaSoOndeCita } {
  const planos = a.planos.map((p) => String(p ?? ''))
  const relato: RelatoFichaSoOndeCita = { versao: FICHA_SO_ONDE_CITA_VERSAO, sem_ficha: [], ser_personificado: [], nao_humanos: [], sem_protagonista: false, trechos_sem_folha: [], cegos: [], mudou: false }
  if (!planos.length || !a.elenco.length || a.textos.length !== planos.length) return { planos, relato }
  const textos = a.textos.map((t) => `${norm(t.fala)} ${norm(t.marcador)}`.trim())
  // KINEO-UM-ROSTO-POR-PAPEL-1012 — o texto de cada personagem sem as menções da OUTRA pessoa de mesmo núcleo (b); as outras pessoas por papel (a) e por núcleo (b)
  const um = a.umRosto === true
  const r1012: RelatoUmRostoPorPapel1012 = { versao: UM_ROSTO_POR_PAPEL_1012_VERSAO, outros: [], sem_ficha: [] }
  const proprias1012 = new Set(a.elenco.flatMap((p) => [...chavesDoPersonagem(p), ...formasDoNucleo0312(p)].map((w) => w.toLowerCase())))
  const ocorrenciasB = new Map<string, Ocorrencia1012[][]>()
  if (um) for (const p of a.elenco) { const o = nucleoComOutroModificador1012(p, textos); if (o && o.some((l) => l.some((x) => x.outro))) ocorrenciasB.set(p.nome, o) }
  const textoDe = (p: PersonagemDaFicha, k: number): string => { const o = ocorrenciasB.get(p.nome)?.[k]; if (!o) return textos[k]; let t = textos[k]; for (const x of o) if (x.outro) t = t.slice(0, x.pos) + ' '.repeat(x.fim - x.pos) + t.slice(x.fim); return t }
  type Pessoa1012 = { pos: number; outro: string | null; antecedente: boolean }
  const pessoas1012: Pessoa1012[][] = textos.map((t, k) => {
    if (!um) return []
    const l: Pessoa1012[] = []
    for (const p of a.elenco) for (const c of chavesDoPersonagem(p)) for (const m of textoDe(p, k).matchAll(new RegExp(palavra(c).source, 'giu'))) l.push({ pos: m.index ?? 0, outro: null, antecedente: true })
    for (const x of papeisDeOutros1012(t, proprias1012)) l.push({ pos: x.pos, outro: x.papel, antecedente: x.antecedente })
    for (const [nome, o] of ocorrenciasB) for (const x of o[k]) if (x.outro) l.push({ pos: x.pos, outro: nucleo1012(a.elenco.find((e) => e.nome === nome)!), antecedente: true })
    return l.sort((x, y) => x.pos - y.pos)
  })
  if (um) textos.forEach((t, k) => {
    for (const x of papeisDeOutros1012(norm(a.textos[k].marcador), proprias1012)) r1012.outros.push({ plano: k + 1, papel: x.papel, regra: 'a' })
    for (const [nome, o] of ocorrenciasB) if (o[k].some((x) => x.outro)) r1012.outros.push({ plano: k + 1, papel: nucleo1012(a.elenco.find((e) => e.nome === nome)!), regra: 'b' })
  })
  // o antecedente do pronome de 3ª pessoa: a última pessoa citada ANTES dele no plano; sem ninguém antes, o plano anterior com gente se ele só tinha a outra pessoa
  const posTerceira = (t: string) => { const tt = TURCO_RE.test(t) ? t : t.replace(/(?<![\p{L}\p{N}'’])(?:o|ona|onu|onun)(?![\p{L}\p{N}'’])/giu, (m) => ' '.repeat(m.length)); return TERCEIRA_RE.exec(tt)?.index ?? -1 }
  const alvoOutro1012: (string | null)[] = textos.map(() => null)
  let anterior1012: { elenco: boolean; outro: string | null } | null = null
  const causa1012 = new Map<string, (RegraUmRosto1012 | null)[]>(a.elenco.map((p) => [p.nome, textos.map(() => null)]))
  const primeiraNoFilme = textos.some((t) => citaPorPronome(t, PRIMEIRA_RE))
  const segundaNoFilme = textos.some((t) => SEGUNDA_RE.test(t))
  const protagonista = a.elenco.find((p) => p.protagonista) ?? a.elenco[0]
  const humanos = a.elenco.filter((p) => (p.tipo ?? 'humano') === 'humano')
  const naoHumano = new Map<string, { especie: string; comida: boolean }>()
  for (const p of a.elenco) { const e = especieNaoHumana(a.roteiro, p); if (e) { naoHumano.set(p.nome, e); relato.nao_humanos.push({ nome: p.nome, especie: e.especie, comida: e.comida }) } }
  // quem cada plano cita: pelo nome; o pronome de 3ª pessoa vale para quem já foi citado pelo nome até ali (com o gênero, quando há), e para o
  // protagonista antes de alguém ser citado; a pessoa sem nome, para o único protagonista humano; a 1ª e a 2ª pessoa, para o protagonista.
  const peloNome = new Map(a.elenco.map((p) => { const ch = chavesDoPersonagem(p); return [p.nome, textos.map((t, k) => ch.some((c) => palavra(c).test(um ? textoDe(p, k) : t)))] as const })) // KINEO-UM-ROSTO-POR-PAPEL-1012 (b): sem a outra pessoa de mesmo núcleo
  if (um) for (const p of a.elenco) { const ch = chavesDoPersonagem(p); textos.forEach((t, k) => { if (!peloNome.get(p.nome)![k] && ch.some((c) => palavra(c).test(t))) causa1012.get(p.nome)![k] = 'b' }) }
  const alvoDoPronome1012 = (k: number): string | null => {
    const t = textos[k], i = posTerceira(t)
    if (i < 0 || OBJETO_3_0312_RE.test(t)) return null // "arrested her", "on him": o personagem está na cena
    const m = norm(a.textos[k].marcador).trim(), iMarcador = m ? t.length - m.length : Infinity
    const antes = pessoas1012[k].filter((x) => x.pos < i && x.pos < iMarcador && x.antecedente)
    if (antes.length) return antes[antes.length - 1].outro
    if (anterior1012) return anterior1012.elenco ? null : anterior1012.outro
    // [ensaio de 10/12, cena fundida do pescador] nenhum plano antes mostrou ninguém: no roteiro o marcador vem ANTES da fala ("[Pexels: man fishing…] …
    // he caught nothing"), e o pronome é de quem o marcador da seção mostra (o 1º). Com alguém antes, o "She" é dele (a egípcia, não o faraó do marcador).
    const noMarcador = pessoas1012[k].filter((x) => x.pos >= iMarcador && x.antecedente)
    return noMarcador.length ? noMarcador[0].outro : null
  }
  const pronomeVale = (p: PersonagemDaFicha) => !naoHumano.has(p.nome) || naoHumano.get(p.nome)!.comida
  const protCitavel = !!protagonista && pronomeVale(protagonista)
  const unicoHumano = humanos.length <= 1 && (protagonista?.tipo ?? 'humano') === 'humano'
  const citados = new Map<string, boolean[]>(a.elenco.map((p) => [p.nome, textos.map(() => false)]))
  const forte0312 = new Map<string, boolean[]>(a.elenco.map((p) => [p.nome, textos.map(() => false)])) // KINEO-FICHA-FORA-DO-OUTRO-0312 — citado por nome, pessoa sem nome, 1ª ou 2ª pessoa
  const jaCitados: PersonagemDaFicha[] = []
  textos.forEach((t0, k) => {
    const t = um ? textoDe(protagonista, k) : t0 // KINEO-UM-ROSTO-POR-PAPEL-1012 (b): o "man" da outra pessoa não é a pessoa sem nome (só o núcleo dela sai; pronome e 1ª/2ª pessoa ficam)
    const marca =(p: PersonagemDaFicha) => { citados.get(p.nome)![k] = true }
    for (const p of a.elenco) if (peloNome.get(p.nome)![k]) marca(p)
    if (citaPorPronome(t, TERCEIRA_RE)) {
      const masc = MASCULINO_RE.test(t), fem = FEMININO_RE.test(t)
      const cabe = (p: PersonagemDaFicha) => pronomeVale(p) && (!p.genero || (masc && p.genero === 'man') || (fem && p.genero === 'woman') || (!masc && !fem))
      const alvos = jaCitados.filter(cabe)
      const outro1012 = um ? alvoDoPronome1012(k) : null // KINEO-UM-ROSTO-POR-PAPEL-1012 — o "he" da OUTRA pessoa não cita o personagem
      if (outro1012) { alvoOutro1012[k] = outro1012; for (const p of alvos.length ? alvos : protCitavel && !jaCitados.length ? [protagonista] : []) causa1012.get(p.nome)![k] = 'pronome' }
      else if (alvos.length) alvos.forEach(marca); else if (protCitavel && !jaCitados.length) marca(protagonista)
    }
    if (um && protCitavel && unicoHumano && !PESSOA_SEM_NOME_RE.test(t) && PESSOA_SEM_NOME_RE.test(t0)) causa1012.get(protagonista.nome)![k] = 'b'
    if (protCitavel && unicoHumano && PESSOA_SEM_NOME_RE.test(t)) marca(protagonista)
    if (protCitavel && primeiraNoFilme && citaPorPronome(t, PRIMEIRA_RE)) marca(protagonista)
    if (protCitavel && segundaNoFilme && SEGUNDA_RE.test(t)) marca(protagonista)
    // KINEO-FICHA-FORA-DO-OUTRO-0312 — a citação FORTE (nome, pessoa sem nome, 1ª ou 2ª pessoa); o resto é só pronome de 3ª pessoa
    for (const p of a.elenco) if (peloNome.get(p.nome)![k]) forte0312.get(p.nome)![k] = true
    if (protCitavel && ((unicoHumano && PESSOA_SEM_NOME_RE.test(t)) || (primeiraNoFilme && citaPorPronome(t, PRIMEIRA_RE)) || (segundaNoFilme && SEGUNDA_RE.test(t)))) forte0312.get(protagonista.nome)![k] = true
    for (const p of a.elenco) if (peloNome.get(p.nome)![k] && !jaCitados.includes(p)) jaCitados.push(p)
    if (um) { // KINEO-UM-ROSTO-POR-PAPEL-1012 — quem o plano mostrou por último, para o pronome do plano seguinte
      const elenco = a.elenco.some((p) => citados.get(p.nome)![k]), outros = pessoas1012[k].filter((x) => x.outro && x.antecedente)
      const outro = alvoOutro1012[k] ?? (outros.length ? outros[outros.length - 1].outro : null)
      if (elenco || outro) anterior1012 = { elenco, outro }
    }
  })
  const semProtagonista = a.elenco.every((p) => p.origem === 'deterministica' && !temNomeProprio(p)) && [...citados.values()].every((c) => c.every((x) => !x))
  relato.sem_protagonista = semProtagonista
  const semFolha = (p: PersonagemDaFicha) => semProtagonista || (naoHumano.has(p.nome) && !naoHumano.get(p.nome)!.comida)
  for (const p of a.elenco) if (!semProtagonista && !naoHumano.has(p.nome) && (citados.get(p.nome) ?? []).every((x) => !x)) relato.cegos.push(p.nome)
  // KINEO-FICHA-FORA-DO-OUTRO-0312 — depois dos cegos e do sem protagonista (que leem a citação de antes): o plano citado só por pronome em que outro humano age
  const porOutro0312 = planos.map(() => new Set<string>())
  if (FICHA_FORA_DO_OUTRO_0312) for (const p of a.elenco) { if (naoHumano.has(p.nome) || relato.cegos.includes(p.nome)) continue; const c = citados.get(p.nome)!, f = forte0312.get(p.nome)!; planos.forEach((plano, k) => { if (c[k] && !f[k] && !SUJEITO_3_0312_RE.test(textos[k]) && possessivoSemObjeto0312(textos[k]) && outroAgeSemOPersonagem0312(plano, p)) { c[k] = false; porOutro0312[k].add(p.nome) } }) }
  // NOME-NAO-E-PRESENCA-2812 — se com isso a personagem não ficasse em plano nenhum, nada muda.
  if (NOME_NAO_E_PRESENCA_2812) for (const p of a.elenco) {
    if (naoHumano.has(p.nome) || relato.cegos.includes(p.nome)) continue
    const c = citados.get(p.nome)!
    const soCitado = planos.map((plano, k) => c[k] && peloNome.get(p.nome)![k] && !SUJEITO_3_0312_RE.test(textos[k]) && !primeiraPessoa(textos[k]) && !SEGUNDA_RE.test(textos[k]) && !OBJETO_3_0312_RE.test(textos[k])
      && nomeSoDeAssunto2812(textos[k], p) && outroAgeSemOPersonagem0312(semCorpoDeOutro2812(plano, p), p))
    if (soCitado.some(Boolean) && c.some((x, k) => x && !soCitado[k])) soCitado.forEach((t, k) => { if (t) { c[k] = false; porOutro0312[k].add(p.nome) } })
  }
  // KINEO-UM-ROSTO-POR-PAPEL-1012 (a) — o marcador nomeia OUTRA pessoa e a fala não tem o personagem como sujeito: ele não está no plano. Se com isso ele não
  // ficasse em plano nenhum, nada muda (a ficha dele não some do filme por esta regra).
  if (um) for (const p of a.elenco) {
    if (naoHumano.has(p.nome) || relato.cegos.includes(p.nome)) continue
    const c = citados.get(p.nome)!
    const tira = planos.map((_pl, k) => {
      const marcador = norm(a.textos[k].marcador).trim(), fala = norm(a.textos[k].fala)
      if (!c[k] || peloNome.get(p.nome)![k] || !marcador) return false
      const outroNoMarcador = papeisDeOutros1012(marcador, proprias1012).length > 0 || (ocorrenciasB.get(p.nome)?.[k] ?? []).some((x) => x.outro && x.pos >= textos[k].length - marcador.length)
      if (!outroNoMarcador) return false
      const falaM = textoDe(p, k).slice(0, fala.length)
      return !(SUJEITO_3_0312_RE.test(fala) || primeiraPessoa(fala) || SEGUNDA_RE.test(fala) || (p === protagonista && unicoHumano && PESSOA_SEM_NOME_RE.test(falaM)))
    })
    if (tira.some(Boolean) && c.some((x, k) => x && !tira[k])) tira.forEach((t, k) => { if (t) { c[k] = false; causa1012.get(p.nome)![k] = 'a' } })
  }
  // a ficha sem dono no elenco ("the mayor" da época): fica no plano que cita o papel dela (pelo nome do papel ou pelo pronome que aponta para ele); o papel
  // que o filme nunca cita fica como hoje
  const papelCitado1012 = (d: PersonagemDaFicha, k: number): boolean => {
    const ch = chavesDoPersonagem(d)
    if (!textos.some((t) => ch.some((c) => palavra(c).test(t)))) return true
    return ch.some((c) => palavra(c).test(textos[k])) || (alvoOutro1012[k] !== null && ch.includes(alvoOutro1012[k]!))
  }
  const saida = planos.map((plano, k) => {
    const trechos = trechosDaFichaDoPlano(plano, fichasDe2912(a.elenco))
    if (!trechos.length) return plano
    const donos = trechos.map((t) => donosDoTrecho(t, a.elenco))
    let dePapel: Array<PersonagemDaFicha | null> = []
    if (donos.some((d) => d.length === 0)) {
      if (!um) return plano // ficha de alguém que não está no elenco: não é nossa para julgar
      dePapel = trechos.map((t, i) => (donos[i].length === 0 ? donoDePapel1012(t) : null)) // KINEO-UM-ROSTO-POR-PAPEL-1012 — a não ser que seja UM papel de gente
      if (dePapel.some((d, i) => donos[i].length === 0 && !d)) return plano
    }
    const papelFica = trechos.map((_t, i) => !!dePapel[i] && papelCitado1012(dePapel[i]!, k))
    const todos = [...new Set(donos.flat())]
    // a ficha que JÁ é da coisa (a banana com rosto que a cena recebeu) é do personagem certo: fica onde ele é citado
    const jaEDaCoisa = (p: PersonagemDaFicha) => { const e = naoHumano.get(p.nome); return !!e && trechos.filter((_t, i) => donos[i].includes(p)).every((t) => palavra(e.especie).test(t) && /not a human|anthropomorphic|no clothes/iu.test(t)) }
    const fica = (p: PersonagemDaFicha) => !semProtagonista && (!naoHumano.has(p.nome) || jaEDaCoisa(p)) && (relato.cegos.includes(p.nome) || (citados.get(p.nome)?.[k] ?? false))
    // KINEO-UM-ROSTO-POR-PAPEL-1012 [ensaio de 10/12: as cenas do faroeste levam a ficha do prefeito E a do forasteiro] — com ficha sem dono no plano, a
    // decisão é por trecho: quem é citado fica, quem não é sai sozinho (o forasteiro fica na cena 1 sem o rosto do prefeito; o prefeito fica na cena dele
    // sem o rosto do forasteiro). Ninguém fica = o corte inteiro de sempre, abaixo.
    if (dePapel.length && (todos.some(fica) || papelFica.some(Boolean))) {
      const tiraDono = todos.length > 0 && !todos.some(fica)
      const sai = trechos.map((_t, i) => (dePapel[i] ? !papelFica[i] : tiraDono))
      let novo = plano
      trechos.forEach((t, i) => { if (sai[i]) novo = novo.replace(t, ' ') })
      novo = novo.replace(/\s{2,}/gu, ' ').trim()
      if (novo === plano.replace(/\s{2,}/gu, ' ').trim()) return plano
      trechos.forEach((t, i) => { if (sai[i] && donos[i].length > 0 && donos[i].every(semFolha)) relato.trechos_sem_folha.push(t) })
      if (tiraDono) {
        relato.sem_ficha.push({ plano: k + 1, nomes: todos.map((p) => p.nome), motivo: todos.some((p) => porOutro0312[k].has(p.nome)) ? 'outro_age' : 'nao_citado' })
        for (const p of todos) { const r = causa1012.get(p.nome)?.[k]; if (r) r1012.sem_ficha.push({ plano: k + 1, nome: p.nome, regra: r }) }
      }
      trechos.forEach((_t, i) => { const d = dePapel[i]; if (sai[i] && d) r1012.sem_ficha.push({ plano: k + 1, nome: d.nome, regra: 'sem_dono' }) })
      return novo
    }
    if (todos.some(fica)) return plano // alguém citado no plano: a ficha fica inteira (v1 não separa a ficha de duas pessoas)
    trechos.forEach((t, i) => { if (donos[i].every(semFolha)) relato.trechos_sem_folha.push(t) })
    if (dePapel.length) relato.trechos_sem_folha = relato.trechos_sem_folha.filter((t) => !trechos.some((x, i) => x === t && donos[i].length === 0)) // KINEO-UM-ROSTO-POR-PAPEL-1012 — a ficha sem dono não é de quem fica sem folha
    let novo = semFichaDoPlano(plano, fichasDe2912(a.elenco)).replace(/\s{2,}/gu, ' ').trim()
    const motivo = semProtagonista ? 'sem_protagonista' : todos.some((p) => naoHumano.has(p.nome)) ? 'nao_humano' : todos.some((p) => porOutro0312[k].has(p.nome)) ? 'outro_age' : 'nao_citado'
    const deP = dePapel.filter((d): d is PersonagemDaFicha => !!d)
    relato.sem_ficha.push({ plano: k + 1, nomes: [...todos, ...deP].map((p) => p.nome), motivo })
    if (um) { // KINEO-UM-ROSTO-POR-PAPEL-1012 — os planos que perderam a ficha por esta regra (a rota tira o @Image deles)
      for (const p of todos) { const r = causa1012.get(p.nome)?.[k]; if (r) r1012.sem_ficha.push({ plano: k + 1, nome: p.nome, regra: r }) }
      for (const d of deP) r1012.sem_ficha.push({ plano: k + 1, nome: d.nome, regra: 'sem_dono' })
    }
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
  if (um) relato.um_rosto_por_papel = r1012 // KINEO-UM-ROSTO-POR-PAPEL-1012
  return { planos: relato.mudou ? saida : planos, relato }
}

const semAcentos2812 = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '')
/** A fala diz o NOME dele: "Will Hart came back" diz, "he will open the door" não. Sem maiúscula, é palavra comum e a ficha fica. Escrita que não tem maiúscula vale como está. */
const falaDizONome2912 = (fala: string, p: PersonagemDaFicha): boolean => chavesDoPersonagem(p).some((c) => [...fala.matchAll(new RegExp(palavra(c).source, 'giu'))].some((m) => { const l = m[0].charAt(0); return !temNomeProprio(p) || l !== l.toLowerCase() || l.toUpperCase() === l.toLowerCase() }))
/** Como ele é, pela ficha: o que vem depois do nome, até as peças da casa. */
export const aparenciaDaFicha2912 = (p: PersonagemDaFicha): string => norm(p.canonica).split(';')[0].replace(new RegExp(`^\\s*${escapa(norm(p.nome).trim())}\\s*,?\\s*`, 'iu'), '').replace(DO_PEDIDO_2612, '').replace(/^\s*:\s*/u, '').replace(/,?\s*exactly as the author wrote[\s\S]*$/iu, '').trim()
const NAO_DESCREVE_2912 = /^(?:with|and|the|his|her|its|their|wearing|dressed|from|into|over|under|who|that|for)$/u
const duasPalavras2912 = (t: string): string[] => { const w = semAcentos2812(t).toLowerCase().match(/[\p{L}-]+/gu) ?? []; return w.slice(1).flatMap((x, i) => ([x, w[i]].every((y) => y.length > 2 && !NAO_DESCREVE_2912.test(y)) ? [`${w[i]} ${x}`] : [])) }
/** A imagem descreve alguém com as palavras da ficha dele ("a red beard", "a yellow parka"): pode ser ele, e a ficha fica. */
const repeteAAparencia2912 = (p: PersonagemDaFicha, imagem: string): boolean => { const dele = new Set(duasPalavras2912(aparenciaDaFicha2912(p))); return dele.size > 0 && duasPalavras2912(imagem).some((x) => dele.has(x)) }
/** As palavras do papel dele: o da história ("owner of a small bakery" = owner) e o que a ficha diz logo no começo ("a mountain guide with a red beard" = guide). "Man" e "woman" não são papel. */
const papeisDele2912 = (p: PersonagemDaFicha, papel: string): string[] => { const cabeca = (t: string) => t.split(/,|\s(?:of|from|at|in|on|with|who|whose|for|wearing|dressed)\s/iu)[0]; return [norm(p.nucleo), cabeca(papel), cabeca(aparenciaDaFicha2912(p))].flatMap((nucleo) => formasDoNucleo0312({ nome: p.nome, nucleo })).filter((w) => !PESSOA_SEM_NOME_RE.test(w) && !/^(?:people|men|women|characters?|figures?)$/u.test(w)) }
/** O nome ou o papel dele na imagem, ou a aparência dele: com um destes, a ficha fica, diga a leitura o que disser. */
const imagemOMostra2912 = (p: PersonagemDaFicha, papel: string, imagem: string): boolean => [...chavesDoPersonagem(p), ...formasDoNucleo0312(p), ...papeisDele2912(p, papel)].map(semAcentos2812).some((c) => palavra(c).test(semAcentos2812(imagem))) || repeteAAparencia2912(p, imagem)
/** O sexo que a ficha final diz ("a woman in her early thirties"). O campo pode vir vazio, ou de um palpite de antes da ficha, e "him" ou "a man" virava ela. */
const sexoDele2912 = (p: PersonagemDaFicha): string | null => { const m = /^(?:an?|the)\s+(?:(?!(?:of|with|in|who|and)\s)[\p{L}'-]+\s+){0,4}?(wom[ae]n|girls?|lady|m[ae]n|boys?|guys?)(?![\p{L}])/iu.exec(aparenciaDaFicha2912(p)); return m ? (/^[wgl](?!uy)/iu.test(m[1]) ? 'woman' : 'man') : p.genero ?? null }
/** Só a imagem: a que foi escrita para o plano, quando ela está nele; senão, o plano sem as frases da casa que falam de gente ("The main person, if one is shown in this shot, is American, with the natural
 *  features of American people.", "No people, no human figures and no faces anywhere in this shot."), que não dizem quem está nele. */
const FRASES_DA_CASA_2912 = [/No people, no human figures and no faces anywhere in this shot\.?/giu, /Film visual medium: [^.]*\./giu, /Opening shot: [^.]*\./gu, /(?:The main person, if one is shown in this shot, is|The [a-z' -]+ in this shot (?:is|are)) [^.]*natural features of [^.]*\.?/giu, /,?\s*characters act naturally within the scene without addressing the viewer/giu]
const imagemDoPlano2912 = (plano: string, elenco: readonly PersonagemDaFicha[], escrita?: string | null): string => {
  const limpa = (s: string) => norm(s).replace(/\s+/gu, ' ').trim(), so = limpa(escrita ?? '').replace(/[.\s]+$/u, '')
  return so.length >= 12 && limpa(plano).includes(so) ? so : FRASES_DA_CASA_2912.reduce((x, re) => x.replace(re, ' '), acaoDoPlano0312(plano, elenco)).replace(/\s+/gu, ' ').trim()
}
const ELES_2812_RE = /\b(?:they|them|their|theirs|themselves)\b/iu
/** Alguém sem nome na imagem que pode ser ele: "a man", "a pale figure", "a hand", "two people". O do outro sexo não é. */
const GRUPO_2912 = /(?<![\p{L}\p{N}])(?:people|couples?|pairs?|groups?|men|women|children)(?![\p{L}\p{N}])/iu
const CORPO_2912 = /(?<![\p{L}\p{N}])(?:hands?|fingers?|arms?|feet|face|eyes?|people)(?![\p{L}\p{N}])/iu
// Capacete isolado ou corpo parcialmente visível podem ser do protagonista.
// Um capacete explicitamente pousado, por si só, é objeto.
const corpoEmDuvida2912 = (imagem: string) => /\b(?:bod(?:y|ies)|torso|full[-‐‑ ]face|helmet|capacete|corpo)\b/iu.test(
  imagem.replace(/\b(?:full[-‐‑ ]face\s+)?helmet\s+(?:rests?|sits?|lies?)\s+on\b/giu, ' '))
// A câmera pode mostrar só uma parte de quem a voz acompanha. Calçado ou roupa
// pousados, sozinhos, não bastam. A pessoa nomeada ou com outro ofício tem precedência.
export function detalheDoCorpo2912(im: string): boolean {
  const parte = /(?<![\p{L}-])(?:from behind|back to (?:the )?camera|silhouettes?|hands?|fingers?|feet|foot|de costas|de espaldas|de dos|von hinten|siluetas?|silhuetas?|mãos?|manos?|mains?|Hände|pés?|pies|pieds|Füße)(?![\p{L}-])/iu
  const vesteEmMovimento = /\b(?:boots?|sneakers?|shoes?|heels?|sandals?|coats?|jackets?|skirts?|dresses|dress|sleeves?|trousers|jeans|hoodie|shirt|garments?|clothes|sapatos|botas|tênis|zapatos|chaussures|Schuhe|Stiefel)\s+(?:(?:are|is|\p{L}+ly)\s+){0,2}(?:stepping|steps?|walk(?:s|ing)?|running|runs?|moving|striding|crossing|swinging|swirling|fluttering|swaying|splashing|dancing|andando|caminhando|caminando|corriendo|marchant|laufen)\b/iu
  const visivel = im.replace(/\b(?:(?:clock|watch)\s+hands?|hands? of (?:a|the) (?:clock|watch))\b/giu, ' ')
  return (parte.test(visivel) || vesteEmMovimento.test(visivel)) && !papeisDeOutros1012(im, new Set()).length
}
function detalheDaPessoa2912(im: string, fala: string, p: PersonagemDaFicha, elenco: readonly PersonagemDaFicha[]) {
  return detalheDoCorpo2912(im) && (falaDizONome2912(fala, p) || pronomeDele2912(fala, p)) &&
    !elenco.some(q => q !== p && falaDizONome2912(im, q))
}
const semNomeNaImagem2912 = (imagem: string, p: PersonagemDaFicha): boolean => {
  if (corpoEmDuvida2912(imagem)) return true
  const sexo = sexoDele2912(p)
  const outroSexo = sexo === 'woman' ? /^(?:m[ae]n|boys?|guys?|homem|menino|rapaz|hombre|chico|niño|homme|garçon|mann|junge)$/iu
    : sexo === 'man' ? /^(?:wom[ae]n|girls?|lady|ladies|mulher|menina|moça|mujer|chica|niña|femme|fille|frau|mädchen)$/iu : /^$/u
  const re = new RegExp([PESSOA_SEM_NOME_RE, ALVO_PASSIVO_0312_RE, CORPO_2912, GRUPO_2912].map((r) => r.source).join('|'), 'giu')
  for (const m of imagem.matchAll(re)) {
    const antes = imagem.slice(0, m.index), depois = imagem.slice(m.index! + m[0].length)
    // Só o fragmento do composto é descartado. A pessoa que aparece ao lado continua contando.
    if (CORPO_2912.test(m[0]) && (/\p{L}[-‐‑]$/u.test(antes) || /^[-‐‑]\p{L}/u.test(depois) || (/^people$/iu.test(m[0]) && /^\s+movers?\b/iu.test(depois)))) continue
    if (!outroSexo.test(m[0])) return true
  }
  return false
}

/** A imagem e a marca podem ser o mesmo texto, com ou sem ponto final. Não apresentar o sujeito duas vezes. */
function visual2912(acao: string, marcador?: string | null): string {
  const marca = norm(marcador).trim().replace(/\.+$/u, '')
  return norm(marca && !acao.includes(marca) ? acao + ' ' + marca : acao).trim()
}

/** Um papel indefinido abre a imagem e é o único antecedente. Um objeto direto, outro participante,
 *  um papel definido ou a troca de frase deixam o pronome em dúvida. Nunca aplicar à narração. */
function pronomeDoPapel2912(imagem: string, p: PersonagemDaFicha, papel: string): boolean {
  const pronomes = [...imagem.matchAll(new RegExp(TERCEIRA_RE.source, 'giu'))]
  if (!pronomes.length || imagemOMostra2912(p, papel, imagem) || semNomeNaImagem2912(imagem, p)) return false
  const papeis = papeisDeOutros1012(imagem, new Set())
  // Também admite um ofício produtivo em inglês quando o sujeito continua a agir na oração seguinte.
  const agente = /^(?:an?|another|one)\s+(\p{Ll}+)\s+\p{Ll}+(?:s|ing)\b[^.;!?]*\b(?:as|while)\s+(?:he|she)\b/iu.exec(imagem)
  if (!papeis.length && agente && AGENTE_RE.test(agente[1]) && !NAO_AGENTE.has(agente[1])) {
    papeis.push({ pos: imagem.indexOf(agente[1]), papel: agente[1], antecedente: true })
  }
  if (papeis.length !== 1 || !papeis[0].antecedente) return false
  const inicio = imagem.slice(0, papeis[0].pos)
  if (!/^(?:an?|another|one)\s+(?:(?!(?:the|this|that|his|her|their|and|with|of)\s)[\p{L}-]+\s+){0,4}$/iu.test(inicio)) return false
  if (MASCULINO_RE.test(imagem) && FEMININO_RE.test(imagem)) return false
  return pronomes.every((m) => {
    const antes = imagem.slice(0, m.index)
    // Outro participante indefinido entre o primeiro papel e o pronome deixa dois antecedentes.
    const entre = antes.slice(papeis[0].pos + papeis[0].papel.length)
    if (/\b(?:another|someone|somebody|a stranger)\b/iu.test(entre)
      || [...entre.matchAll(/\ban?\s+([\p{L}-]+)/giu)].some(([, w]) => AGENTE_RE.test(w) && !NAO_AGENTE.has(w))) return false
    if (m.index! <= papeis[0].pos || /[.!?;:]/u.test(antes)) return false
    if (/^(?:he|she|his|himself|herself)$/iu.test(m[0])) return true
    return /^(?:him|her)$/iu.test(m[0]) && /(?:,|\bwith\b)\s+(?:[\p{L}-]+\s+){1,5}\p{L}+ing\s+(?:around|behind|beneath|above|under|over)\s+$/iu.test(antes)
  })
}
/** Na fala, ele é quem age: "Davi Leal ate alone". "Nobody forgot Davi Leal" e "Davi Leal's truck" não. */
const ageNaFala2912 = (fala: string, p: PersonagemDaFicha): boolean => { const nome = nomeProprio2812(p).map(escapa).join('|'); return !!nome && new RegExp(`(?:^|[.!?…:;,]["”’]?\\s+|(?<![\\p{L}])(?:and|but|then|when|while|as|because|after|before|until|where|that|e|mas|quando|y|pero|cuando|et|mais|quand|und|aber|als)\\s+)(?:${nome})(?:\\s+(?:${nome}))*\\s+\\p{Ll}`, 'u').test(fala) }
const criancaOuPapel2912 = (p: PersonagemDaFicha, papel: string): boolean => ehCrianca2612({ nome: p.nome, canonica: p.canonica || papel }) || ehCrianca2612({ nome: p.nome, canonica: papel })

/** Mesmo se o leitor omitiu os dois, um participante sem nome pode ser a pessoa da ficha. */
function segundoNaImagem2912(im: string, p: PersonagemDaFicha, elenco: readonly PersonagemDaFicha[], nomes?: readonly string[]): boolean {
  if (corpoEmDuvida2912(im)) return true
  if (!semNomeNaImagem2912(im, p)) return false
  if (nomes?.length || elenco.some((q) => q !== p && falaDizONome2912(im, q))) return true
  const pessoas = new RegExp(`${PESSOA_SEM_NOME_RE.source}|${ALVO_PASSIVO_0312_RE.source}`, 'giu')
  return [...im.matchAll(pessoas)].length > 1 || papeisDeOutros1012(im, new Set()).length > 0 || GRUPO_2912.test(im)
}

/** SO-CITADA-2912 — quem a história só cita (a vítima de um caso antigo) não aparece em plano nenhum, nem no que a voz diz o nome dela ("Rita Valen had been found…"). Só vale quando a leitura
 *  prova que leu: viu outra pessoa do elenco pelo nome, esta em plano nenhum, e nenhuma imagem a nomeia, a descreve ou tem alguém que possa ser ela. Na dúvida, a ficha fica como estava. */
const soCitado2912 = (p: PersonagemDaFicha, papel: string, lida: ReadonlyArray<{ nomes: readonly string[] }>, imagens: readonly string[]): boolean =>
  (p.tipo ?? 'humano') === 'humano' && temNomeProprio(p) && !criancaOuPapel2912(p, papel) && lida.some((x) => x.nomes.length > 0) && !lida.some((x) => x.nomes.includes(p.nome))
  && imagens.every((im, i) => !imagemOMostra2912(p, papel, im) && !((pronomeDele2912(im, p) && !pronomeDoPapel2912(im, p, papel)) || primeiraPessoa(im) || SEGUNDA_RE.test(im) || (!lida[i].nomes.length && ELES_2812_RE.test(im)) || semNomeNaImagem2912(im, p)))

/** Etapa final de fichaSoOndeCita. Recebe os planos que SOBRARAM, inclusive quando a casa dispensou o passe antigo.
 * Uma ficha compartilhada não prova que podemos cortar o trecho inteiro. A outra cena tem de conservar a ficha de fato. */
export function vetoDaFicha2812(l: Leitura2812, planos: readonly string[], textos: readonly TextoDoPlano[],
  elenco: readonly (PersonagemDaFicha & { canonica?: string | null })[], anterior: RelatoFichaSoOndeCita | null) {
  const cortes: RelatoFichaSoOndeCita['sem_ficha'] = []
  const cenas = l.cenas
  const saida = [...planos]
  if (l.status === 'ok' && cenas && cenas.length === planos.length && planos.length === textos.length) {
    const trechos = planos.map((plano) => trechosDaFichaDoPlano(plano, fichasDe2912(elenco)).map((t) => ({ t, donos: donosDoTrecho(t, elenco) })))
    for (const { indice, nome, papel } of l.elenco) {
      const p = elenco[indice - 1]
      if (!p || p.nome !== nome || (p.tipo ?? 'humano') !== 'humano' || !temNomeProprio(p) || criancaOuPapel2912(p, papel)) continue
      const citado = soCitado2912(p, papel, cenas, planos.map((x, i) => visual2912(imagemDoPlano2912(x, elenco, textos[i].imagem), textos[i].marcador)))
      if (!citado && !cenas.some((x, i) => x.nomes.includes(nome) && trechos[i].some((t) => t.donos.includes(p)))) continue
      cenas.forEach((x, i) => {
        const meus = trechos[i].filter((t) => t.donos.includes(p))
        if (x.nomes.includes(nome) || meus.some(({ donos }) => donos.length !== 1)) return // sem ficha no plano também vale: a fala a poria depois, na foto e no pedido
        const acao = imagemDoPlano2912(planos[i], elenco, textos[i].imagem), visual = visual2912(acao, textos[i].marcador)
        if (detalheDaPessoa2912(visual, norm(textos[i].fala), p, elenco)) return
        if (citado ? !acao || (!meus.length && !falaDizONome2912(norm(textos[i].fala), p)) : !acao || !falaDizONome2912(norm(textos[i].fala), p) || imagemOMostra2912(p, papel, visual)
          || [PRIMEIRA_RE, SEGUNDA_RE, TERCEIRA_RE].some((re) => citaPorPronome(visual.replace(/['’]/gu, ' '), re) && (re !== TERCEIRA_RE || !pronomeDoPapel2912(visual, p, papel))) || ELES_2812_RE.test(visual)
          || segundoNaImagem2912(visual, p, elenco, x.nomes)
          || (ageNaFala2912(norm(textos[i].fala), p) && semNomeNaImagem2912(visual, p))) return // "Davi Leal ate alone" e um homem sem nome na imagem: pode ser ele, e só a leitura diz que não
        for (const { t } of meus) saida[i] = saida[i].replace(t, ' ')
        saida[i] = saida[i].replace(/\s{2,}/gu, ' ').trim()
        cortes.push({ plano: i + 1, nomes: [nome], motivo: 'leitor' })
      })
    }
  }
  const sem_ficha = [...(anterior?.sem_ficha ?? []), ...cortes]
  const aplica = l.modo === 'vale' && cortes.length > 0
  const relato: RelatoFichaSoOndeCita | null = aplica ? {
    versao: FICHA_SO_ONDE_CITA_VERSAO, ser_personificado: [], nao_humanos: [], sem_protagonista: false, trechos_sem_folha: [], cegos: [],
    ...anterior, mudou: true, sem_ficha,
  } : anterior
  return { planos: aplica ? saida : planos, relato, sem_ficha, vetos: aplica ? cortes : [] }
}

// ═══ QUEM-NO-PLANO-CURTO-2912 — a cena que junta duas partes do roteiro vira dois planos curtos, e os dois levavam a ficha de todo mundo da cena: a investigadora saía com a ficha do suspeito. Aqui a
// pergunta é feita plano a plano, com a imagem e a frase DELE. A pessoa só sai quando a imagem não a mostra de jeito nenhum (nome, papel, aparência, pronome) e:
//   · a leitura do filme a vê noutro plano e não neste; ou
//   · a leitura não a vê aqui, e a frase deste plano também não fala dela; ou
//   · sem leitura, a frase não fala dela e a imagem mostra outra gente pelo papel ("two firefighters", "a nurse").
// Na dúvida ela fica: alguém sem nome na imagem enquanto a voz diz que ela age, ou só "he"; e quem a história não traz em plano nenhum.
const pronomeDele2912 = (texto: string, p: PersonagemDaFicha): boolean => {
  const t = texto.replace(/['’]/gu, ' ')
  if ((p.tipo ?? 'humano') !== 'humano') return citaPorPronome(t, TERCEIRA_RE) || /(?<![\p{L}])(?:it|its|itself)(?![\p{L}])/iu.test(t)
  const sexo = sexoDele2912(p)
  return citaPorPronome(t, TERCEIRA_RE) && (!sexo || (MASCULINO_RE.test(t) && sexo !== 'woman') || (FEMININO_RE.test(t) && sexo !== 'man') || (!MASCULINO_RE.test(t) && !FEMININO_RE.test(t)))
}
/** A frase fala dele: o nome (e não só uma coisa dele: "Pike's truck"), o papel, ou um pronome que pode ser ele. */
const fraseFalaDele2912 = (fala: string, p: PersonagemDaFicha, papel: string): boolean =>
  (falaDizONome2912(fala, p) && !nomeSoDeAssunto2812(fala, p)) || [...formasDoNucleo0312(p), ...papeisDele2912(p, papel)].some((c) => palavra(c).test(fala)) || pronomeDele2912(fala, p) || primeiraPessoa(fala) || SEGUNDA_RE.test(fala) || ELES_2812_RE.test(fala)
/** O que a leitura disse que a câmera vê: alguém, ou "nobody". "An empty place in winter" também é ninguém. */
export const temGenteNaCamera2912 = (camera: string): boolean => !/^\W*(?:(?:an?|the)\s+)?(?:nobody|no[ -]?one|none|nothing|no (?:people|person|humans?)|empty|deserted|uninhabited)(?![\p{L}-])/iu.test(camera)
/** Outra gente, dita pelo papel e sem dúvida de que é outra: no plural, ou com "a", "an", "another", um número. "The detective" pode ser ele. */
const outraGentePeloPapel2912 = (imagem: string, proprias: ReadonlySet<string>): boolean => {
  const papeis = papeisDeOutros1012(imagem, proprias)
  return papeis.length > 0 && !PESSOA_SEM_NOME_RE.test(imagem) && papeis.every((x) => plural1012(/^[\p{L}-]+/u.exec(imagem.slice(x.pos))?.[0].toLowerCase() ?? '') || /(?:^|[^\p{L}])(?:an?|another|one|two|three|four|five|\d+)\s+(?:(?!(?:the|this|that|his|her|their|our|my)\s)[\p{L}-]+\s+){0,3}$/iu.test(imagem.slice(Math.max(0, x.pos - 50), x.pos)))
}
// Só a ocorrência que participa da ação conta. Uma referência indireta não apaga
// outra ocorrência da mesma pessoa em uma oração diferente.
// 'fora' = o texto diz que ela não está ali ("without Rosa", "after she has gone", "Rosa's empty chair"). 'duvida' = o verbo de saída
// tem objeto: sozinha, a regra não a mostra; com a leitura dizendo que ela está, vale a leitura.
// "Rosa left her chair", "when Rosa goes to hug him": o verbo tem objeto ou finalidade, e ela pode estar bem ali.
const partidaComObjeto3012 = (depois: string): boolean => /^\s+(?:\p{L}+\s+){0,2}?(?:left|leaves|leaving|goes|saiu|partiu|salió)\s+(?:to\s+(?!the\b|her\b|his\b|work\b|bed\b|school\b)\p{L}+|(?:her|his|the|an?|their|some)\s+(?!(?:house|home|room|town|city|country|village|building|island|harbou?r|pier|scene)\b)\p{L}+)/iu.test(depois)
function mencaoVisivel3012(antes: string, termo: string, depois: string): 'sim' | 'fora' | 'duvida' {
  const contexto = antes.split(/[.!?;,\n]/u).at(-1)!
  if (/(?:^|\s)(?:without|sem|sin|no sign of|nem sinal de|sin rastro de|(?:photos?|photographs?|pictures?|portraits?|letters?|voice|memories|memory|recording|foto|retrato|carta|voz|lembrança|recuerdo)\s+(?:of|from|de|da|do)|(?:think(?:s|ing)?|dream(?:s|ing)?)\s+(?:of|about)|remembers?|remembering|misses|missing|pensa(?:ndo)? (?:em|na|no)|piensa en|recordando|lembra d[aoe])\s+(?:(?:his|her|their|the|a|o|la|el)\s+)?$/iu.test(contexto)) return 'fora'
  if (/^\s+(?:(?:has|had|is|was|has been|had been|was already)\s+)?(?:(?:long|already|just|finally|now)\s+)*(?:gone|absent|missing|departed|left|went away|passed away|died|saiu|partiu|foi embora|se fue|se ha ido|se marchó|salió|ya no está|não está)(?!\p{L})/iu.test(depois)) return partidaComObjeto3012(depois) ? 'duvida' : 'fora'
  if (/(?:^|\s)(?:after|since|when|desde que|depois que|después de que|cuando|quando)\s*$/iu.test(contexto) && /^\s+(?:\p{L}+\s+){0,3}(?:leaves|leaving|goes|moved away|left|gone|departed|disappeared|saiu|partiu|se fue|salió)\b/iu.test(depois)) return partidaComObjeto3012(depois) ? 'duvida' : 'fora'
  // Possuidor de uma coisa, em oposição à parte visível do corpo ou ao objeto direto de um verbo.
  const posse = /['’]s?$/iu.test(termo) || /^(?:his|her|hers|dele|dela)$/iu.test(termo) ||
    /(?:^|\s)(?:de|da|do)\s*$/iu.test(contexto)
  if (!posse) return 'sim'
  if (/^her$/iu.test(termo) && /^\s*(?:$|[.,;!?]|(?:and|as|by|from|in|at|on|with|to|into|while|near|beside|across|through|under|behind|before|after|again)\b)/iu.test(depois)) return 'sim'
  const parte = /(?:^|\s)(?:de|da|do)\s*$/iu.test(contexto) ? contexto.split(/\s+/u).slice(-5).join(' ') : depois.split(/[.,;!?]|\b(?:and|but|with|while|on|at|in|by|from|near|beside)\b/iu)[0].trim().split(/\s+/u).slice(0,4).join(' ')
  return (detalheDoCorpo2912(parte) || /\b(?:arms?|eyes?|face|head|hair|back|profile|smile|shoulders?|wrists?|cheeks?|rosto|cara|braços?|brazos?)\b/iu.test(parte)) ? 'sim' : 'fora'
}

function presentesNaDeixa2912(deixa: string, elenco: readonly PersonagemDaFicha[], l: Leitura2812 | null, leitura?: { nomes: readonly string[]; camera: string }) {
  const pessoas = elenco.filter(p => (p.tipo ?? 'humano') === 'humano')
  if (!pessoas.length) return null
  const papeis = pessoas.map(p => papeisDele2912(p, l?.elenco.find(x => x.nome === p.nome)?.papel ?? ''))
  const sexos = pessoas.map(sexoDele2912)
  const negados = new Set<string>(), fora = new Set<string>(), duvida = new Set<string>()
  const vistos = new Map<string, number>()
  pessoas.forEach((p, i) => {
    const sexo = sexos[i]
    const termos = papeis[i].filter(w => !papeis.some((outros, j) => j !== i && outros.includes(w)))
    const fontes = termos.map(w => palavra(w).source)
    if (temNomeProprio(p)) fontes.push(...chavesDoPersonagem(p).map(w => palavra(w).source))
    if ((sexo === 'woman' || sexo === 'man') && sexos.indexOf(sexo) === sexos.lastIndexOf(sexo))
      fontes.push((sexo === 'woman' ? FEMININO_RE : MASCULINO_RE).source)
    if (!fontes.length) return
    for (const m of deixa.matchAll(new RegExp(fontes.join('|'), 'giu'))) {
      const j = m.index!
      const como = mencaoVisivel3012(deixa.slice(0, j), m[0], deixa.slice(j + m[0].length))
      if (como !== 'sim') {
        negados.add(p.nome)
        if (como === 'duvida') duvida.add(p.nome)
        else if (!duvida.has(p.nome)) fora.add(p.nome) // "Rosa left her chair": o "her" é dela mesma
      }
      else { vistos.set(p.nome, j); break }
    }
  })
  if (pessoas.length === 1 && !negados.size) return null
  const sozinho = /\b(?:alone|sozinh[oa]|sol[oa])\b/iu.exec(deixa)
  // "Alone on the pier, Tomas and Rosa watch": os dois estão sozinhos juntos
  const ordem = [...vistos].sort((a, b) => a[1] - b[1]).map(([, pos]) => pos)
  const lado = ordem.length > 1 && /^[^\s,.;:!?]+(?:\s+[^\s,.;:!?]+)?\s+(?:and|e|y|&)\s+$/iu.test(deixa.slice(ordem[0], ordem[1]))
  if (sozinho && vistos.size && !lado) {
    const sujeitos = [...vistos].filter(([, pos]) => pos < sozinho.index)
    if (sujeitos.length <= 1) return [sujeitos[0]?.[0] ?? [...vistos].sort((a,b) => a[1] - b[1])[0][0]]
  }
  const dupla = pessoas.length === 2 && !negados.size && (/\b(?:the two|both) of them\b/iu.test(deixa) || (vistos.size && /\b(?:they|themselves)\b/iu.test(deixa)))
  const nomes = pessoas.map(p => p.nome).filter(n => dupla || vistos.has(n))
  const coerentes = pessoas.map(p => p.nome).filter(n => leitura?.nomes.includes(n) && (!fora.has(n) || vistos.has(n)) && (nomes.includes(n) || negados.has(n) || !nomes.length))
  // A câmera plural com só um nome é uma leitura incompleta quando a ação
  // identifica a dupla. Um objeto, uma lembrança ou uma partida não a completam.
  const incompleta = nomes.length === 2 && coerentes.length === 1 && /\b(?:people|both|couple|two)\b/iu.test(leitura?.camera ?? '')
  if (coerentes.length && !incompleta) return coerentes
  return nomes.length || negados.size ? nomes : null
}

/** Um por plano curto: quem do elenco não está nele, e se há gente nele. null = nada a mudar. */
export function foraDosCurtos2912(l: Leitura2812 | null, curtos: readonly PlanoCurto2912[], elenco: readonly PersonagemDaFicha[], deixas: readonly (string | undefined)[] = []): (ForaDoCurto2912 | null)[] {
  const imagens = curtos.map((c) => visual2912(imagemDoPlano2912(c.plano, elenco, c.imagem), c.marcador)), falas = curtos.map((c) => norm(c.fala))
  const veio = l?.status === 'ok' && l.cenas?.length === curtos.length ? l.cenas : null
  // a imagem diz o nome de alguém, e a leitura não viu ninguém do elenco onde o nome está: ela não leu o filme, e vale a regra de quando não há leitura
  const comNome = elenco.filter(temNomeProprio).flatMap((p) => imagens.flatMap((im, i) => (falaDizONome2912(im, p) ? [{ i, nome: p.nome }] : [])))
  const lida = veio && (!comNome.length || comNome.some((x) => veio[x.i].nomes.includes(x.nome))) ? veio : null
  const presentes = deixas.map((d, i) => d ? presentesNaDeixa2912(d, elenco, l, lida?.[i]) : null)
  const proprias = new Set(elenco.flatMap((p) => [...chavesDoPersonagem(p), ...formasDoNucleo0312(p)].map((w) => w.toLowerCase())))
  const saem = curtos.map((): ForaDoCurto2912['quem'] => []), donos = curtos.map((c) => trechosDaFichaDoPlano(c.plano, fichasDe2912(elenco)).flatMap((t) => donosDoTrecho(t, elenco)))
  elenco.forEach((p, k) => {
    const lido = lida ? l!.elenco.find((x) => x.indice === k + 1 && x.nome === p.nome) : undefined, papel = lido?.papel ?? '', humano = (p.tipo ?? 'humano') === 'humano'
    const vistoNoFilme = !!lido && humano && temNomeProprio(p) && !criancaOuPapel2912(p, papel) && lida!.some((x) => x.nomes.includes(p.nome))
    const citado = !!lido && soCitado2912(p, papel, lida!, imagens)
    const por = curtos.map((_c, i): 'leitor' | 'regra' | null => {
      const imagem = imagens[i], fala = falas[i]
      if (humano && presentes[i]) return presentes[i].includes(p.nome) ? null : 'regra'
      if (humano && detalheDaPessoa2912(imagem, fala, p, elenco)) return null
      if (citado) return imagem ? 'leitor' : null
      if (!imagem || imagemOMostra2912(p, papel, imagem) || (pronomeDele2912(imagem, p) && !(vistoNoFilme && pronomeDoPapel2912(imagem, p, papel))) || primeiraPessoa(imagem) || SEGUNDA_RE.test(imagem) || ELES_2812_RE.test(imagem) || lida?.[i].nomes.includes(p.nome)) return null
      if (segundoNaImagem2912(imagem, p, elenco, lida?.[i].nomes)) return null
      const falaDele = fraseFalaDele2912(fala, p, papel)
      if (vistoNoFilme) return semNomeNaImagem2912(imagem, p) && (ageNaFala2912(fala, p) || (falaDele && !falaDizONome2912(fala, p))) ? null : 'leitor'
      if (falaDele) return null
      return lido ? 'leitor' : outraGentePeloPapel2912(imagem, proprias) ? 'regra' : null
    })
    // quem a história não traz em plano nenhum fica como está: a ficha dele não some do filme por aqui
    const aparece = citado || curtos.some((_c, i) => !por[i] && (imagemOMostra2912(p, papel, imagens[i]) || fraseFalaDele2912(falas[i], p, papel) || lida?.[i].nomes.includes(p.nome)))
    por.forEach((r, i) => { if (r && (aparece || (humano && presentes[i]))) saem[i].push({ nome: p.nome, indice: k + 1, por: r, comFicha: donos[i].includes(p) }) })
  })
  return curtos.map((_c, i) => {
    if (!saem[i].length && !presentes[i]) return null
    const gente = !!presentes[i]?.length || (lida ? temGenteNaCamera2912(lida[i].camera) : PESSOA_SEM_NOME_RE.test(imagens[i]) || papeisDeOutros1012(imagens[i], new Set()).length > 0)
    return { fora: saem[i].map(x => x.nome), quem: saem[i], gente, ...(presentes[i] && { presentes: presentes[i] }) }
  })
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
