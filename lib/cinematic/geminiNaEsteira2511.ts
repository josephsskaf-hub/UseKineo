import { filaComAviso3112 } from '@/lib/cinematic/filaComAviso3112'
// KINEO-GEMINI-NA-ESTEIRA-2511 [CEO 25/11 11:05, desenho aprovado: docs/semana-2/DESENHO-GEMINI-NA-ESTEIRA-2511.md; dono 25/11: o filme do Gemini Omni Flash 1.2
// com as duas fichas do 499143ac levou NOTA 10, "melhor que o Kling"] — no filme grátis com foto de referência, a casa manda o pedido ao Gemini Omni Flash 1.2
// (google/gemini-omni-flash/v1.2/reference-to-video) em vez do Kling 4 reference. O PEDIDO nasce dos planos que já montamos para o Kling 4, sem reescrever plano:
//   · um texto só (o Gemini não tem multi_prompt): o cabeçalho "15-second vertical 9:16 film, N shots with hard cuts. REFERENCES: <IMAGE_REF_0> is …" e uma
//     linha por plano "a-b s (shot k, hard cut): <o texto do plano, byte a byte>", com @Image1/@Image2 trocados por <IMAGE_REF_0>/<IMAGE_REF_1>;
//   · as mesmas fotos, na mesma ordem; 15 s, 720p, 9:16.
// A RECUSA chega DEPOIS do envio (23/11: o envio deu 200 e, ~90 s depois, a consulta deu 422 "invalid_request … Could not generate a video with the given
// inputs"): a queda para o Kling 4 reference, com a entrada EXATA do Kling 4 guardada no claim, mora no acompanhamento assíncrono do filme grátis
// (lib/kling4TrialAsyncStatus), uma vez só (troca atômica no claim) e sem novo débito. Depois da queda vale a lógica de hoje do Kling 4 (prazo e reserva).
// O áudio nativo do Gemini sai na montagem (o clipe único entra com volume 0%, como o do Kling 4). O selo vem do modelo que entregou (filmEngineUsed: 'omni').
// Interruptor GEMINI_NA_ESTEIRA_2511: 'internal' = só a lista EXATA da casa; cliente e 'off' = nenhum pedido ao Gemini, byte a byte o de antes. A chave é
// uma constante no código, como todas as outras: desligar pede um deploy (não há interruptor sem deploy no padrão da casa).
// Termos lidos em 25/11 (fal.ai/models/google/gemini-omni-flash/v1.2/reference-to-video, /api, fal.ai/gemini-omni, fal.ai/api/models?keywords=gemini-omni,
// fal.ai/legal/*): "Commercial use", status público, sem end_user_id, sem acesso só de empresa. Vale o geral da fal: a API não fica exposta ao usuário final
// (chamamos do servidor), usuário de 18 anos ou mais, nada de semelhança de pessoa real sem consentimento.
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { aplicarCabecalhoSemDialogoOmni0812, type ModoMotorGuia0812 } from '@/lib/cinematic/motoresGuias0812' // KINEO-MOTORES-GUIAS-0812 G2

export const GEMINI_NA_ESTEIRA_2511_VERSAO = 'gemini_na_esteira_2511_v1'
// KINEO-NOME-HONESTO-2511 — a chave (e o seu tipo) mora em geminiNaEsteiraChave2511.ts, sem import, para o nome público do motor ler sem a lista da casa.
// Mudar a chave = mudar LÁ ('public' = todo filme grátis com referência e 15 s; 'internal' = só a casa; 'off' = o pedido de antes do Gemini, byte a byte).
import type { ModoGeminiNaEsteira2511 } from '@/lib/cinematic/geminiNaEsteiraChave2511'
export { GEMINI_NA_ESTEIRA_2511, type ModoGeminiNaEsteira2511 } from '@/lib/cinematic/geminiNaEsteiraChave2511'
export const geminiNaEsteiraLigado = (modo: ModoGeminiNaEsteira2511, email: string | null | undefined): boolean =>
  modo === 'public' || (modo === 'internal' && contaDaCasaExata(email))
