// KINEO-PROTAGONISTA-POR-STILL-1112 [CEO 11/12 16:01 (3b) e 16:05 (4): "o conserto do protagonista sem referência … o mais importante: 2 dos 3
// longos de hoje"]. Autópsia de f40a5486 e b6513e02 (assinante a70e1fd3): sem ficha e sem referência, cada bloco do Omni nasce de um still
// próprio (image-to-video) e cada still inventa o seu homem — o protagonista troca na virada de bloco.
// Conserto: o still do bloco 1 vira a REFERÊNCIA dos blocos 2+ (reference-to-video, mesmo preço por segundo na fal: US$ 0,0819/s a 720p;
// a imagem de referência entra como token de entrada, US$ 1,50 por milhão), mais a ficha curta do protagonista no texto (a descrição do juiz).
// Só quando: nenhum bloco tem referência; o bloco 1 tem still https; o juiz descreveu UM protagonista recorrente e disse que ele aparece na
// Parte 1. O bloco 1 fica como está. Se a fal recusar a referência (4xx), o despacho já volta ao still próprio do bloco (fallbackBlocoSemRef0612,
// que tira a linha "REFERENCES:" — por isso a cláusula entra por ÚLTIMO no cabeçalho). Puro: não chama rede.
import { GEMINI_OMNI_REF_MODEL_0212 } from './trialOmni0212'

export type ModoProtagonistaPorStill1112 = 'off' | 'internal' | 'public'
/** 'internal' (CEO 11/12, 30º envio: "NÃO entra 'public' sem prova" — os blocos 2 e 3 perdem o still próprio já aprovado pelo crítico e nascem
 * do texto com um still de CENA como referência; pode trocar o homem certo por cenário errado). Só a conta da casa até o render de prova
 * (35 s, sem personagem nomeado) dar nota 8+ com o mesmo homem; aí a CEO vira para 'public'. 'off' = o despacho de antes, byte a byte. */
export const PROTAGONISTA_POR_STILL_1112: ModoProtagonistaPorStill1112 = 'public' // KINEO-PROTAGONISTA-PUBLIC-1112 [CEO 11/12 19:12: PODE IR do kineo 3d 18:36 (FILA-DO-GPT 3344), filme da casa c093560e com o mesmo homem em 9 quadros, regra do dono 11/12: conserto nasce para todas as contas]
export const PROTAGONISTA_POR_STILL_VERSAO_1112 = 'protagonista_por_still_1112_v1'
export const PROTAGONISTA_POR_STILL_MAX_CHARS_1112 = 20_000 // = OMNI_PROMPT_MAX_CHARS

export function protagonistaPorStillLigado1112(modo: ModoProtagonistaPorStill1112 = PROTAGONISTA_POR_STILL_1112, casaExata = false): boolean {
  return modo === 'public' || (modo === 'internal' && casaExata)
}

export function clausulaDoStill1112(descricao: string): string {
  const d = String(descricao ?? '').replace(/\s+/g, ' ').trim().replace(/[.\s]+$/, '')
  return `REFERENCES: the person in the first reference image is the main character${d ? ` (${d})` : ''}; keep the exact same face, age, hair, skin tone and outfit in every shot where the main character appears. Use the reference image only for this person's identity, never for the setting, framing or lighting of this Part.`
}

type BlocoDespacho = { model: string; input: Record<string, unknown> }

// KINEO-PROTAGONISTA-VOLTA-1112 [VOLTA do kineo 3d 16:39 e 17:08; CEO 17:29] — (a) só com PROVA de que o protagonista está no still do bloco 1
// (o juiz lê o plano da cena de onde saiu esse still e responde main_character_in_still; na dúvida, recusa); (b) só PESSOA: animal, criatura,
// robô ou objeto ficam fora (o juiz responde main_character_is_person, e a descrição com nome de bicho também barra); (c) a troca guarda o
// pedido ORIGINAL de cada bloco (modelo e input, com o still inicial que o planejador escolheu) para o despacho voltar a ele na recusa 4xx.
const BICHO_OU_COISA_1112 = /\b(?:dog|puppy|collie|retriever|terrier|cat|kitten|horse|pony|cow|bull|pig|sheep|goat|bird|parrot|eagle|owl|chicken|duck|fish|shark|dolphin|whale|bear|wolf|fox|lion|tiger|monkey|ape|gorilla|rabbit|bunny|mouse|rat|hamster|squirrel|deer|elephant|giraffe|dragon|dinosaur|creature|robot|android|droid|car|truck|ship|boat|plane|toy|doll|puppet|statue)s?\b/i
export type ProtagonistaDoJuiz1112 = { descricao: string | null | undefined; naParte1: boolean; pessoa?: boolean; noStill?: boolean }

/** Devolve os blocos com o still do bloco 1 como referência dos blocos 2+, ou null quando não se aplica (o despacho de antes). */
export function blocosComStillDoProtagonista1112(
  blocos: readonly BlocoDespacho[],
  protagonista: ProtagonistaDoJuiz1112,
  opts: { modo?: ModoProtagonistaPorStill1112; casaExata?: boolean } = {},
): { blocos: BlocoDespacho[]; trocados: number[]; stillUrl: string; originais: Record<number, BlocoDespacho> } | null {
  if (!protagonistaPorStillLigado1112(opts.modo ?? PROTAGONISTA_POR_STILL_1112, opts.casaExata === true)) return null
  const descricao = String(protagonista.descricao ?? '').trim()
  if (!descricao || protagonista.naParte1 !== true || blocos.length < 2) return null
  if (protagonista.pessoa !== true || BICHO_OU_COISA_1112.test(descricao)) return null // KINEO-PROTAGONISTA-VOLTA-1112 (b) só pessoa
  if (protagonista.noStill !== true) return null // KINEO-PROTAGONISTA-VOLTA-1112 (a) sem prova de que ele está no still do bloco 1, não usa
  if (blocos.some((b) => Array.isArray(b.input.image_urls) && (b.input.image_urls as unknown[]).length > 0)) return null // já tem referência
  const still = typeof blocos[0].input.image_url === 'string' ? (blocos[0].input.image_url as string).trim() : ''
  if (!/^https:\/\/\S+$/.test(still)) return null
  const clausula = clausulaDoStill1112(descricao)
  const trocados: number[] = []
  const originais: Record<number, BlocoDespacho> = {} // KINEO-PROTAGONISTA-VOLTA-1112 (c)
  const novos = blocos.map((b, i) => {
    if (i === 0) return b
    const prompt = String(b.input.prompt ?? '')
    if (!prompt.trim() || /REFERENCES:/.test(prompt)) return b
    const [cabecalho, ...planos] = prompt.split('\n')
    const novoPrompt = [`${cabecalho.replace(/\s+$/, '')} ${clausula}`, ...planos].join('\n')
    if (novoPrompt.length > PROTAGONISTA_POR_STILL_MAX_CHARS_1112) return b
    const { image_url: _semStillProprio, ...resto } = b.input
    void _semStillProprio
    trocados.push(i)
    originais[i] = { model: b.model, input: { ...b.input } } // KINEO-PROTAGONISTA-VOLTA-1112 (c)
    return { model: GEMINI_OMNI_REF_MODEL_0212, input: { ...resto, prompt: novoPrompt, image_urls: [still] } }
  })
  return trocados.length ? { blocos: novos, trocados, stillUrl: still, originais } : null
}
