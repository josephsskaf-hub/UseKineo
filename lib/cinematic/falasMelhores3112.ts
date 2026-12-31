import { contaDaCasaExata } from '@/lib/internalAccounts'
import { pedirAoCandidato2512, type Cliente } from '@/lib/escritorDeJaneiro2512'
import type { ChamarModelo } from './escritorDeDialogo2511'

type Modo = 'off' | 'internal' | 'public'
export const FALAS_MELHORES_3112: Modo = 'internal'
export const EXTRA_3112_MS = 4_000
// O despertador do Node sempre atrasa um pouco. O tempo devolvido ao escritor de hoje inclui esse atraso.
export const ATRASO_3112_MS = 250
// Até aqui, os 4 s do Sol, os 12 s de hoje e o roteiro narrado de reserva ainda cabem na rota. Depois disso o Sol nem começa.
export const COMECO_3112_MS = 6_000

export function falasMelhores3112(email: string | null | undefined, comoCliente: unknown, pedido: unknown, modo: Modo = FALAS_MELHORES_3112) {
  return modo === 'public' || (modo === 'internal' && contaDaCasaExata(email) && (comoCliente !== true || pedido === true))
}

// Na foto o modelo também lê papéis fora do vocabulário do desenho. O verbo no
// plural indica diálogo, sem conceder idade, papel ou aprovação a nenhum falante.
export const conversaExplicita3112 = (ideia: string) =>
  /\b[\p{L}’-]+ and (?:[\p{L}’'-]+ ){1,5}(?:argue|debate|disagree|quarrel|chat|talk|discuss)\b/iu.test(ideia)

// Um relógio para a rodada inteira. Mesmo se o transporte ignorar o abort, uma resposta
// atrasada nunca chega ao leitor e a tentativa seguinte não abre outra janela.
export function solDasFalas3112(direto: () => object, ate: number, agora: () => number): ChamarModelo {
  let expirou = false
  return async (corpo, prazo) => {
    const ms = Math.min(prazo, ate - agora())
    if (expirou || ms <= 0) return null
    const controle = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    const limite = new Promise<null>(resolve => {
      timer = setTimeout(() => { expirou = true; resolve(null); controle.abort() }, ms)
    })
    try {
      const resposta = await Promise.race([limite, pedirAoCandidato2512(
        (direto() as Cliente).chat.completions, corpo, { signal: controle.signal }, 'sol-low', ms,
      )])
      const primeira = resposta?.choices?.[0] as { message?: { content?: unknown; refusal?: unknown }; finish_reason?: string } | undefined
      const texto = primeira?.message?.content
      if (agora() < ate && !primeira?.message?.refusal && (!primeira?.finish_reason || primeira.finish_reason === 'stop') &&
          typeof texto === 'string' && texto.trim()) return texto
      // Recusa, corte, vazio ou atraso: insistir só gastaria. A segunda volta existe para uma resposta que se lê e se corrige.
      expirou = true
      return null
    } catch (erro) { expirou = true; throw erro } finally { clearTimeout(timer) }
  }
}