export const GEMINI_OMNI_REF_MODEL = 'google/gemini-omni-flash/v1.2/reference-to-video'
// KINEO-TRIAL-OMNI-0212 [dono 02/12] — o filme grátis sem foto também vai ao Gemini (i2v e t2v); o interruptor e os nomes moram no módulo puro
import { motorCaiu2812 } from '@/lib/cinematic/motorCaiu2812'
import { TRIAL_OMNI_0212, GEMINI_OMNI_I2V_MODEL, GEMINI_OMNI_T2V_MODEL, rotaDoGratis0212, ehModeloGeminiDoGratis, type ModoTrialOmni0212 } from '@/lib/cinematic/trialOmni0212'
export { TRIAL_OMNI_0212, TRIAL_OMNI_0212_VERSAO, GEMINI_OMNI_I2V_MODEL, GEMINI_OMNI_T2V_MODEL, ehModeloGeminiDoGratis } from '@/lib/cinematic/trialOmni0212'
const GEMINI_FILA = 'https://queue.fal.run/google/gemini-omni-flash'
/** Preço por segundo a 720p (ficha da fal, 25/11; KINEO-TRIAL-OMNI-0212: o mesmo nos endpoints v1.2 i2v e t2v, lido em 02/12), sem os tokens de entrada e de saída (a ficha não dá o preço deles e a resposta não traz o uso). */
export const GEMINI_OMNI_REF_USD_PER_S_720P = 0.0819
/** O prazo do Gemini antes de UMA consulta grátis; rodando = espera até o extra; na fila ou sem resposta = a queda para o Kling 4.
 *  KINEO-TRIAL-OMNI-0212 ('on'): o prazo NÃO derruba mais o Gemini — na fila ou rodando, espera até os tetos abaixo; a API fora do ar depois do prazo + o extra cai. */
export const GEMINI_PRAZO_MS = 4 * 60_000
export const GEMINI_ESPERA_EXTRA_MS = 2 * 60_000
/** KINEO-TRIAL-OMNI-0212 [revisor 02/12, conserto 1] — os tetos do 'on', bem abaixo dos 100 min do refund-sweep (lib/cinematic/refund.ts): na fila (IN_QUEUE)
 *  há 15 min = cancela na fal (fila não cobra) e cai para o Kling 4; rodando, ou com o status ilegível (404, outro id, status desconhecido), há 30 min = cai. */
export const GEMINI_TETO_FILA_MS = 15 * 60_000
export const GEMINI_TETO_RODANDO_MS = 30 * 60_000
/** A queda iniciada por um servidor que morreu antes de gravar o recibo do Kling 4: depois disto ninguém espera mais (a regra de hoje: nunca reenviar). */
export const GEMINI_QUEDA_ORFA_MS = 90_000
export const GEMINI_ENVIO_EVENTO = 'gemini_esteira_envio'
export const GEMINI_QUEDA_EVENTO = 'gemini_esteira_queda'

