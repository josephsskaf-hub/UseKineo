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
export const PROTAGONISTA_POR_STILL_1112: ModoProtagonistaPorStill1112 = 'internal'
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

/** Devolve os blocos com o still do bloco 1 como referência dos blocos 2+, ou null quando não se aplica (o despacho de antes). */
export function blocosComStillDoProtagonista1112(
  blocos: readonly BlocoDespacho[],
  protagonista: { descricao: string | null | undefined; naParte1: boolean },
  opts: { modo?: ModoProtagonistaPorStill1112; casaExata?: boolean } = {},
): { blocos: BlocoDespacho[]; trocados: number[]; stillUrl: string } | null {
  if (!protagonistaPorStillLigado1112(opts.modo ?? PROTAGONISTA_POR_STILL_1112, opts.casaExata === true)) return null
  const descricao = String(protagonista.descricao ?? '').trim()
  if (!descricao || protagonista.naParte1 !== true || blocos.length < 2) return null
  if (blocos.some((b) => Array.isArray(b.input.image_urls) && (b.input.image_urls as unknown[]).length > 0)) return null // já tem referência
  const still = typeof blocos[0].input.image_url === 'string' ? (blocos[0].input.image_url as string).trim() : ''
  if (!/^https:\/\/\S+$/.test(still)) return null
  const clausula = clausulaDoStill1112(descricao)
  const trocados: number[] = []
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
    return { model: GEMINI_OMNI_REF_MODEL_0212, input: { ...resto, prompt: novoPrompt, image_urls: [still] } }
  })
  return trocados.length ? { blocos: novos, trocados, stillUrl: still } : null
}
