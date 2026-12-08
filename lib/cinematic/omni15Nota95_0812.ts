// KINEO-OMNI15-NOTA95-0812 [CEO 08/12, meta do dono "motores com média 9,5 nesta semana"] — o texto do pedido do Gemini Omni 15 s, um conserto por
// defeito do revisor (7 dias, 39 filmes, média 7,5): CENA_FORA_DO_PEDIDO, REPETICAO, VOZ_OU_LEGENDA_ERRADA, FINAL_FRACO, PERSONAGEM_TROCOU.
// Cada conserto tem a sua chave: 'off' = a main byte a byte; 'internal' = só a casa exata (contaDaCasaExata, o mesmo critério dos guias 0812);
// 'public' = todos. Cliente com a chave em 'internal' recebe o texto de hoje, byte a byte.
// O texto do Omni chega já montado (geminiDoKling4 / geminiDoGratis0212): 1ª linha = cabeçalho, depois uma linha "a-b s (shot k, hard cut): …"
// por plano. Fora desse formato, nada muda.
import { guiaMotorLigado0812, type ModoMotorGuia0812 } from './motoresGuias0812'

export const OMNI15_NOTA95_0812_VERSAO = 'omni15_nota95_0812_v1'
/** 1 · CENA_FORA_DO_PEDIDO — o que a narração diz (quem, quantos, qual marca, o que falta) entra no plano em que é dito. */
export const OMNI15_FIEL_AO_PEDIDO_0812: ModoMotorGuia0812 = 'internal'

export type ModosOmni15_0812 = { fiel?: ModoMotorGuia0812 }
export type ContextoOmni15_0812 = { casaExata: boolean; falas?: readonly string[]; modos?: ModosOmni15_0812 }

const LINHA_DO_PLANO_0812 = /^(\d+)-(\d+) s \(shot (\d+), hard cut\): (.+)$/
const limpa0812 = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()

/** Corta na última fronteira de palavra antes do teto (nunca no meio da palavra), com reticências. */
export function cortaFala0812(texto: string, teto: number): string {
  const t = limpa0812(texto)
  if (Array.from(t).length <= teto) return t
  const cru = Array.from(t).slice(0, teto).join('')
  const k = cru.lastIndexOf(' ')
  return (k > teto * 0.5 ? cru.slice(0, k) : cru).replace(/[\s,;:.–—-]+$/u, '') + '…'
}

export const OMNI15_CLAUSULA_FIEL_0812 =
  'Follow the story literally: every person, animal, object, vehicle, brand and number named for a shot appears in that shot exactly as named (same count, same make); what the story says is absent stays absent, and no extra people, animals or objects are added.'
const ROTULO_DA_FALA_0812 = 'Story beat (voice-over added later, never shown as text or spoken on screen)'
const TETO_FALA_POR_PLANO_0812 = 220
const TETO_FALA_INTEIRA_0812 = 600

function anexa0812(base: string, frase: string): string {
  const b = base.trimEnd()
  return `${b}${/[.!?…"”)]$/u.test(b) ? ' ' : '. '}${frase}`
}

/** Aplica os consertos ligados ao texto já montado do Omni 15 s. Desligado, cliente ou fora do formato = o mesmo texto, byte a byte. */
export function aplicarOmni15Nota95_0812(prompt: string, ctx: ContextoOmni15_0812): string {
  const fiel = guiaMotorLigado0812(ctx.modos?.fiel ?? OMNI15_FIEL_AO_PEDIDO_0812, ctx.casaExata)
  if (!fiel || typeof prompt !== 'string') return prompt
  const linhas = prompt.split('\n')
  if (linhas.length < 2) return prompt
  const planos = linhas.slice(1).map((l) => LINHA_DO_PLANO_0812.exec(l))
  if (planos.some((m) => !m)) return prompt
  let cabeca = linhas[0]
  const corpo = planos.map((m) => (m as RegExpExecArray)[4])
  const falas = (ctx.falas ?? []).map(limpa0812)
  if (fiel) {
    cabeca = anexa0812(cabeca, OMNI15_CLAUSULA_FIEL_0812)
    if (falas.length === corpo.length && falas.some(Boolean)) {
      for (let k = 0; k < corpo.length; k++) if (falas[k]) corpo[k] = anexa0812(corpo[k], `${ROTULO_DA_FALA_0812}: "${cortaFala0812(falas[k].replace(/"/g, "'"), TETO_FALA_POR_PLANO_0812)}"`)
    } else if (falas.some(Boolean)) {
      cabeca = anexa0812(cabeca, `Story (voice-over added later, never shown as text or spoken on screen): "${cortaFala0812(falas.filter(Boolean).join(' ').replace(/"/g, "'"), TETO_FALA_INTEIRA_0812)}"`)
    }
  }
  return [cabeca, ...planos.map((m, k) => `${(m as RegExpExecArray)[1]}-${(m as RegExpExecArray)[2]} s (shot ${(m as RegExpExecArray)[3]}, hard cut): ${corpo[k]}`)].join('\n')
}
