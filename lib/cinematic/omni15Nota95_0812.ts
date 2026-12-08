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
/** 2 · REPETICAO — todo corte muda a ação e o enquadramento; plano sem enquadramento ganha um diferente do anterior. */
export const OMNI15_CORTE_MUDA_0812: ModoMotorGuia0812 = 'internal'

/** 3 · VOZ_OU_LEGENDA_ERRADA — rótulo de quem fala ("Baba:", "Elif:", "Mom:") não é lido pela voz nem escrito na legenda, em qualquer idioma
 *  e também numa linha só (a main só tira rótulo em CAIXA ALTA ou em linha própria: "Baba: Çocuklar! Elif: Neden baba?" era lido inteiro). */
export const OMNI15_FALA_SEM_ROTULO_0812: ModoMotorGuia0812 = 'internal'

/** 4 · FINAL_FRACO — o último plano termina numa ação concluída, nítido e em movimento até o último segundo (sem congelar, sumir ou borrar). */
export const OMNI15_FINAL_FECHA_0812: ModoMotorGuia0812 = 'internal'

/** 5 · PERSONAGEM_TROCOU — trava de identidade fechada no cabeçalho e um lembrete em cada plano depois do 1º (o cliente sem foto de referência
 *  — 'nao_humano', 'mais_de_um_humano', 'duas_menor' em referenciaUnica2411 — não tinha trava nenhuma além do texto de cada plano). */
export const OMNI15_IDENTIDADE_FECHADA_0812: ModoMotorGuia0812 = 'internal'

export type ModosOmni15_0812 = { fiel?: ModoMotorGuia0812; ausencia?: ModoMotorGuia0812; boca?: ModoMotorGuia0812; corte?: ModoMotorGuia0812; final?: ModoMotorGuia0812; identidade?: ModoMotorGuia0812 }

