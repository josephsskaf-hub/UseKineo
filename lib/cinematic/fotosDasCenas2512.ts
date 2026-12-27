// KINEO-FOTOS-DAS-CENAS-2512 — a foto de cada cena chega ao gerador de vídeo.
//
// No filme em blocos com personagem, cada bloco recebia só a folha do rosto. As fotos das cenas, já pagas e já aprovadas pelo crítico, ficavam de fora, e o motor inventava pelo texto o lugar, a roupa e o objeto:
// no filme de teste de 25/12/2026 as quatro fotos mostravam o relógio certo, e o vídeo trocou o relógio. O motor aceita dez imagens de referência pelo mesmo preço por segundo.
//
// Aqui só o pedido, sem rede: a foto de cada cena do bloco entra depois das referências que já iam, e uma frase no cabeçalho diz de que plano ela é. Bloco sem referência (o que parte da foto de abertura, ou só do
// texto) não muda. Sem foto, sem endereço https ou sem espaço, o pedido sai letra por letra como antes.
export const FOTOS_DAS_CENAS_2512_VERSAO = 'fotos_das_cenas_2512_v1'
/** 'off' = nada muda. 'casa' = só pedido da conta da casa com fotos_2512: true, até um filme de prova. 'public' = todos. */
export type ModoFotosDasCenas2512 = 'off' | 'casa' | 'public'
export const FOTOS_DAS_CENAS_2512: ModoFotosDasCenas2512 = 'casa'
export const fotosDasCenasLigadas2512 = (casa: boolean, pedido: unknown, modo: ModoFotosDasCenas2512 = FOTOS_DAS_CENAS_2512): boolean => modo === 'public' || (modo === 'casa' && casa && pedido === true)

const IMAGENS_MAX = 10, PEDIDO_MAX = 20_000, ABRE = ' SCENE PHOTOS: ', FECHA = ' Each photo is a moment to bring to life, never a picture shown on screen.'
const lista = (n: readonly number[]) => (n.length === 1 ? `shot ${n[0]} looks` : `shots ${n.slice(0, -1).join(', ')} and ${n[n.length - 1]} look`)

/** O pedido de um bloco com as fotos das cenas dele. `planos` = os planos do bloco, na ordem; `cenas` = as cenas do filme, com a foto aprovada de cada uma. */
export function comFotosDasCenas2512(input: Record<string, unknown>, planos: ReadonlyArray<{ cenaIndice: number; foraDaFoto?: true /* PARTE-DO-AUTOR-2612 — o plano é de outra parte da cena, que a foto não mostra */ }>, cenas: ReadonlyArray<{ stillUrl?: string | null; fotoDeFora?: boolean /* KINEO-FOTOS-QUE-COMBINAM-2612 — a foto traz outro exemplar do objeto da história */ } | null | undefined>): Record<string, unknown> {
  const ja = Array.isArray(input.image_urls) ? (input.image_urls as unknown[]) : [], prompt = input.prompt
  if (!ja.length || typeof prompt !== 'string') return input
  const i = prompt.indexOf('\n'); if (i < 0) return input
  const porFoto = new Map<string, number[]>()
  planos.forEach((p, k) => { const cena = cenas[p.cenaIndice], url = p.foraDaFoto ? '' : cena?.fotoDeFora ? '' : cena?.stillUrl?.trim() ?? ''; if (/^https:\/\/\S+$/.test(url) && !ja.includes(url)) porFoto.set(url, [...(porFoto.get(url) ?? []), k + 1]) })
  const fotos = [...porFoto].slice(0, Math.max(0, IMAGENS_MAX - ja.length))
  if (!fotos.length) return input
  const objeto = /KEY OBJECT: wherever the ([a-z][a-z -]*) is seen it is the one in <IMAGE_REF_/.exec(prompt.slice(0, i))?.[1] // KINEO-FOTOS-QUE-COMBINAM-2612 — com a folha dele no pedido, o objeto vem dela, e a foto da cena só diz onde ele está
  const frase = `${ABRE}${fotos.map(([, n], k) => `<IMAGE_REF_${ja.length + k}> is how ${lista(n)}`).join('; ')}. In each of those shots match its photo for the place, the objects, the clothes and the light, and let the action written below move it. Faces${objeto ? ` and the ${objeto}` : ''} come only from the references above.${FECHA}`
  return prompt.length + frase.length > PEDIDO_MAX ? input : { ...input, prompt: prompt.slice(0, i) + frase + prompt.slice(i), image_urls: [...ja, ...fotos.map(([url]) => url)] }
}
/** O texto sem a frase das fotos, para as conferências que leem o plano. */
export function semFotosDasCenas2512(prompt: string): string {
  const a = prompt.indexOf(ABRE + '<IMAGE_REF_'), z = a < 0 ? -1 : prompt.indexOf(FECHA, a), linha = prompt.indexOf('\n')
  return a < 0 || z < 0 || (linha >= 0 && z > linha) ? prompt : prompt.slice(0, a) + prompt.slice(z + FECHA.length)
}
