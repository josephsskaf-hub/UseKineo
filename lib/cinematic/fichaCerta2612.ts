// KINEO-FICHA-CERTA-2612 — o juiz do plano fala antes de gastar, e alguém age.
//
// O juiz já lia o plano antes das imagens em todo filme de um bloco. Quando ele prova que a FICHA do personagem contradiz a história (a menina adolescente descrita como "a woman in her early
// thirties", o homem de meia-idade com trinta e poucos, o boneco de um jogo virado gente), o filme seguia igual quase sempre: 30 dias, 18 filmes, média 6,07 do avaliador; os que o juiz
// aprova ficam em 7,75. As outras reprovações dele não derrubam a nota (sujeito ausente: 7,41, igual aos aprovados), e por isso não mexem em nada aqui.
//
// O que faz: UMA pergunta curta, só nesses filmes, diz quem a história diz que o personagem é, com as palavras exatas que provam. O código confere a prova, troca a cabeça da ficha ("a woman in
// her early thirties" → "a teenage girl") e mantém o resto que não briga (cabelo, olhos, roupa). A rota troca no elenco e em todos os planos, antes da folha do rosto e das imagens: a pessoa é a
// mesma do começo ao fim. O juiz lê de novo, uma vez; sem melhora ou sem resposta = volta o que era. Prazo, erro ou dúvida = o filme de hoje, byte a byte. Nunca trava, nunca grava duas vezes, não muda preço.
import { citacaoNoTexto, type JuizPlanoVeredito } from '@/lib/juizDoPlano'
import { planosComFichaVerificada } from '@/lib/cinematic/fichaAntesDoRender1311'
import { perguntaSemantica, type OpcoesSemanticas } from '@/lib/cinematic/sujeitoObrigatorio'
import { opcoesDoModelo2512 } from '@/lib/cinematic/leitorDoElenco2512'
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'

export type ModoFichaCerta2612 = 'off' | 'public'
/** 'off' = o filme de antes, byte a byte. */
export const FICHA_CERTA_2612: ModoFichaCerta2612 = 'public'
/** O filme em blocos (assinante, 16 a 60 s): 'off' = ninguém lê o plano dele, como antes. */
export const FICHA_CERTA_NOS_BLOCOS_2612: ModoFichaCerta2612 = 'public'
export const FICHA_CERTA_2612_VERSAO = 'ficha_certa_2612_v1'
export const FICHA_CERTA_EVENTO_2612 = 'ficha_certa_2612'
/** A pergunta (5 s) mais a releitura do juiz (12 s, o mesmo teto da revisão de 19/11). Só corre em filme com a ficha reprovada: cerca de 1 em 10. */
export const FICHA_CERTA_PERGUNTA_MS = 5_000, FICHA_CERTA_RELEITURA_MS = 12_000

const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()
const norm = (s: string) => limpa(s).toLowerCase()
/** O que a pessoa escreveu sobre o personagem é dela: nunca se troca. */
const escritaPelaPessoa = (f: Pick<FichaDePersonagem, 'canonica' | 'origem'>): boolean => f.origem === 'autor' || /exactly as the author wrote|as the request describes:/i.test(f.canonica)
/** Dois personagens com o mesmo nome (o Alex jovem e o velho): não dá para saber de qual é a prova, e nenhum dos dois é tocado. */
const unico = (lista: ReadonlyArray<Pick<FichaDePersonagem, 'nome'>>, nome: string): boolean => lista.filter((x) => norm(x.nome) === norm(nome)).length === 1

