// KINEO-JUIZ-PLANO-V3-2612 — a versão 3 do juiz do plano. SÓ OBSERVA: corre depois do envio, em paralelo, e nada do que ela diz muda o filme, a cobrança ou o tempo de espera.
//
// Por que existe: o juiz v2 acerta a ficha errada, mas enxergou 6 de 26 filmes ruins, e nunca leu um filme em blocos. As perguntas daqui saíram dos defeitos lidos à mão no texto final em
// 26/12/2026: estilo que não combina, protagonista que muda, gente inventada, "ninguém na cena" junto de alguém agindo, duas descrições da mesma pessoa, plano que não mostra a fala, som
// escrito na cena do filme narrado, e enquadramento que não cabe na ação. Lê o texto EXATO que foi ao motor, linha por linha.
//
// Cada acusação cita as palavras do plano, e, quando é uma contradição, as palavras do outro lado também. O código confere as duas; citação que não está no texto é descartada (a regra do v2).
// Duas perguntas são do código, não do modelo: "ninguém na cena" com alguém agindo, e o enquadramento. O evento guarda os códigos e trechos de até 120 letras, como o v2.
// Régua (60 filmes com nota): pega metade ou mais dos filmes abaixo de 7, com até 1 alarme falso em 10 filmes bons. Só então age.
import { citacaoNoTexto, JUIZ_PLANO_CITACAO_CHARS } from '@/lib/juizDoPlano'
import { enquadramentoCabe2612 } from '@/lib/cinematic/enquadramento2612'
import { perguntaSemantica, type OpcoesSemanticas } from '@/lib/cinematic/sujeitoObrigatorio'
import { opcoesDoModelo2512 } from '@/lib/cinematic/leitorDoElenco2512'
import { waitUntilDaRequisicao } from '@/lib/posResposta'

export type ModoJuizV3 = 'off' | 'observa'
/** 'off' = nada corre, nenhuma chamada. */
export const JUIZ_PLANO_V3: ModoJuizV3 = 'observa'
export const JUIZ_PLANO_V3_VERSAO = 'juiz_plano_v3_2612'
export const JUIZ_PLANO_V3_EVENTO = 'juiz_plano_v3'
export const JUIZ_PLANO_V3_TETO_MS = 25_000

export type PerguntaV3 = 'estilo' | 'protagonista' | 'inventado' | 'ninguem' | 'descricao' | 'fala' | 'som' | 'enquadramento'
const DO_MODELO = ['style', 'lead_changes', 'invented', 'two_descriptions', 'not_the_narration', 'sound'] as const
const NOME: Record<(typeof DO_MODELO)[number], PerguntaV3> = { style: 'estilo', lead_changes: 'protagonista', invented: 'inventado', two_descriptions: 'descricao', not_the_narration: 'fala', sound: 'som' }
/** Perguntas que são uma contradição entre dois trechos: sem o segundo trecho conferido, não valem. */
const PRECISA_DE_DOIS: ReadonlySet<PerguntaV3> = new Set(['estilo', 'protagonista', 'descricao', 'fala'])

/** junta = a fala é do bloco inteiro, não só deste plano: aí a pergunta "mostra a fala?" não vale para ele. */
export type PlanoV3 = { fala: string; prompt: string; junta?: boolean }
/** falado = a voz é dos personagens: som e fala na cena são o pedido, e a pergunta do som não vale. */
export type EntradaV3 = { pedido: string; planos: readonly PlanoV3[]; falado?: boolean }

export const SISTEMA_V3 = 'You proofread the final text of a short AI film. A video model will draw each SHOT literally from its text. You receive the customer\'s REQUEST and, for each shot, its NARRATION and its TEXT. Report only plain contradictions a viewer would notice. An empty list is the usual, correct answer. '
  + 'Report a problem with one of these kinds: '
  + '"style": the look written in the shot contradicts the look the customer asked for, or contradicts itself ("Photoreal film" with a "3D cartoon character"). '
  + '"lead_changes": the main character of one shot is a different person, animal or thing from the main character of another shot, although the story keeps the same one. '
  + '"invented": the shot shows a person, creature or key object that the story does not have, or that the story says is absent. Background people and ordinary props that fit the place are fine. '
  + '"two_descriptions": the same character has two descriptions that cannot both be true (age, sex, species, hair, skin, clothes), in one shot or across shots, or a description that contradicts the REQUEST. '
  + '"not_the_narration": the narration of that shot names a specific visible action or place, and the shot shows an unrelated one. Feelings, thoughts, comments to the viewer and free illustration are fine. '
  + '"sound": the shot text asks for something that can only be heard: a voice audible in the background, a radio broadcasting words, a song playing, a whisper, a quoted line of speech. The narrator is added later, so the engine would speak over it. A radio or a phone that is only seen is fine. '
  + '"shot" is the number of the shot. "quote" is copied exactly from the TEXT of that shot. "against" is copied exactly from the REQUEST, the NARRATION or the TEXT of any shot: the words it contradicts; an empty string only for "invented" and "sound". Never report spelling, grammar, camera, light, safety notes, or things you are unsure about.'
