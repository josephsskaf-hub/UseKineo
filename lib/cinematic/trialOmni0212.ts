// KINEO-TRIAL-OMNI-0212 [dono 02/12 ~00h50: "o filme grátis de 15 s sai do h3_max_turbo e vai 100% para o Gemini Omni Flash 1.2"; fallback SÓ em erro
// ou queda de API do Gemini] — módulo PURO, sem import (a camada do claim, a rota de status e o nome público do motor leem sem levar nada junto).
//   · Antes: o Gemini só entrava no filme grátis com foto de referência admitida (kling/v4/reference-to-video → google/gemini-omni-flash/v1.2/reference-to-video);
//     sem a foto, o pedido ia ao Kling 4 i2v/t2v e, no prazo ou na falha do Kling 4, à reserva MiniMax H3 Turbo.
//   · Agora ('on'): o MESMO pedido do Kling 4 já montado vira o do Gemini também sem a foto — i2v (a imagem-chave aprovada como 1º quadro) e t2v. A entrada
//     EXATA do Kling 4 fica guardada no claim só para a queda, que acontece SÓ com erro de API (recusa no envio, FAILED/422 provado, ou a API fora do ar
//     depois do prazo). Passar do prazo com a fal respondendo "na fila"/"rodando" NÃO troca de motor: espera.
//   · 'off' = o roteamento de antes, byte a byte (só a referência vai ao Gemini).
// Schema e preço lidos na fal em 02/12 (fal.ai/api/models?keywords=gemini-omni, /api/openapi/queue/openapi.json?endpoint_id=…, /llms.txt):
//   text-to-video  { prompt (≤ 20000), aspect_ratio '16:9'|'9:16', resolution '360p'|'720p'|'1080p'|'4k', duration inteiro 3–15 }
//   image-to-video { prompt, image_url (1º quadro), end_image_url opcional (com ele, no máximo 10 s), aspect_ratio, resolution, duration 3–15 }
//   US$ 0,0819 por segundo a 720p nos três endpoints v1.2 (+ US$ 1,50 por milhão de tokens de entrada): 15 s = US$ 1,2285.
export type ModoTrialOmni0212 = 'off' | 'on'
export const TRIAL_OMNI_0212: ModoTrialOmni0212 = 'on'
export const TRIAL_OMNI_0212_VERSAO = 'trial_omni_0212_v1'
export const GEMINI_OMNI_REF_MODEL_0212 = 'google/gemini-omni-flash/v1.2/reference-to-video' // = GEMINI_OMNI_REF_MODEL (lib/cinematic/geminiNaEsteira2511)
export const GEMINI_OMNI_I2V_MODEL = 'google/gemini-omni-flash/v1.2/image-to-video'
export const GEMINI_OMNI_T2V_MODEL = 'google/gemini-omni-flash/v1.2/text-to-video'
/** Os três endpoints do Gemini que o filme grátis pode usar (o claim, a queda e a rota de status aceitam só estes). */
export const MODELOS_GEMINI_DO_GRATIS: readonly string[] = [GEMINI_OMNI_REF_MODEL_0212, GEMINI_OMNI_I2V_MODEL, GEMINI_OMNI_T2V_MODEL]
export const ehModeloGeminiDoGratis = (model: unknown): boolean => typeof model === 'string' && MODELOS_GEMINI_DO_GRATIS.includes(model)
/** Os pedidos do Kling 4 grátis que a queda pode reenviar (a entrada EXATA guardada no nascimento). */
export const MODELOS_KLING4_DA_QUEDA: readonly string[] = ['kling/v4/reference-to-video', 'kling/v4/image-to-video', 'kling/v4/text-to-video']

export type RotaDoGratis0212 = 'gemini_ref' | 'gemini_i2v' | 'gemini_t2v' | 'kling4'
/** Para onde vai o filme grátis que nasceu com este pedido do Kling 4. 'off' = só a referência no Gemini (o de antes). */
export function rotaDoGratis0212(modo: ModoTrialOmni0212, kling4Model: unknown): RotaDoGratis0212 {
  if (kling4Model === 'kling/v4/reference-to-video') return 'gemini_ref'
  if (modo !== 'on') return 'kling4'
  if (kling4Model === 'kling/v4/image-to-video') return 'gemini_i2v'
  if (kling4Model === 'kling/v4/text-to-video') return 'gemini_t2v'
  return 'kling4'
}
