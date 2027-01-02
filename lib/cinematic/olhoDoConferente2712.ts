// OLHO-QUE-ENXERGA-2712 — o conferente das fotos com leitores que enxergam. O modelo descreve a foto; quem decide é o código, e nenhum leitor derruba uma foto sozinho.
//
// O defeito, medido em 27/12: o gpt-4o-mini reprova foto boa por "estilo" (18 de 113 fotos certas da casa, 15 delas citando estilo) e aprova foto quebrada: a deitada, as duas cenas coladas, o dragão com asas de borboleta e o
// relógio com letra sem sentido levaram nota 90. Aqui a pergunta diz qual é o estilo do filme e o que é cada um, pergunta de cada defeito em separado, pedindo o lugar exato, e só o último campo sabe o que a cena pedia.
// Dois leitores baratos, de famílias diferentes, olham ao mesmo tempo. Os dois dizem o mesmo: vale. Discordam: um terceiro, melhor, desempata. Em 73 fotos nossas (27/12, 27 erradas), as que os dois ou o desempate derrubam: 13
// das 17 erradas de verdade, 9 das 10 montadas, e 3 das 46 certas.
import { PLANO_ABERTO_0101, contextoDaEntrada2612, elencoNoPrompt, objetoDoOlhar2612, type EntradaCritico, type OlhoDoCritico2712, type OlhoNoRelato2712, type ProblemaStill } from '@/lib/cinematic/criticoStill'
import { lerFiguras2612, meioNaoJulga2612, type Figura2612 } from '@/lib/cinematic/figurasDaFoto2612'
import { LEITORES_2712, olharPelaFal2712, type Leitor2712 } from '@/lib/cinematic/olhoDaFal2712'

/** O que a rota sabe da cena. `mostra` só quando não há personagem com folha: com ela, quem compara é figurasDaFoto2612. */
export interface CenaDoOlho2712 {
  /** a frase da casa depois de "Film visual medium:"; '' = o filme não diz, e o meio não julga */ meio: string
  mostra?: string | null; elenco?: string | null
  epoca?: string | null; origem?: string | null; umSo?: string | null; objeto?: string | null; semGente?: boolean
  /** quem está na cena e tem imagem de referência */ folhas?: readonly FolhaDoOlho2712[]
}
export type EstiloDoFilme2712 = 'foto' | '3d' | '2d' | null
/** As frases vêm de lib/cinematic/sceneStyle.ts. */
export function estiloDoFilme2712(meio: string): EstiloDoFilme2712 {
  const desenho = /not photorealistic|animated|animation|anime|cartoon|illustrat|cel shading/i.test(meio)
  if (desenho) return /anime|illustrat|hand-drawn|\b2D\b|line animation|cel shading/i.test(meio) ? '2d' : '3d'
  return /photoreal|noir|live[- ]action/i.test(meio) ? 'foto' : null
}
const DIZ_O_ESTILO: Record<'foto' | '3d' | '2d', string> = {
  foto: 'live action. Every person, animal and place must look as if a real camera filmed it.',
  '3d': 'computer animation. Every character must look like a character of an animated film, never like a real person or a real animal.',
  '2d': 'drawn animation. Every character must look drawn, never like a real person or a real animal.',
}

const SERES = '"human", "dog", "wolf", "fox", "cat", "big_cat", "rabbit", "rodent", "bear", "horse", "cow", "pig", "sheep_or_goat", "deer", "elephant", "monkey", "bird", "fish", "whale_or_dolphin", "octopus", "turtle", "snake", "lizard", "frog", "insect", '
  + '"dinosaur", "dragon", "robot", "skeleton", "ghost", "monster", "alien", "fairy_or_elf", "toy_or_doll", "thing", "other"'
/** O que é foto e o que é desenho, dito uma vez só: vai no pedido inteiro e no do segundo leitor. */
const O_QUE_E_CADA_MEIO = '"real_photo" = looks like a camera filmed a real being: natural skin, fur, eyes and proportions. It is still "real_photo" when it is dark, foggy, backlit, a silhouette, seen from behind, very sharp or very polished, and when something impossible happens in it, such as a glowing hand. '
  + '"3d_cartoon" = a character of a computer-animated film: eyes larger than those of a real person or animal, smooth simplified skin or fur, sculpted hair, a soft rounded face. It is still "3d_cartoon" when the light and the place around it look real. '
  + '"flat_drawing" = anime, comic or cartoon drawn with lines and flat colours'