export const ESQUEMA_V3 = { type: 'object', additionalProperties: false, required: ['problems'], properties: { problems: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['kind', 'shot', 'quote', 'against'], properties: { kind: { type: 'string', enum: [...DO_MODELO] }, shot: { type: 'integer' }, quote: { type: 'string' }, against: { type: 'string' } } } } } } as const

const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()
const curto = (s: string) => { const t = limpa(s); return t.length > JUIZ_PLANO_CITACAO_CHARS ? `${t.slice(0, JUIZ_PLANO_CITACAO_CHARS - 1)}…` : t }
const EIXO = /(?:Medium shot, subject centered|Wide establishing shot, subject small|Extreme close-up on a telling detail|Close-up on (?:a telling detail|texture and light)|Low-angle shot looking up at the subject|Tracking shot gliding alongside the subject|Rear three-quarter view following the subject|Wide aerial overview|Ground-level shot|Top-down close-up)[^.]*\. /
const NINGUEM = /\bno people\b|\bno human figures\b|\bnobody (?:is )?(?:in|there)\b/i
const FICHA = /\b(?:Identity|Visible|Named characters? in this shot|Main character|Lead character)\b[^:]*:/i

export type AcusacaoV3 = { q: PerguntaV3; plano: number; trecho: string; contra: string }
/** O que o código vê sozinho no texto final, sem modelo. */
export function acusacoesDoCodigoV3(planos: readonly PlanoV3[]): AcusacaoV3[] {
  return planos.flatMap((p, i) => {
    const t = limpa(p.prompt), out: AcusacaoV3[] = [], eixo = EIXO.exec(t)?.[0]
    if (NINGUEM.test(t) && FICHA.test(t)) out.push({ q: 'ninguem', plano: i + 1, trecho: curto(NINGUEM.exec(t)?.[0] ?? ''), contra: curto(t.slice(FICHA.exec(t)?.index ?? 0)) })
    if (eixo && !enquadramentoCabe2612(eixo, t.replace(eixo, ''))) out.push({ q: 'enquadramento', plano: i + 1, trecho: curto(eixo), contra: '' })
    return out
  })
}
/** A resposta do modelo, conferida: o trecho está no plano que ele aponta, e o outro lado está no pedido, na fala ou em algum plano. */
export function conferirV3(bruto: unknown, e: EntradaV3): { acusacoes: AcusacaoV3[]; descartadas: number } | null {
  const l = bruto && typeof bruto === 'object' ? (bruto as { problems?: unknown }).problems : null
  if (!Array.isArray(l)) return null
  const acusacoes: AcusacaoV3[] = [], tudo = [e.pedido, ...e.planos.flatMap((p) => [p.fala, p.prompt])].map(limpa).join('\n')
  let descartadas = 0
  for (const x of l as Array<Record<string, unknown>>) {
    const q = NOME[x?.kind as (typeof DO_MODELO)[number]], n = Number(x?.shot), plano = Number.isInteger(n) ? e.planos[n - 1] : undefined, trecho = limpa(x?.quote), contra = limpa(x?.against)
    const vale = !!q && !!plano && !(q === 'som' && e.falado === true) && !(q === 'fala' && plano.junta === true) && citacaoNoTexto(trecho, plano.prompt) && (contra ? citacaoNoTexto(contra, tudo) && contra.toLowerCase() !== trecho.toLowerCase() : !PRECISA_DE_DOIS.has(q))
    if (!vale) { descartadas++; continue }
    if (!acusacoes.some((a) => a.q === q && a.plano === n)) acusacoes.push({ q, plano: n, trecho: curto(trecho), contra: curto(contra) })
  }
  return { acusacoes, descartadas }
}