// Rótulo = 1 ou 2 palavras com inicial maiúscula (qualquer alfabeto), no começo do texto, de uma linha ou de uma frase, seguidas de ":" e espaço.
const ROTULO_FALANTE_0812 = /(^|\n[ \t]*|[.!?…»"”][ \t]+)(\p{Lu}[\p{L}\p{M}'’-]{0,23}(?: \p{Lu}[\p{L}\p{M}'’-]{0,23})?)[ \t]*:[ \t]+(?=\S)/gu
/** Os rótulos de quem fala, quando o texto é um diálogo (2+ rótulos e 2+ nomes diferentes); senão nenhum (uma "Note:" sozinha fica). */
export function rotulosDeFalante0812(texto: string): string[] {
  const achados = Array.from(String(texto ?? '').matchAll(ROTULO_FALANTE_0812), (m) => m[2])
  const nomes = Array.from(new Set(achados))
  return achados.length >= 2 && nomes.length >= 2 ? nomes : []
}
/** Tira os rótulos dados (só nas posições de rótulo); o resto do texto fica igual. */
export function semRotulosDeFalante0812(texto: string, rotulos: readonly string[]): string {
  if (!rotulos.length || typeof texto !== 'string') return texto
  const set = new Set(rotulos)
  return texto.replace(ROTULO_FALANTE_0812, (todo, antes: string, nome: string) => (set.has(nome) ? antes : todo))
}
/** Ligado só para a casa (chave), e nunca no pedido FALADO (lá o rótulo escolhe a voz de cada personagem). */
export function falaSemRotuloLigada0812(ctx: { casaExata: boolean; falado?: boolean; modo?: ModoMotorGuia0812 }): boolean {
  return ctx.falado !== true && guiaMotorLigado0812(ctx.modo ?? OMNI15_FALA_SEM_ROTULO_0812, ctx.casaExata)
}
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
// 1b · [CEO 08/12 12:4x, 1º filme da escada 0812-1238] "the keeper was gone ... Nobody ever found him" pôs o faroleiro EM CENA: a cláusula literal
// mostrava tudo o que é nomeado, até quem a fala diz que sumiu. Com a chave da ausência, o plano cuja fala diz que alguém ou algo sumiu, faltou
// ou não está mostra a AUSÊNCIA (o lugar vazio, o que ficou), nunca a pessoa; a dupla negação ("not one was missing", "nenhum faltava") é presença.
export const OMNI15_AUSENCIA_0812: ModoMotorGuia0812 = 'internal'
// 1c · [CEO 08/12 12:5x, filme 0812-1238: o faroleiro mexe a boca no plano 1] a fala entre aspas dentro do plano puxava sincronia labial. Com a chave
// da boca, o rótulo diz que é narração de fora: ninguém em cena diz aquelas palavras e toda boca fica fechada (só age com a fiel ligada).
export const OMNI15_BOCA_FECHADA_0812: ModoMotorGuia0812 = 'internal'
export const OMNI15_ROTULO_FALA_BOCA_0812 = 'Story beat (off-screen narrator voice-over added later; nobody on screen says these words and every mouth stays closed; never shown as text)'
export const OMNI15_ROTULO_HISTORIA_BOCA_0812 = 'Story (off-screen narrator voice-over added later; nobody on screen says these words and every mouth stays closed; never shown as text)'
export const OMNI15_CLAUSULA_AUSENCIA_0812 =
  'Absence rule: when a shot\'s story beat says someone or something is gone, missing, vanished or never found, that shot shows the absence (the empty place, the things left behind) and never shows that person or thing; "not one was missing" or "nothing was missing" means everything is there.'
export const OMNI15_PLANO_AUSENCIA_0812 =
  'This shot shows the absence: the empty place and what was left behind; whoever or whatever this beat says is gone, missing or never found does not appear.'
const L0812 = '(?<![\\p{L}\\p{M}])'
const R0812 = '(?![\\p{L}\\p{M}])'
// Dupla negação = presença ("no boat was missing", "not one was missing", "nothing was missing", "nenhum barco faltava", "no faltaba nadie").
const PRESENCA_0812 = new RegExp(L0812 + '(?:(?:no|not (?:a single|one|a)|none|nothing|nobody|no one)(?:\\s+[\\p{L}\'’-]+){0,3}?\\s+(?:was|were|is|are|went)\\s+(?:missing|gone|lost)'
  + '|none (?:missing|gone)|nothing (?:missing|gone)'
  + '|(?:nenhum|nenhuma|nada|ningu[eé]m)(?:\\s+[\\p{L}-]+){0,3}?\\s+(?:faltava|faltou|sumiu|desapareceu|estava faltando)'
  + '|n[aã]o (?:faltava|faltou|sumiu) (?:nada|ningu[eé]m|nenhum\\p{L}*)'
  + '|no (?:faltaba|falt[oó]) (?:nada|nadie|ninguno)|(?:ninguno|nada|nadie)(?:\\s+[\\p{L}-]+){0,3}?\\s+faltaba)' + R0812, 'giu')
const AUSENCIA_0812 = new RegExp(L0812 + '(?:gone|missing|vanish(?:ed|es)?|disappear(?:ed|s)?|deserted|abandoned|without a trace|left behind'
  + '|never (?:found|seen again|returned|came back)'
  + '|(?:nobody|no one|no-one)(?: (?:was|were|is))? (?:ever )?(?:there|home|inside|aboard|on board|left|around|found|saw|came back|returned)'
  + '|sumiu|sumiram|sumid[oa]s?|desapareceu|desapareceram|desaparecid[oa]s?|faltava|faltou|faltando|abandonad[oa]s?|sem deixar rastro|nunca (?:mais )?(?:foi|foram) (?:encontrad|vist)[oa]s?'
  + '|ningu[eé]m (?:estava|voltou|encontrou|viu|achou)'
  + '|desapareci[oó]|desaparecieron|nadie (?:estaba|volvi[oó]|encontr[oó])|nunca (?:fue|fueron) encontrad[oa]s?'
  + '|исчез\\p{L}*|пропал\\p{L}*)' + R0812, 'iu')
/** A fala diz que alguém ou algo sumiu, faltou, não está ou nunca foi achado (a dupla negação conta como presença e não dispara). */
export function falaDeAusencia0812(fala: string): boolean {
  const sem = String(fala ?? '').replace(PRESENCA_0812, ' ')
  return AUSENCIA_0812.test(sem)
}

export const OMNI15_CLAUSULA_CORTE_0812 =
  'Every hard cut changes both the action and the framing: each shot shows a new moment that moves the story forward, never the same pose, place and framing as the shot before.'

export const OMNI15_CLAUSULA_FINAL_0812 =
  'Final shot: end on a clear, completed action that resolves the story, with the subject still moving and the image sharp through the very last second; no freeze, fade-out, blur or empty frame.'

export const OMNI15_CLAUSULA_IDENTIDADE_0812 =
  'CHARACTER LOCK: every character keeps exactly the same species, age, face, hair, body, outfit and art style in every shot (a cartoon stays the same cartoon, a robot keeps the same face); never swap anyone for a different, older, younger or more realistic version.'
export const OMNI15_LEMBRETE_IDENTIDADE_0812 = 'Same characters with the same look as in shot 1.'

export type Enquadramento0812 = 'aberto' | 'medio' | 'fechado'
const ENQ_FECHADO_0812 = /\b(?:extreme close|close[- ]?ups?|close shot|macro|insert shot|detail shot)\b/i
const ENQ_MEDIO_0812 = /\b(?:medium(?: close)?(?: shot)?|mid[- ]shot|waist[- ]up|two[- ]shot|over[- ]the[- ]shoulder|cowboy shot)\b/i
const ENQ_ABERTO_0812 = /\b(?:wide|establishing|aerial|overhead|drone|long shot|full[- ]body|bird's[- ]eye)\b/i
/** O enquadramento que o plano já pede (o mais fechado vence), ou null. */
export function enquadramentoDoPlano0812(plano: string): Enquadramento0812 | null {
  if (ENQ_FECHADO_0812.test(plano)) return 'fechado'
  if (ENQ_MEDIO_0812.test(plano)) return 'medio'
  if (ENQ_ABERTO_0812.test(plano)) return 'aberto'
  return null
}
const NOME_ENQ_0812: Record<Enquadramento0812, string> = { aberto: 'Wide shot', medio: 'Medium shot', fechado: 'Close-up' }
const ORDEM_ENQ_0812: readonly Enquadramento0812[] = ['medio', 'fechado', 'aberto']

const ROTULO_DA_FALA_0812 ='Story beat (voice-over added later, never shown as text or spoken on screen)'
const TETO_FALA_POR_PLANO_0812 = 220
const TETO_FALA_INTEIRA_0812 = 600

function anexa0812(base: string, frase: string): string {
  const b = base.trimEnd()
  return `${b}${/[.!?…"”)]$/u.test(b) ? ' ' : '. '}${frase}`
}

/** Aplica os consertos ligados ao texto já montado do Omni 15 s. Desligado, cliente ou fora do formato = o mesmo texto, byte a byte. */
export function aplicarOmni15Nota95_0812(prompt: string, ctx: ContextoOmni15_0812): string {
  const fiel = guiaMotorLigado0812(ctx.modos?.fiel ?? OMNI15_FIEL_AO_PEDIDO_0812, ctx.casaExata)
  const corte = guiaMotorLigado0812(ctx.modos?.corte ?? OMNI15_CORTE_MUDA_0812, ctx.casaExata)
  const final = guiaMotorLigado0812(ctx.modos?.final ?? OMNI15_FINAL_FECHA_0812, ctx.casaExata)
  const identidade = guiaMotorLigado0812(ctx.modos?.identidade ?? OMNI15_IDENTIDADE_FECHADA_0812, ctx.casaExata)
  if ((!fiel && !corte && !final && !identidade) || typeof prompt !== 'string') return prompt
  const linhas = prompt.split('\n')
  if (linhas.length < 2) return prompt
  const planos = linhas.slice(1).map((l) => LINHA_DO_PLANO_0812.exec(l))
  if (planos.some((m) => !m)) return prompt
  let cabeca = linhas[0]
  const corpo = planos.map((m) => (m as RegExpExecArray)[4])
  const falas = (ctx.falas ?? []).map(limpa0812)
  if (corte && corpo.length > 1) {
    cabeca = anexa0812(cabeca, OMNI15_CLAUSULA_CORTE_0812)
    let anterior: Enquadramento0812 | null = null
    for (let k = 0; k < corpo.length; k++) {
      let enq = enquadramentoDoPlano0812(corpo[k])
      if (!enq) {
        enq = k === 0 ? 'aberto' : (ORDEM_ENQ_0812.find((e) => e !== anterior) as Enquadramento0812)
        corpo[k] = `${NOME_ENQ_0812[enq]}. ${corpo[k]}`
      }
      anterior = enq
    }
  }
  if (identidade) {
    cabeca = anexa0812(cabeca, OMNI15_CLAUSULA_IDENTIDADE_0812)
    for (let k = 1; k < corpo.length; k++) corpo[k] = anexa0812(corpo[k], OMNI15_LEMBRETE_IDENTIDADE_0812)
  }
  if (final) corpo[corpo.length - 1] = anexa0812(corpo[corpo.length - 1], OMNI15_CLAUSULA_FINAL_0812)
  if (fiel) {
    cabeca = anexa0812(cabeca, OMNI15_CLAUSULA_FIEL_0812)
    const ausencia = guiaMotorLigado0812(ctx.modos?.ausencia ?? OMNI15_AUSENCIA_0812, ctx.casaExata)
    const boca = guiaMotorLigado0812(ctx.modos?.boca ?? OMNI15_BOCA_FECHADA_0812, ctx.casaExata)
    const rotuloFala = boca ? OMNI15_ROTULO_FALA_BOCA_0812 : ROTULO_DA_FALA_0812
    const rotuloHistoria = boca ? OMNI15_ROTULO_HISTORIA_BOCA_0812 : 'Story (voice-over added later, never shown as text or spoken on screen)'
    if (ausencia && falas.some((f) => f && falaDeAusencia0812(f))) cabeca = anexa0812(cabeca, OMNI15_CLAUSULA_AUSENCIA_0812)
    if (falas.length === corpo.length && falas.some(Boolean)) {
      for (let k = 0; k < corpo.length; k++) if (ausencia && falas[k] && falaDeAusencia0812(falas[k])) corpo[k] = anexa0812(corpo[k], OMNI15_PLANO_AUSENCIA_0812)
      for (let k = 0; k < corpo.length; k++) if (falas[k]) corpo[k] = anexa0812(corpo[k], `${rotuloFala}: "${cortaFala0812(falas[k].replace(/"/g, "'"), TETO_FALA_POR_PLANO_0812)}"`)
    } else if (falas.some(Boolean)) {
      cabeca = anexa0812(cabeca, `${rotuloHistoria}: "${cortaFala0812(falas.filter(Boolean).join(' ').replace(/"/g, "'"), TETO_FALA_INTEIRA_0812)}"`)
    }
  }
  return [cabeca, ...planos.map((m, k) => `${(m as RegExpExecArray)[1]}-${(m as RegExpExecArray)[2]} s (shot ${(m as RegExpExecArray)[3]}, hard cut): ${corpo[k]}`)].join('\n')
}
