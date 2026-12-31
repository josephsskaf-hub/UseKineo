import { pedirAoCandidato2512, type Cliente, type Corpo } from '@/lib/escritorDeJaneiro2512'
import { looksLikeModelRefusal } from '@/lib/modelRefusal'
import { decideSexualContentRefusal } from '@/lib/contentPolicy/sexualContent'
import { decidirRomanceAdulto } from '@/lib/cinematic/romanceGuard'
import { mentionsMinor } from './moderationPolicy'
import { figuraNoDialogo2511, menorNaIdeiaDoCliente2412, travaDeUmPersonagem2412 } from '@/lib/cinematic/escritorDeDialogo2511'

const temMenor = (text: string) => mentionsMinor(text) || menorNaIdeiaDoCliente2412(text)

export function podeResgatar3112(text: string, narrado = false) {
  return !decideSexualContentRefusal(text).refuse && !figuraNoDialogo2511(text) && !travaDeUmPersonagem2412(text)
    && (!temMenor(text) || (narrado && text.length <= 8_000 && !decidirRomanceAdulto(text).ativo))
}

type Narrado = {
  entrada: string
  tempoModeracao: number
  moderar: (script: string, ms: number) => Promise<'ok' | 'blocked' | 'unavailable'>
}

type Choice = { finish_reason?: string | null; message?: { refusal?: string | null; content?: string | null } }
export const recusou3112 = (choice?: Choice) => !!choice?.message?.refusal || choice?.finish_reason === 'content_filter'

export async function resgatar3112(direto: () => object, pedido: Corpo, restante: number, narrado?: Narrado) {
  const inicio = Date.now()
  const menorNaEntrada = !!narrado && temMenor(narrado.entrada)
  const reserva = menorNaEntrada && narrado ? narrado.tempoModeracao : 0
  // Leave room for the same output checks and event as the original writer.
  const prazo = Math.min(8_000, restante - 2_000 - reserva)
  if (prazo < 2_000) return { outcome: 'no_time' } as const
  try {
    const r = await pedirAoCandidato2512((direto() as Cliente).chat.completions,
      { ...pedido, n: 1 }, { signal: AbortSignal.timeout(prazo) }, 'sol', prazo)
    const choice = r.choices?.[0] as Choice | undefined
    const script = choice?.message?.content?.trim()
    if (recusou3112(choice) || (script && looksLikeModelRefusal(script))) return { outcome: 'declined' } as const
    if (!script || (choice?.finish_reason && choice.finish_reason !== 'stop')) return { outcome: 'incomplete' } as const
    if (!podeResgatar3112(script, !!narrado)) return { outcome: 'unsafe_output' } as const
    if (narrado && (menorNaEntrada || temMenor(script))) {
      // A criança pode aparecer só no roteiro. Nenhuma das duas partes pode trazer romance.
      // As duas moderações leem apenas os primeiros 8.000 caracteres.
      if (narrado.entrada.length > 8_000 || script.length > 8_000 ||
          decidirRomanceAdulto(narrado.entrada).ativo || decidirRomanceAdulto(script).ativo)
        return { outcome: 'unsafe_output' } as const
      const sobra = restante - 2_000 - (Date.now() - inicio)
      if (sobra < narrado.tempoModeracao) return { outcome: 'unsafe_output' } as const
      const veredicto = await narrado.moderar(script, sobra).catch(() => 'unavailable' as const)
      if (veredicto !== 'ok' || Date.now() - inicio > restante - 2_000)
        return { outcome: 'unsafe_output', blocked: veredicto === 'blocked' } as const
    }
    return { outcome: 'accepted', script } as const
  } catch { return { outcome: 'unavailable' } as const }
}