export type EntradaDoGemini = { prompt: string; image_urls: string[]; duration: number; resolution: '720p'; aspect_ratio: '9:16' }
const REF_RE = /@Image([12])\b/g
// ═══ KINEO-GEMINI-REF-NATURAL-3011 [CEO semana 3, 30/11: Direção do filme, item 4 — guia oficial por motor] ═══
// A doc oficial do Omni (https://aistudio.google.com/docs/omni, conferida em 30/11 e em docs/semana-3/GUIA-PROMPT-POR-MOTOR-3011.md §3.3): não usar
// <FIRST_FRAME>, <LAST_FRAME>, <IMAGE_REF_0>, <VIDEO_REF_0> — estão descontinuadas — e dizer em linguagem natural como cada imagem deve ser usada
// ("Using the provided images for the detective, …"). Com o interruptor, @Image1/@Image2 viram "the person in the first/second reference image" e o
// cabeçalho diz qual imagem é quem. Sem o interruptor (cliente, 'off'): o pedido de hoje, byte a byte. Guardião: scripts/test-gemini-ref-natural-3011.mjs.
export type ModoGeminiRefNatural = 'off' | 'internal' | 'all'
/** CEO 30/11: 'internal' = só a conta exata do ensaio; 'all' só com revisor, prova paga e o sim da CEO. */
export const GEMINI_REF_NATURAL_3011: ModoGeminiRefNatural = 'all' // KINEO-VIRAR-FICHA-3011 [dono 30/11 ~15:45 "Pode virar"]: todo cliente; a casa exata só com direcao_3011 (na rota)
export const geminiRefNaturalLigada = (modo: ModoGeminiRefNatural, contaDoEnsaio: boolean): boolean => modo === 'all' || (modo === 'internal' && contaDoEnsaio)
const ORDINAL_3011 = ['first', 'second'] as const
// KINEO-GEMINI-REF-BICHO-0412 [CEO 04/12, V11] — nunca chamar animal/criatura de "the person" nem usar "who" humano.
// Chave desligada, 'humano' ou tipos ausentes = byte a byte a origin/main ('person' + 'who').
export const GEMINI_REF_BICHO_0412: boolean = true // desligar = false
export type TipoRefGemini0412 = 'humano' | 'animal' | 'criatura'
export const substantivoRefGemini0412 = (tipo: TipoRefGemini0412 | null | undefined, ativo: boolean = GEMINI_REF_BICHO_0412): 'person' | 'animal' | 'character' =>
  !ativo ? 'person' : tipo === 'animal' ? 'animal' : tipo === 'criatura' ? 'character' : 'person'

/** KINEO-GEMINI-REF-BICHO-0412 — pós-ajuste idempotente sobre prompt natural já montado (narrado ou falado) quando há referência não-humana; humano ou chave desligada = mesmo texto byte a byte. */
export function ajustarPromptRefBicho0412(prompt: string, tipos: ReadonlyArray<TipoRefGemini0412 | null | undefined>, ativo: boolean = GEMINI_REF_BICHO_0412): string {
  if (!ativo || !tipos.some((t) => t && t !== 'humano')) return prompt
  let out = prompt.replace(/the person in the (first|second) reference image/g, (_m, ord: string) => {
    const idx = ord === 'second' ? 1 : 0
    return `the ${substantivoRefGemini0412(tipos[idx], ativo)} in the ${ord} reference image`
  })
  if (substantivoRefGemini0412(tipos[0], ativo) !== 'person') {
    out = out.replace(/, who keeps the same look( and the same voice)? in every shot where they appear\./, ', keeping the same look$1 in every shot where it appears.')
  }
  return out
}

