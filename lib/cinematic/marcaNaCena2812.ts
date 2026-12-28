// MARCA-NA-CENA-DE-UMA-PARTE-2812 — no roteiro marcado, a cena de uma parte só também mostra o que o autor escreveu na marca.
//
// O roteiro marcado traz a imagem de cada parte ([Pexels: …]). A cena que juntou duas partes já mostrava a marca de cada uma (planoPorParte2412). A de uma parte ficava com a imagem que o planejador escreveu, mesmo
// quando ele contava outra coisa: a marca pedia a ação que vira a história, e o plano saía só com o cenário dela. Aqui, na descrição da cena, antes da foto e do plano: a imagem que não conta o que a marca diz dá
// lugar à da marca. A foto, o plano, o estilo, o elenco e as regras nascem dela pelo caminho de toda cena, e por isso mostram a mesma coisa. A imagem que conta fica: é a mesma cena com mais detalhe.
//   · contar a mesma coisa = metade ou mais das palavras de conteúdo da marca estão na imagem, em qualquer ordem, pela raiz ("returns", "returned" e "returning" são uma só);
//   · só vence a marca que diz quem faz o quê. Lugar, clima e termo de busca ("sunset beach", "old lighthouse during a heavy storm") nunca vencem, tenham o tamanho que tiverem;
//   · a imagem do planejador é sempre em inglês. Marca em outra língua não casa por palavra: vale a imagem dele.
// Módulo puro, sem rede.
import { palavrasDeCena1112 } from '@/lib/cinematic/cenaComAcao1112'
import { planoSoDeCoisa2512 } from '@/lib/cinematic/aberturaSemGente2512'
import { naoHumano2412 } from '@/lib/cinematic/bichoFala2412'
import { ehPalavraDeGente2612 } from '@/lib/cinematic/fichaLimpa2612'
import { visualMostraAlguem } from '@/lib/cinematic/personagemAjuste'
import { lerLingua2612 } from '@/lib/linguaDoTexto2612'

/** 'public' = todas as contas. 'off' = vale sempre a imagem do planejador, byte a byte. */
export const MARCA_NA_CENA_DE_UMA_PARTE_2812: 'public' | 'off' = 'public'
/** Menos que isto de palavras de conteúdo = marca genérica. */
const PALAVRAS_DA_MARCA = 4
/** Abaixo disto a imagem conta outra coisa. Medido em 20 marcas inventadas, cada uma com as duas imagens: a que conta a mesma coisa tem de 50 a 86 % das palavras da marca; a que conta outra, até 40 %. */
const CONTA_A_MESMA = 0.5

const limpa = (s: unknown): string => String(s ?? '').replace(/\s+/gu, ' ').trim()
const conjunto = (s: string): ReadonlySet<string> => new Set(s.split(/\s+/u).filter(Boolean))
const PLURAL: Readonly<Record<string, string>> = { men: 'man', women: 'woman', children: 'child', people: 'person', feet: 'foot', teeth: 'tooth', mice: 'mouse', geese: 'goose', wolves: 'wolf', knives: 'knife', wives: 'wife', thieves: 'thief', loaves: 'loaf', shelves: 'shelf', scarves: 'scarf' }
/** A raiz de uma palavra em inglês: o que sobra sem o plural, o tempo do verbo e a consoante dobrada. As duas pontas da comparação passam por aqui. */
const raiz = (palavra: string): string => {
  const w = palavra.toLowerCase().replace(/['’]s?$/u, ''), p = PLURAL[w] ?? w
  return p.replace(/^(.{2,})i(?:es|ed)$/u, '$1y').replace(/^(.{3,}?)(?:ing|ed|es|s|e)$/u, '$1').replace(/([^aeiou])\1$/u, '$1')
}
const raizes = (t: string): Set<string> => new Set(palavrasDeCena1112(t).map(raiz))

// ── quem faz o quê ──
const DETERMINA = conjunto('a an the this that these those his her their its my our your another one two three four five six seven eight nine ten some several many each every both')
const OBJETO = conjunto('him them it himself herself itself themselves someone everyone something everything')
const PRONOME = conjunto('he she they someone somebody everyone everybody')
/** Preposição, conjunção e auxiliar, e o -ing que só situa ("facing", "covering"): não abrem ação. */
const LIGA = conjunto(`about above across after against along alongside amid amidst among amongst around as at atop away back before behind below beneath beside besides between beyond but by despite down during except for from in inside
  into like near nearby next of off on onto opposite out outside over overlooking facing surrounding containing covering showing depicting past through throughout till to toward towards under underneath until up upon via while with within without and or so then than when where which who whom whose because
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
  open close push pull lift throw catch pour cut wash clean bake sell buy give take steal chase follow feed teach help save bring hand deliver drop pick light sew knit count fix repair`)])
