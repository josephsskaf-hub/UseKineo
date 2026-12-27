// KINEO-FOTOS-QUE-COMBINAM-2612 — as fotos que vão ao gerador de vídeo mostram a mesma pessoa e o mesmo objeto.
//
// O defeito (pilotos de 26/12): o gerador obedeceu às fotos das cenas (KINEO-FOTOS-DAS-CENAS-2512), e as fotos não combinavam entre si, porque cada uma foi feita sozinha. O gravador de rolo saiu deitado numa, em
// pé noutra e de madeira na terceira; a folha da personagem saiu com cabelo grande, o texto pedia curto, e cada foto obedeceu a um dos dois; e uma foto nasceu girada 90 graus.
//   1 · O OBJETO GANHA UMA FOLHA. Uma foto dele sozinho, pela ficha de sempre (objetoDaHistoria2512.ts), que vai em toda foto de cena que o mostra e em todo bloco de vídeo que o mostra. Mostrar não é só dizer o
//       nome: em "she rewinds the tape" o gravador está na mão dela. Vale a cena que a leitura do objeto apontou, e a foto em que o crítico o viu. A foto que o mostra e não nasceu da folha traz outro: não vai ao
//       gerador de vídeo, e o bloco dela leva a folha.
//   2 · A FOLHA DA PESSOA BATE COM O TEXTO. O juiz da folha (juizDaFolha2411.ts) mede cabelo, idade e roupa e manda refazer UMA vez. Reprovou de novo: a ficha em texto passa a descrever a folha que ficou.
//   3 · FOTO DEITADA NÃO PASSA (criticoStill.ts, o campo `olhar`).
// Custo: no máximo DUAS imagens a mais por filme (a folha do objeto e uma folha refeita) e meia dúzia de leituras baratas: até US$ 0,06. Tudo corre ao lado das fotos-base, e qualquer falha = o filme de antes.
import { chamarCritico, type ChamadaDoCritico, type EntradaCritico, type RelatoCriticoStill } from '@/lib/cinematic/criticoStill'
import { fichaDaFolha2612, type EixoDaAparencia2612 } from '@/lib/cinematic/aparenciaDaFolha2612'
import { lerAncorasDaFolha } from '@/lib/cinematic/elencoTrava'
import { PERSONAGEM_FOLHA_USD, PERSONAGEM_STILL_USD, type FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { comFotosDasCenas2512 } from '@/lib/cinematic/fotosDasCenas2512'
import { descricaoParaOJuiz, julgarAFolha, lerAFolha, type ChamadaDaFolha, type RelatoDaFolha } from '@/lib/cinematic/juizDaFolha2411'
import { FOLHA_NA_FOTO_2612, comFolhaDoObjeto2612, comObjeto2512, objetoNaFoto2612, type ObjetoDaHistoria2512 } from '@/lib/cinematic/objetoDaHistoria2512'
import { cenaDeRisco, ROUPA_CLAUSULA, vestirPrompt } from '@/lib/safety/nudityPolicy'

export const FOTOS_QUE_COMBINAM_2612_VERSAO = 'fotos_que_combinam_2612_v1'
export const FOTOS_QUE_COMBINAM_EVENTO_2612 = 'fotos_que_combinam_2612'
/** 'off' = nada muda. 'casa' = só a conta da casa, até um filme de prova. 'public' = todos. Vale só no pedido em que as fotos das cenas ou a trava do objeto já valem: sozinha, não liga nada. */
export type ModoFotosQueCombinam2612 = 'off' | 'casa' | 'public'
export const FOTOS_QUE_COMBINAM_2612: ModoFotosQueCombinam2612 = 'casa'
export const fotosQueCombinamLigadas2612 = (casa: boolean, vale: { fotos: boolean; objeto: boolean }, modo: ModoFotosQueCombinam2612 = FOTOS_QUE_COMBINAM_2612): boolean => (modo === 'public' || (modo === 'casa' && casa)) && (vale.fotos || vale.objeto)

/** O teto do filme: quantas imagens a mais ele pode pagar. A folha do objeto usa uma; as que sobram refazem a folha de quem não bateu, o protagonista primeiro. */
export const IMAGENS_A_MAIS_2612 = 2
/** FLUX dev em pé: 0,59 MP, cobrado como 1 MP (o mesmo número da sonda da folha). */
export const IMAGEM_USD_2612 = 0.025
/** O pedido da folha refeita: a correção entra logo depois da descrição da pessoa, antes da pose. */
export const folhaRefeita2612 = (prompt: string, instrucao: string): string => { const i = prompt.indexOf('Full body visible'), x = instrucao.trim(); return i < 0 ? `${prompt} ${x}` : `${prompt.slice(0, i)}${x} ${prompt.slice(i)}` }
/** De quem é a imagem a mais: os nomes que podem ter a folha refeita neste filme. */
export const quemRefaz2612 = (elenco: ReadonlyArray<Pick<FichaDePersonagem, 'nome' | 'protagonista'>>, comObjeto: boolean): Set<string> =>
  new Set([...elenco].sort((a, b) => Number(b.protagonista) - Number(a.protagonista)).slice(0, IMAGENS_A_MAIS_2612 - (comObjeto ? 1 : 0)).map((f) => f.nome))

// ═══ 1. A folha do objeto ═══
/** O pedido da folha do objeto. O texto vai inteiro ao gerador de imagem (folhaDoObjetoServer2612.ts), sem frase nenhuma que fale de gente. */
export function promptDaFolhaDoObjeto2612(o: Pick<ObjetoDaHistoria2512, 'nome' | 'visual'>, lookPhrase: string): string {
  return `Object reference sheet, exactly one object, alone, nothing else: ${o.visual}. The whole ${o.nome} is in view, resting the way it is normally used, seen from the front at a slight angle, centered, every main part easy to see, plain light grey studio background, soft even lighting, `
    + `${lookPhrase.replace(/\s+/g, ' ').trim() || 'photorealistic, ultra-detailed'}, sharp focus, no text, no letters, no watermark, no logo, one single frame, no split screen, no collage`
}
export interface FolhaDoObjeto2612 { url: string | null; motivo: 'ok' | 'sem_imagem' | 'sem_leitura' | 'reprovada'; problemas: string[]; custoUsd: number }
/** O que faz uma folha de objeto estragar o filme inteiro: outra coisa, gente nela, mais de um, ou deitada. Letra miúda no mostrador e "flutuando" no fundo liso não contam. */
const ESTRAGA = new Set(['sujeito', 'pessoa', 'anatomia', 'quantidade'])
/** Uma imagem e um olhar. Não refaz: reprovou, falhou ou ninguém olhou = o filme segue sem ela, como antes. Nunca lança. */
export async function fazerFolhaDoObjeto2612(o: ObjetoDaHistoria2512, prompt: string, deps: { gerar: (prompt: string) => Promise<string | null>; olhar?: (e: EntradaCritico, url: string) => Promise<ChamadaDoCritico> }): Promise<FolhaDoObjeto2612> {
  const url = await deps.gerar(prompt).catch(() => null)
  if (!url || !/^https:\/\/\S+$/.test(url)) return { url: null, motivo: 'sem_imagem', problemas: [], custoUsd: IMAGEM_USD_2612 }
  const e: EntradaCritico = { indice: 0, url, mostra: `One ${o.nome} alone on a plain studio background: ${o.visual}.`, fala: '', prompt: 'No people, no human figures and no faces anywhere in this shot.', seed: 0, umSo: o.nome, olhar: {} }
  const r = await (deps.olhar ?? ((x, u) => chamarCritico(x, u, { timeoutMs: 6_000 })))(e, url).catch(() => null), custoUsd = Math.round((IMAGEM_USD_2612 + (r?.custoUsd ?? 0)) * 1e4) / 1e4
  if (!r || (r.veredito !== 'PASS' && r.veredito !== 'FAIL')) return { url: null, motivo: 'sem_leitura', problemas: [], custoUsd }
  const problemas = [...r.problemas.filter((p) => ESTRAGA.has(p)), ...(r.olhar?.deitada ? ['deitada'] : [])]
  return problemas.length ? { url: null, motivo: 'reprovada', problemas, custoUsd } : { url, motivo: 'ok', problemas: [], custoUsd }
}
/** O pedido da foto de uma cena que leva a folha do objeto como ÚLTIMA imagem. O texto da casa falava de "the reference image" quando havia uma só: agora diz que as pessoas são as primeiras.
 *  A frase da roupa (KINEO-FILTRO-NUDEZ-3011) entra aqui: a fila da fal só a põe em pedido de até 2.500 letras, e com a frase do objeto este passa disso. O teto é de outro gerador; este aceita. */
export function fotoComFolhaDoObjeto2612(prompt: string, o: Pick<ObjetoDaHistoria2512, 'nome'>, pessoas: number): string {
  const primeiras = pessoas > 1 ? `first ${pessoas} reference images` : 'first reference image'
  const limpo = vestirPrompt(prompt).prompt, vestido = cenaDeRisco(limpo) && !limpo.includes(ROUPA_CLAUSULA) ? `${limpo} ${ROUPA_CLAUSULA}` : limpo
  return vestido.replace('the character shown in the reference image:', `the character shown in the ${primeiras}:`).replace('The reference image is only a character sheet:', 'The first reference image is only a character sheet:')
    .replace(/The (\d+) reference images are separate character sheets:/, 'The first $1 reference images are separate character sheets:')
    + ` ${FOLHA_NA_FOTO_2612} it is the ${o.nome} of this story, photographed alone. Wherever the ${o.nome} or a part of it shows in this picture, it is that same one: its make, shape, parts, colours and materials come from that image, and only its place in the frame, its size and the light on it change. When it shows, draw it inside the scene; never paste that image or its plain background.`
}
/** Em que cenas o objeto está (0 = a primeira): pelo texto, pela leitura dele, ou pelo olho do crítico na foto (o gravador que ninguém pediu, na mão dela). 'outro' = a foto que iria ao gerador de vídeo o mostra e
 *  não nasceu da folha dele: traz outro, e fica de fora. O bloco dessas cenas leva a folha do objeto, cite o texto ou não: sem ela, o gerador inventaria mais um. */
export function objetoNasCenas2612(a: { textos: readonly string[]; fotos: ReadonlyArray<string | null | undefined>; objeto: ObjetoDaHistoria2512; daFolha: ReadonlySet<string>; relatos: ReadonlyArray<Pick<RelatoCriticoStill, 'cena' | 'tentativas'>> }): Map<number, 'ele' | 'outro'> {
  const onde = new Map<number, 'ele' | 'outro'>()
  a.textos.forEach((texto, i) => {
    const url = a.fotos[i]?.trim(), viu = a.relatos.some((r) => r.cena === i + 1 && r.tentativas.some((t) => t.olhar?.objeto === true && (!url || t.url === url)))
    if (viu || objetoNaFoto2612(texto, a.objeto)) onde.set(i, url && !a.daFolha.has(url) ? 'outro' : 'ele')
  })
  return onde
}

// ═══ 2. A folha da pessoa ═══
/** `lida` = a folha que entrou; `url` = a que segue no filme; `ficha` = a ficha nova, só quando o texto teve de acompanhar a folha. */
export interface FolhaConferida2612 { lida: string; url: string; ficha: FichaDePersonagem | null; eixos: EixoDaAparencia2612[]; relato: RelatoDaFolha | null }
export async function conferirFolha2612(a: { ficha: FichaDePersonagem; url: string; filmeFotorreal: boolean; lookPhrase: string; refaz: boolean }, deps: {
  gerar: (instrucao: string) => Promise<string | null>; ler?: (descricao: string, url: string) => Promise<ChamadaDaFolha>; ancoras?: typeof lerAncorasDaFolha
}): Promise<FolhaConferida2612> {
  const como = { lida: a.url, url: a.url, ficha: null, eixos: [], relato: null }
  try {
    const j = await julgarAFolha({ ficha: a.ficha, url: a.url, filmeFotorreal: a.filmeFotorreal, lookPhrase: a.lookPhrase, aparencia: true },
      { ler: deps.ler ?? ((descricao, url) => lerAFolha(descricao, url, { forma: 'off', aparencia: a.ficha.tipo === 'humano' })), gerar: deps.gerar, podeRefazer: () => a.refaz })
    if (j.url) return { ...como, url: j.url, relato: j.relato }
    if (!j.ficou) return { ...como, relato: j.relato } // ninguém leu: a folha de antes, sem mexer no texto
    // nenhuma das duas serviu: segue a menos errada, e o texto passa a dizer o que ela mostra. Desenho num filme de foto, duas pessoas ou nenhuma não se conserta com texto: segue como antes
    const { url, leitura, veredito } = j.ficou, daRoupa = veredito.tracos === 'traco' && leitura.tracos.some((t) => t.categoria === 'clothing' && veredito.ausentes.includes(t.traco))
    const eixos: EixoDaAparencia2612[] = [...(veredito.aparencia ?? []).map((x) => x.eixo), ...(daRoupa ? ['roupa' as const] : [])]
    // a roupa que se vê: a leitura de âncoras de sempre, sem dizer a ela a roupa que o texto pedia
    const lida = daRoupa ? (await (deps.ancoras ?? lerAncorasDaFolha)({ ...a.ficha, canonica: `${a.ficha.nome}, a person` }, url).catch(() => null))?.roupa : null
    // a peça do texto que a folha mostra e a leitura não citou continua no texto: o fone que ela usa na história não some porque a calça saiu de outra cor
    const nucleo = (t: string) => (t.split(/\s+with\s+/i)[0].match(/[\p{L}-]+$/u)?.[0] ?? t).toLowerCase(), ficam = leitura.tracos.filter((t) => t.categoria === 'clothing' && t.visivel !== 'no' && !String(lida ?? '').toLowerCase().includes(nucleo(t.traco))).map((t) => t.traco)
    const roupa = lida ? [lida, ...ficam].join(', ') : null
    const canonica = fichaDaFolha2612(a.ficha.canonica, descricaoParaOJuiz(a.ficha), eixos, leitura.aparencia, roupa)
    return { ...como, url, ficha: canonica === a.ficha.canonica ? null : { ...a.ficha, canonica }, eixos, relato: j.relato }
  } catch { return como }
}

/** O que o evento e o registro do filme guardam: só códigos e números, nunca texto nem endereço. */
export function relatoDasFotos2612(a: { objeto: FolhaDoObjeto2612 | null; pessoas: readonly FolhaConferida2612[]; fotos: ReadonlyArray<string | null | undefined>; daFolha: ReadonlySet<string>; onde: ReadonlyMap<number, 'ele' | 'outro'> | null; relatos: ReadonlyArray<Pick<RelatoCriticoStill, 'cena' | 'tentativas'>>; /** os do caminho com personagem, em que a foto refeita custa mais */ comPessoa?: ReadonlyArray<Pick<RelatoCriticoStill, 'cena' | 'tentativas'>> }) {
  // a foto refeita porque nasceu deitada: fora do teto desta peça, contada à parte
  const refeitas = (rs: ReadonlyArray<Pick<RelatoCriticoStill, 'cena' | 'tentativas'>>) => rs.reduce((s, r) => s + r.tentativas.filter((t, i) => i > 0 && t.origem === 'regerada' && r.tentativas[i - 1].olhar?.deitada === true).length, 0), todas = refeitas(a.relatos), caras = refeitas(a.comPessoa ?? [])
  // a estimativa do juiz conta a folha refeita a US$ 0,015; aqui vale o que a fal cobra
  const daPessoa = (r: RelatoDaFolha | null) => { const usd = r?.custo_usd ?? 0; return usd >= PERSONAGEM_FOLHA_USD ? { refez: true, usd: usd - PERSONAGEM_FOLHA_USD + IMAGEM_USD_2612 } : { refez: false, usd } }
  const pessoas = a.pessoas.map((p) => ({ ...daPessoa(p.relato), passou: p.relato?.serve === true, trocou: p.url !== p.lida, eixos: p.eixos, texto_acompanhou: p.ficha !== null, tracos: p.relato?.tracos ?? null, meio: p.relato?.meio ?? null, na_1a: p.relato?.aparencia_1 ?? [] }))
  return {
    versao: FOTOS_QUE_COMBINAM_2612_VERSAO, folha_do_objeto: a.objeto?.motivo ?? null, folha_do_objeto_problemas: a.objeto?.problemas ?? [], pessoas: pessoas.map(({ usd: _usd, ...p }) => p),
    cenas_com_o_objeto: [...(a.onde?.keys() ?? [])].map((i) => i + 1), fotos_com_a_folha: a.fotos.flatMap((f, i) => (f && a.daFolha.has(f) ? [i + 1] : [])), fotos_de_fora: a.fotos.flatMap((_f, i) => (a.onde?.get(i) === 'outro' ? [i + 1] : [])),
    fotos_deitadas: a.relatos.flatMap((r) => r.tentativas.filter((t) => t.olhar?.deitada).map(() => r.cena)), deitadas_refeitas: todas, custo_das_deitadas_usd: Math.round((caras * PERSONAGEM_STILL_USD + (todas - caras) * IMAGEM_USD_2612) * 1e4) / 1e4,
    imagens_a_mais: (a.objeto ? 1 : 0) + pessoas.filter((p) => p.refez).length, custo_a_mais_usd: Math.round(((a.objeto?.custoUsd ?? 0) + pessoas.reduce((s, p) => s + p.usd, 0)) * 1e4) / 1e4,
  }
}

// ═══ O ensaio sem gasto ═══
/** Um endereço que não existe: no ensaio nenhuma imagem é feita, e ele mostra onde cada uma entraria. */
export const imagemDoEnsaio2612 = (nome: string): string => `https://ensaio.invalid/${nome.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.jpg`
/** O pedido de cada bloco como ele iria ao gerador de vídeo, com as referências na ordem do envio, e as fotos que ficariam de fora. */
export function ensaioDasFotos2612(a: {
  blocos: ReadonlyArray<{ prompt: string; planos: ReadonlyArray<{ cenaIndice: number }> }>; pessoas: ReadonlyArray<{ nome: string; url: string }>; objeto: ObjetoDaHistoria2512 | null; textos: readonly string[]; comPessoa: ReadonlySet<number>; fotosDasCenas: boolean
}): { fotos: Array<{ cena: number; com_a_folha_do_objeto: boolean; vai_ao_motor: boolean }>; blocos: Array<{ prompt: string; imagens: string[] }> } {
  const folha = a.objeto ? imagemDoEnsaio2612(`folha do objeto ${a.objeto.nome}`) : null
  const cenas = a.textos.map((t, i) => { const mostra = objetoNaFoto2612(t, a.objeto), daFolha = mostra && a.comPessoa.has(i); return { stillUrl: imagemDoEnsaio2612(`foto da cena ${i + 1}`), fotoDeFora: mostra && !daFolha, daFolha, mostra } })
  const rotulo = new Map<string, string>([...a.pessoas.map((p): [string, string] => [p.url, `folha: ${p.nome}`]), ...(folha && a.objeto ? [[folha, `folha do objeto: ${a.objeto.nome}`] as [string, string]] : []), ...cenas.map((c, i): [string, string] => [c.stillUrl, `foto da cena ${i + 1}`])])
  return {
    fotos: cenas.map((c, i) => ({ cena: i + 1, com_a_folha_do_objeto: c.daFolha, vai_ao_motor: a.fotosDasCenas && !c.fotoDeFora })),
    blocos: a.blocos.map((b) => {
      const comTexto = comFolhaDoObjeto2612({ prompt: comObjeto2512(b.prompt, a.objeto), image_urls: a.pessoas.map((p) => p.url) }, a.objeto, folha, b.planos.some((p) => cenas[p.cenaIndice]?.mostra)), r = a.fotosDasCenas ? comFotosDasCenas2512(comTexto, b.planos, cenas) : comTexto
      return { prompt: String(r.prompt), imagens: (r.image_urls as string[]).map((u) => rotulo.get(u) ?? u) }
    }),
  }
}