/** O pedido do Gemini a partir da entrada do Kling 4 reference já montada (multi_prompt + image_urls). Fora do formato = null (o Kling 4 de sempre). */
export function geminiDoKling4(input: unknown, nomes: ReadonlyArray<string | null | undefined>, opcoes: { referenciaNatural?: boolean; tipos?: ReadonlyArray<TipoRefGemini0412 | null | undefined>; casaExata?: boolean; modoG2?: ModoMotorGuia0812 } = {}): EntradaDoGemini | null {
  const natural = opcoes.referenciaNatural === true // KINEO-GEMINI-REF-NATURAL-3011
  const tipos = opcoes.tipos ?? [] // KINEO-GEMINI-REF-BICHO-0412
  const i = input && typeof input === 'object' ? (input as Record<string, unknown>) : null
  if (!i || i.duration !== 15 || i.resolution !== '720p' || i.aspect_ratio !== '9:16') return null
  const fotos = i.image_urls, tiros = i.multi_prompt
  if (!Array.isArray(fotos) || fotos.length < 1 || fotos.length > 2 || !fotos.every((u) => typeof u === 'string' && /^https:\/\/\S+$/.test(u))) return null
  if (!Array.isArray(tiros) || tiros.length < 1 || tiros.length > 6) return null
  const quem = fotos.map((_, k) => String(nomes[k] ?? '').replace(/\s+/g, ' ').trim())
  if (quem.some((n) => !n || n.length > 80 || /[<>]/.test(n))) return null
  let t = 0
  const linhas: string[] = []
  for (let k = 0; k < tiros.length; k++) {
    const s = tiros[k] && typeof tiros[k] === 'object' ? (tiros[k] as Record<string, unknown>) : null
    const d = s?.duration, p = s?.prompt
    if (typeof d !== 'number' || !Number.isInteger(d) || d < 1 || typeof p !== 'string' || !p.trim()) return null
    const refs = [...p.matchAll(REF_RE)].map((m) => Number(m[1]))
    if (refs.some((r) => r > fotos.length) || /<IMAGE_REF_\d+>/.test(p)) return null
    const linha = `${t}-${t + d} s (shot ${k + 1}, hard cut): ${p.replace(REF_RE, (_m, n) => `<IMAGE_REF_${Number(n) - 1}>`)}`
    linhas.push(natural ? linha.replace(/<IMAGE_REF_([01])>/g, (_m, n) => `the ${substantivoRefGemini0412(tipos[Number(n)])} in the ${ORDINAL_3011[Number(n)]} reference image`) : linha) // KINEO-GEMINI-REF-NATURAL-3011 // KINEO-GEMINI-REF-BICHO-0412
    t += d
  }
  if (t !== 15) return null
  const humano0 = substantivoRefGemini0412(tipos[0]) === 'person'
  const referencias = natural // KINEO-GEMINI-REF-NATURAL-3011
    ? (quem.length === 2
      ? `The first reference image shows ${quem[0]} and the second reference image shows ${quem[1]}; each keeps the same look in every shot where they appear.`
      : humano0
        ? `The first reference image shows ${quem[0]}, who keeps the same look in every shot where they appear.`
        : `The first reference image shows ${quem[0]}, keeping the same look in every shot where it appears.`)
    : quem.length === 2
    ? `<IMAGE_REF_0> is ${quem[0]} and <IMAGE_REF_1> is ${quem[1]}; each keeps the same look in every shot where they appear.`
    : humano0
      ? `<IMAGE_REF_0> is ${quem[0]}, who keeps the same look in every shot where they appear.`
      : `<IMAGE_REF_0> is ${quem[0]}, keeping the same look in every shot where it appears.`
  const cabecaBase = `15-second vertical 9:16 film, ${tiros.length} shot${tiros.length === 1 ? '' : 's'} with hard cuts. REFERENCES: ${referencias}`
  const cabeca = aplicarCabecalhoSemDialogoOmni0812(cabecaBase, { casaExata: opcoes.casaExata === true, modo: opcoes.modoG2 }) /* KINEO-CONSERTO-LIGA-PARA-TODOS-1112 */ // KINEO-MOTORES-GUIAS-0812 G2
  return { prompt: [cabeca, ...linhas].join('\n'), image_urls: [...(fotos as string[])], duration: 15, resolution: '720p', aspect_ratio: '9:16' }
}

