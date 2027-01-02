export const NOMES_0201 = {
  muse2: 'Muse Video 2',
  pixverse7: 'PixVerse V7',
  kling45: 'Kling 4.5 Preview',
  happywan: 'Happy Wan',
  magi2: 'Magi 2',
} as const
export type Direto0201 = keyof typeof NOMES_0201
export type Motor0201 = 'gemini' | Direto0201
export const MOTOR_DO_FILME_0201: { padrao: Motor0201; casa: Motor0201 } = { padrao: 'gemini', casa: 'muse2' }

export function nomePadrao0201(omni: string) {
  const k = MOTOR_DO_FILME_0201.padrao
  return k === 'gemini' ? omni : NOMES_0201[k]
}

export function ordemCurta0201(omni: string, idioma: 'en' | 'pt' | 'fr' | 'de') {
  const primeiro = nomePadrao0201(omni)
  const reserva = primeiro === omni ? 'Kling 4.0' : omni
  switch (idioma) {
    case 'pt': return `${primeiro} primeiro, com ${reserva} como reserva`
    case 'fr': return `${primeiro} en premier, puis ${reserva} en secours`
    case 'de': return `zuerst ${primeiro}, bei Bedarf ${reserva}`
    default: return `${primeiro} first, with ${reserva} as backup`
  }
}
