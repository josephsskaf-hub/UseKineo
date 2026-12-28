// MARCA-NA-CENA-DE-UMA-PARTE-2812 — no roteiro marcado, a cena de uma parte só também mostra o que o autor escreveu na marca.
//
// O roteiro marcado traz a imagem de cada parte ([Pexels: …]). A cena que juntou duas partes já mostrava a marca de cada uma (planoPorParte2412). A de uma parte ficava com a imagem que o planejador escreveu, mesmo
// quando ele contava outra coisa: a marca pedia a ação que vira a história, e o plano saía só com o cenário dela. Aqui, na descrição da cena, antes da foto e do plano: a imagem que não conta o que a marca diz dá
// lugar à da marca. A foto, o plano, o estilo, o elenco e as regras nascem dela pelo caminho de toda cena, e por isso mostram a mesma coisa. Só quando tudo isto vale; na dúvida, fica a imagem do planejador:
//   · a marca diz quem faz o quê. Lugar, clima e termo de busca ("sunset beach", "old lighthouse during a heavy storm") nunca vencem, tenham o tamanho que tiverem;
//   · a fala da cena diz a mesma ação, na mesma coisa ou por quem a faz ("opened the letter", "pulled her out"), e não a nega. "She closes the laptop" não chama "woman typing on laptop";
//   · a imagem do planejador não tem essa ação, e tem menos da metade das palavras da marca, em qualquer ordem, pela raiz ("returns", "returned" e "returning" são uma só);
//   · nenhuma regra da casa mexeria na marca: a imagem do planejador passou por elas, e a marca entra depois;
//   · a marca está em inglês, a língua da imagem. A rota só chama no filme em inglês, porque a fala tem de dizer a ação.
// Módulo puro, sem rede.
import { palavrasDeCena1112 } from '@/lib/cinematic/cenaComAcao1112'
import { planoSoDeCoisa2512 } from '@/lib/cinematic/aberturaSemGente2512'
import { naoHumano2412 } from '@/lib/cinematic/bichoFala2412'
import { conhecidoNoDesenho2412, marcaNoFalante2412 } from '@/lib/cinematic/conhecidoNoDesenho2412'
import { ehPalavraDeGente2612 } from '@/lib/cinematic/fichaLimpa2612'
import { visualMostraAlguem } from '@/lib/cinematic/personagemAjuste'
import { semSomNaCena2612 } from '@/lib/cinematic/somNaCena2612'
import { scrubInventedSetting } from '@/lib/cinematic/visualPromptPolicy'
import { mentionsRealPerson } from '@/lib/hollywood/realPeople'
import { lerLingua2612 } from '@/lib/linguaDoTexto2612'
import { mentionsMinor } from '@/lib/safety/moderationPolicy'
import { cenaDeRisco, pedeNudez } from '@/lib/safety/nudityPolicy'

/** 'public' = todas as contas. 'off' = vale sempre a imagem do planejador, byte a byte. */
export const MARCA_NA_CENA_DE_UMA_PARTE_2812: 'public' | 'off' = 'public'
/** Menos que isto de palavras de conteúdo = marca genérica. */
const PALAVRAS_DA_MARCA = 4
/** Abaixo disto a imagem conta outra coisa. Medido em 20 marcas inventadas, cada uma com as duas imagens: a que conta a mesma coisa tem de 50 a 86 % das palavras da marca; a que conta outra, até 40 %. */
const CONTA_A_MESMA = 0.5

const limpa = (s: unknown): string => String(s ?? '').replace(/\s+/gu, ' ').trim()
const conjunto = (s: string): ReadonlySet<string> => new Set(s.split(/\s+/u).filter(Boolean))
const pares = (s: string): ReadonlyMap<string, string> => new Map(s.split(/\s+/u).filter(Boolean).map((p) => p.split('=') as [string, string]))
const PLURAL = pares('men=man women=woman children=child people=person feet=foot teeth=tooth mice=mouse geese=goose wolves=wolf knives=knife wives=wife thieves=thief loaves=loaf shelves=shelf scarves=scarf')
/** Passado e particípio que não acabam em -ed: classe fechada da língua. A fala conta no passado o que a marca pede no presente. */
const PASSADO = pares(`gave=give given=give took=take taken=take held=hold found=find made=make put=put cut=cut let=let read=read hit=hit lost=lose won=win wore=wear worn=wear drove=drive driven=drive rode=ride ridden=ride ate=eat eaten=eat
  drank=drink sang=sing told=tell spoke=speak wrote=write written=write caught=catch bought=buy brought=bring taught=teach fought=fight built=build sent=send left=leave met=meet began=begin kept=keep hid=hide hidden=hide broke=break broken=break
  threw=throw thrown=throw shook=shake drew=draw drawn=draw tore=tear torn=tear stole=steal stolen=steal chose=choose swept=sweep led=lead fed=feed hung=hang struck=strike swung=swing lit=light bit=bite blew=blow blown=blow dug=dig sold=sell saw=see
  seen=see heard=hear shot=shoot spread=spread spun=spin stuck=stick wound=wind woke=wake beat=beat bent=bend bound=bind laid=lay paid=pay rang=ring set=set shut=shut slid=slide sought=seek split=split ran=run sat=sit stood=stand fell=fall fallen=fall
  flew=fly flown=fly swam=swim rose=rise risen=rise knelt=kneel slept=sleep wept=weep crept=creep tied=tie tying=tie lied=lie lying=lie`)