/** As linhas "0-4 s (shot 1, hard cut): …" do texto enviado, na ordem do filme. Com uma fala por linha (o filme de um bloco), cada uma leva a sua; senão, a do bloco, marcada como de todos. */
export function planosDosBlocosV3(prompts: readonly string[], narracoes: readonly string[], falas: readonly string[] | null = null): PlanoV3[] {
  const planos = prompts.flatMap((p, i) => String(p ?? '').split('\n').filter((l) => /^\s*\d+(?:\.\d+)?-\d+(?:\.\d+)?\s*s\b/.test(l)).map((l) => ({ prompt: l.replace(/^\s*[\d.]+-[\d.]+\s*s\s*(?:\([^)]*\))?:?\s*/, ''), fala: String(narracoes[i] ?? '') })).map((x, _k, bloco) => (bloco.length > 1 ? { ...x, junta: true } : x)))
  return falas && falas.length === planos.length ? planos.map((x, i) => ({ prompt: x.prompt, fala: String(falas[i] ?? '') })) : planos
}

export type VereditoV3 = { versao: string; status: 'JUDGED' | 'UNVERIFIED'; motivo: string | null; apontou: boolean; perguntas: PerguntaV3[]; acusacoes: AcusacaoV3[]; descartadas: number; planos: number; blocos: boolean; ms: number }
export async function julgarV3(e: EntradaV3 & { blocos?: boolean }, opts: OpcoesSemanticas = {}): Promise<VereditoV3> {
  const planos = e.planos.filter((p) => limpa(p.prompt)).slice(0, 24), doCodigo = acusacoesDoCodigoV3(planos)
  const saida = (status: VereditoV3['status'], motivo: string | null, doModelo: AcusacaoV3[], descartadas: number, ms: number): VereditoV3 => { const acusacoes = [...doCodigo, ...doModelo].slice(0, 12); return { versao: JUIZ_PLANO_V3_VERSAO, status, motivo, apontou: acusacoes.length > 0, perguntas: [...new Set(acusacoes.map((a) => a.q))], acusacoes, descartadas, planos: planos.length, blocos: e.blocos === true, ms } }
  if (!planos.length) return saida('UNVERIFIED', 'sem_plano', [], 0, 0)
  const r = await perguntaSemantica({ system: SISTEMA_V3, nome: 'juiz_v3', schema: ESQUEMA_V3 as unknown as Record<string, unknown>, maxTokens: 900,
    user: `REQUEST:\n${limpa(e.pedido).slice(0, 2500)}\n\n${planos.map((p, i) => `SHOT ${i + 1}\nNARRATION${p.junta ? ' (shared by several shots)' : ''}: ${limpa(p.fala).slice(0, 700) || '(none)'}\nTEXT: ${limpa(p.prompt).slice(0, 1800)}`).join('\n\n')}`,
    ler: (o) => conferirV3(o, { pedido: e.pedido, planos, falado: e.falado === true }) }, { ...opcoesDoModelo2512('substituto'), timeoutMs: JUIZ_PLANO_V3_TETO_MS, prazoTotalMs: JUIZ_PLANO_V3_TETO_MS, tentativasExtras: 0, ...opts })
  return r.ok ? saida('JUDGED', null, r.valor.acusacoes, r.valor.descartadas, r.ms) : saida('UNVERIFIED', r.erro, [], 0, r.ms)
}
/** Solta e esquece: a rota não espera, e nenhum erro sai daqui. */
export function observarV3(e: EntradaV3 & { blocos?: boolean }, gravar: (v: VereditoV3) => unknown, o: { modo?: ModoJuizV3; opts?: OpcoesSemanticas; waitUntil?: ((p: Promise<unknown>) => void) | null } = {}): Promise<void> | null {
  if ((o.modo ?? JUIZ_PLANO_V3) !== 'observa') return null
  const copia = { pedido: String(e.pedido ?? ''), blocos: e.blocos === true, falado: e.falado === true, planos: e.planos.map((p) => ({ fala: String(p?.fala ?? ''), prompt: String(p?.prompt ?? ''), ...(p?.junta ? { junta: true } : {}) })) }
  const p = (async () => { try { await gravar(await julgarV3(copia, o.opts)) } catch { /* só observa */ } })()
  try { (o.waitUntil === undefined ? waitUntilDaRequisicao() : o.waitUntil)?.(p) } catch { /* sem contexto: já está correndo */ }
  return p
}