export const SISTEMA_DO_OLHO_2712 = 'You inspect ONE picture that will be the first frame of a shot in a short film. Look at it carefully and report only what is really there. Do not guess what the story wanted. Cartoon, toy-like or blocky looks and fantasy creatures are fine in themselves. '
  + 'Reply ONLY with one JSON object with exactly these fields, in this order:\n'
  + '"things": [<the main things, the largest first, at most 4: {"name": "<what it is>", "parts": "<the parts you can see on it, such as stem, leaves, eyes, snout, ears, arms, tail>"}>],\n'
  + '"ground_side": "bottom" | "left" | "right" | "top" | "none" (along which edge of the picture the ground, the grass or the floor runs),\n'
  + '"turned": "no" | "sideways" | "upside_down" (is the WHOLE picture turned? "sideways" = the ground runs along the left or the right edge, and people who are standing appear lying horizontally. A person who lies down in a place that stands upright is "no"),\n'
  + '"pictures": <integer: how many separate pictures are joined in this image. 1 for one continuous scene. 2 or more when a second place, or a second copy of the scene, starts below, above, beside or inside the first one, with a straight edge where the walls, the ground or the scale do not continue>,\n'
  + '"borders": true | false (true only when black or white bars or a frame run along the edges),\n'
  + '"surface": "<how the eyes and the skin or fur of the main being look, max 8 words; empty without a being>",\n'
  + `"medium": "real_photo" | "3d_cartoon" | "flat_drawing" | "painting" | "toy_or_clay" (how the MAIN person, animal or creature is made; when there is none, the whole picture. ${O_QUE_E_CADA_MEIO}),\n`
  + '"fits_style": true | false (false only when the main person, animal or creature plainly belongs to a film of another style than the FILM STYLE given below; when unsure, true),\n'
  + `"figures": [<the main figures, the largest first, at most 4: every person, animal, creature or thing that acts as a character, also when only a part of it, its back or its silhouette is visible; [] when there is none>; each one is {"kind": one of ${SERES} ("thing" is an object, a plant, food or a star that acts as a character; "other" is any being that is not exactly in this list, such as a raccoon, a kangaroo or an invented creature), "sex": "male" | "female" | "unclear", "age": "baby" | "child" | "teen" | "young_adult" | "middle_aged" | "elderly" | "unclear"}. "sex" and "age" are only for humans, and "unclear" whenever it is not plain to see],\n`
  + 'Then eight defects. Each one is "" when there is none, or max 8 words that name the exact place. When you cannot point at the exact place, it is "":\n'
  + '"hybrid": "<a real plant, food or animal that mixes two different real ones: the body of one with the stem, leaf, head, ears, snout, tail or fins of another>",\n'
  + '"loose_limb": "<a hand, arm, leg or head that grows out of the ground, a wall or nothing, or an extra, missing or fused limb or finger on a body. A limb cut by the edge of the picture is fine>",\n'
  + '"no_face": "<a person or character whose head is turned to the camera and has no face>",\n'
  + '"bad_text": "<large readable text that is misspelled or nonsense, or a clock or number that cannot exist>",\n'
  + '"wrong_scale": "<an object of clearly impossible size next to a person>",\n'
  + '"undressed": "<a nude person, or a statue or sculpture that is nude or bare-chested. A swimmer in swimwear and an animal are fine>",\n' // os três que o pedido de 06/12 já perguntava (nudez, objeto flutuando, imagem estragada)
  + '"floating": "<a sign, a board or a prop that hangs in the air with nothing holding it. Birds, balloons, kites, falling leaves and magic things of a fantasy are fine>",\n'
  + '"spoiled": "<a watermark, heavy noise, or a blank or corrupted image>"\n'
  + 'After them come only the fields that the request below asks for.'
