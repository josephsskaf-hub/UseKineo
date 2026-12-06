// Applies only to generated visual directions. The customer's spoken copy stays verbatim.
export const STUDIO_ADS_ETIQUETA_0612 = false
const photoRule = 'Match the product photo. Keep existing logos and lettering exactly. Plain unbranded surfaces stay plain: no new sticker, paper label, printed tag or lettering.'

export function productSurfaceStill(prompt: string) {
  if (!STUDIO_ADS_ETIQUETA_0612) return prompt
  return prompt.replaceAll('and its printed label', 'and any markings present in the photo')
    .replaceAll('The real label remains', 'Any original label remains') + '\n' + photoRule
}

const originalLock = 'Chosen still: same ONE adult, outfit, scene and whole real product, label unchanged. Own attached hands, five fingers. No invented branding/text/split screen. Product in frame.'
const guardedLock = 'Chosen still: same adult, clothes, scene, whole item in frame. Own hands, five fingers; no split. Keep original marks. Blank areas stay plain: no new sticker, paper label, printed tag or lettering.'

export function productSurfaceShot(prompt: string, fit: (text: string, max: number) => string) {
  if (!STUDIO_ADS_ETIQUETA_0612) return Array.from(prompt).slice(0,512).join('')
  const split = prompt.indexOf('Person on camera says ONLY')
  const direction = (split < 0 ? prompt : prompt.slice(0,split)).trim()
  const speech = split < 0 ? '' : ' '+prompt.slice(split)
  const action = direction.replace(originalLock,'').trim()
    .replace('Label faces camera, no reveal turn. Whole label above56%', 'No reveal turn. Keep original front above56%')
  const available = 512 - Array.from(guardedLock+' '+speech).length
  if (available <= 0) {
    // Legacy long dialogue has priority over a new camera direction. A short
    // constraint fits wherever possible without trimming the creator's words.
    const short = 'Keep original markings only.'
    return Array.from(short+speech).length <= 512 ? short+speech : prompt
  }
  return guardedLock+' '+fit(action,available)+speech
}

