import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'

export function scenePreviewWithFilmLook(base) {
  if (base === null) return null
  // Only the exact transport additions may differ. Eligibility, limits and provider planning
  // still compare byte for byte with the base, including their consumers.
  return base
    .replace("export const PREVIA_CENAS_PUBLIC", "import type { FilmLook } from '@/lib/cinematic/filmLook2511'\n\nexport const PREVIA_CENAS_PUBLIC")
    .replace("duration?: string | null; language?: string | null }): string {", "duration?: string | null; language?: string | null; look?: FilmLook }): string {")
    .replace("q.set('language', params.language)\n", "q.set('language', params.language)\n  if (params.look) q.set('look', params.look)\n")
    .replace("script: string; language: string }", "script: string; language: string; look?: FilmLook }")
    .replace("q.set('language', r.language)\n", "q.set('language', r.language)\n  if (r.look === 'photoreal' || r.look === 'animated3d' || r.look === 'anime') q.set('look', r.look)\n")
}

export function scenePreviewTransportMatches(base, current, cwd) {
  if (base !== null && base === current) return true
  // A preview's reservation belongs to its account regardless of the voice release.
  if (base !== null && base.replace('filmVoiceEnabled, voiceModeFields', 'voiceModeFields')
    .replace("return filmVoiceEnabled() && typeof value === 'string'", "return typeof value === 'string'") === current) return true
  const hash = text => createHash('sha256').update(text).digest('hex')
  // 998a36938 → 9b66d1809: only the plan CTA and hint in EN/PT/ES.
  if (base !== null && hash(base) === 'c32fdf4475e1bc5da45c66525a00898319d279f8d0addc7a455809a8e9151141' &&
      hash(current) === 'f84b2856a9377df26202cb2a87ae5f5e638a08f72e14371597515515245a0b28') return true
  // 46777273e → Film público. Só o transporte look_source, sem mudar a régua de região.
  if (base !== null && hash(base) === 'a57a1550ddefc08935a5749e2128733967934320220ca69a423b432306cbffa1' &&
      hash(current) === 'c32fdf4475e1bc5da45c66525a00898319d279f8d0addc7a455809a8e9151141') return true
  // 4a6cc5271 → KINEO-PREVIA-FORMATOS-2412: só a leitura do roteiro em cenas; elegibilidade, limites e teto de imagens iguais.
  if (base !== null && hash(base) === '0ac23a628c311f86f8b7a9af0861ebcc98301602c76b6197a901cc5dc58a3d37' &&
      hash(current) === 'f040048d8fceb1168affa1e6753a87c5a6111a5268513724e7cc8765744ce650') return true
  const withStyle = scenePreviewWithFilmLook(base)
  if (withStyle === current) return true
  const blob = sha => execFileSync('git', ['show', sha + ':lib/scenePreview.ts'], { cwd, encoding: 'utf8' }).replace(/\r\n/g, '\n')
  const beforeVoice = blob('eb07dbd73e281bb3df6ae802fa50726199a8c448')
  // Somente o blob que adiciona o transporte da voz, com o mesmo portão regional.
  return (withStyle === beforeVoice || base === beforeVoice) && ['7543a8bae8034240091e1e6e855316f0cf698c88', 'a5bb4b5eec4d8290e58ac9098f9f04862857ab08', 'd0fa500fd2fcd0c67e9a08b744c4de1ad4b9fdb7'].some(ref => current === blob(ref))
}
