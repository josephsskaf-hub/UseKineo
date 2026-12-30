// KINEO-FICHA-FIEL-2612, parte 2 — a última conferência do texto pronto, plano por plano, antes do motor e antes de cada foto. Muitas camadas escrevem a pessoa no plano (o elenco, a ideia, a
// época, a trava) e o resultado se contradizia: duas fichas da mesma mulher, "No people" junto de quem age, a ficha dela num plano que só tem uma porta. Aqui o plano é lido pelo que ele MOSTRA:
//   quem está nele leva UMA ficha, a mesma em todo o filme; quem não está não leva; "No people" e "Mouth closed" só onde são verdade.
// Só mexe nas cláusulas da casa. A ação, a câmera e o lugar passam letra por letra. Módulo puro.
import { CLAUSULA_SEM_GENTE, cenasDoElenco, visualMostraAlguem, visualTemGenteDePapel } from '@/lib/cinematic/personagemAjuste'
import { semGenteNegada, type FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { DO_PEDIDO_2612, FICHA_FIEL_2612 } from '@/lib/cinematic/fichaFielChave2612'
import { fimDaFicha2912 } from '@/lib/cinematic/fichaInteira2912' // KINEO-FICHA-INTEIRA-2912
import { semContradicao2912 } from './presencaHumana2912'
import type { ForaDoPlano2912 } from '@/lib/cinematic/quemNoPlanoCurto2912'

const limpa = (s: string) => s.replace(/[^\S\n]+/g, ' ').trim()
const SEM_GENTE = /\s*No people, no human figures and no faces anywhere in this shot\./gu, BOCA = /\s*Mouth closed, no speaking\./gu
const ATUAM = /,?\s*characters act naturally within the scene without addressing the viewer/giu
const VESTEM = /\s*(?:People in the shot wear|Any person (?:the shot describes|who appears) wears?) [^.\n]*\./gu
/** Onde a ficha acaba: no primeiro ponto que fecha frase (o de "St. Mary" e o de uma inicial não fecham), ou no fim do texto. A ação pode vir logo depois dela. */
const FIM = '(?:(?<!(?<![\\p{L}])(?:St|Mr|Mrs|Ms|Dr|Jr|Sr|\\p{Lu}))\\.+(?=\\s|$)|$)'
const IDENTIDADES = [new RegExp('\\s*(?:Identity|Visible(?:, seen from behind)?):\\s[^\\n]*?' + FIM, 'gu'), new RegExp('\\s*The same main character appears in this scene, consistent design:\\s[^\\n]*?' + FIM, 'gu'), new RegExp('\\s*The only person in this shot is the same main character \\([^\\n]*?\\)' + FIM, 'gu')]
/** KINEO-FICHA-INTEIRA-2912 — cada cláusula de pessoa do plano, do rótulo ao fim da ficha dela. As expressões acima param no primeiro ponto: a segunda frase da ficha ficava para trás, colada na de outra pessoa. */
const trocarPessoas = (texto: string, fichas: readonly string[], por: (clausula: string) => string): string => IDENTIDADES.reduce((t, re, k) => {
  let saida = '', pos = 0
  for (const m of t.matchAll(re)) {
    const de = m.index ?? 0, ate = k < 2 ? fimDaFicha2912(t, de, de + m[0].length, { fichas }) : de + m[0].length // a ordem fecha no parêntese
    if (de < pos) continue
    saida += t.slice(pos, de) + por(t.slice(de, ate)); pos = ate
  }
  return saida + t.slice(pos)
}, texto)
/** "Keep the face and outfit of the person in the first reference image.": num plano sem ninguém, pede uma pessoa. */
const COM_A_FOTO = /\s*Keep the face and outfit of [^.\n]*\./gu
/** Parte do corpo é gente em cena; sombra, retrato de outro e coisa dela não são. */
const PARTE_DO_CORPO = /(?<![\p{L}])(?:hands?|fingers?|fingertips?|fingertip|eyes|lips|face|palms?|fists?|arms?|shoulders?|bare feet)(?![\p{L}])/iu
const NAO_E_GENTE = /(?<![\p{L}])(?:the\s+)?(?:shadows?|outlines?|footprints?|footsteps?|portraits?|statues?|voices?|names?|photos?\s+of\s+(?:an?|two|some)|(?:clock|watch)(?:es)?\s+(?:faces?|(?:with(?:out|\s+no)?\s+)?(?:\p{L}+\s+)?hands?)|hands?\s+of\s+(?:a|the)\s+(?:clock|watch))(?![\p{L}])(?:\s+of\s+[^,.;]+)?/giu // palavra inteira: "named Ali" não é "name"
const NINGUEM_ALI = /,?\s*(?:with\s+)?(?:nobody|no\s*-?one|no\s+people|no\s+person)(?:\s+(?:is\s+)?(?:there|around|inside|in\s+sight|in\s+(?:the\s+)?(?:room|scene|frame|shot)))?(?=\s*(?:[,.;]|$))/giu

// KINEO-FOTO-COM-FICHA-2612 — com a folha no pedido, o montador dos blocos amarra a ela todo plano que traz o nome da pessoa ("Ruth (the person in the first reference image) clearly visible in the foreground."), e o nome estava
// na ficha que nós pusemos. Num plano que só tem uma porta, a frase punha a Ruth na frente dela. Ela é cláusula da casa como as outras: não prova que alguém está no plano, e só fica onde a pessoa está.
const DA_FOLHA = '\\s\\((?:<IMAGE_REF_\\d>|(?:the (?:person|animal|character|creature) in the )?(?:first|second) reference image)\\)'
function vinculoDe(elenco: readonly FichaDoPlano2612[]): RegExp {
  const nomes = '(?:' + elenco.map((f) => f.nome.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&')).join('|') + ')'
  return new RegExp('\\s*(?:Both\\s+)?' + nomes + DA_FOLHA + '(?:\\s+and\\s+' + nomes + DA_FOLHA + ')?\\s+clearly visible (?:together )?in the foreground(?: performing the action)?\\.', 'gu')
}

/** O nome inteiro, nunca um pedaço: "Ana" não está em "Diana" nem em "bandana". */
const temNome = (texto: string, nome: string): boolean => new RegExp('(?<![\\p{L}\\p{N}])' + nome.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&') + '(?![\\p{L}\\p{N}])', 'iu').test(texto)
/** A frase da narração que o pedido de 15 s leva junto do plano: diz o que a voz conta, não o que a imagem mostra. */
const NARRACAO_NO_PLANO = /\s*Story beat \([^)]*\):\s*"[^"\n]*"/gu
export type FichaDoPlano2612 = Pick<FichaDePersonagem, 'nome' | 'nucleo' | 'tipo' | 'canonica' | 'genero' | 'protagonista' | 'origem'>
/** A fala dentro do plano ("Depict this exact action…: … Surroundings: …"): "it is his own birthday" fala dele e não o mostra. O possessivo só, na fala, não põe ninguém. */
const FALA_NO_PLANO = /(Depict this exact action and setting:\s)([\s\S]*?)(?=\s*Surroundings:|$)/u, POSSESSIVO = /(?<![\p{L}])(?:his|her|their)\s+(?:own\s+)?(?=\p{L})/giu
/** O que o plano mostra, sem as nossas cláusulas. */
function acaoDe(texto: string, fichas: readonly string[]): string {
  let t = trocarPessoas(texto, fichas, () => ' ')
  for (const re of [SEM_GENTE, BOCA, ATUAM, VESTEM, COM_A_FOTO, /\s*Any person or hand shown is this same person:[^\n]*?\.+(?=\s|$)/gu, /\s*Same characters where present\. Respect entrances and exits\./gu]) t = t.replace(re, ' ')
  return limpa(t.replace(/\b(?:no readable text|any writing on it|9:16 vertical framing|16:9 [a-z]+ framing)[\s\S]*$/iu, ' ').replace(/(?:Period setting|Lighting|Place|Product):[^.]*\./gu, ' ').replace(/^Film visual medium:[^.]*\./u, ' ').replace(/Every person, statue and figure shown is fully clothed\./gu, ' ').replace(/^Any person who appears is clothed[^.]*\./u, ' '))
}
/** "carrying Clara's red coat" traz o casaco, não a Clara; "close-up of Clara's hands" mostra a Clara. */
function semCoisaDela(acao: string, elenco: readonly FichaDoPlano2612[]): string {
  return elenco.reduce((t, f) => t.replace(new RegExp('(?<![\\p{L}])' + f.nome.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&') + "['’]s?((?:\\s+[\\p{L}-]+){1,4})", 'gu'), (m, coisa: string) => { const dela = coisa.split(/\s+(?:and|or|on|in|at|to|with|as|while|is|are|over|under|against|into|onto|from|of|near|behind|for|by|around|across|through|before|after|toward|towards|beside|up|down|off|out)(?=\s|$)/iu)[0]; return PARTE_DO_CORPO.test(dela) || /(?<![\p{L}])(?:hair|back|silhouette|profile|reflection|smile|head|body|feet|neck)(?![\p{L}])/iu.test(dela) ? m : ' the' + coisa }), acao)
}
/** Quem está no plano, e se há alguém nele. */
export function quemEstaNoPlano2612(acao: string, elenco: readonly FichaDoPlano2612[], antes: readonly string[]): { nomes: string[]; alguem: boolean } {
  const lista = elenco as readonly FichaDePersonagem[], v = semGenteNegada(semCoisaDela(acao, elenco).replace(FALA_NO_PLANO, (_m, _ini: string, fala: string) => fala.replace(POSSESSIVO, 'the ')).replace(NAO_E_GENTE, (m) => (elenco.some((f) => temNome(m, f.nome)) && /photo|portrait/iu.test(m) ? m : ' ')))
  const nomes = cenasDoElenco([v], [''], lista)[0]?.nomes ?? []
  const alguem = nomes.length > 0 || visualMostraAlguem(v) || visualTemGenteDePapel(v) || PARTE_DO_CORPO.test(v)
  if (nomes.length || !alguem) return { nomes, alguem }
  // o plano mostra alguém sem dizer o nome ("her hands", "a woman"): vale quem a casa já tinha posto ali
  return { nomes: antes.length === 1 ? [...antes] : [], alguem }
}

/** Um plano (ou o texto de uma foto) com cada cláusula no lugar certo. */
export function planoFiel2612(texto: string, elenco: readonly FichaDoPlano2612[], a: { foto: boolean; /** quem a foto de abertura já mostra: a ficha que nós inventamos não o descreve de novo */ naAbertura?: readonly string[]; /** KINEO-FOTO-COM-FICHA-2612 — a frase que amarra a folha segue a pessoa; só com a chave 'texto' */ amarra?: boolean; /** QUEM-NO-PLANO-CURTO-2912 — quem a leitura do filme provou que não está aqui, e se há gente: a ficha dele não volta pela frase da narração nem no lugar da de outra pessoa */ leitura?: ForaDoPlano2912 | null }): string {
  const conhecidos = elenco.filter((f) => f.canonica.trim()), doElenco = conhecidos.map((f) => f.canonica), vinculo = a.amarra && conhecidos.length ? vinculoDe(conhecidos) : null, acao = acaoDe(vinculo ? texto.replace(vinculo, ' ') : texto, doElenco)
  const fichas: string[] = []
  trocarPessoas(texto, doElenco, (m) => { fichas.push(m); return m })
  const daFicha = (f: FichaDoPlano2612) => fichas.some((x) => temNome(x, f.nome) || x.includes(f.canonica))
  const antes = conhecidos.filter(daFicha).map((f) => f.nome), semNome = fichas.length > 0 && antes.length === 0 && conhecidos.length === 1 ? [conhecidos[0].nome] : antes
  const amarrados = vinculo ? conhecidos.filter((f) => (texto.match(vinculo) ?? []).some((m) => temNome(m, f.nome))).map((f) => f.nome) : [] // "Hands open a drawer.": alguém está ali sem nome, e a frase da folha diz quem
  // A lista decide quem do ELENCO aparece, mesmo vazia. Figurante não entra na lista: se há mais alguém, responde a leitura ou, sem ela, o texto lido sem o elenco.
  const leitura = a.leitura?.presentes === undefined || Array.isArray(a.leitura.presentes) ? a.leitura : null
  const lista = leitura?.presentes
  const fora = lista ? conhecidos.filter(f => !lista.includes(f.nome)).map(f => f.nome)
    : leitura?.fora?.length ? conhecidos.map(f => f.nome).filter(n => leitura.fora.includes(n) && !quemEstaNoPlano2612(acao.replace(NARRACAO_NO_PLANO, ' '), conhecidos, []).nomes.includes(n)) : []
  const daqui = (nomes: readonly string[]) => (fora.length ? nomes.filter((n) => !fora.includes(n)) : [...nomes])
  const nomes = lista && daqui(conhecidos.map(f => f.nome))
  const maisGente = () => leitura?.humano ?? (leitura?.gente || quemEstaNoPlano2612(acao, [], []).alguem)
  const lido = nomes ? { nomes, alguem: nomes.length > 0 || maisGente() } : quemEstaNoPlano2612(acao, conhecidos, daqui(semNome.length ? semNome : amarrados))
  const quem = !lista && fora.length ? { nomes: daqui(lido.nomes), alguem: lido.alguem || a.leitura!.gente } : lido
  let t = texto
  // a ficha de quem não está no elenco (figura famosa trocada pelo papel, elenco vazio) não é nossa para mexer
  const minhas = (x: string) => conhecidos.some((f) => temNome(x, f.nome) || x.includes(f.canonica)) || (conhecidos.length > fora.length /* ninguém do elenco está aqui: "Visible: the postman, …" é a ficha do carteiro, e fica */ && !/\b\p{Lu}\p{Ll}+,/u.test(x.replace(/^\s*(?:Identity|Visible[^:]*|[^:]*consistent design):\s*/u, '')))
  t = trocarPessoas(t, doElenco, (m) => (minhas(m) ? ' \u0001' : quem.alguem ? m : ''))
  // o plano que já traz a pessoa em "Characters in this shot: …" não ganha uma segunda ficha dela
  const noElenco = /Characters? in this shot:\s([^\n]*?)\s—/u.exec(t)?.[1] ?? '', presentes = quem.nomes.filter((n) => !temNome(noElenco, n)).map((n) => conhecidos.find((f) => f.nome === n)).filter((f): f is FichaDoPlano2612 => !!f).slice(0, lista ? undefined : 2)
  const frase = presentes.map((f) => (a.foto ? ' The same main character appears in this scene, consistent design: ' : ' Identity: ') + (a.naAbertura?.includes(f.nome) && !f.canonica.includes(DO_PEDIDO_2612) ? f.nome + ', exactly the same ' + (f.tipo === 'humano' ? 'person' : 'character') + ' as in the opening image' : f.canonica.replace(/[\s.]+$/u, '')) + '.').join('')
  if (t.includes('\u0001')) t = t.replace(' \u0001', () => frase).split(' \u0001').join('')
  else if (frase && !presentes.every((f) => t.includes(f.canonica))) t = a.foto ? t.replace(/(?=\s+(?:9:16|16:9) )|$/u, () => frase) : t.replace(/(?=\s+(?:no readable text|any writing on it|Mouth closed))|$/u, () => frase)
  if (vinculo) t = t.replace(vinculo, (m) => { // KINEO-FOTO-COM-FICHA-2612
    const citados = conhecidos.filter((f) => temNome(m, f.nome)), ficam = citados.filter((f) => quem.nomes.includes(f.nome))
    if (!ficam.length) return quem.alguem && !quem.nomes.length ? m : '' // alguém está ali e o plano não diz quem: a frase da casa fica
    if (ficam.length === citados.length) return m
    return ' ' + (new RegExp(ficam[0].nome.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&') + DA_FOLHA, 'u').exec(m)?.[0] ?? ficam[0].nome) + ' clearly visible in the foreground.'
  })
  if (lista ? quem.alguem : leitura?.humano ?? quem.alguem) t = t.replace(SEM_GENTE, '')
  else if (lista && !t.includes(CLAUSULA_SEM_GENTE.trim())) t += CLAUSULA_SEM_GENTE
  if (quem.alguem) { if (a.foto) t = t.replace(NINGUEM_ALI, '') } else t = t.replace(COM_A_FOTO, '').replace(BOCA, '').replace(ATUAM, '').replace(VESTEM, '')
  return t === texto ? texto : t.replace(/([.!?])(?:\s*[,.;])+(?=\s|$)/gu, '$1').replace(/[^\S\n]{2,}/gu, ' ').replace(/[^\S\n]+(?=[.,;])/gu, '')
}

const LINHA = /^(\d+(?:\.\d+)?-\d+(?:\.\d+)?\s+s\s+\(shot\s+\d+,\s+hard\s+cut\):\s)(.*)$/u
/** O pedido inteiro de um bloco: cada linha de plano por si; o cabeçalho não muda. Sem linhas de plano, o pedido é de um plano só. */
export function blocoFiel2612(prompt: string, elenco: readonly FichaDoPlano2612[], modo: 'off' | 'public' = FICHA_FIEL_2612, /** o filme nasce de UMA foto, o primeiro quadro do plano 1 */ comAbertura = false, amarra = false, /** QUEM-NO-PLANO-CURTO-2912 — um por linha de plano */ leituras?: readonly (ForaDoPlano2912 | null | undefined)[]): string {
  if (modo !== 'public' || typeof prompt !== 'string' || (!elenco.length && !leituras?.some(l => l?.humano || Array.isArray(l?.presentes)))) return prompt
  const linhas = prompt.split('\n'), planos = linhas.map((l) => LINHA.exec(l)), primeiro = planos.find(Boolean)
  if (!primeiro) return prompt
  // KINEO-ELENCO-DA-IDEIA-2612 (D9) — a foto manda: 40% dos filmes em que a ficha inventada só aparecia da cena 2 em diante trocaram de pessoa; sem ela, 8%
  const naAbertura = comAbertura ? quemEstaNoPlano2612(acaoDe(primeiro[2], elenco.map((f) => f.canonica)), elenco, []).nomes : []
  const valem = leituras?.length === planos.filter(Boolean).length ? leituras : null // outro número de linhas: não se sabe de quem é cada leitura
  let k = -1
  return linhas.map((l, i) => {
    const m = planos[i]
    if (!m) return l
    const leitura = valem?.[++k]
    const plano = elenco.length || Array.isArray(leitura?.presentes) ? planoFiel2612(m[2], elenco, { foto: false, naAbertura, amarra, leitura }) : semContradicao2912(m[2], leitura?.humano)
    return m[1] + plano
  }).join('\n')
}
/** O texto de uma foto de cena. A folha do personagem (a foto dele sozinho) não passa por aqui. */
export function fotoFiel2612(prompt: string, elenco: readonly FichaDoPlano2612[], modo: 'off' | 'public' = FICHA_FIEL_2612, amarra = false): string {
  if (modo !== 'public' || !elenco.length || typeof prompt !== 'string' || /character reference sheet/iu.test(prompt)) return prompt
  const [cena, ...resto] = prompt.split('\n')
  return [planoFiel2612(cena, elenco, { foto: true, amarra }), ...resto].join('\n')
}

export const FICHA_CURTA_MAX_2612 = 120
/** A ficha em poucas peças inteiras: nome, quem é, e a primeira roupa. Nunca corta no meio de uma peça. */
export function fichaCurta2612(canonica: string): string {
  const [frase] = canonica.split('; '), m = /^(.+?), as the request describes: (.+)$/u.exec(frase)
  if (!m) return canonica
  const [corpo, roupa = ''] = m[2].split(/,?\s*(?=wearing\s)/u), menos = (t: string) => t.replace(/(?:,\s+(?:and\s+)?|\s+and\s+|\s+(?=with\s|over\s))(?:(?!,\s|\sand\s|\swith\s|\sover\s).)+$/iu, '')
  let c = corpo.replace(/,?\s*(?:\d{1,3}|\p{L}+(?:-\p{L}+)?) years old$/u, ''), v = roupa
  const junta = () => [m[1], c, v].filter(Boolean).join(', ')
  while (junta().length > FICHA_CURTA_MAX_2612) { const c2 = menos(c), v2 = menos(v); if (v2 !== v && v.length >= c.length) v = v2; else if (c2 !== c) c = c2; else if (v2 !== v) v = v2; else break }
  return junta()
}
/** O plano antes de encurtar: a ficha completa dá lugar à curta. A que não veio do pedido fica como está. */
export function comFichaCurta2612(cena: string, elenco: readonly FichaDoPlano2612[], modo: 'off' | 'public' = FICHA_FIEL_2612): string {
  return modo !== 'public' || typeof cena !== 'string' ? cena : elenco.reduce((t, f) => (f.canonica.includes(DO_PEDIDO_2612) && t.includes(f.canonica) ? t.split(f.canonica).join(fichaCurta2612(f.canonica)) : t), cena)
}