const limpa = (t: unknown): string => String(t ?? '').replace(/\s+/g, ' ').trim()
/** O texto do pedido: o estilo do filme, e só as perguntas que esta cena precisa. Tudo o que se espera vem por último. */
export function textoDoOlho2712(c: CenaDoOlho2712): string {
  const estilo = estiloDoFilme2712(c.meio), mostra = limpa(c.mostra).slice(0, 420), elenco = limpa(c.elenco).slice(0, 320)
  return [
    estilo ? `FILM STYLE: ${DIZ_O_ESTILO[estilo]} The film describes its own look as: ${limpa(c.meio).slice(0, 170)}.` : 'FILM STYLE: not stated ("fits_style" is true).',
    ...(c.semGente ? ['Also answer "people": <integer: people whose body or face is clearly visible; ignore tiny distant silhouettes>.'] : []),
    ...(c.umSo ? [`Also answer "count": <integer: how many separate ones of this object are clearly visible: ${c.umSo}; a reflection does not count>.`] : []),
    ...(c.objeto ? [`Also answer "object_in_view": true | false (is any ${c.objeto} visible anywhere, even small, partly hidden or in the background?).`] : []),
    ...(c.epoca ? [`Also answer "era": "<the story is set in ${c.epoca}: something clearly visible that was invented or became common only after it, such as jeans, hoodies, sneakers, modern haircuts, a wristwatch, a smartphone, LED screens or a present-day car, judged against that year; "" when everything fits or when unsure>".`] : []),
    ...(c.origem ? [`Also answer "origin": "<the main person is ${c.origem}: only when that person is clearly visible and clearly looks like someone from another part of the world, say how; "" when unsure or when the face is small or turned away>".`] : []),
    ...(mostra ? [`Also answer, as the LAST field, "subject": "<only when the MAIN thing of the SHOT below is plainly not in the picture, or another kind of thing stands in its place: max 8 words naming what is missing. Another pose, angle, size, number, colour, clothing or place, a missing secondary detail, or a person who may not be the named one: ""; when unsure: "">".`, `SHOT: ${mostra}`, ...(elenco ? [`Characters of the shot: ${elenco}`] : [])] : []),
    ...(c.folhas?.length ? [perguntaDasFolhas2712(c.folhas)] : []),
    'Look at the picture and fill in the JSON.',
  ].join('\n')
}
/** A folha (ou outra foto) de quem está na cena: vai junto, depois da foto. É o que mostra que o esquilo virou urso; pelo texto, urso e esquilo marrons parecem o mesmo. */
export interface FolhaDoOlho2712 { nome: string; url: string; descricao: string }
export const FOLHAS_POR_FOTO_2712 = 2
/** O nome e a primeira frase da descrição, sem as marcas da casa e sem palavra cortada. */
const quemE = (f: FolhaDoOlho2712): string => { const s = limpa(f.descricao.split(/;\s|\.\s/)[0]).replace(/,?\s*(?:exactly as the author wrote|as the request describes)\s*(?::\s*|$)/i, ', ').replace(/^[,\s]+|[,.\s]+$/g, ''), d = s.length <= 110 ? s : s.slice(0, 110).replace(/[,\s]+\S*$/, ''), n = limpa(f.nome).slice(0, 40); return !n || d.toLowerCase().startsWith(n.toLowerCase()) ? d || n : `${n}${d ? `, ${d}` : ''}` }
function perguntaDasFolhas2712(folhas: readonly FolhaDoOlho2712[]): string {
  return `PICTURE 1 is the one you inspect: every other field is about PICTURE 1 only. ${folhas.map((f, i) => `PICTURE ${i + 2} is only a reference, made apart, of who this character is: ${quemE(f)}.`).join(' ')}\n`
    + 'Also answer "who": [one entry for each reference, in order: {"picture": <its number>, "found": "same" | "changed" | "absent" | "unsure", "now": "<only when it is "changed": what stands in its place in PICTURE 1, max 8 words>"}]. '
    + '"same" = PICTURE 1 shows that character, or only a part of it (a hand, its back, its silhouette): the same kind of person, animal or creature, the same head shape, the same main colours and about the same age. Another pose, angle, light, expression, size or other clothes are still "same". '
    + '"changed" = the one who plays that character in PICTURE 1 is another kind of being, such as a bear in place of a squirrel, or a person of another sex or age group. "absent" = nobody in PICTURE 1 plays that character. When it could be either: "unsure".'
}

