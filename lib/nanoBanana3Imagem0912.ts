// KINEO-NANO-BANANA-3-0912 — Nano Banana 3 (Google, na fal desde 08/12/2026) no gerador de imagem, atrás de chave.
//
// Pedido da CEO (09/12): pôr o motor novo no /images para a casa testar e depois abrir. A chave NASCE 'internal': só a conta
// da casa EXATA (contaDaCasaExata em lib/internalAccounts) recebe o Nano Banana 3 quando escolhe "Nano Banana Pro"; todo o
// resto segue byte a byte no fal-ai/nano-banana-pro (e no /edit com foto). 'off' = ninguém; 'public' = todos.
//
// Schema conferido por URL em 09/12 (llms.txt e openapi da fila de google/nano-banana-3 e google/nano-banana-3/edit):
//   entrada: prompt (obrigatório), image_urls (só no /edit), aspect_ratio ('auto' | '1:1' | '16:9' | '9:16' | …),
//            num_images (1–4), resolution ('1K' padrão | '2K' | '4K' | '8K'), limit_generations (padrão true), output_format,
//            thinking_level, safety_tolerance… — saída: { images: [{ url, content_type, file_name }], description }.
//   cobrança por token: US$ 1,764/M entrada, US$ 35,294/M saída de imagem, US$ 8,823/M saída de texto/raciocínio.
//   A resolução muda muito o custo: aqui é SEMPRE '1K' (nunca 2K/4K/8K) e sempre 1 imagem.
// Preço em créditos: o MESMO do Nano Banana Pro (a rota segue lendo imageCreditCost('nanobanana')); nada de preço aqui.
// Selo honesto: quando ele é o usado, a linha da galeria e o evento gravam 'nanobanana3' e a tela mostra "Nano Banana 3".
//
// Módulo PURO (sem import): o guardião scripts/test-nano-banana-3-0912.mjs transpila e executa.

export type ModoNanoBanana3 = 'internal' | 'public' | 'off'

/** A chave. 'internal' = só a conta da casa exata. */
export const NANO_BANANA_3_MODE: ModoNanoBanana3 = 'internal'

export const NANO_BANANA_3_SLUG = 'google/nano-banana-3'
export const NANO_BANANA_3_EDIT_SLUG = 'google/nano-banana-3/edit'
/** O que vai para images.model e para os eventos quando ele é o motor real. */
export const NANO_BANANA_3_MODEL_KEY = 'nanobanana3'
export const NANO_BANANA_3_LABEL = 'Nano Banana 3'
/** O motor que ele substitui na escolha da pessoa (o cartão "Nano Banana Pro" do /images). */
export const NANO_BANANA_3_SUBSTITUI = 'nanobanana'
export const NANO_BANANA_3_RESOLUTION = '1K'
/** Mesma instrução de identidade do Pro com foto (lib/imageReference.ts IDENTITY_INSTRUCTION; o guardião confere a igualdade). */
export const NANO_BANANA_3_IDENTITY_INSTRUCTION = 'Keep the exact face and identity of the person in the reference photo(s).'

export function nanoBanana3Ligado(modo: ModoNanoBanana3 = NANO_BANANA_3_MODE, casaExata = false): boolean {
  if (modo === 'public') return true
  if (modo === 'internal') return casaExata === true
  return false
}

/** Só troca quando a pessoa escolheu o Nano Banana Pro e a chave está ligada para ela. Outro motor nunca muda. */
export function usaNanoBanana3(args: { modelKey: string; casaExata: boolean; modo?: ModoNanoBanana3 }): boolean {
  return args.modelKey === NANO_BANANA_3_SUBSTITUI && nanoBanana3Ligado(args.modo ?? NANO_BANANA_3_MODE, args.casaExata === true)
}

function aspectoNb3(size: string): '1:1' | '16:9' | '9:16' {
  return size === 'square_hd' ? '1:1' : size === 'landscape_16_9' ? '16:9' : '9:16'
}

/** Corpo do google/nano-banana-3 (texto → imagem). */
export function buildNanoBanana3Input(prompt: string, size: string): Record<string, unknown> {
  return {
    prompt,
    aspect_ratio: aspectoNb3(size),
    num_images: 1,
    resolution: NANO_BANANA_3_RESOLUTION,
    limit_generations: true,
  }
}

/** Corpo do google/nano-banana-3/edit (com as fotos da própria conta, URLs assinadas pelo servidor). */
export function buildNanoBanana3EditInput(prompt: string, size: string, imageUrls: string[]): Record<string, unknown> {
  return {
    prompt: `${prompt.trim()}\n\n${NANO_BANANA_3_IDENTITY_INSTRUCTION}`,
    image_urls: imageUrls,
    aspect_ratio: aspectoNb3(size),
    num_images: 1,
    resolution: NANO_BANANA_3_RESOLUTION,
    limit_generations: true,
  }
}

/** Nome do motor para a tela a partir do que a galeria gravou (só o que não está no catálogo público). */
export function rotuloMotorImagemGravado(model: string | null | undefined): string | null {
  return model === NANO_BANANA_3_MODEL_KEY ? NANO_BANANA_3_LABEL : null
}
