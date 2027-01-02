export const MOTORES_0201 = {
  muse2: { nome: 'Muse Video 2', modelo: 'meta/muse-video-2/image-to-video', micros: 80000 },
  pixverse7: { nome: 'PixVerse V7', modelo: 'pixverse/v7/image-to-video', micros: 71040 },
  kling45: { nome: 'Kling 4.5 Preview', modelo: 'kling/v4.5-preview/image-to-video', micros: 246000 },
  happywan: { nome: 'Happy Wan', modelo: 'alibaba/happy-wan/image-to-video', micros: 100000 },
  magi2: { nome: 'Magi 2', modelo: 'sand-ai/magi-2/image-to-video', micros: 100000 },
} as const
export type Direto0201 = keyof typeof MOTORES_0201
export type Motor0201 = 'gemini' | Direto0201
export const MOTOR_DO_FILME_0201: { padrao: Motor0201; casa: Motor0201 } = { padrao: 'gemini', casa: 'muse2' }

export function direto0201(x: unknown): x is Direto0201 {
  return typeof x === 'string' && Object.hasOwn(MOTORES_0201, x)
}
export function escolher0201(casa: boolean, pedido?: unknown, voz?: { voice_mode?: unknown; own_voiceover?: unknown; use_cloned_voice?: unknown }): Motor0201 | null {
  if (pedido !== undefined && !(casa && (pedido === 'gemini' || direto0201(pedido)))) return null
  // A voz dos personagens é gravada pelo próprio motor.
  if (voz?.voice_mode === 'characters' || voz?.own_voiceover === true || voz?.use_cloned_voice === true) return 'gemini'
  return pedido ?? (casa ? MOTOR_DO_FILME_0201.casa : MOTOR_DO_FILME_0201.padrao)
}
export function peloModelo0201(modelo: string) {
  return (Object.keys(MOTORES_0201) as Direto0201[]).find(k => MOTORES_0201[k].modelo === modelo)
}
export function nomePadrao0201(omni: string) {
  const k = MOTOR_DO_FILME_0201.padrao
  return k === 'gemini' ? omni : MOTORES_0201[k].nome
}
export function custoComReserva0201(marca: unknown, selo: Record<string, unknown> | null) {
  const origem = (marca as { origem_0201?: { motor?: unknown; custo_usd?: number } })?.origem_0201
  if (!selo || !origem || !direto0201(origem.motor) || !origem.custo_usd || typeof selo.cost_usd !== 'number') return selo
  const adicional = custo0201(origem.motor)
  return { ...selo, motor_inicial: origem.motor, custo_inicial_usd: adicional,
    cost_usd: Math.round((selo.cost_usd + adicional) * 1e6) / 1e6 }
}
export const custo0201 = (k: Direto0201) => MOTORES_0201[k].micros * 15 / 1e6
export function entradaDireta0201(k: Direto0201, foto: string, prompt: string, aspect_ratio: '9:16' | '16:9') {
  const base = { prompt, duration: 15 }
  const hd = { ...base, resolution: '720p' }
  switch (k) {
    case 'muse2': return { ...hd, image_url: foto, aspect_ratio }
    case 'pixverse7': return { ...hd, image_url: foto, generate_audio_switch: true }
    case 'kling45': return { ...base, resolution: '1080p', start_image_url: foto }
    case 'happywan': return { ...hd, start_image_url: foto, aspect_ratio, audio: true }
    case 'magi2': return { ...base, image_url: foto, aspect_ratio, generate_audio: true, enable_prompt_expansion: false }
  }
}