/** Passado que não acaba em -ed: classe fechada da língua. */
const PASSADO = conjunto(`gave took held found made put cut let read hit lost won wore drove rode ate drank sang told wrote caught bought brought taught fought built sent left met began kept hid broke threw shook drew tore stole chose swept
  led fed hung struck swung lit bit blew dug sold saw heard shot spread spun stuck wound woke beat bent bound laid paid rang set shut slid sought split`)
const comoFaz = (w: string): boolean => (/ly$/u.test(w) && !/^(?:family|butterfly|dragonfly|firefly|fly|lily|jelly|belly|ally|bully|assembly|supply|holly)$/u.test(w)) || /^(?:alone|together|again|there|here|home|forward|backward|upward|downward|apart|aside)$/u.test(w)
const especie = (w: string): string | null => naoHumano2412(w)?.grupo ?? null
/** Gente, bicho ou criatura, pelas listas da casa e pelo fim da palavra ("violinist", "blacksmith"). A que ninguém conhece ("cobbler", "nun", um nome) não é viva nem coisa: fica na dúvida, e quem decide é o verbo. */
const vivo = (w: string): boolean => PRONOME.has(w) || visualMostraAlguem(w) || ehPalavraDeGente2612(w) || /^(?:animal|criatura)$/u.test(especie(w) ?? '') || /.{3}(?:ists?|icians?|smiths?)$/u.test(w)
const coisa = (w: string): boolean => planoSoDeCoisa2512(`a lamp near the ${w}`) || especie(w) !== null
const adjetivo = (w: string): boolean => !vivo(w) && planoSoDeCoisa2512(`the ${w} lamp`) && !planoSoDeCoisa2512(`the ${w}`)
const plural = (w: string): boolean => /[^s]s$/u.test(w) || /^(?:men|women|children|people|they|police|crowd)$/u.test(w)
const ABRE_CAMERA = /^\s*(?:(?:a|an|the)\s+)?(?:[\p{L}-]+\s+){0,3}(?:close[- ]?up|shot|view|footage|video|clip|time[- ]?lapse|photo|picture|image|scene|montage|angle)s?\s+of\s+/iu

/** A palavra `i` é o verbo da oração? 'objeto' = age sobre alguma coisa ("returns the", "gave his", "picks up a"); 'solto' = gesto sem objeto ("walks through"). Decide o lugar dela na frase; a lista só entra onde a forma não
 *  basta: "mountain peaks at dawn" e "a girl walks at dawn" são iguais por fora. */
