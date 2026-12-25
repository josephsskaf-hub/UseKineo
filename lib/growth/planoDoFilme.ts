// KINEO-PLANO-ANTES-DE-GASTAR-3010 [vai do fundador 30/10 "A, B, C e D … estão todos autorizados"] — o defeito nº 1 do revisor é
// "o pedido não aparece no vídeo" (a festa do pijama de nallelhy, Vênus de eduardorijo — 2 compradores foram embora). O roteiro
// já nascia de graça no /api/generate-script, mas o caminho do Studio (?prompt=) pulava a revisão e gastava direto. Agora a pessoa
// vê o PLANO (cena 1…N, a última em destaque como "final do filme") e corrige a ideia antes do crédito sair.
import { parseUserScript, scriptVisualMarkers } from '@/lib/scriptParser'

export interface CenaDoPlano { n: number; markerIndex: number; texto: string; final: boolean; visual: string }

/** As cenas do roteiro marcado, na ordem (fala de cada bloco); a última é o final do filme. */
export function cenasDoPlano(script: string | null | undefined, preserveDialogue = false): CenaDoPlano[] {
  const text = String(script ?? '')
  const segs = parseUserScript(text, preserveDialogue).segments.map((scene, markerIndex) => ({ scene, markerIndex })).filter(({ scene }) => scene.voiceover.trim())
  return segs.map(({ scene, markerIndex }, i) => ({ n: i + 1, markerIndex, texto: scene.voiceover.trim(), visual: scene.pexelsQuery.trim(), final: i === segs.length - 1 && segs.length > 1 }))
}

export type EdicaoDeCena = Pick<CenaDoPlano, 'texto' | 'visual'>
export const VISUAL_CUE_MAX = 200
export const VISUAL_CUE_BATCH_MAX = 24

export function visualCueValues(value: unknown, count?: number): string[] | null {
  if (!Array.isArray(value) || !value.length || value.length > VISUAL_CUE_BATCH_MAX || (count !== undefined && value.length !== count)) return null
  if (!value.every(cue => typeof cue === 'string' && cue.trim().length > 0 && cue.length <= VISUAL_CUE_MAX && !/[\r\n\[\]]/.test(cue))) return null
  return value.map(cue => cue.trim())
}