// ═══ KINEO-TRIAL-OMNI-0212 [dono 02/12: o filme grátis 100% no Gemini Omni Flash 1.2] — o pedido do Kling 4 i2v/t2v já montado vira o do Gemini ═══
// Os mesmos planos, byte a byte, num texto só (o Gemini não tem multi_prompt): o cabeçalho e uma linha por plano "a-b s (shot k, hard cut): …", como no
// pedido com referência. Sai só a etiqueta de imagem que o Kling 4 põe na frente ("Scene k: use the start image." etc.), que não tem sentido para o Gemini.
// i2v: a imagem-chave aprovada do 1º plano é o 1º quadro (image_url); as do meio não vão (o schema v1.2 não tem quadro do meio; end_image_url corta em
// 10 s). Fora do formato (não 15 s, não 720p, plano vazio, citação @Image) = null: o Kling 4 de sempre.
export type EntradaGeminiI2V = { prompt: string; image_url: string; duration: number; resolution: '720p'; aspect_ratio: '9:16' }
export type EntradaGeminiT2V = { prompt: string; duration: number; resolution: '720p'; aspect_ratio: '9:16' }
export type EntradaGeminiSimples = EntradaGeminiI2V | EntradaGeminiT2V
const ETIQUETA_DO_KLING4 = /^Scene \d+: (?:use the start image\.|use middle keyframe \d+\.|text-directed shot, no new keyframe for this scene\.)\s*/
export function geminiDoGratis0212(modo: ModoTrialOmni0212, kling4Model: unknown, input: unknown, opcoes: { casaExata?: boolean; modoG2?: ModoMotorGuia0812 } = {}): { model: string; entrada: EntradaGeminiSimples } | null {
  const rota = rotaDoGratis0212(modo, kling4Model)
  if (rota !== 'gemini_i2v' && rota !== 'gemini_t2v') return null
  const i = input && typeof input === 'object' ? (input as Record<string, unknown>) : null
  if (!i || i.duration !== 15 || i.resolution !== '720p') return null
  const tiros = i.multi_prompt
  if (!Array.isArray(tiros) || tiros.length < 1 || tiros.length > 6) return null
  const foto = rota === 'gemini_i2v' ? i.start_image_url : null
  if (rota === 'gemini_i2v' && (typeof foto !== 'string' || !/^https:\/\/\S+$/.test(foto))) return null
  if (rota === 'gemini_t2v' && i.aspect_ratio !== '9:16') return null
  let t = 0
  const linhas: string[] = []
  for (let k = 0; k < tiros.length; k++) {
    const s = tiros[k] && typeof tiros[k] === 'object' ? (tiros[k] as Record<string, unknown>) : null
    const d = s?.duration, p = typeof s?.prompt === 'string' ? s.prompt.replace(ETIQUETA_DO_KLING4, '').trim() : ''
    if (typeof d !== 'number' || !Number.isInteger(d) || d < 1 || !p || /@Image\d|<IMAGE_REF_\d+>/.test(p)) return null
    linhas.push(`${t}-${t + d} s (shot ${k + 1}, hard cut): ${p}`)
    t += d
  }
  if (t !== 15) return null
  const cabecaBase = `15-second vertical 9:16 film, ${tiros.length} shot${tiros.length === 1 ? '' : 's'} with hard cuts.${rota === 'gemini_i2v' ? ' The provided image is the first frame of shot 1.' : ''}`
  const cabeca = aplicarCabecalhoSemDialogoOmni0812(cabecaBase, { casaExata: opcoes.casaExata === true, modo: opcoes.modoG2 }) /* KINEO-CONSERTO-LIGA-PARA-TODOS-1112 */ // KINEO-MOTORES-GUIAS-0812 G2
  const prompt = [cabeca, ...linhas].join('\n')
  return rota === 'gemini_i2v'
    ? { model: GEMINI_OMNI_I2V_MODEL, entrada: { prompt, image_url: foto as string, duration: 15, resolution: '720p', aspect_ratio: '9:16' } }
    : { model: GEMINI_OMNI_T2V_MODEL, entrada: { prompt, duration: 15, resolution: '720p', aspect_ratio: '9:16' } }
}