/** De quem é a ficha que o juiz provou errada: o personagem do elenco que está no plano apontado e que a citação do juiz mostra. */
export function fichasReprovadas2612<T extends Pick<FichaDePersonagem, 'nome' | 'canonica' | 'origem'>>(v: JuizPlanoVeredito | null, prompts: readonly string[], elenco: readonly T[]): T[] {
  if (!v || v.status !== 'JUDGED' || !v.falhas.includes('a_ficha') || v.cenas !== prompts.length) return []
  const planos = planosComFichaVerificada(v)
  return elenco.filter((f) => {
    const nome = norm(f.nome), corpo = norm(f.canonica)
    if (!nome || corpo.length < 8 || escritaPelaPessoa(f) || !unico(elenco, f.nome)) return false
    return planos.some((n) => {
      const p = norm(prompts[n - 1] ?? '')
      if (!p.includes(corpo)) return false
      // a citação ("plano 2 · ficha contradiz "…": "Identity: Nyla, a woman…"") mostra a ficha dele; a de outro personagem do mesmo plano não conta
      const citada = v.defeitos.filter((d) => d.startsWith(`plano ${n} · ficha contradiz`)).map((d) => norm(d.slice(d.indexOf('": "') + 4)))
      return citada.some((c) => c.includes(cabecaDaFicha2612(f.canonica, f.nome).cabeca.toLowerCase()) || new RegExp(`(?:^|[:;(]\\s*)(?:the\\s+)?${nome.replace(/^the\s+/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u').test(c))
    })
  })
}

/** "Nyla, a woman in her early thirties with messy brown hair, wearing…; origin: …" → o nome, a cabeça (quem é) e o resto (como é). */
export function cabecaDaFicha2612(canonica: string, nome: string): { antes: string; cabeca: string; resto: string } {
  const c = limpa(canonica), n = limpa(nome)
  const antes = n && c.toLowerCase().startsWith(`${n.toLowerCase()}, `) ? c.slice(0, n.length + 2) : ''
  const corpo = c.slice(antes.length), corte = corpo.search(/(?:,?\s+(?:with|wearing|dressed|in a|in an)\s)|[;:,]/i)
  return { antes, cabeca: (corte < 0 ? corpo : corpo.slice(0, corte)).replace(/[.\s]+$/, ''), resto: corte < 0 ? '' : corpo.slice(corte) }
}

export const SISTEMA_FICHA_CERTA_2612 = 'You check the cast of a short film. You receive the customer\'s REQUEST, the NARRATION and some CHARACTERS, each with a description that our own system guessed. A checker says the guess contradicts the story. '
  + 'For each character answer who the STORY says it is: only the kind (human, which animal, which object or toy or game character), the sex when the story gives it, and the age group. '
  + '"who": plain English, 2 to 14 words, starting with "a" or "an": "a teenage girl", "a little girl of about seven", "a middle-aged man", "a man in his late forties", "a small blocky video game character", "a walking strawberry with a face". No name, no hair, no eyes, no skin, no clothes, no mood, no action. '
  + 'Use the age the story states, or the one it clearly implies (a father of a teenager is not in his twenties or early thirties; a schoolchild is a child). When the age is only implied, give the range in words ("a man in his fifties"), never just "an adult man". When the story shows two moments of a life, answer for the moment most shots show. Somebody playing inside a video game is seen on screen as a character of that game. Never make a child or a teenager older than the story says. '
  + '"kind": "human", "animal" or "other" (object, toy, robot, creature, game character). "age": "child", "teen", "adult", "older" or "none" (not a human, or the story does not say). '
  + '"called": the word or words the story itself uses for this character in the sentence of the proof, copied exactly ("Nina", "o pai"). '
  + '"proof": the words of the REQUEST or the NARRATION that show it, copied exactly, in their own language. '
  + 'When the story does not say, or the guess already agrees with it, "who", "called" and "proof" are null.'
export const ESQUEMA_FICHA_CERTA_2612 = { type: 'object', additionalProperties: false, required: ['characters'], properties: { characters: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['number', 'who', 'kind', 'age', 'called', 'proof'], properties: { number: { type: 'integer' }, who: { type: ['string', 'null'] }, kind: { type: 'string', enum: ['human', 'animal', 'other'] }, age: { type: 'string', enum: ['child', 'teen', 'adult', 'older', 'none'] }, called: { type: ['string', 'null'] }, proof: { type: ['string', 'null'] } } } } } } as const

const CRIANCA = /\b(?:baby|toddler|(?:school)?child(?:ren)?|kid|boy|girl|teen(?:ager|age)?|schoolboy|schoolgirl|adolescent|infant|preschooler|pupil|youngster|newborn)s?\b/i
const NUMERO: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 }
const DEZENA: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 }
/** "twenty-five" se lê inteiro: 25, nunca 5. */
const POR_EXTENSO = `(?:${Object.keys(DEZENA).join('|')})(?:[\\s-]+(?:one|two|three|four|five|six|seven|eight|nine))?|${Object.keys(NUMERO).join('|')}`
const numero = (x: string): number => { const [a, b] = x.toLowerCase().split(/[\s-]+/); return DEZENA[a] ? DEZENA[a] + (NUMERO[b] ?? 0) : NUMERO[a] ?? Number(a) }
const IDADE = new RegExp(`(?<![\\p{L}\\d]|(?:${Object.keys(DEZENA).join('|')}|hundred)[\\s-])(\\d{1,3}|${POR_EXTENSO})[\\s-]*(?:years?[\\s-]*old|yrs?(?![\\p{L}])|y/?o(?![\\p{L}])|anos|años|ans(?![\\p{L}])|jahre|anni|лет|год)|(?<![\\p{L}])(?:aged?|is|was|turns|turned)\\s+(?:(?:only|just|now|still|already)\\s+)?(\\d{1,3}|${POR_EXTENSO})(?=\\s*(?:$|[.,;!?)]|(?:and|when|now|years|today)(?![\\p{L}])))`, 'iu')
/** A idade escrita: "a 12-year-old", "twelve years old", "aged 9", "Mia is 42", "tem 12 anos". null = não há número de idade. */
const idadeDita = (t: string): number | null => { const m = IDADE.exec(t); const n = m ? numero(m[1] ?? m[2]) : NaN; return Number.isFinite(n) ? n : null }
/** A idade que a frase dá a ESTA pessoa: "Mia is twelve", "Mia, a 12-year-old", "twelve-year-old Mia". Em "Mia's daughter is 12" a idade é da filha, esteja ela no elenco ou não. */
const LIGA = /^[\s,(]*(?:(?:is|was|turns|turned|only|just|now|still|a|an|tem|tinha|tiene|tenía|a une?|ist|est|ha|è|ha(?:s|d|ve)\s+(?:just|recently|now)|just|recently|acab(?:a|ou) de|acaba de|vai|va a|faz|fez|completa|completou|completar|fazer|cumple|cumplió|cumplir|fête|vient d['’]avoir|wird|wurde|compie|celebrates?|celebrated)\s+){0,4}$/iu
function idadeDe(nome: string, frase: string): number | null {
  if (!nome) return null
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'giu')
  for (const m of frase.matchAll(re)) {
    const antes = frase.slice(0, m.index), depois = frase.slice(m.index + m[0].length), d = IDADE.exec(depois)
    // "o filho de Mia completou 12 anos": quem faz anos é o filho
    if (d && !/(?:^|\s)(?:of|de|do|da|del|di|von)\s+$/iu.test(antes) && LIGA.test(depois.slice(0, d.index))) return idadeDita(d[0])
    const a = IDADE.exec(antes)
    if (a && /^\s*(?:(?:girl|boy|child|kid|student|menina|menino|garota|garoto|niña|niño)\s*)?(?:,?\s*(?:named|called|chamad[ao]|llamad[ao])\s*)?$/iu.test(antes.slice(a.index + a[0].length))) return idadeDita(a[0])
  }
  return null
}
/** Criança pela palavra ou pelo número. */
const eCrianca = (t: string): boolean => { const n = idadeDita(t); return n !== null ? n < 18 : CRIANCA.test(t) }
/** A frase fala de outro momento da vida: "Thirty years later, Mia is 42". Não serve de prova para a ficha do filme inteiro. */
const OUTRA_FASE = /(?<![\p{L}])(?:years?\s+(?:later|ago|earlier|before|from now|pass(?:ed|es)?)|decades?\s+(?:later|ago|earlier)|(?:all\s+)?grown[\s-]up|as an adult|in the future|future self|(?:older|younger)\s+(?:self|version)|when (?:he|she|they) (?:was|were)|used to be|one day (?:he|she) will|anos\s+(?:depois|mais tarde|atrás|antes)|quando era|años\s+(?:después|más tarde|atrás|antes)|cuando era|ans\s+plus\s+tard|quand (?:il|elle) était|jahre\s+(?:später|zuvor)|anni\s+(?:dopo|fa)|лет\s+(?:спустя|назад))(?![\p{L}])/iu
const PROIBIDO = /\b(?:sexy|seductive|naked|nude|lingerie|celebrity|famous|brand|logo|named|called)\b|["“”0-9]{4,}/i
const TIPO: Record<string, FichaDePersonagem['tipo'] | undefined> = { human: 'humano', animal: 'animal', other: 'criatura' }
/** O que só adulto tem não fica na ficha de criança, e o que só gente tem não fica no bicho nem no boneco. */
const SO_DE_ADULTO = /\b(?:beard(?:ed)?|moustache|mustache|stubble|gr[ae]y(?:ing)? hair|white hair|balding|bald|wrinkle[sd]?|clean-shaven)\b/i

export type LidoDaFicha2612 = { who?: unknown; kind?: unknown; age?: unknown; called?: unknown; proof?: unknown }
export type RecusaFichaCerta2612 = 'sem_resposta' | 'formato' | 'sem_prova' | 'de_outro' | 'outra_fase' | 'envelhece' | 'igual'
const frasesDe = (historia: string): string[] => historia.split(/(?<=[.!?;\n])\s+/)
const semArtigo = (x: string): string => x.replace(/^(?:the|an?)\s+/i, '')
const tem = (t: string, x: string): boolean => !!x && new RegExp(`(?<![\\p{L}\\p{N}])${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(t)
/** A prova fala DESTE personagem? A frase dela tem o nome dele, ou a palavra que a história usa para ele; "a teenage girl" dita da irmã não serve. Personagem único no elenco: basta a prova. */
function provaDele(nome: string, chamado: string, prova: string, historia: string, outros: readonly string[]): boolean {
  if (!outros.length) return true
  const frases = frasesDe(historia).filter((f) => citacaoNoTexto(prova, f)), onde = frases.length ? frases : [prova]
  const dele = [semArtigo(nome), ...(/^[\p{L}][\p{L}' -]{1,39}$/u.test(chamado) ? [chamado] : [])]
  // a frase que cita ele e também outro do elenco não prova de quem é
  return onde.some((f) => dele.some((x) => tem(f, x)) && !outros.some((o) => tem(f, semArtigo(o))))
}
/** A ficha nova, ou por que não. A prova tem de estar no pedido ou na fala; criança nunca vira adulto. */
export function fichaCorrigida2612(f: Pick<FichaDePersonagem, 'nome' | 'canonica' | 'tipo'>, lido: LidoDaFicha2612 | null | undefined, historia: string, outros: readonly string[] = []): { canonica: string | null; tipo?: FichaDePersonagem['tipo']; recusa: RecusaFichaCerta2612 | null } {
  const quem = limpa(lido?.who).replace(/[.\s]+$/, ''), prova = limpa(lido?.proof), nao = (recusa: RecusaFichaCerta2612) => ({ canonica: null, recusa })
  if (!quem || !prova) return nao('sem_resposta')
  if (!/^an? [a-z0-9][a-z0-9' -]*(?:, [a-z0-9' -]+)?$/.test(quem) || quem.split(' ').length > 16 || PROIBIDO.test(quem) || !TIPO[String(lido?.kind)]) return nao('formato')
  if (!citacaoNoTexto(prova, historia)) return nao('sem_prova')
  if (!provaDele(limpa(f.nome), limpa(lido?.called), prova, historia, outros)) return nao('de_outro')
  const { antes, cabeca, resto } = cabecaDaFicha2612(f.canonica, f.nome)
  if (norm(cabeca) === norm(quem)) return nao('igual')
  if ([prova, ...frasesDe(historia).filter((x) => citacaoNoTexto(prova, x))].some((x) => OUTRA_FASE.test(x))) return nao('outra_fase')
  // "an adult man" (ou "an adult person") no lugar de "a man in his early thirties" não diz nada novo e perde a idade que havia
  const sexo = sexoDe(quem)
  if (f.tipo === 'humano' && !eCrianca(cabeca) && /^an? (?:adult |grown )?(?:man|woman|person|human|adult|male|female)$/.test(quem) && (!sexo || sexo === sexoDe(cabeca))) return nao('igual')
  const tipo = TIPO[String(lido?.kind)], menor = tipo === 'humano' && (lido?.age === 'child' || lido?.age === 'teen' || eCrianca(quem)) && !((idadeDita(quem) ?? 0) >= 18)
  // criança na ficha, ou criança pelo número que a história dá a ela em outra frase: nunca vira adulta
  const criancaNaHistoria = frasesDe(historia).some((x) => [semArtigo(limpa(f.nome)), limpa(lido?.called)].some((n) => (idadeDe(n, x) ?? 99) < 18))
  if ((eCrianca(cabeca) || criancaNaHistoria) && tipo === 'humano' && !menor) return nao('envelhece')
  // as âncoras ("appearance anchors: 25-30, …") foram lidas de uma imagem da pessoa errada: saem; a origem e a roupa ficam
  const semAncora = resto.replace(/;\s*appearance anchors:[^;]*/gi, '')
  const gente = tipo === 'humano', mesmaEspecie = f.tipo === 'humano' && gente // o tipo é o que a leitura disse, nunca uma lista de palavras: "a schoolchild" é gente
  const fica = !mesmaEspecie ? (/;\s*origin:/i.test(semAncora) && gente ? semAncora.slice(semAncora.search(/;\s*origin:/i)) : '') : menor && SO_DE_ADULTO.test(semAncora) ? semAncora.replace(/^[^;]*/, '') : semAncora
  return { canonica: `${antes}${quem}${fica}`.trim(), tipo, recusa: null }
}

export type CorrecaoDaFicha2612 = { nome: string; de: string; para: string; tipo: FichaDePersonagem['tipo'] }

const DELA = /\b(?:(?:police|business|noble|chair|sales|horse|crafts)?wom[ae]n|(?:school)?girls?|lad(?:y|ies)|(?:grand|step|god)?mother|(?:grand)?m(?:o|u)ms?|(?:grand)?m(?:o|u)mm(?:y|ies)|grandma|granny|nana|mama|ma'am|(?:step)?sister|stepdaughter|girlfriend|heroine|actress|waitress|(?:grand)?daughter|sister|aunt|niece|wife|widow|bride|queen|princess|nun|female|she|her)\b/i
const DELE = /\b(?:(?:police|fisher|business|crafts|work|noble|chair|sales|fire|post|watch|gentle|horse|clergy|states|woods|sea|handy)?m[ae]n|(?:school|cow)?boys?|(?:grand|step|god)?father|(?:grand)?dads?|(?:grand)?dadd(?:y|ies)|grandpa|granddad|papa|stepson|stepbrother|boyfriend|hero|actor|waiter|guy|lad|(?:grand)?son|brother|uncle|nephew|husband|widower|groom|king|prince|monk|male|he|his)\b/i
/** 'woman' | 'man' | null quando a frase não diz, ou diz os dois. */
const sexoDe = (t: string): 'woman' | 'man' | null => (DELA.test(t) === DELE.test(t) ? null : DELA.test(t) ? 'woman' : 'man')
/** O sexo guardado ao lado da ficha: a folha do rosto diz "this male character" e o pronome da cena é lido por ele. A ficha nova diz = vale o dela; não diz ("a schoolchild") = o de antes; bicho e boneco = nenhum. */
const generoNovo = (quem: string, tipo: FichaDePersonagem['tipo'], antes: FichaDePersonagem['genero']): FichaDePersonagem['genero'] => tipo !== 'humano' ? null : sexoDe(quem) ?? antes
/** Quem é, o tipo e o sexo mudam juntos. */
const comCorrecao = <T extends FichaDePersonagem>(f: T, c: CorrecaoDaFicha2612): T => ({ ...f, canonica: c.para, tipo: c.tipo, genero: generoNovo(cabecaDaFicha2612(c.para, c.nome).cabeca, c.tipo, f.genero) })

/** Pergunta uma vez quem são os reprovados. Nunca lança; prazo, erro, formato torto ou sem prova = nenhuma correção. */
export async function lerFichasCertas2612(a: { fichas: ReadonlyArray<Pick<FichaDePersonagem, 'nome' | 'canonica' | 'tipo'>>; pedido: string; falas: readonly string[]; elenco?: readonly string[] }, opts: OpcoesSemanticas = {}): Promise<{ correcoes: CorrecaoDaFicha2612[]; recusas: RecusaFichaCerta2612[]; /** o que a leitura respondeu e a conferência recusou: só a sonda da casa mostra, o evento não leva */ recusados: string[]; ms: number; erro: string | null }> {
  const fichas = a.fichas.slice(0, 4), pedido = limpa(a.pedido).slice(0, 3000), fala = limpa(a.falas.join(' ')).slice(0, 3000), historia = `${pedido} ${fala}`
  if (!fichas.length || historia.trim().length < 3) return { correcoes: [], recusas: [], recusados: [], ms: 0, erro: 'vazio' }
  const r = await perguntaSemantica({ system: SISTEMA_FICHA_CERTA_2612, user: `REQUEST:\n${pedido}\n\nNARRATION:\n${fala}\n\nCHARACTERS:\n${fichas.map((f, i) => `${i + 1}. ${limpa(f.nome)}: our guess: ${cabecaDaFicha2612(f.canonica, f.nome).cabeca}`).join('\n')}`,
    nome: 'ficha_certa', schema: ESQUEMA_FICHA_CERTA_2612 as unknown as Record<string, unknown>, maxTokens: 300,
    ler: (o) => { const l = (o as { characters?: unknown } | null)?.characters; return Array.isArray(l) ? { l: l as Array<LidoDaFicha2612 & { number?: unknown }> } : null } },
    { ...opcoesDoModelo2512('substituto'), timeoutMs: FICHA_CERTA_PERGUNTA_MS, prazoTotalMs: FICHA_CERTA_PERGUNTA_MS, tentativasExtras: 0, ...opts })
  if (!r.ok) return { correcoes: [], recusas: [], recusados: [], ms: r.ms, erro: r.erro }
  const correcoes: CorrecaoDaFicha2612[] = [], recusas: RecusaFichaCerta2612[] = [], recusados: string[] = []
  fichas.forEach((f, i) => {
    const lido = r.valor.l.find((x) => x?.number === i + 1), c = fichaCorrigida2612(f, lido, historia, (a.elenco ?? fichas.map((x) => x.nome)).filter((n) => n !== f.nome))
    if (c.canonica && c.tipo) correcoes.push({ nome: f.nome, de: f.canonica, para: c.canonica, tipo: c.tipo }); else if (c.recusa) { recusas.push(c.recusa); recusados.push(`${c.recusa}: ${limpa(lido?.who).slice(0, 120)} | ${limpa(lido?.kind)} | ${limpa(lido?.proof).slice(0, 120)}`) }
  })
  return { correcoes, recusas, recusados, ms: r.ms, erro: null }
}

const contradizem = (v: JuizPlanoVeredito | null): number => (v?.status === 'JUDGED' && v.falhas.includes('a_ficha') ? Math.max(1, planosComFichaVerificada(v).length) : 0)
/** Depois da releitura: a correção só fica quando o juiz leu e a ficha contradiz MENOS planos. Sem resposta, ou igual = volta o que era. */
export const ficaACorrecao2612 = (antes: JuizPlanoVeredito | null, depois: JuizPlanoVeredito | null): boolean => depois?.status === 'JUDGED' && contradizem(depois) < contradizem(antes)

export type RelatoFichaCerta2612 = { versao: string; acao: 'corrigiu' | 'desfez' | 'nada'; planos_antes: number; planos_depois: number | null; personagens: number; corrigidas: number; recusas: string[]; erro: string | null; ms_pergunta: number; ms_juiz: number; ficha_depois: boolean | null }
/** O passo inteiro. `trocar` põe as fichas novas nos planos; `julgar` lê de novo. O evento leva só contagens, nunca texto. */
export async function agirNaFicha2612<T extends FichaDePersonagem>(a: {
  veredito: JuizPlanoVeredito | null; prompts: readonly string[]; elenco: readonly T[]; pedido: string; falas: readonly string[]
  trocar: (prompt: string, trocas: ReadonlyArray<[string, string]>) => string; julgar: (prompts: string[]) => Promise<JuizPlanoVeredito | null>; opts?: OpcoesSemanticas; modo?: ModoFichaCerta2612
}): Promise<{ prompts: string[]; elenco: T[]; trocas: CorrecaoDaFicha2612[]; veredito: JuizPlanoVeredito | null; relato: RelatoFichaCerta2612 } | null> {
  if ((a.modo ?? FICHA_CERTA_2612) !== 'public') return null
  const fichas = fichasReprovadas2612(a.veredito, a.prompts, a.elenco)
  if (!fichas.length) return null
  const lido = await lerFichasCertas2612({ fichas, pedido: a.pedido, falas: a.falas, elenco: a.elenco.map((f) => f.nome) }, a.opts)
  const relato: RelatoFichaCerta2612 = { versao: FICHA_CERTA_2612_VERSAO, acao: 'nada', planos_antes: contradizem(a.veredito), planos_depois: null, personagens: fichas.length, corrigidas: lido.correcoes.length, recusas: lido.recusas, erro: lido.erro, ms_pergunta: lido.ms, ms_juiz: 0, ficha_depois: null }
  const igual = { prompts: [...a.prompts], elenco: [...a.elenco], trocas: [], veredito: a.veredito, relato }
  const trocas = lido.correcoes.map((c): [string, string] => [c.de, c.para]), prompts = a.prompts.map((p) => a.trocar(p, trocas))
  if (prompts.every((p, i) => p === a.prompts[i])) return igual
  const inicio = Date.now()
  let depois: JuizPlanoVeredito | null = null
  try { depois = await a.julgar(prompts) } catch { depois = null }
  relato.ms_juiz = Date.now() - inicio
  relato.planos_depois = depois?.status === 'JUDGED' ? contradizem(depois) : null
  relato.ficha_depois = depois?.status === 'JUDGED' ? depois.falhas.includes('a_ficha') : null
  if (!ficaACorrecao2612(a.veredito, depois)) return { ...igual, relato: { ...relato, acao: 'desfez' } }
  const elenco = a.elenco.map((f) => { const c = lido.correcoes.find((x) => x.de === f.canonica); return c ? comCorrecao(f, c) : f })
  return { prompts, elenco, trocas: lido.correcoes, veredito: depois, relato: { ...relato, acao: 'corrigiu' } }
}
/** A mesma correção em outra lista do mesmo filme. O de 15 s trabalha com uma CÓPIA do elenco, e quem confere a foto, quem reescreve a cena e a série leem a lista original: julgariam a foto certa pela ficha velha. */
export function comAsTrocas2612<T extends FichaDePersonagem>(lista: readonly T[], trocas: readonly CorrecaoDaFicha2612[]): T[] {
  return lista.map((f) => { const t = escritaPelaPessoa(f) || !unico(lista, f.nome) ? undefined : trocas.find((x) => norm(x.nome) === norm(f.nome)); return t ? comCorrecao(f, t) : f })
}

/** O pedido da sonda da casa: { tipo: 'ficha', pedido, falas, fichas: [{ nome, canonica }] }. Mede a pergunta com histórias nossas, sem filme e sem fal. */
export function lerPedidoDaFicha2612(b: unknown): { pedido: string; falas: string[]; fichas: Array<{ nome: string; canonica: string; tipo: 'humano' }> } | null {
  const o = b && typeof b === 'object' ? (b as Record<string, unknown>) : null, texto = (x: unknown, max: number): x is string => typeof x === 'string' && !!x.trim() && x.length <= max
  if (!o || o.tipo !== 'ficha' || !texto(o.pedido, 3000) || !Array.isArray(o.falas) || o.falas.length > 24 || !o.falas.every((x) => typeof x === 'string' && x.length <= 600) || !Array.isArray(o.fichas) || !o.fichas.length || o.fichas.length > 4) return null
  const fichas = o.fichas as Array<Record<string, unknown>>
  return fichas.every((f) => texto(f?.nome, 80) && texto(f?.canonica, 600)) ? { pedido: o.pedido, falas: o.falas as string[], fichas: fichas.map((f) => ({ nome: String(f.nome), canonica: String(f.canonica), tipo: 'humano' as const })) } : null
}
