import { splitScriptToScenes } from '../broll/scene-splitter'
import { deriveGlobalStyle } from '../broll/visual-consistency'
import { stripIdeaPrefix } from '../cinematic/promptIntake'
import { detectarPlanoNaRota0612 } from '../cinematic/roteiroDaCasaNaoEPlano0612'
import { roteiroSemRubrica1112 } from '../cinematic/rubricaNaoViraFala1112'
import { looksLikeModelRefusal } from '../modelRefusal'
import { parseUserScript, looksLikeBrief } from '../scriptParser'
import { isSeriesContinuationPrompt } from '../seriesContinuation'
import { separarTela2812 } from '../telaDoFim2812'
import { narrationWordCount } from '../textLanguage'
import { velocidade2912 } from '../velocidade2912'

// Somente o rascunho automático. Um roteiro sem blocos literais nunca pode
// alinhar. No Standard longo, resolveVerbatimSegments limita o número de
// cenas mesmo quando o escritor entregou mais blocos. Na dúvida, pedir tudo.
export function planoDescartado2912(f: {
  review: boolean; mode: string; engine: string; seconds: number; clips: number
  script: string; scriptMode: string; niche: string; especial: boolean
}) {
  if (!velocidade2912.plano || f.review || f.especial || f.clips || f.mode !== 'cinematic_ai' ||
      !['seedance', 'kling', 'veo', 'sora'].includes(f.engine) || f.seconds < 15 || f.seconds > 60 ||
      (f.engine === 'seedance' && f.seconds === 15)) return null
  const script = f.script.trim()
  if (!script || typeof f.niche !== 'string' || /\[faceless\]/i.test(script) ||
      stripIdeaPrefix(script).text !== script || separarTela2812(script, true).pedido !== script ||
      isSeriesContinuationPrompt(script) || detectarPlanoNaRota0612(script).isShotSpec) return null
  const parsed = parseUserScript(script)
  if (!parsed.narration) return null
  if (!parsed.hasMarkers) {
    if (f.scriptMode !== 'verbatim' || looksLikeBrief(script)) return null
  } else {
    if (f.engine !== 'seedance') return null
    // O escritor pode condensar o texto da IA abaixo de 35 s. A pessoa
    // também pode ter enviado instruções que mudam a divisão em blocos.
    if (f.scriptMode !== 'verbatim' && (f.seconds < 35 || looksLikeModelRefusal(script) ||
        roteiroSemRubrica1112(script).removidas.length)) return null
    const teto = Math.min(9, Math.max(Math.ceil(f.seconds / 9), Math.ceil(narrationWordCount(parsed.narration) / 2.5 / 10)))
    if (parsed.segments.length <= teto) return null
  }
  // A presença do plano e o estilo ainda afetam a direção. Enviar só a
  // numeração real, sem inventar descrições, material próprio ou negativos.
  const blocos = Math.min(12, splitScriptToScenes(script).length)
  if (!blocos) return null
  return {
    globalStyle: deriveGlobalStyle(f.niche.trim(), 'energetic', script),
    scenes: Array.from({ length: blocos }, (_, i) => ({ sceneNumber: i + 1 })),
  }
}