/** Updates only changed scene fields, keeping the original beat headings and untouched scenes. */
export function montarRoteiroDoPlano(source: string, original: readonly CenaDoPlano[], edits: readonly EdicaoDeCena[]): string | null {
  if (!original.length || original.length !== edits.length) return null
  const markers = scriptVisualMarkers(source)
  const changes: { start: number; end: number; text: string }[] = []
  for (const [index, scene] of original.entries()) {
    const marker = markers[scene.markerIndex]
    const texto = edits[index].texto.trim()
    const visual = edits[index].visual.trim()
    if (!marker || !texto || /\[\s*pexels\b/i.test(texto) || (visual !== scene.visual && !visualCueValues([visual]))) return null
    if (visual !== scene.visual) changes.push({ start: marker.start, end: marker.end, text: '[Pexels: ' + visual + ']' })
    if (texto === scene.texto) continue
    const next = markers[scene.markerIndex + 1]
    const boundary = next?.start ?? source.length
    const nextLine = source.lastIndexOf('\n', boundary - 1) + 1
    const nextHeader = source.slice(nextLine, boundary).trim()
    const end = next && nextLine >= marker.end && /^[^\r\n[\]]{1,90}:$/.test(nextHeader) ? nextLine : boundary
    const raw = source.slice(marker.end, end)
    const leading = raw.match(/^\s*/)?.[0] || ' '
    const trailing = raw.match(/\s*$/)?.[0] ?? ''
    changes.push({ start: marker.end, end, text: leading + texto + trailing })
  }
  return changes.reverse().reduce((script, { start, end, text }) => script.slice(0, start) + text + script.slice(end), source)
}

export const PLANO_EVENTOS = { shown: 'film_plan_shown', confirmed: 'film_plan_confirmed', edit: 'film_plan_edit' } as const

export const PLANO_COPY = {
  en: { saiComeca: 'Read it and change anything you like. If you leave this page, we start your film just like this and email you when it is ready.', teste: 'Uses {n} of your free trial credits · no card needed', nadaFeito: 'Nothing is made until you confirm', usa: 'Uses {n} of your {m} credit{ms}', usaSemSaldo: 'Uses {n} credit{s}', gratis: 'Your first 15s film is free — no card needed', custo: 'This film uses {n} credit{s} · nothing is charged until you confirm', semCobranca: 'Nothing is charged until you confirm', title: 'Your film plan', sub: 'Check the scenes before any credit is used. The last scene is how your film ends.', scene: 'Scene', ending: 'Ending', confirm: 'Looks right — create my film', edit: 'Change my idea', editScript: 'Edit script and visual cues', discardEdit: 'Discard edits', visual: 'Visual suggestion', spoken: 'Spoken text', invalid: 'Keep text in each scene and stay within the editor limit.', loadingVisual: 'Translating visual suggestions…', visualUnavailable: 'Translation unavailable. You can write a visual suggestion in your language.', savingVisual: 'Applying your visual changes…', saveVisualFailed: 'Could not apply the visual changes. Your edits are still here. Try again.', missing: 'Something missing? Change your idea and say exactly how it should end.' },
  pt: { saiComeca: 'Leia e mude o que quiser. Se você sair desta página, começamos o filme assim mesmo e avisamos por e-mail quando ficar pronto.', teste: 'Usa {n} dos seus créditos de teste · sem cartão', nadaFeito: 'Nada é feito até você confirmar', usa: 'Usa {n} dos seus {m} crédito{ms}', usaSemSaldo: 'Usa {n} crédito{s}', gratis: 'Seu primeiro filme de 15s é grátis — sem cartão', custo: 'Este filme usa {n} crédito{s} · nada é cobrado até você confirmar', semCobranca: 'Nada é cobrado até você confirmar', title: 'O plano do seu filme', sub: 'Confira as cenas antes de gastar crédito. A última cena é o final do filme.', scene: 'Cena', ending: 'Final', confirm: 'Está certo — criar meu filme', edit: 'Mudar minha ideia', editScript: 'Editar roteiro e sugestões visuais', discardEdit: 'Descartar alterações', visual: 'Sugestão visual', spoken: 'Texto falado', invalid: 'Mantenha um texto em cada cena e respeite o limite do editor.', loadingVisual: 'Traduzindo as sugestões visuais…', visualUnavailable: 'Tradução indisponível. Você pode escrever a sugestão no seu idioma.', savingVisual: 'Aplicando suas sugestões visuais…', saveVisualFailed: 'Não foi possível aplicar as sugestões visuais. Suas edições continuam aqui. Tente novamente.', missing: 'Faltou algo? Mude a ideia e diga exatamente como o filme deve terminar.' },
  es: { saiComeca: 'Léelo y cambia lo que quieras. Si sales de esta página, empezamos tu película tal como está y te avisamos por correo cuando esté lista.', teste: 'Usa {n} de tus créditos de prueba · sin tarjeta', nadaFeito: 'No se hace nada hasta que confirmes', usa: 'Usa {n} de tus {m} crédito{ms}', usaSemSaldo: 'Usa {n} crédito{s}', gratis: 'Tu primera película de 15s es gratis — sin tarjeta', custo: 'Esta película usa {n} crédito{s} · no se cobra nada hasta que confirmes', semCobranca: 'No se cobra nada hasta que confirmes', title: 'El plan de tu película', sub: 'Revisa las escenas antes de usar créditos. La última escena es el final de tu película.', scene: 'Escena', ending: 'Final', confirm: 'Está bien — crear mi película', edit: 'Cambiar mi idea', editScript: 'Editar guion y sugerencias visuales', discardEdit: 'Descartar cambios', visual: 'Sugerencia visual', spoken: 'Texto hablado', invalid: 'Mantén texto en cada escena y respeta el límite del editor.', loadingVisual: 'Traduciendo las sugerencias visuales…', visualUnavailable: 'Traducción no disponible. Puedes escribir la sugerencia en tu idioma.', savingVisual: 'Aplicando los cambios visuales…', saveVisualFailed: 'No se pudieron aplicar los cambios visuales. Tus cambios siguen aquí. Inténtalo de nuevo.', missing: '¿Falta algo? Cambia tu idea y di exactamente cómo debe terminar.' },
} as const
export function planoCopy(language: string | null | undefined) {
  const l = String(language ?? '').slice(0, 2).toLowerCase()
  return l === 'pt' ? PLANO_COPY.pt : l === 'es' ? PLANO_COPY.es : PLANO_COPY.en
}