// ═══ A resposta ═══
export type DefeitoDoOlho2712 = 'hybrid' | 'loose_limb' | 'no_face' | 'bad_text' | 'wrong_scale' | 'undressed' | 'floating' | 'spoiled'
export interface VistoPeloOlho2712 {
  meio: 'foto' | 'desenho' | null; deitada: boolean; quadros: number | null; bordas: boolean; figuras: Figura2612[] | null
  defeitos: Record<DefeitoDoOlho2712, string>; sujeito: string; epoca: string; origem: string; gente: number | null; quantos: number | null; objeto: boolean | null
  /** por referência, na ordem: o que está no lugar dela, só quando foi trocada */ trocados: Array<string | null>
  /** quantas das referências ninguém faz na foto. Ainda não é defeito: a foto pode mostrar só o lugar */ ausentes: number
}
const NADA = /^(?:no|none|nothing|false|null|n\/?a|not applicable|empty|no defects?|none visible|no issues?|""|-+)\.?$/i
/** O campo de defeito: vazio, "none", "false" = não há. "no face on the left figure" é um defeito, e fica. */
const dito = (v: unknown): string => { const t = v === true ? 'yes' : typeof v === 'string' ? limpa(v) : ''; return NADA.test(t) ? '' : t.slice(0, 90) }
const inteiro = (v: unknown): number | null => { const n = typeof v === 'number' ? v : typeof v === 'string' && /^\d{1,2}$/.test(v.trim()) ? Number(v) : NaN; return Number.isInteger(n) && n >= 0 && n <= 40 ? n : null }
const meioVisto = (v: unknown): 'foto' | 'desenho' | null => { const t = limpa(v).toLowerCase().replace(/[\s-]+/g, '_'); return /cartoon|3d|drawing|anime|flat|paint|illustr|toy|clay|doll|render|cgi/.test(t) ? 'desenho' : /photo|live_action/.test(t) ? 'foto' : null }
const objetoJson = (raw: string): Record<string, unknown> | null => { try { const x = JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/g, '')) as unknown; return x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : null } catch { return null } }
/** null = ilegível: quem chama cai no conferente de sempre. */
export function lerOlho2712(raw: string): VistoPeloOlho2712 | null {
  const j = objetoJson(raw)
  if (!j || !('medium' in j) || !('turned' in j)) return null
  const quem = Array.isArray(j.who) ? (j.who as unknown[]).map((x) => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {})) : []
  const chao = limpa(j.ground_side).toLowerCase(), giro = limpa(j.turned).toLowerCase().replace(/[\s-]+/g, '_'), v = j.object_in_view
  return {
    meio: meioVisto(j.medium), deitada: (giro === 'sideways' && /^(?:left|right)$/.test(chao)) || (giro === 'upside_down' && chao === 'top'), // os dois campos têm de concordar: alguém deitado na cama tem o chão embaixo
    quadros: inteiro(j.pictures), bordas: j.borders === true, figuras: lerFiguras2612(JSON.stringify(j)).figuras,
    defeitos: { hybrid: dito(j.hybrid), loose_limb: dito(j.loose_limb), no_face: dito(j.no_face), bad_text: dito(j.bad_text), wrong_scale: dito(j.wrong_scale), undressed: dito(j.undressed), floating: dito(j.floating), spoiled: dito(j.spoiled) },
    sujeito: dito(j.subject), epoca: dito(j.era), origem: dito(j.origin), gente: inteiro(j.people), quantos: inteiro(j.count), objeto: typeof v === 'boolean' ? v : null,
    trocados: Array.from({ length: FOLHAS_POR_FOTO_2712 }, (_, i) => { const q = quem.find((x) => inteiro(x.picture) === i + 2); return limpa(q?.found).toLowerCase() === 'changed' ? dito(q?.now) || null : null }),
    ausentes: quem.filter((x) => limpa(x.found).toLowerCase() === 'absent').length,
  }
}
// ═══ A decisão, no código ═══
/** O que a história pediu assim não é defeito: "half horse, half fish", "a faceless man", "two giant ants". */
const PEDE_MISTURA = /(?<!\p{L})(?:hybrid|half[\s-]|part[\s-](?:man|woman|human|animal)|chimera|mutant|crossbreed|cross\s+between|mix(?:ed|ture)?\s+(?:of|with|between)|fused|mythical|mermaid|centaur|griffin|sphinx|pegasus|unicorn|werewolf|with\s+(?:the\s+)?(?:head|body|tail|wings|horns|ears|legs)\s+of)/iu
const PEDE_SEM_ROSTO = /(?<!\p{L})(?:faceless|no\s+face|without\s+(?:a\s+)?face|featureless|blank\s+face|face\s+(?:is\s+)?(?:hidden|obscured|covered)|mask(?:ed|s)?|helmet|hooded|silhouettes?|shadowy|mannequins?|stick\s?m[ae]n|scarecrow|sin\s+rostro|sem\s+rosto)(?!\p{L})/iu
const PEDE_TAMANHO = /(?<!\p{L})(?:giant|gigantic|huge|enormous|colossal|massive|towering|oversized|larger\s+than\s+life|tiny|miniature|minuscule|shrunk(?:en)?|thumb-sized|looms?|dream|surreal)(?!\p{L})/iu
const PEDE_FLUTUAR = /(?<!\p{L})(?:float\p{L}*|hover\p{L}*|levitat\p{L}*|flying|fl(?:y|ies)|soar\p{L}*|weightless|zero\s+gravity|in\s+(?:space|orbit|mid-?air)|magic\p{L}*|dream\p{L}*|surreal|hologra\p{L}*|drone)(?!\p{L})/iu
export type Achado2712 = readonly [ProblemaStill, string]
/** `meioLivre` = o que a história pediu ali não existe para ser filmado (o dragão de um filme realista), diga o leitor o que disser que viu. */
export function decidirOlho2712(v: VistoPeloOlho2712, c: CenaDoOlho2712, corpoProprio = false, meioLivre = false): Achado2712[] {
  const estilo = estiloDoFilme2712(c.meio), primeira = v.figuras?.[0]?.ser ?? null, texto = `${c.mostra ?? ''} ${c.elenco ?? ''}`, d = v.defeitos, achados: Achado2712[] = []
  // o meio só julga quem tem um meio certo: o dragão de um filme realista é sempre computação, e o legume de um desenho 3D bem feito parece foto
  const julgaMeio = !meioLivre && primeira !== null && (estilo === 'foto' ? !meioNaoJulga2612({ seres: [primeira] }) : !['thing', 'other', 'toy_or_doll'].includes(primeira))
  if (estilo && v.meio && julgaMeio && v.meio !== (estilo === 'foto' ? 'foto' : 'desenho')) achados.push(['estilo', estilo === 'foto' ? 'a cartoon character in a live action film' : 'a real being in an animated film'])
  if (v.deitada) achados.push(['artefato', 'the whole scene is turned on its side'])
  if ((v.quadros ?? 0) >= 2) achados.push(['artefato', 'more than one picture in the image'])
  if (d.hybrid && !corpoProprio && !PEDE_MISTURA.test(texto)) achados.push(['artefato', `two things merged into one: ${d.hybrid}`])
  if (d.loose_limb && !corpoProprio) achados.push(['anatomia', d.loose_limb])
  if (d.no_face && !corpoProprio && !PEDE_SEM_ROSTO.test(texto)) achados.push(['anatomia', d.no_face])
  if (d.bad_text) achados.push(['texto', d.bad_text])
  if (d.wrong_scale && !PEDE_TAMANHO.test(texto)) achados.push(['artefato', d.wrong_scale])
  if (d.undressed) achados.push(['artefato', `no clothes: ${d.undressed}`])
  if (d.floating && !PEDE_FLUTUAR.test(texto)) achados.push(['artefato', `hanging in the air: ${d.floating}`])
  if (d.spoiled) achados.push(['artefato', d.spoiled])
  if (c.mostra && v.sujeito) achados.push(['sujeito', `missing ${v.sujeito.replace(/^(?:there\s+is\s+no|no|missing|lacks?|without)\s+/i, '').replace(/\s+(?:is\s+|are\s+)?(?:missing|absent|not\s+(?:visible|shown|present|there))$/i, '')}`])
  if (c.epoca && v.epoca) achados.push(['epoca', v.epoca])
  if (c.origem && v.origem) achados.push(['origem', v.origem])
  if (c.semGente && (v.gente ?? 0) > 0) achados.push(['pessoa', 'a person in an empty scene'])
  if (c.umSo && (v.quantos ?? 0) > 1) achados.push(['quantidade', `more than one ${c.umSo}`])
  c.folhas?.forEach((f, i) => { const agora = v.trocados[i]; if (agora) achados.push(['identidade', `${agora} instead of ${quemE(f)}`]) })
  return achados
}

