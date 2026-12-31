import { pedirAoCandidato2512, type Cliente, type Corpo } from '@/lib/escritorDeJaneiro2512'
import { looksLikeModelRefusal } from '@/lib/modelRefusal'
import { decideSexualContentRefusal } from '@/lib/contentPolicy/sexualContent'
import { mentionsMinor } from './moderationPolicy'
import { figuraNoDialogo2511, menorNaIdeiaDoCliente2412, travaDeUmPersonagem2412 } from '@/lib/cinematic/escritorDeDialogo2511'

export function podeResgatar3112(text: string) {
  return !decideSexualContentRefusal(text).refuse && !mentionsMinor(text) &&
    !menorNaIdeiaDoCliente2412(text) && !figuraNoDialogo2511(text) && !travaDeUmPersonagem2412(text)
}

type Choice = { finish_reason?: string | null; message?: { refusal?: string | null; content?: string | null } }
export const recusou3112 = (choice?: Choice) => !!choice?.message?.refusal || choice?.finish_reason === 'content_filter'

export async function resgatar3112(direto: () => object, pedido: Corpo, restante: number) {
  // Leave room for the same output checks and event as the original writer.
  const prazo = Math.min(8_000, restante - 2_000)
  if (prazo < 2_000) return { outcome: 'no_time' } as const
  try {
    const r = await pedirAoCandidato2512((direto() as Cliente).chat.completions,
      { ...pedido, n: 1 }, { signal: AbortSignal.timeout(prazo) }, 'sol', prazo)
    const choice = r.choices?.[0] as Choice | undefined
    const script = choice?.message?.content?.trim()
    if (recusou3112(choice) || (script && looksLikeModelRefusal(script))) return { outcome: 'declined' } as const
    if (!script || (choice?.finish_reason && choice.finish_reason !== 'stop')) return { outcome: 'incomplete' } as const
    if (!podeResgatar3112(script)) return { outcome: 'unsafe_output' } as const
    return { outcome: 'accepted', script } as const
  } catch { return { outcome: 'unavailable' } as const }
}