/** A raiz de uma palavra em inglês: o que sobra sem o plural, o tempo do verbo e a consoante dobrada. As duas pontas da comparação passam por aqui. */
const raiz = (palavra: string): string => {
  const w = palavra.toLowerCase().replace(/['’]s?$/u, ''), p = PLURAL.get(w) ?? PASSADO.get(w) ?? w
  return p.replace(/^(.{2,})i(?:es|ed)$/u, '$1y').replace(/^(.{3,}?)(?:ing|ed|es|s|e)$/u, '$1').replace(/([^aeiou])\1$/u, '$1')
}
const raizes = (t: string): Set<string> => new Set(palavrasDeCena1112(t).map(raiz))
const palavras = (t: string): string[] => t.toLowerCase().match(/\p{L}[\p{L}'’-]*/gu) ?? []

// ── quem faz o quê ──
const DETERMINA = conjunto('a an the this that these those his her their its my our your another one two three four five six seven eight nine ten hundred thousand some several many all each every both')
const OBJETO = conjunto('him them it himself herself itself themselves someone everyone something everything')
const PRONOME = conjunto('he she they someone somebody everyone everybody')
/** Preposição, conjunção e auxiliar, e o -ing que só situa ("facing", "covering"): não abrem ação. */
const LIGA = conjunto(`about above across after against along alongside amid amidst among amongst around as at atop away back before behind below beneath beside besides between beyond but by despite down during except for from in inside
  into like near nearby next of off on onto opposite out outside over overlooking facing surrounding containing covering showing depicting past through throughout till to toward towards under underneath until up upon via while with within without and or so then than when where which who whom whose what because
  if is are was were be been being am has have had having do does did done will would can could may might must shall should not never no none nobody anyone anybody`)
/** Acaba em -ing e é coisa, não gesto. */
const NOME_EM_ING = conjunto(`string spring swing sting thing something nothing anything building buildings ceiling painting drawing clothing lightning wedding morning evening clearing crossing landing railing lighting parking flooring
  opening beginning ending engraving carving sibling darling duckling earring stocking awning wiring housing setting sapling seedling dumpling pudding bedding living dining`)
const verbos = (s: string): ReadonlySet<string> => new Set(s.split(/\s+/u).filter(Boolean).map(raiz))
/** Só gente e bicho fazem: valem até para quem a casa não conhece ("nun kneeling by the altar"). */
const SO_VIVO_FAZ = verbos(`kneel walk jump leap climb crawl swim dive ride fight dance sing laugh cry weep smile frown shout yell scream whisper talk speak chat pray bow nod wave hug kiss argue stare gaze peer march wander stroll hike hurry
  stumble escape flee hide hunt cook eat drink read write type draw paint dig knock listen watch beg cheer clap perform surf skate gallop graze bark howl swarm`)
/** O que coisa também faz: precisam de alguém vivo na frase. */
const FAZ: ReadonlySet<string> = new Set([...SO_VIVO_FAZ, ...verbos(`sit stand lie run fly fall sleep wake rest wait work play drive sail row look point reach lean turn step race rush slip return arrive leave enter gather meet float drift spin shiver tremble hold carry
  open close push pull lift throw catch pour cut wash clean bake sell buy give take steal chase follow feed teach help save bring hand deliver drop pick light sew knit count fix repair find lose make put wear burn tie break tear cross touch hang lock share build offer`)])
const comoFaz = (w: string): boolean => (/ly$/u.test(w) && !/^(?:family|butterfly|dragonfly|firefly|fly|lily|jelly|belly|ally|bully|assembly|supply|holly)$/u.test(w)) || /^(?:alone|together|again|there|here|home|forward|backward|upward|downward|apart|aside|first|last|once|twice|later|soon|too|anyway|already|forever|now|today|tonight|yesterday)$/u.test(w)
const especie = (w: string): string | null => naoHumano2412(w)?.grupo ?? null
/** Gente, bicho ou criatura, pelas listas da casa e pelo fim da palavra ("violinist", "blacksmith"). A que ninguém conhece ("cobbler", "nun", um nome) não é viva nem coisa: fica na dúvida, e quem decide é o verbo. */
const vivo = (w: string): boolean => PRONOME.has(w) || visualMostraAlguem(w) || ehPalavraDeGente2612(w) || /^(?:animal|criatura)$/u.test(especie(w) ?? '') || /.{3}(?:ists?|icians?|smiths?)$/u.test(w)
const coisa = (w: string): boolean => planoSoDeCoisa2512(`a lamp near the ${w}`) || especie(w) !== null
const adjetivo = (w: string): boolean => !vivo(w) && planoSoDeCoisa2512(`the ${w} lamp`) && !planoSoDeCoisa2512(`the ${w}`)
const plural = (w: string): boolean => /[^s]s$/u.test(w) || /^(?:men|women|children|people|they|police|crowd)$/u.test(w)
const conteudo = (p: string | undefined): p is string => p !== undefined && !DETERMINA.has(p) && !OBJETO.has(p) && !LIGA.has(p)
const ABRE_CAMERA = /^\s*(?:(?:a|an|the)\s+)?(?:(?!(?:an?|the|his|her|their|its)\s)[\p{L}-]+\s+){0,3}(?:close[- ]?up|shot|view|footage|video|clip|time[- ]?lapse|photo|picture|image|scene|montage|angle)s?\s+of\s+/iu

/** A palavra `i` é o verbo da oração? 'em algo' = age sobre alguma coisa ("returns the", "gave his", "picks up a", "counting coins"); 'gesto' = sem objeto ("walks through"). Decide o lugar dela na frase; a lista só entra
 *  onde a forma não basta: "mountain peaks at dawn" e "a girl walks at dawn" são iguais por fora, e em "a luxury sports car" o "sports" não é verbo nenhum. */
function verboEm(ws: readonly string[], i: number): 'em algo' | 'gesto' | null {
  const w = ws[i], depois = ws[i + 1], abreObjeto = (p: string | undefined) => p !== undefined && (DETERMINA.has(p) || OBJETO.has(p) || /['’]s$/u.test(p))
  if (w.length < 3 || !conteudo(w) || comoFaz(w)) return null
  let j = i - 1
  while (j >= 0 && (comoFaz(ws[j]) || /^(?:and|then|is|are|was|were)$/u.test(ws[j]))) j--
  const antes = ws[j]
  if (antes === undefined || !(conteudo(antes) || PRONOME.has(antes))) return null // antes do verbo vem quem faz, e não um artigo; depois de "who" a ação é secundária
  const ing = /.{2,}ing$/u.test(w), s = /[^s]s$/u.test(w)
  if (NOME_EM_ING.has(w) && !vivo(antes)) return null
  // "carries the", "pushing his", "gave a"; sem forma de verbo inglês, só depois de gente ou bicho no plural: "children build a". É o que barra a marca em outra língua: "puxa a rede", "steht an der Tür"
  if (abreObjeto(depois)) return ing || s || /ed$/u.test(w) || PASSADO.has(w) || (vivo(antes) && (plural(antes) || ws.slice(0, i).includes('and'))) ? 'em algo' : null
  if (adjetivo(antes) && !LIGA.has(ws[j - 1] ?? '')) return null // "old ships off the coast"; "dressed in white picks up a" sim
  if (/^(?:up|out|off|away|back)$/u.test(depois ?? '') && abreObjeto(ws[i + 2]) && (ing || /ed$/u.test(w) || PASSADO.has(w) || (s ? !plural(antes) : plural(antes)))) return 'em algo'
  const fim = !conteudo(depois) || comoFaz(depois), como = fim ? 'gesto' : 'em algo'
  if (ing) return fim || vivo(antes) ? como : null // "man holding lantern"; "burning house" não
  return (fim || vivo(antes)) && FAZ.has(raiz(w)) && (/ed$/u.test(w) || PASSADO.has(w) || (s ? !plural(antes) : plural(antes))) ? como : null
}
/** Uma ação lida numa oração. `em` = age sobre o `alvo`; senão é um gesto, e o `alvo` é para onde ou onde. `por` = a preposição do gesto ("points TO a cobbler"). `quem` = quem faz; `alguem` = há gente ou bicho antes do verbo. */
type Acao2812 = { acao: string; em: boolean; alvo: string | null; por: string; quem: string | null; alguem: boolean; depois: string[]; passiva: boolean; solto: boolean }
/** As ações de uma oração, na ordem. O mesmo leitor lê a marca e a fala da cena. */
function acoesDe(ws: readonly string[]): Acao2812[] {
  return ws.flatMap((w, i) => {
    const como = verboEm(ws, i)
    if (!como) return []
    const antes = ws.slice(0, i), inicio = antes.findIndex((p) => !DETERMINA.has(p)), liga = antes.findIndex((p, k) => k > inicio && (LIGA.has(p) || comoFaz(p))), quem = antes[(liga < 0 ? antes.length : liga) - 1]
    let j = i + 1, k = i - 1, alvo: string | null = null
    while (j < ws.length && (!conteudo(ws[j]) || comoFaz(ws[j]))) j++
    while (conteudo(ws[j]) && !comoFaz(ws[j]) && !(alvo && (verboEm(ws, j) || /^(?:close|open|shut|tight|high|low)$/u.test(ws[j])))) alvo = ws[j++] // "the cobbler sitting in", "the baby close": a coisa acaba onde começa outra ação, ou o jeito
    while (comoFaz(ws[k] ?? '')) k--
    return [{ acao: raiz(w), em: como === 'em algo', alvo, por: ws.slice(i + 1).find((p) => !comoFaz(p)) ?? '', quem: conteudo(quem) || PRONOME.has(quem ?? '') ? quem : null, alguem: antes.some(vivo), depois: ws.slice(i + 1, i + 3), passiva: /^(?:is|are|was|were)$/u.test(ws[k] ?? '') && !/ing$/u.test(w), solto: inicio === 0 }]
  })
}
/** O que a marca conta: a primeira ação dela com quem a faz. Quem = alguém vivo na frase; ou uma palavra que a casa não conhece, se ela age sobre alguma coisa ou faz o que só gente faz. Coisa e lugar não contam. null = a marca não diz quem faz o quê. */
export function acaoDaMarca2812(marca: string): Acao2812 | null {
  return limpa(marca).replace(ABRE_CAMERA, '').split(/[,;:.!?()|/]+|\s[–—-]+\s/u).flatMap((oracao) => acoesDe(palavras(oracao)))
    .find((a) => a.alguem || (a.quem !== null && !coisa(a.quem) && (a.em || (!adjetivo(a.quem) && SO_VIVO_FAZ.has(a.acao))))) ?? null
}

// ── a fala da cena diz a mesma ação? ──
/** A ação que não acontece. "never opened", "could open" e "forgot to open" já não se leem como ação: o que vem antes do verbo não é quem faz. */
const NAO_ACONTECE = /(?<!\p{L})(?:no|not|nothing|nobody|none|without|if|unless|almost|nearly|barely|instead|(?:stop|quit|avoid)\p{L}*\s+\p{L}+ing|\p{L}+n['’]t)(?!\p{L})/iu
const DE_QUALQUER_UM = conjunto('man men woman women person people guy guys lady ladies')
const ELA = conjunto('she woman women girl girls lady ladies mother mom grandmother grandma sister daughter wife queen princess aunt widow bride'), ELE = conjunto('he man men boy boys guy guys father dad grandfather grandpa brother son husband king prince uncle groom')
/** "He closed the laptop" não é a mulher da marca. */
const outraPessoa = (x: string | null, y: string | null): boolean => x !== null && y !== null && ((ELA.has(x) && ELE.has(y)) || (ELE.has(x) && ELA.has(y)))
/** A mesma ação, na mesma coisa ("opened the letter", "the gate finally opened"); no gesto, com a mesma preposição ou sem nada depois, por quem o faz ou no mesmo lugar ("the dog waited at the station", "the climber fell"). O verbo sozinho não basta: "he opened his
 *  heart" não é a porta da marca. No lugar da coisa pode vir "it" ou "them", se a fala do filme diz que coisa é, ou "her", "him" e "them", se é alguém. */
function aFalaDiz(fala: string, a: Acao2812, falaDoFilme: ReadonlySet<string>): boolean {
  const igual = (x: string | null, y: string | null) => x !== null && y !== null && raiz(x) === raiz(y)
  return fala.replace(/[^.!?]*\?/gu, ' ').split(/[.!;:,–—]+|\s(?:and|but|who|that|which|where|while|until|because|when|then)\s/iu).some((oracao) => {
    const ws = palavras(oracao)
    return !NAO_ACONTECE.test(oracao) && acoesDe(conteudo(ws[0]) ? ['they', ...ws] : ws /* "…, and pointed to": quem faz ficou na oração de antes */).some((f) => {
      if (f.acao !== a.acao || f.passiva || outraPessoa(f.quem, a.quem)) return false
      if (!a.em) return (f.por === a.por || !f.por) && (igual(f.alvo, a.alvo) || (igual(f.quem, a.quem) && !DE_QUALQUER_UM.has(a.quem ?? '')))
      if (igual(f.em ? f.alvo : f.quem, a.alvo)) return true
      const [p, seguinte] = f.depois, coisaDita = a.alvo !== null && falaDoFilme.has(raiz(a.alvo)), alguem = a.alvo !== null && vivo(a.alvo)
      return p === 'it' ? coisaDita : p === 'them' ? coisaDita || alguem : p === 'him' ? alguem : p === 'her' && !conteudo(seguinte) && alguem
    })
  })
}

// ── a marca passa pelas regras por que a imagem do planejador passou? ──
/** Alguma regra da casa trocaria ou recusaria este texto? Gente real, título com nome, personagem de obra, marca comercial, nudez, criança em cena de risco, som na cena, e o nome, o ano ou a época que a fala do filme não diz.
 *  Vale em qualquer caixa: as listas leem a marca como está, em minúsculas e com cada nome em maiúscula ("captain zorblat" = "Captain Zorblat"). Nome solto que nenhuma lista conhece ("zorblat lifts the…") só passa se a fala o diz. */
function temRessalva(marca: string, a: Acao2812, falaDoFilme: string): boolean {
  const ws = palavras(marca), deNome = ws.map((w, i) => (!conteudo(w) || verboEm(ws, i) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ')
  return [marca, marca.toLowerCase(), deNome].some((t) => mentionsRealPerson(t) || conhecidoNoDesenho2412(t) || marcaNoFalante2412(t, [t]) || pedeNudez(t) || (mentionsMinor(t) && cenaDeRisco(t)))
    || semSomNaCena2612(marca) !== marca || scrubInventedSetting(marca, falaDoFilme).removed.length > 0
    || (!a.alguem && a.solto && !palavras(falaDoFilme).some((w) => raiz(w) === raiz(a.quem ?? '')))
}

/** Que parte das palavras de conteúdo da marca já está na imagem, de 0 a 1. null = a marca não decide: é curta, não diz quem faz o quê, ou não está em inglês (letra que o inglês não usa, letra invisível, ou outra língua lida). */
export function quantoDaMarca2812(imagem: string, marca: string): number | null {
  const alvo = raizes(marca)
  if (alvo.size < PALAVRAS_DA_MARCA || /[^\P{L}a-zA-Z]|\p{Cf}/u.test(marca) || lerLingua2612(marca).lingua || !acaoDaMarca2812(marca)) return null
  const tem = raizes(imagem)
  return [...alvo].filter((p) => tem.has(p)).length / alvo.size
}

/** Para o registro do filme, só números: [cena, quanto da marca a imagem do planejador tinha, 1 = a marca entrou]. */
export type MarcaNaCena2812 = [number, number, 0 | 1]
/** A imagem de cada cena, com a da marca no lugar da que conta outra coisa. `grupos` = que partes do roteiro cada cena fala. Só a cena de uma parte, e a parte que está numa cena só: dividida em duas, as duas mostrariam o mesmo. */
export function marcaNaCena2812(imagens: readonly string[], marcas: readonly string[], falas: readonly string[], grupos: ReadonlyArray<readonly number[]>, modo: 'public' | 'off' = MARCA_NA_CENA_DE_UMA_PARTE_2812): { imagens: string[]; vistas: MarcaNaCena2812[] } {
  const vistas: MarcaNaCena2812[] = [], ditas = new Set(palavras(falas.join(' ')).map(raiz))
  if (modo !== 'public') return { imagens: [...imagens], vistas }
  return { vistas, imagens: imagens.map((imagem, c) => {
    const parte = grupos[c]?.length === 1 ? grupos[c][0] : -1
    if (parte < 0 || grupos.filter((g) => g.includes(parte)).length !== 1) return imagem
    const marca = limpa(marcas[parte]).replace(/[.\s]+$/u, ''), tem = quantoDaMarca2812(imagem, marca), acao = acaoDaMarca2812(marca)
    if (tem === null || !acao) return imagem
    const entra = tem < CONTA_A_MESMA && !palavras(imagem).some((w) => raiz(w) === acao.acao) && aFalaDiz(limpa(falas[c]), acao, ditas) && !temRessalva(marca, acao, falas.join(' '))
    vistas.push([c + 1, Math.round(tem * 100) / 100, entra ? 1 : 0])
    return entra ? `${marca.charAt(0).toUpperCase()}${marca.slice(1)}.` : imagem
  }) }
}