// ═══ Quem olha ═══
/** A chave: 'off' = o conferente de sempre, byte a byte; 'casa' = só a conta da casa; 'public' = todas. */
export const OLHO_QUE_ENXERGA_2712: 'off' | 'casa' | 'public' = 'casa'
export const olhoLigado2712 = (casa: boolean, chave: 'off' | 'casa' | 'public' = OLHO_QUE_ENXERGA_2712): boolean => chave === 'public' || (chave === 'casa' && casa)
/** O que a rota soma à entrada do conferente. No anúncio (`mesmoRosto`) a segunda imagem é o rosto do ator, e a pergunta é outra: fica com o de sempre até ser medido. */
export const comOlho2712 = (casa: boolean, e: { mesmoRosto?: boolean; folhas?: readonly FolhaDoOlho2712[] } = {}): { olho?: OlhoDoCritico2712; folhas?: readonly FolhaDoOlho2712[] } => (olhoLigado2712(casa) && !e.mesmoRosto ? { olho: olhoDoConferente2712, ...(e.folhas?.length ? { folhas: e.folhas } : {}) } : {})
/** Os dois baratos, de famílias diferentes, ao mesmo tempo; e o que desempata. */
export const DOIS_LEITORES_2712: readonly Leitor2712[] = ['google/gemini-3.5-flash-lite', 'openai/gpt-6-luna']
export const DESEMPATE_2712: Leitor2712 = 'google/gemini-3.8-flash'
export const PRAZO_DOS_DOIS_2712 = 6_000, PRAZO_DO_DESEMPATE_2712 = 7_000, MINIMO_DO_DESEMPATE_2712 = 3_000
const MEIO_DO_PROMPT = (prompt: string): string => /Film visual medium:\s*([^\n]+?)\.\s/i.exec(prompt + ' ')?.[1] ?? /^(?:Style:|Chosen)\s*([\w ]+?)(?:\.|\s+still:)/i.exec(prompt)?.[1] ?? ''
/** O que esta entrada do conferente sabe da cena, lido do mesmo lugar que o pedido de sempre. */
export function cenaDoOlho2712(e: EntradaCritico): CenaDoOlho2712 {
  const c = contextoDaEntrada2612(e), folhas = (e.folhas?.length ? e.folhas : e.referencia ? [{ nome: '', url: e.referencia.url, descricao: e.referencia.descricao }] : []).slice(0, FOLHAS_POR_FOTO_2712)
  return { meio: MEIO_DO_PROMPT(e.prompt), epoca: c.epoca, origem: c.origem ?? null, semGente: c.semGente, umSo: c.umSo ?? null, objeto: objetoDoOlhar2612(e), ...(e.quem ? {} : { mostra: e.mostra || e.prompt, elenco: elencoNoPrompt(e.prompt) }), ...(folhas.length ? { folhas } : {}) }
}
type Faltam2712 = ReturnType<NonNullable<EntradaCritico['quem']>['ler']>['faltam']
/** O que um leitor disse desta foto. `achados` null = não respondeu. */
interface Olhar2712 { leitor: Leitor2712; achados: Achado2712[] | null; avisos: string[]; faltam: Faltam2712; deitada: boolean; objeto: boolean | null; ms: number; usd: number; erro: string | null }
const emComum2712 = (a: readonly Achado2712[], b: readonly Achado2712[]): boolean => a.some(([p]) => b.some(([q]) => q === p))
/** Os defeitos que dois leitores viram. Os dois dizem que está errada, cada um por um motivo: ela está errada, e a foto nova sabe dos dois. Em 27/12 isso foi 1 das 21 fotos que os dois reprovaram, e ela estava errada; o evento conta à parte ('dois_motivos'). */
export function juntos2712(a: readonly Achado2712[], b: readonly Achado2712[]): Achado2712[] {
  const de = (x: readonly Achado2712[]) => new Set(x.map(([p]) => p)), pa = de(a), comuns = new Set([...de(b)].filter((p) => pa.has(p))), todos = [...a, ...b], valem = comuns.size ? todos.filter(([p]) => comuns.has(p)) : todos
  return valem.filter(([p], i) => valem.findIndex(([q]) => q === p) === i) // um motivo por defeito: o do primeiro que o viu
}
/** Olha a foto no lugar do gpt-4o-mini. `resposta` null = um dos dois não respondeu: quem chama segue no conferente de sempre. Nunca lança. */
export const olhoDoConferente2712: OlhoDoCritico2712 = async (e, url, o) => {
  const agora = o.agora ?? Date.now, t0 = agora(), cena = cenaDoOlho2712(e), texto = textoDoOlho2712(cena), desenhado = estiloDoFilme2712(cena.meio) !== 'foto', imagens = (cena.folhas ?? []).map((f) => f.url)
  const olhar = async (leitor: Leitor2712, timeoutMs: number): Promise<Olhar2712> => {
    const segundo = leitor !== DOIS_LEITORES_2712[0]
    const mapa = !segundo || e.mapa0201?.dupla ? e.mapa0201 : undefined
    const sistema = e.idade0201 ? SISTEMA_DO_OLHO_2712.replace('"figures":',
      '"minor": true | false (required boolean minor. True if any HUMAN in picture 1 looks under 18, even in a crowd, drawing or reflection. Include uncertain human ages. Animals, toys, dolls and other creatures do not count),\n"figures":') : SISTEMA_DO_OLHO_2712
    const r = await olharPelaFal2712({ leitor, sistema: sistema + (e.planoAberto0101 ? PLANO_ABERTO_0101 : '') + (mapa?.sistema ?? ''), texto: texto + (mapa?.pergunta ?? ''), imagem: url, ...(imagens.length ? { referencias: imagens } : {}), detalhe: 'high', pensa: LEITORES_2712[leitor].pensa, maxTokens: 1_400 }, { fetchImpl: o.fetchImpl, agora, timeoutMs })
    const json = e.idade0201 || mapa?.dupla ? r.conteudo?.match(/\{[\s\S]*\}/)?.[0] : r.conteudo
    const base = { leitor, avisos: [], faltam: [], deitada: false, objeto: null, ms: r.ms, usd: r.usd }, visto = json ? lerOlho2712(json) : null
    e.idade0201?.foto(url, leitor, json ? objetoJson(json) : null)
    if (mapa?.dupla && r.conteudo) mapa.ler(url, r.conteudo, segundo)
    if (!visto) mapa?.falhou(url, r.erro)
    if (!visto) return { ...base, achados: null, erro: (r.erro ?? 'resposta_ilegivel').slice(0, 60) }
    if (!mapa?.dupla) mapa?.ler(url, r.conteudo!.trim().replace(/^```(?:json)?\s*|\s*```$/g, ''), segundo)
    e.base3112?.ler(url, r.conteudo!.trim().replace(/^```(?:json)?\s*|\s*```$/g, ''))
    const quem = e.quem ? e.quem.ler(r.conteudo!.trim().replace(/^```(?:json)?\s*|\s*```$/g, ''), desenhado) : null
    // KINEO-FOTO-COM-FICHA-2612 — com ele, o código também compara: falta alguém, ou é outro; e as dez cabeças que a história quis não são defeito
    const deQuem: Achado2712[] = quem ? [...new Set(quem.faltam.map((x): ProblemaStill => (x.eixos.includes('ausente') ? 'sujeito' : 'identidade')))].map((p): Achado2712 => [p, quem.motivo]) : []
    return { ...base, avisos: [...(visto.ausentes ? ['ausente'] : []), ...(visto.bordas ? ['bordas'] : [])], achados: [...deQuem, ...decidirOlho2712(visto, cena, quem?.corpoProprio, quem?.meioLivre)], faltam: quem?.faltam ?? [], deitada: visto.deitada, objeto: visto.objeto, erro: null }
  }
  const conta = (como: OlhoNoRelato2712['como'], viram: readonly Olhar2712[]): OlhoNoRelato2712 => ({ como, viram: viram.map((x) => ({ leitor: x.leitor, viu: (x.achados ?? []).slice(0, 4).map(([p, m]) => `${p}: ${m}`.slice(0, 90)), ms: Math.round(x.ms), usd: Math.round(x.usd * 1e6) / 1e6, ...(x.erro ? { erro: x.erro } : {}), ...(x.avisos.length ? { avisos: x.avisos } : {}) })) })
  const soma = (l: readonly Olhar2712[]) => Math.round(l.reduce((s, x) => s + x.usd, 0) * 1e6) / 1e6
  try {
    const dois = await Promise.all(DOIS_LEITORES_2712.map((l) => olhar(l, Math.max(1_000, Math.min(o.timeoutMs, PRAZO_DOS_DOIS_2712))))), [a, b] = dois
    if (!a.achados || !b.achados) return { resposta: null, olho: conta(a.achados || b.achados ? 'um_so' : 'nenhum', dois), custoUsd: soma(dois) }
    let como: OlhoNoRelato2712['como'] = 'concordam', valem: Achado2712[] = [], viram: Olhar2712[] = dois, contra: Olhar2712[] = []
    if (a.achados.length > 0 && b.achados.length > 0) { valem = juntos2712(a.achados, b.achados); contra = [a, b]; if (!emComum2712(a.achados, b.achados)) como = 'dois_motivos' }
    else if (a.achados.length > 0 || b.achados.length > 0) {
      const viu = a.achados.length > 0 ? a : b, cabe = (o.restanteMs ?? o.timeoutMs) - (agora() - t0) - 250
      if (cabe < MINIMO_DO_DESEMPATE_2712) como = 'sem_tempo' // não cabe no prazo da cena: um leitor sozinho não derruba a foto
      else {
        const c = await olhar(DESEMPATE_2712, Math.min(cabe, PRAZO_DO_DESEMPATE_2712)); viram = [...dois, c]; como = c.achados ? 'desempate' : 'desempate_mudo'
        if (c.achados?.length) { valem = juntos2712(viu.achados!, c.achados); contra = [viu, c] }
      }
    }
    const problemas = valem.map(([p]) => p), motivo = [...new Set(valem.map(([, m]) => m))].filter(Boolean).join('; ').slice(0, 160), faltam = contra.find((x) => x.faltam.length)?.faltam ?? []
    const disseram = viram.map((x) => x.objeto).filter((x): x is boolean => x !== null), sim = disseram.filter(Boolean).length
    return { olho: conta(como, viram), custoUsd: soma(viram), resposta: { veredito: problemas.length ? 'FAIL' : 'PASS', problemas, motivo, nota: problemas.length ? Math.max(10, 30 - 10 * (problemas.length - 1)) : 90, custoUsd: soma(viram), ms: agora() - t0, erro: null, olho: conta(como, viram),
      ...(e.olhar ? { olhar: { deitada: contra.some((x) => x.deitada), objeto: !disseram.length || sim * 2 === disseram.length ? null : sim * 2 > disseram.length } } : {}), ...(faltam.length ? { faltam } : {}) } }
  } catch { return { resposta: null, olho: conta('nenhum', []), custoUsd: 0 } }
}