import { recusaDeConteudo } from '@/lib/cinematic/recusaDoMotor2812'
/** O envio recusado de cara (4xx): nada aceito, nada cobrado; a rota manda o Kling 4 na hora, com a mesma entrada. */
export class GeminiRecusadoNoEnvio extends Error { constructor(readonly http: number) { super('gemini_recusado_no_envio') } }
/** `onRecusa` (KINEO-SALDO-GUARDA-FILME-2512): a recusa explícita com o texto do fornecedor, para a rota separar saldo de moderação e de formato. */
type Rede = { apiKey: string; /** KINEO-ENVIO-INCERTO-2612 — quanto esperar pelo recibo (padrão 10 s) */ prazoDoReciboMs?: number; fetchImpl?: typeof fetch; now?: () => number; onPost?: () => void; onRecusa?: (status: number, corpo: string, model: string) => void }
/** UM POST, sem repetição. 4xx = recusa explícita; 5xx, prazo ou recibo ilegível = ambíguo (quem chama NÃO reenvia). */
export async function submitGeminiTrialVideo(entrada: EntradaDoGemini | EntradaGeminiSimples, deps: Rede, model: string = GEMINI_OMNI_REF_MODEL): Promise<{ requestId: string; model: string; submittedAt: string }> {
  if (!deps.apiKey) throw new Error('gemini_indisponivel')
  if (!ehModeloGeminiDoGratis(model)) throw new Error('gemini_modelo_fora_da_lista') // KINEO-TRIAL-OMNI-0212 — só os três endpoints v1.2 (antes de qualquer POST)
  const submittedAt = new Date((deps.now ?? Date.now)()).toISOString()
  deps.onPost?.()
  const r = await (deps.fetchImpl ?? fetch)(filaComAviso3112(`https://queue.fal.run/${model}`), {
    method: 'POST', headers: { Authorization: `Key ${deps.apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(entrada), signal: AbortSignal.timeout(deps.prazoDoReciboMs ?? 10_000), cache: 'no-store',
  })
  if (deps.onRecusa && Math.floor(r.status / 100) === 4 && r.status !== 408) deps.onRecusa(r.status, await r.text().catch(() => ''), model) // KINEO-SALDO-GUARDA-FILME-2512
  if (!r.ok) { if (r.status >= 400 && r.status < 500 && r.status !== 408) throw new GeminiRecusadoNoEnvio(r.status); throw new Error(`gemini_http_${r.status}`) }
  const recibo = await r.json().catch(() => null) as { request_id?: unknown } | null
  const requestId = typeof recibo?.request_id === 'string' ? recibo.request_id.trim() : ''
  if (!requestId || requestId.length > 512) throw new Error('gemini_sem_recibo')
  return { requestId, model, submittedAt }
}

/** O texto de erro da fal, sem texto de cliente: só o tipo e a mensagem do 1º detalhe (a fal não ecoa o prompt), cortados. */
export function erroDaFal(corpo: unknown, http: number | null): string {
  const o = corpo && typeof corpo === 'object' ? (corpo as Record<string, unknown>) : null
  const det = Array.isArray(o?.detail) ? (o!.detail as unknown[])[0] : o?.detail
  const d = det && typeof det === 'object' ? (det as Record<string, unknown>) : null
  const tipo = typeof d?.type === 'string' ? d.type : typeof o?.error === 'string' ? 'error' : null
  const msg = typeof d?.msg === 'string' ? d.msg : typeof det === 'string' ? det : typeof o?.error === 'string' ? o.error : null
  return [http ? `http_${http}` : null, tipo, msg].filter(Boolean).join(' · ').replace(/https?:\/\/\S+/g, '<url>').replace(/\s+/g, ' ').slice(0, 300) || 'sem_detalhe'
}
export type ConsultaDoGemini = { status: 'pending' | 'processing' | 'done' | 'failed'; url: string | null; erro: string | null; apiFora?: true; ilegivel?: true; caiu?: string; cancelado?: true }
/** Um ciclo de status e resultado. Erro de rede ou resposta estranha = 'processing' (espera); só a falha provada vira 'failed'.
 *  KINEO-TRIAL-OMNI-0212 — a API sem resposta (rede, prazo da chamada, HTTP 5xx ou 200 que não é JSON) vem marcada com apiFora: é a "queda de API" que
 *  autoriza a troca; [revisor 02/12, conserto 2] só depois de DUAS consultas seguidas sem resposta (um soluço não paga dois motores). O status que não se
 *  lê (404, outro id, status desconhecido) vem marcado com ilegivel: espera, mas dentro do teto de 30 min (nunca "rodando" para sempre). */
export async function pollGeminiTrialVideo(requestId: string, deps: { apiKey: string; fetchImpl?: typeof fetch }): Promise<ConsultaDoGemini> {
  const primeira = await umaConsultaDoGemini(requestId, deps)
  if (primeira.apiFora !== true) return primeira
  if (primeira.caiu) { // MOTOR-CAIU-2812 — o erro é do próprio motor, com o trabalho terminado: lido igual outra vez, acabou, e a troca de motor não espera o prazo
    const segunda = await umaConsultaDoGemini(requestId, deps)
    return segunda.caiu === primeira.caiu ? { status: 'failed', url: null, erro: segunda.caiu, apiFora: true } : segunda
  }
  return umaConsultaDoGemini(requestId, deps) // KINEO-TRIAL-OMNI-0212 [revisor 02/12, conserto 2] — repete UMA vez; apiFora só se as duas falharem
}
async function umaConsultaDoGemini(requestId: string, deps: { apiKey: string; fetchImpl?: typeof fetch }): Promise<ConsultaDoGemini> {
  const rodando: ConsultaDoGemini = { status: 'processing', url: null, erro: null }
  if (!deps.apiKey || !requestId) return rodando
  const base = `${GEMINI_FILA}/requests/${encodeURIComponent(requestId)}`
  const get = (url: string) => (deps.fetchImpl ?? fetch)(url, { headers: { Authorization: `Key ${deps.apiKey}` }, signal: AbortSignal.timeout(8_000), cache: 'no-store' })
  const fora = (porque: string): ConsultaDoGemini => ({ status: 'processing', url: null, erro: `api_fora · ${porque}`, apiFora: true }) // KINEO-TRIAL-OMNI-0212
  const ilegivel = (porque: string): ConsultaDoGemini => ({ status: 'processing', url: null, erro: `status_ilegivel · ${porque}`, ilegivel: true }) // [revisor 02/12, conserto 1]
  try {
    const st = await get(`${base}/status`)
    if (!st.ok) return st.status >= 500 ? fora(`http_${st.status}`) : ilegivel(`http_${st.status}`)
    const s = await st.json().catch(() => undefined) as { request_id?: unknown; status?: string; error?: unknown } | null | undefined
    if (s === undefined) return fora('sem_json')
    if (s?.request_id !== requestId) return ilegivel('outro_id')
    if (s.status === 'FAILED' || (s.status === 'COMPLETED' && s.error)) return { status: 'failed', url: null, erro: erroDaFal(s, null) }
    if (s.status === 'CANCELED' || s.status === 'CANCELLED') return { ...ilegivel('cancelado'), cancelado: true }
    if (s.status === 'IN_QUEUE') return { status: 'pending', url: null, erro: null }
    if (s.status === 'IN_PROGRESS') return rodando
    if (s.status !== 'COMPLETED') return ilegivel('status_desconhecido')
    const res = await get(base)
    const data = await res.json().catch(() => undefined) as { request_id?: unknown; video?: { url?: unknown }; error?: unknown } | null | undefined
    if (data?.request_id !== undefined && data.request_id !== requestId) return ilegivel('outro_id')
    if (res.status >= 500 && motorCaiu2812(res.status, data)) return { ...fora(`http_${res.status}`), caiu: erroDaFal(data, res.status) }
    if (!res.ok) return res.status === 422 || res.status === 400 ? { status: 'failed', url: null, erro: erroDaFal(data, res.status) } : res.status >= 500 ? fora(`http_${res.status}`) : ilegivel(`http_${res.status}`)
    if (data === undefined) return fora('sem_json')
    const url = typeof data?.video?.url === 'string' && /^https:\/\//.test(data.video.url) ? data.video.url : null
    return url && !data?.error ? { status: 'done', url, erro: null } : { status: 'failed', url: null, erro: erroDaFal(data, null) }
  } catch { return fora('rede') }
}

/** KINEO-TRIAL-OMNI-0212 [revisor 02/12] — ao cair, pede à fal que cancele o pedido do Gemini (na fila, não cobra). Best-effort: nunca lança, nunca reenvia. */
export async function cancelarGeminiNaFal(requestId: string, deps: { apiKey: string; fetchImpl?: typeof fetch; confirmar?: boolean }): Promise<boolean> {
  if (!deps.apiKey || !requestId) return false
  try {
    const r = await (deps.fetchImpl ?? fetch)(`${GEMINI_FILA}/requests/${encodeURIComponent(requestId)}/cancel`, { method: 'PUT', headers: { Authorization: `Key ${deps.apiKey}` }, signal: AbortSignal.timeout(5_000), cache: 'no-store' })
    if (!deps.confirmar || !r.ok) return r.ok
    const b = await r.json().catch(() => null)
    return b?.request_id === requestId && (b.status === 'CANCELLED' || b.status === 'CANCELED')
  } catch { return false }
}

/** A decisão do acompanhamento sobre o Gemini. 'queda' = mandar o Kling 4 (motivo junto); 'esperar' = nada a fazer agora. */
export type DecisaoDoGemini = { acao: 'entregar'; url: string } | { acao: 'esperar' } | { acao: 'queda'; motivo: 'recusa' | 'prazo' | 'api_fora'; erro: string | null }
export function decisaoDoGemini(c: ConsultaDoGemini, idadeMs: number, modo: ModoTrialOmni0212 = TRIAL_OMNI_0212): DecisaoDoGemini {
  if (c.status === 'done' && c.url) return { acao: 'entregar', url: c.url }
  if (c.status === 'failed' && c.apiFora) return { acao: 'queda', motivo: 'api_fora', erro: c.erro } // MOTOR-CAIU-2812 — motor fora do ar não é recusa do pedido
  if (c.status === 'failed') return { acao: 'queda', motivo: 'recusa', erro: c.erro }
  if (idadeMs < GEMINI_PRAZO_MS) return { acao: 'esperar' }
  // KINEO-TRIAL-OMNI-0212 [dono 02/12: fallback SÓ em erro ou queda de API] — passou do prazo com a fal respondendo: espera, sem trocar de motor em
  // silêncio, até os tetos (fila 15 min; rodando ou ilegível 30 min; motivo 'prazo', com o evento da queda). A API sem resposta em duas consultas seguidas
  // depois do prazo + o extra cai (motivo 'api_fora'). 'off' = a regra de antes.
  if (modo === 'on') {
    if (c.apiFora === true && idadeMs >= GEMINI_PRAZO_MS + GEMINI_ESPERA_EXTRA_MS) return { acao: 'queda', motivo: 'api_fora', erro: c.erro }
    // [revisor 02/12, conserto 1] os tetos: ninguém fica no carregando até o refund-sweep (100 min) sem filme
    if (c.status === 'pending' && idadeMs >= GEMINI_TETO_FILA_MS) return { acao: 'queda', motivo: 'prazo', erro: 'teto_fila_15min' }
    if (idadeMs >= GEMINI_TETO_RODANDO_MS) return { acao: 'queda', motivo: 'prazo', erro: c.erro ? `teto_30min · ${c.erro}` : 'teto_30min' }
    return { acao: 'esperar' }
  }
  if (c.status === 'processing' && idadeMs < GEMINI_PRAZO_MS + GEMINI_ESPERA_EXTRA_MS) return { acao: 'esperar' }
  return { acao: 'queda', motivo: 'prazo', erro: null }
}

/** UM POST do Kling 4 reference com a entrada EXATA guardada no claim. Mesma disciplina do envio de hoje: recibo incerto nunca autoriza outro envio. */
export class EnvioDoKling4Incerto extends Error { constructor(readonly ambiguo: boolean, readonly http: number | null, readonly conteudo = false) { super('kling4_da_queda_' + (ambiguo ? 'incerto' : 'recusado')) } }
export async function submitKling4DaQueda(model: string, input: Record<string, unknown>, deps: Rede): Promise<string> {
  if (!deps.apiKey) throw new EnvioDoKling4Incerto(false, null)
  let r: Response
  try {
    r = await (deps.fetchImpl ?? fetch)(filaComAviso3112(`https://queue.fal.run/${model}`), { method: 'POST', headers: { Authorization: `Key ${deps.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(input), signal: AbortSignal.timeout(10_000), cache: 'no-store' })
  } catch { throw new EnvioDoKling4Incerto(true, null) }
  if (!r.ok) {
    const conteudo = (r.status === 400 || r.status === 422) && typeof r.json === 'function' && recusaDeConteudo(await r.json().catch(() => null), r.status)
    throw new EnvioDoKling4Incerto(r.status === 408 || r.status >= 500, r.status, conteudo)
  }
  const recibo = await r.json().catch(() => null) as { request_id?: unknown } | null
  const id = typeof recibo?.request_id === 'string' ? recibo.request_id.trim() : ''
  if (!id || id.length > 512) throw new EnvioDoKling4Incerto(true, r.status)
  return id
}
