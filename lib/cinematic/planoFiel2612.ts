// KINEO-FICHA-FIEL-2612, parte 2 — a última conferência do texto pronto, plano por plano, antes do motor e antes de cada foto. Muitas camadas escrevem a pessoa no plano (o elenco, a ideia, a
// época, a trava) e o resultado se contradizia: duas fichas da mesma mulher, "No people" junto de quem age, a ficha dela num plano que só tem uma porta. Aqui o plano é lido pelo que ele MOSTRA:
//   quem está nele leva UMA ficha, a mesma em todo o filme; quem não está não leva; "No people" e "Mouth closed" só onde são verdade.
// Só mexe nas cláusulas da casa. A ação, a câmera e o lugar passam letra por letra. Módulo puro.
import { cenasDoElenco, visualMostraAlguem, visualTemGenteDePapel } from '@/lib/cinematic/personagemAjuste'
import { semGenteNegada, type FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { DO_PEDIDO_2612, FICHA_FIEL_2612, QUEM_FOI_EMBORA_2812 } from '@/lib/cinematic/fichaFielChave2612'

const limpa = (s: string) => s.replace(/[^\S\n]+/g, ' ').trim()
const SEM_GENTE = /\s*No people, no human figures and no faces anywhere in this shot\./gu, BOCA = /\s*Mouth closed, no speaking\./gu
const ATUAM = /,?\s*characters act naturally within the scene without addressing the viewer/giu
const VESTEM = /\s*(?:People in the shot wear|Any person (?:the shot describes|who appears) wears?) [^.\n]*\./gu
/** Onde a ficha acaba: no primeiro ponto que fecha frase (o de "St. Mary" e o de uma inicial não fecham), ou no fim do texto. A ação pode vir logo depois dela. */
const FIM = '(?:(?<!(?<![\\p{L}])(?:St|Mr|Mrs|Ms|Dr|Jr|Sr|\\p{Lu}))\\.+(?=\\s|$)|$)'
const IDENTIDADES = [new RegExp('\\s*(?:Identity|Visible(?:, seen from behind)?):\\s[^\\n]*?' + FIM, 'gu'), new RegExp('\\s*The same main character appears in this scene, consistent design:\\s[^\\n]*?' + FIM, 'gu'), new RegExp('\\s*The only person in this shot is the same main character \\([^\\n]*?\\)' + FIM, 'gu')]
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
export type FichaDoPlano2612 = Pick<FichaDePersonagem, 'nome' | 'nucleo' | 'tipo' | 'canonica' | 'genero' | 'protagonista' | 'origem'>
/** A fala dentro do plano ("Depict this exact action…: … Surroundings: …"): "it is his own birthday" fala dele e não o mostra. O possessivo só, na fala, não põe ninguém. */
const FALA_NO_PLANO = /(Depict this exact action and setting:\s)([\s\S]*?)(?=\s*Surroundings:|$)/u, POSSESSIVO = /(?<![\p{L}])(?:his|her|their)\s+(?:own\s+)?(?=\p{L})/giu
/** O que o plano mostra, sem as nossas cláusulas. */
function acaoDe(texto: string): string {
  let t = texto
  for (const re of [...IDENTIDADES, SEM_GENTE, BOCA, ATUAM, VESTEM, COM_A_FOTO, /\s*Any person or hand shown is this same person:[^\n]*?\.+(?=\s|$)/gu, /\s*Same characters where present\. Respect entrances and exits\./gu]) t = t.replace(re, ' ')
  return limpa(t.replace(/\b(?:no readable text|any writing on it|9:16 vertical framing|16:9 [a-z]+ framing)[\s\S]*$/iu, ' ').replace(/(?:Period setting|Lighting|Place|Product):[^.]*\./gu, ' ').replace(/^Film visual medium:[^.]*\./u, ' ').replace(/Every person, statue and figure shown is fully clothed\./gu, ' ').replace(/^Any person who appears is clothed[^.]*\./u, ' '))
}
/** "carrying Clara's red coat" traz o casaco, não a Clara; "close-up of Clara's hands" mostra a Clara. */
function semCoisaDela(acao: string, elenco: readonly FichaDoPlano2612[]): string {
  return elenco.reduce((t, f) => t.replace(new RegExp('(?<![\\p{L}])' + f.nome.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&') + "['’]s?((?:\\s+[\\p{L}-]+){1,4})", 'gu'), (m, coisa: string) => { const dela = coisa.split(/\s+(?:and|or|on|in|at|to|with|as|while|is|are|over|under|against|into|onto|from|of|near|behind|for|by|around|across|through|before|after|toward|towards|beside|up|down|off|out)(?=\s|$)/iu)[0]; return PARTE_DO_CORPO.test(dela) || /(?<![\p{L}])(?:hair|back|silhouette|profile|reflection|smile|head|body|feet|neck)(?![\p{L}])/iu.test(dela) ? m : ' the' + coisa }), acao)
}
// QUEM-FOI-EMBORA-2812 — "An empty park bench holds only his old hat": o "his" contava como gente em cena, a ficha do velho ficava no plano, e o motor punha o velho de volta no banco. Quando a frase diz que o lugar está vazio, ou que só
// ficou a coisa dele, o dono não está ali. A frase tem de dizer isso de um destes jeitos, e nada mais nela pode mostrar alguém: um nome, "he", "she", uma parte do corpo, um reflexo. Na dúvida, a ficha fica, como antes. Vale para o texto do motor; a foto da cena não muda.
const DE = '(?<![\\p{L}])', ATE = '(?![\\p{L}])', VAZIO = '(?:empty|deserted|abandoned|vacant|unoccupied|silent|dark|dusty|bare|forgotten)'
const SO_FICOU = [
  // só a coisa: "holds only his old hat", "just her sheet music on the stand"
  new RegExp(`${DE}(?:only|just|nothing but)\\s+(?:his|her)\\s`, 'iu'),
  // a coisa, sozinha ou largada: "her chair is empty", "his boots stand alone"
  new RegExp(`${DE}(?:his|her)\\s+(?:[\\p{L}-]+\\s+){1,4}?(?:is|are|was|were|lies|lie|stands?|sits?|rests?|hangs?|remains?|leans?|waits?)\\s+(?:[\\p{L}-]+\\s+){0,2}?(?:empty|alone|abandoned|left behind|untouched|forgotten|unused|vacant|unoccupied)${ATE}`, 'iu'),
  // a cadeira vazia dela, a barraca abandonada dele. Com um verbo logo antes ("fills her empty glass") alguém está fazendo
  new RegExp(`(?<!\\p{L}(?:s|ing|ed)\\s)${DE}(?:his|her)\\s+(?:empty|deserted|abandoned|vacant|unoccupied)\\s+\\p{L}`, 'iu'),
  // o lugar é o assunto da frase, e está vazio: "An empty bench…", "The bed is empty and…"
  new RegExp(`^\\W*(?:an?|the)?\\s*(?:[\\p{L}-]+\\s+)?${VAZIO}\\s+[\\p{L}-]+`, 'iu'), new RegExp(`^\\W*(?:the|an?)\\s+(?:[\\p{L}-]+\\s+){1,3}?(?:is|are|stands?|lies|sits)\\s+(?:now\\s+|still\\s+)?${VAZIO}${ATE}`, 'iu'),
]
/** Ninguém, dito com todas as letras: "the old keeper is gone", "nobody sits there", "all that remains of her". "She disappears into the crowd" ainda se vê. */
const NAO_ESTA = [new RegExp(`${DE}(?:[\\p{L}'’-]+\\s+){0,4}(?:[\\p{L}-]+['’]s|is|are|was|were|has|have)\\s+(?:now\\s+|long\\s+|already\\s+|finally\\s+)?(?:gone|vanished|disappeared|missing|no longer (?:there|here)|nowhere (?:to be seen|in sight))${ATE}`, 'giu'),
  new RegExp(`${DE}(?:remains|left|survives|trace|traces|sign|signs|nothing)\\s+of\\s+(?:him|her)${ATE}`, 'giu'), new RegExp(`${DE}(?:nobody|no\\s*-?one)${ATE}`, 'giu'), new RegExp(`${DE}(?:long\\s+|hours\\s+|days\\s+|weeks\\s+|months\\s+|years\\s+)?after\\s+(?:he|she)\\s+(?:has\\s+)?(?:leaves|left|disappears|vanishes|dies|died|moves out|quits|goes)${ATE}`, 'giu'),
  new RegExp(`${DE}(?:after|following|since|in)\\s+(?:his|her)\\s+(?:death|passing|funeral|departure|disappearance|absence)${ATE}|${DE}with\\s+(?:him|her)\\s+gone${ATE}`, 'giu')]
/** A ausência dita com o nome, ou com "he" e "she": "a bare patch of sand where the old keeper sat", "the absence of the keeper". A cena é contada no presente: o passado diz quem já não está ali. */
function semQuemFalta2812(acao: string, elenco: readonly FichaDoPlano2612[]): string {
  const e = (t: string) => t.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&'), N = `(?:he|she|(?:the\\s+)?(?:${elenco.flatMap((f) => [f.nome.replace(/^the\s+/iu, ''), f.nucleo ?? '']).filter((t) => t.trim()).map(e).join('|') || 'he'}))`
  return acao.replace(new RegExp(`${DE}where\\s+${N}\\s+(?:(?:once|had|always)\\s+)*(?:stood|sat|slept|lay|lived|worked|waited|was|been|used\\s+to\\s+\\p{L}+)${ATE}`, 'giu'), ' ').replace(new RegExp(`${DE}(?:absence|disappearance|loss|signs?|traces?)\\s+of\\s+${N}${ATE}|${DE}${N}['’]s\\s+(?:absence|disappearance)${ATE}`, 'giu'), ' ')
}
/** "a hand picks up a shell": a mão não diz de quem é. Quando a frase disse que a pessoa não está mais ali, é de outra. */
const MAO_SOLTA = new RegExp(`${DE}(?:an?|two|some)\\s+(?:[\\p{L}-]+\\s+){0,2}(?:hands?|fingers?|fists?|knuckles|arms?)${ATE}`, 'giu')
/** A coisa dele: "his old hat". */
const COISA_DELE = new RegExp(`${DE}(?:his|her)\\s+(?=\\p{L})`, 'giu')
/** Parte do corpo, reflexo, ou a roupa que se mexe no corpo: é ele em cena, mesmo com "only his" na frente. */
const E_ELE = new RegExp(`${DE}(?:his|her)\\s+(?:[\\p{L}-]+\\s+){0,3}(?:hands?|fingers?|fingertips?|palms?|fists?|arms?|elbows?|wrists?|shoulders?|face|eyes?|eyelids?|lips|mouth|smile|grin|cheeks?|ears?|nose|chin|jaw|forehead|brow|beard|moustache|mustache|hair|braids?|head|neck|throat|chest|back|waist|hips?|legs?|knees?|ankles?|feet|foot|toes?|heels?|skin|tears?|breath|body|silhouette|outline|profile|reflection|shadow)${ATE}|${DE}(?:his|her)\\s+(?:[\\p{L}-]+\\s+){0,3}(?:coat|jacket|dress|skirt|cloak|cape|scarf|shawl|robe|gown|veil|apron|raincoat|sleeves?|shirt)\\s+(?:flap|flutter|swirl|billow|trail|whip|swing|stream|rustl|twirl|drag|blow|ripple)|${DE}(?:visible|peek\\p{L}*|pok\\p{L}*|stick\\p{L}*\\s+out|protrud\\p{L}*|emerg\\p{L}*)${ATE}`, 'iu')
/** Quem está no plano, e se há alguém nele. */
export function quemEstaNoPlano2612(acao: string, elenco: readonly FichaDoPlano2612[], antes: readonly string[]): { nomes: string[]; alguem: boolean } {
  const visto = quemSeVe2612(acao, elenco, antes)
  if (QUEM_FOI_EMBORA_2812 !== 'public' || !visto.alguem || E_ELE.test(acao)) return visto
  const semNome = semQuemFalta2812(acao, elenco), semQuemFoi = NAO_ESTA.reduce((x, re) => x.replace(re, ' '), semNome)
  if (semQuemFoi === acao && !SO_FICOU.some((re) => re.test(limpa(acao)))) return visto
  const resto = semQuemFoi.replace(COISA_DELE, 'the ')
  if (!quemSeVe2612(resto, elenco, []).alguem) return { nomes: [], alguem: false }
  return semNome !== acao && !quemSeVe2612(resto.replace(MAO_SOLTA, ' '), elenco, []).alguem ? { nomes: [], alguem: true } : visto
}
function quemSeVe2612(acao: string, elenco: readonly FichaDoPlano2612[], antes: readonly string[]): { nomes: string[]; alguem: boolean } {
  const lista = elenco as readonly FichaDePersonagem[], v = semGenteNegada(semCoisaDela(acao, elenco).replace(FALA_NO_PLANO, (_m, _ini: string, fala: string) => fala.replace(POSSESSIVO, 'the ')).replace(NAO_E_GENTE, (m) => (elenco.some((f) => temNome(m, f.nome)) && /photo|portrait/iu.test(m) ? m : ' ')))
  const nomes = cenasDoElenco([v], [''], lista)[0]?.nomes ?? []
  const alguem = nomes.length > 0 || visualMostraAlguem(v) || visualTemGenteDePapel(v) || PARTE_DO_CORPO.test(v)
  if (nomes.length || !alguem) return { nomes, alguem }
  // o plano mostra alguém sem dizer o nome ("her hands", "a woman"): vale quem a casa já tinha posto ali
  return { nomes: antes.length === 1 ? [...antes] : [], alguem }
}

/** Um plano (ou o texto de uma foto) com cada cláusula no lugar certo. */
export function planoFiel2612(texto: string, elenco: readonly FichaDoPlano2612[], a: { foto: boolean; /** quem a foto de abertura já mostra: a ficha que nós inventamos não o descreve de novo */ naAbertura?: readonly string[]; /** KINEO-FOTO-COM-FICHA-2612 — a frase que amarra a folha segue a pessoa; só com a chave 'texto' */ amarra?: boolean }): string {
  const conhecidos = elenco.filter((f) => f.canonica.trim()), vinculo = a.amarra && conhecidos.length ? vinculoDe(conhecidos) : null, acao = acaoDe(vinculo ? texto.replace(vinculo, ' ') : texto)
  const fichas = IDENTIDADES.flatMap((re) => texto.match(re) ?? []), daFicha = (f: FichaDoPlano2612) => fichas.some((x) => temNome(x, f.nome) || x.includes(f.canonica))
  const antes = conhecidos.filter(daFicha).map((f) => f.nome), semNome = fichas.length > 0 && antes.length === 0 && conhecidos.length === 1 ? [conhecidos[0].nome] : antes
  const amarrados = vinculo ? conhecidos.filter((f) => (texto.match(vinculo) ?? []).some((m) => temNome(m, f.nome))).map((f) => f.nome) : [] // "Hands open a drawer.": alguém está ali sem nome, e a frase da folha diz quem
  const quem = (a.foto ? quemSeVe2612 : quemEstaNoPlano2612)(acao, conhecidos, semNome.length ? semNome : amarrados) // QUEM-FOI-EMBORA-2812 — só no texto do motor. A foto fica como antes: o conferente dela lê a mesma ficha e pediria a pessoa de volta
  let t = texto, lugar = -1
  // a ficha de quem não está no elenco (figura famosa trocada pelo papel, elenco vazio) não é nossa para mexer
  const minhas = (x: string) => conhecidos.some((f) => temNome(x, f.nome) || x.includes(f.canonica)) || (conhecidos.length > 0 && !/\b\p{Lu}\p{Ll}+,/u.test(x.replace(/^\s*(?:Identity|Visible[^:]*|[^:]*consistent design):\s*/u, '')))
  for (const re of IDENTIDADES) t = t.replace(re, (m: string, ...g: unknown[]) => { if (!minhas(m)) return quem.alguem ? m : ''; const i = g[g.length - 2] as number; if (lugar < 0) lugar = i; return ' \u0001' })
  // o plano que já traz a pessoa em "Characters in this shot: …" não ganha uma segunda ficha dela
  const noElenco = /Characters? in this shot:\s([^\n]*?)\s—/u.exec(t)?.[1] ?? '', presentes = quem.nomes.filter((n) => !temNome(noElenco, n)).map((n) => conhecidos.find((f) => f.nome === n)).filter((f): f is FichaDoPlano2612 => !!f).slice(0, 2)
  const frase = presentes.map((f) => (a.foto ? ' The same main character appears in this scene, consistent design: ' : ' Identity: ') + (a.naAbertura?.includes(f.nome) && !f.canonica.includes(DO_PEDIDO_2612) ? f.nome + ', exactly the same ' + (f.tipo === 'humano' ? 'person' : 'character') + ' as in the opening image' : f.canonica.replace(/[\s.]+$/u, '')) + '.').join('')
  if (t.includes('\u0001')) t = t.replace(' \u0001', () => frase).split(' \u0001').join('')
  else if (frase && !presentes.every((f) => t.includes(f.canonica))) t = a.foto ? t.replace(/(?=\s+(?:9:16|16:9) )|$/u, () => frase) : t.replace(/(?=\s+(?:no readable text|any writing on it|Mouth closed))|$/u, () => frase)
  if (vinculo) t = t.replace(vinculo, (m) => { // KINEO-FOTO-COM-FICHA-2612
    const citados = conhecidos.filter((f) => temNome(m, f.nome)), ficam = citados.filter((f) => quem.nomes.includes(f.nome))
    if (!ficam.length) return quem.alguem && !quem.nomes.length ? m : '' // alguém está ali e o plano não diz quem: a frase da casa fica
    if (ficam.length === citados.length) return m
    return ' ' + (new RegExp(ficam[0].nome.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&') + DA_FOLHA, 'u').exec(m)?.[0] ?? ficam[0].nome) + ' clearly visible in the foreground.'
  })
  if (quem.alguem) { t = t.replace(SEM_GENTE, ''); if (a.foto) t = t.replace(NINGUEM_ALI, '') } else t = t.replace(COM_A_FOTO, '').replace(BOCA, '').replace(ATUAM, '').replace(VESTEM, '')
  return t === texto ? texto : t.replace(/([.!?])(?:\s*[,.;])+(?=\s|$)/gu, '$1').replace(/[^\S\n]{2,}/gu, ' ').replace(/[^\S\n]+(?=[.,;])/gu, '')
}

const LINHA = /^(\d+(?:\.\d+)?-\d+(?:\.\d+)?\s+s\s+\(shot\s+\d+,\s+hard\s+cut\):\s)(.*)$/u
/** O pedido inteiro de um bloco: cada linha de plano por si; o cabeçalho não muda. Sem linhas de plano, o pedido é de um plano só. */
export function blocoFiel2612(prompt: string, elenco: readonly FichaDoPlano2612[], modo: 'off' | 'public' = FICHA_FIEL_2612, /** o filme nasce de UMA foto, o primeiro quadro do plano 1 */ comAbertura = false, amarra = false): string {
  if (modo !== 'public' || !elenco.length || typeof prompt !== 'string') return prompt
  const linhas = prompt.split('\n'), planos = linhas.map((l) => LINHA.exec(l)), primeiro = planos.find(Boolean)
  if (!primeiro) return prompt
  // KINEO-ELENCO-DA-IDEIA-2612 (D9) — a foto manda: 40% dos filmes em que a ficha inventada só aparecia da cena 2 em diante trocaram de pessoa; sem ela, 8%
  const naAbertura = comAbertura ? quemSeVe2612(acaoDe(primeiro[2]), elenco, []).nomes : [] // quem a foto mostra, e a foto não segue a regra de quem foi embora
  return linhas.map((l, i) => { const m = planos[i]; return m ? m[1] + planoFiel2612(m[2], elenco, { foto: false, naAbertura, amarra }) : l }).join('\n')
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