function verboEm(ws: readonly string[], i: number): 'objeto' | 'solto' | null {
  const w = ws[i], conteudo = (p: string | undefined): p is string => p !== undefined && !DETERMINA.has(p) && !OBJETO.has(p) && !LIGA.has(p), abreObjeto = (p: string | undefined) => p !== undefined && (DETERMINA.has(p) || OBJETO.has(p) || /['’]s$/u.test(p))
  if (w.length < 3 || !conteudo(w) || comoFaz(w)) return null
  let j = i - 1
  while (j >= 0 && (comoFaz(ws[j]) || /^(?:who|and|then|is|are|was|were)$/u.test(ws[j]))) j--
  const antes = ws[j]
  if (antes === undefined || !(conteudo(antes) || PRONOME.has(antes))) return null // antes do verbo vem quem faz, e não um artigo
  const ing = /.{2,}ing$/u.test(w), s = /[^s]s$/u.test(w), nome = NOME_EM_ING.has(w) && !vivo(antes)
  if (nome) return null
  // "carries the", "pushing his", "gave a"; sem forma de verbo inglês, só depois de gente ou bicho no plural: "children build a". É o que barra a marca em outra língua: "puxa a rede", "steht an der Tür"
  if (abreObjeto(ws[i + 1])) return ing || s || /ed$/u.test(w) || PASSADO.has(w) || (vivo(antes) && (plural(antes) || ws.slice(0, i).includes('and'))) ? 'objeto' : null
  if (adjetivo(antes) && !LIGA.has(ws[j - 1] ?? '')) return null // "old ships off the coast"; "dressed in white picks up a" sim
  if (/^(?:up|out|off|away|back)$/u.test(ws[i + 1] ?? '') && abreObjeto(ws[i + 2]) && (ing || (s ? !plural(antes) : plural(antes)))) return 'objeto'
  const fim = !conteudo(ws[i + 1]) || comoFaz(ws[i + 1])
  // depois de "a young hacker" uma palavra em -s só pode ser o verbo: o nome já fechou no singular
  let k = j
  while (k > 0 && conteudo(ws[k]) && !comoFaz(ws[k])) k--
  if (s && /^(?:an?|one|another|each|every)$/u.test(ws[k]) && !plural(antes) && !/^(?:few|dozen|hundred|thousand|million|lot)$/u.test(antes)) return fim ? 'solto' : 'objeto'
  if (ing) return fim || vivo(antes) ? 'solto' : null // "man holding lantern"; "burning house" não
  return (fim || vivo(antes)) && FAZ.has(raiz(w)) && (s || /ed$/u.test(w) ? !plural(antes) || /ed$/u.test(w) : plural(antes)) ? 'solto' : null
}
/** A marca diz quem faz o quê? Quem = alguém vivo na frase; ou uma palavra que a casa não conhece, se ela age sobre alguma coisa ou faz o que só gente faz. Coisa e lugar não contam. */
export function dizQuemFazOQue2812(marca: string): boolean {
  return limpa(marca).replace(ABRE_CAMERA, '').split(/[,;:.!?()|/]+|\s[–—-]+\s/u).some((oracao) => {
    const ws: string[] = oracao.toLowerCase().match(/\p{L}[\p{L}'’-]*/gu) ?? []
    return ws.some((w, i) => {
      const como = verboEm(ws, i)
      if (!como) return false
      const antes = ws.slice(0, i)
      if (antes.some(vivo)) return true
      const inicio = antes.findIndex((p) => !DETERMINA.has(p)), liga = antes.findIndex((p, k) => k > inicio && (LIGA.has(p) || comoFaz(p))), quem = antes[(liga < 0 ? antes.length : liga) - 1]
      return quem !== undefined && !LIGA.has(quem) && !DETERMINA.has(quem) && !coisa(quem) && (como === 'objeto' || (!adjetivo(quem) && SO_VIVO_FAZ.has(raiz(w))))
    })
  })
}

/** A marca está em inglês, a língua da imagem? No filme em inglês basta não ser outra língua; no de outra língua é preciso reconhecer o inglês, porque uma marca curta em espanhol pode passar por nenhuma. Na dúvida ("café"), não. */
function emIngles(marca: string, filmeEmIngles: boolean): boolean {
  if (/[^\P{L}a-zA-Z]/u.test(marca)) return false // letra que o inglês não usa: acento ou outra escrita
  const lida = lerLingua2612(marca)
  return !lida.lingua && (filmeEmIngles || lida.ingles)
}

/** Que parte das palavras de conteúdo da marca já está na imagem, de 0 a 1. null = a marca não decide: é curta, não diz quem faz o quê, ou não está em inglês. */
export function quantoDaMarca2812(imagem: string, marca: string, filmeEmIngles: boolean): number | null {
  const alvo = raizes(marca)
  if (alvo.size < PALAVRAS_DA_MARCA || !emIngles(marca, filmeEmIngles) || !dizQuemFazOQue2812(marca)) return null
  const tem = raizes(imagem)
  return [...alvo].filter((p) => tem.has(p)).length / alvo.size
}

/** Para o registro do filme, só números: [cena, quanto da marca a imagem do planejador tinha, 1 = a marca entrou]. */
export type MarcaNaCena2812 = [number, number, 0 | 1]
/** A imagem de cada cena, com a da marca no lugar da que conta outra coisa. `grupos` = que partes do roteiro cada cena fala. Só a cena de uma parte, e a parte que está numa cena só: dividida em duas, as duas mostrariam o mesmo. */
export function marcaNaCena2812(imagens: readonly string[], marcas: readonly string[], grupos: ReadonlyArray<readonly number[]>, filmeEmIngles: boolean, modo: 'public' | 'off' = MARCA_NA_CENA_DE_UMA_PARTE_2812): { imagens: string[]; vistas: MarcaNaCena2812[] } {
  const vistas: MarcaNaCena2812[] = []
  if (modo !== 'public') return { imagens: [...imagens], vistas }
  return { vistas, imagens: imagens.map((imagem, c) => {
    const parte = grupos[c]?.length === 1 ? grupos[c][0] : -1
    if (parte < 0 || grupos.filter((g) => g.includes(parte)).length !== 1) return imagem
    const marca = limpa(marcas[parte]).replace(/[.\s]+$/u, ''), tem = quantoDaMarca2812(imagem, marca, filmeEmIngles)
    if (tem === null) return imagem
    const entra = tem < CONTA_A_MESMA
    vistas.push([c + 1, Math.round(tem * 100) / 100, entra ? 1 : 0])
    return entra ? `${marca.charAt(0).toUpperCase()}${marca.slice(1)}.` : imagem
  }) }
}
