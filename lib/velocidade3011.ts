// KINEO-VELOCIDADE-3011 [dono 30/11: "videos estao demorando muito tambem, o que podemos fazer pra serem mais rapidos?"; missão da CEO]
// Cinco consertos de TEMPO (1, 2, 4, 5, 6 da tabela; decisão da CEO 30/11), sem mudar motor, preço ou pedido ao fornecedor; cada um com o seu
// interruptor. Diagnóstico e tabela em docs/semana-3/VELOCIDADE-3011.md. Os dois primeiros abaixo; (2), (5) e (6) mais adiante.
//
// (1) CUTUCADA DUPLA no cron finish-stranded-renders. 41 de 57 filmes (7 dias) são montados pelo cron (a aba não está viva) e saem
//     120,0 s depois do compose (p90 121 s), contra 65 s quando a aba monta. O Creatomate entrega o filme de 15 s em 25-30 s. A espera
//     é nossa: lib/free15GateServer devolve "pending" de propósito na consulta em que o juiz roda ("read the stored terminal verdict
//     on the NEXT poll"). A aba consulta de novo em 2,5 s; o cron só no minuto seguinte (N+2). Agora, quando a 1ª cutucada volta
//     "em revisão" (quality_review / safety_review), o cron cutuca a 2ª vez NA HORA: ela lê o veredito guardado e entrega.
//     Mesma rota, mesmo modo serviço, idempotente (o portão é compare-and-set; a linha em `videos` tem a checagem de sempre).
//     Custo: 1 GET a mais no Creatomate por filme (teto deles: 30 a cada 10 s por conta).
//
// (2) FOLHA ADIANTADA no generate-video-cinematic. A folha de personagem (FLUX dev) só era pedida DEPOIS do pool de fotos-base
//     (≈ 20 s). Agora o MESMO pedido (mesmo prompt, mesma semente, mesmo quadro) sai no começo do pool e o bloco da folha usa a promessa
//     já em voo. Se a chave do pedido de hoje não bater byte a byte com a adiantada, o bloco gera como sempre.
//
// Interruptor único por conserto: 'off' = byte a byte o de antes · 'internal' = só a lista exata da casa · 'all' = todo mundo.
import { contaDaCasaExata } from '@/lib/internalAccounts'

export type ModoVelocidade3011 = 'off' | 'internal' | 'all'
export const CUTUCADA_DUPLA_3011: ModoVelocidade3011 = 'all' // [TRAVA 8.2] CEO 30/11, revisor PODE IR + correções 191d91f2a; dono: 'videos estao demorando muito' — era 'internal'
export const FOLHA_ADIANTADA_3011: ModoVelocidade3011 = 'internal' // CEO 30/11: muda a imagem → só a casa até 2 filmes reais sem queda de nota
export const VELOCIDADE_3011_VERSAO = 'velocidade_3011_v1'

export function velocidadeLigada(modo: ModoVelocidade3011, email: string | null | undefined): boolean {
  return modo === 'all' || (modo === 'internal' && contaDaCasaExata(email))
}

/** A resposta da 1ª cutucada pede a 2ª? Só "processando EM REVISÃO" (o juiz do grátis rodou agora, ou o filtro de nudez
 *  estourou o corte de 20 s). Acerto de crédito (reconcile), erro, pronto ou render ainda em curso: não. */
export function pedeSegundaCutucada(corpo: unknown): boolean {
  if (!corpo || typeof corpo !== 'object') return false
  const c = corpo as Record<string, unknown>
  if (c.phase !== 'processing' || c.reconcile === true) return false
  return c.quality_review === true || c.safety_review === true
}

/** Cutuca; se a resposta pede, cutuca uma 2ª vez na hora (nunca uma 3ª). A 1ª lança como sempre lançou (o chamador
 *  segue com o catch de antes); a 2ª nunca lança: falhou = vale a resposta da 1ª, e o minuto seguinte cutuca como hoje. */
export async function cutucarComSegunda(
  cutucar: () => Promise<unknown>,
  ligada: () => boolean | Promise<boolean>,
  segunda: () => Promise<unknown> = cutucar, // [revisor 30/11] a 2ª pode vir com prazo próprio (comPrazo); a 1ª segue a de sempre
): Promise<{ cutucadas: 1 | 2; corpo: unknown }> {
  const primeira = await cutucar()
  if (!pedeSegundaCutucada(primeira)) return { cutucadas: 1, corpo: primeira }
  let pode = false
  try { pode = (await ligada()) === true } catch { pode = false }
  if (!pode) return { cutucadas: 1, corpo: primeira }
  try { return { cutucadas: 2, corpo: await segunda() } } catch { return { cutucadas: 2, corpo: primeira } }
}

/** [revisor 30/11] Prazo REAL: a cutucada que passa de `ms` devolve `aoEstourar` e a rodada segue (a consulta em voo termina sozinha,
 *  idempotente: portão compare-and-set e videos_render_id_unique). O relógio é liberado em qualquer saída. */
export async function comPrazo<T>(p: Promise<T>, ms: number, aoEstourar: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null
  const estouro = new Promise<T>((res) => { timer = setTimeout(() => res(aoEstourar), ms) })
  p.catch(() => undefined) // perdeu a corrida e falhou depois: sem rejeição solta
  try { return await Promise.race([p, estouro]) } finally { if (timer) clearTimeout(timer) }
}

// ═══ (2) CUTUCADA CEDO no fim da rodada do cron [CEO 30/11: "a rodada do cron nunca passa de metade do maxDuration da rota"] ═══
// O filme que o cron acabou de montar fica pronto no Creatomate em 25-30 s. Em vez de esperar a rodada seguinte (+60 s), a MESMA rodada,
// já sem a trava (a rodada de N+1 não é pulada), espera até 35 s depois de cada compose e cutuca (com a 2ª, se pedir). Cada cutucada só
// sai se o pior caso dela (o maxDuration da rota de status, 60 s) ainda cabe em METADE do maxDuration do cron; senão fica para a rodada
// seguinte, como hoje.
export const CUTUCADA_CEDO_3011: ModoVelocidade3011 = 'all' // [TRAVA 8.2] CEO 30/11, revisor PODE IR + correções 191d91f2a; dono: 'videos estao demorando muito' — era 'internal'
export const CEDO_ESPERA_MS = 35_000
export const CUTUCADA_PIOR_MS = 60_000 // export const maxDuration = 60 em app/api/compose/status/[renderId]/route.ts
export type FilmeDoCron = { renderId: string; userId: string; email: string | null; montadoEm: number }

/** Cabe mais uma cutucada sem a rodada passar de metade do maxDuration do cron? Vale para a cauda E para a 2ª cutucada das fases 2 e 3
 *  (revisor 30/11: com 'all' e vários encalhados a rodada chegaria perto dos 300 s). O pior caso é IMPOSTO por comPrazo. */
export function cabeCutucada(inicioDaRodada: number, agora: number, maxDurationCronS: number): boolean {
  return agora - inicioDaRodada + CUTUCADA_PIOR_MS <= (maxDurationCronS * 1000) / 2
}

/** A cauda da rodada. Nunca lança. Devolve o que fez, para o log e para o guardião medir a rodada. */
export async function cutucadaCedo(a: {
  inicioDaRodada: number
  maxDurationCronS: number
  filmes: ReadonlyArray<FilmeDoCron>
  agora: () => number
  dormir: (ms: number) => Promise<void>
  cutucar: (f: FilmeDoCron) => Promise<unknown>
  comPrazo?: typeof comPrazo // o guardião troca pelo relógio falso
}): Promise<{ cutucados: number; cutucadas: number; motivo: 'nenhum' | 'sem_tempo' | 'feito'; fimMs: number }> {
  const filmes = a.filmes.filter((f) => velocidadeLigada(CUTUCADA_CEDO_3011, f.email))
  if (filmes.length === 0) return { cutucados: 0, cutucadas: 0, motivo: 'nenhum', fimMs: a.agora() - a.inicioDaRodada }
  // Each film is eligible 35 s after its own render, even when a newer film cannot fit.
  filmes.sort((x, y) => x.montadoEm - y.montadoEm)
  // One spare read per batch. Never hold up another film's initial check.
  let finishing: FilmeDoCron | undefined
  let cutucados = 0, cutucadas = 0
  for (const f of filmes) {
    const alvo = f.montadoEm + CEDO_ESPERA_MS
    if (!cabeCutucada(a.inicioDaRodada, Math.max(alvo, a.agora()), a.maxDurationCronS)) break
    const falta = alvo - a.agora()
    if (falta > 0) await a.dormir(falta)
    if (!cabeCutucada(a.inicioDaRodada, a.agora(), a.maxDurationCronS)) break
    cutucados++
    const umaComPrazo = async (): Promise<unknown> => { cutucadas++; return (a.comPrazo ?? comPrazo)(a.cutucar(f), CUTUCADA_PIOR_MS, null) }
    // [revisor 30/11] a 2ª da cauda obedece o SEU interruptor (CUTUCADA_DUPLA_3011) e o teto da rodada; os interruptores são independentes
    const resposta = await cutucarComSegunda(umaComPrazo, () => velocidadeLigada(CUTUCADA_DUPLA_3011, f.email) && cabeCutucada(a.inicioDaRodada, a.agora(), a.maxDurationCronS)).catch(() => null)
    const status = resposta?.corpo as Record<string, unknown> | null
    if (!finishing && resposta?.cutucadas === 1 && status?.phase === 'composing' &&
      !status.error && !status.reconcile && !status.quality_review && !status.safety_review &&
      a.agora() < f.montadoEm + 45_000 && velocidadeLigada(CUTUCADA_DUPLA_3011, f.email)) finishing = f
  }
  if (finishing) {
    // At most two calls per film, including review retries. Never start a
    // spare probe after the minute boundary or outside the existing budget.
    const target = finishing.montadoEm + 50_000
    const deadline = a.inicioDaRodada + 60_000
    const fits = (time: number) => time < deadline && cabeCutucada(a.inicioDaRodada, time, a.maxDurationCronS)
    const now = a.agora()
    if (fits(Math.max(now, target))) {
      if (target > now) await a.dormir(target - now)
      if (fits(a.agora())) {
        cutucadas++
        try { await (a.comPrazo ?? comPrazo)(a.cutucar(finishing), CUTUCADA_PIOR_MS, null) }
        catch { /* Standard rescue still runs on the next tick. */ }
      }
    }
  }
  return { cutucados, cutucadas, motivo: cutucados ? 'feito' : 'sem_tempo', fimMs: a.agora() - a.inicioDaRodada }
}

// ═══ (5) FOTOS COM FOLHA: 8 de uma vez, recuo para 4 no limite da fal ═══
// O pool das fotos com folha (nano-banana edit) era de 4: 8 cenas = 2 ondas. Com 8 vagas, 1 onda. Envio que falha (o 429 que a falQueue
// já repetiu, ou outro limite) = as vagas acima de 4 param de pegar cena nova; as 4 de sempre seguem. 'off' = 4 vagas, byte a byte.
export const FOTOS_COM_FOLHA_3011: ModoVelocidade3011 = 'internal' // CEO 30/11: muda a imagem → só a casa até 2 filmes reais sem queda de nota
export const VAGAS_DE_SEMPRE = 4
export const VAGAS_CHEIAS = 8
export function novasVagasDaFolha(ligada: boolean): { largura: number; segue: (vaga: number) => boolean; bateu: () => void; recuou: () => boolean } {
  let limite = false
  return {
    largura: ligada ? VAGAS_CHEIAS : VAGAS_DE_SEMPRE,
    segue: (vaga) => vaga < VAGAS_DE_SEMPRE || !limite,
    bateu: () => { limite = true },
    recuou: () => limite,
  }
}

// ═══ (6) NUDEZ AO LADO DO JUIZ DO GRÁTIS ═══
// Os filmes do Creatomate saem a 24 fps (ffprobe 30/11: 391 quadros em 16,3 s; 2201 em 91,7 s): o pedido de quadros já volta com o
// necessário (o vídeo acaba antes do teto), então "pedir menos quadros" não ganha nada. O que custa é a ORDEM: o filtro roda depois do
// juiz do grátis (11-36 s). Agora, na consulta em que o juiz roda, o portão de nudez roda AO LADO, com o mesmo arquivo e a mesma chave
// (superfície + render + url), e guarda o veredito; a consulta seguinte lê os dois prontos. Gate que refaz a cena = url nova = confere de novo.
export const NUDEZ_AO_LADO_3011: ModoVelocidade3011 = 'all' // [TRAVA 8.2] CEO 30/11, revisor PODE IR + correções 191d91f2a; dono: 'videos estao demorando muito' — era 'internal'

/** Lê o corpo JSON de uma resposta da rota de status sem consumir duas vezes e sem lançar. */
export async function corpoDaCutucada(res: unknown): Promise<unknown> {
  try {
    const r = res as { clone?: () => { json: () => Promise<unknown> }; json?: () => Promise<unknown> } | null
    if (!r) return null
    if (typeof r.clone === 'function') return await r.clone().json()
    return typeof r.json === 'function' ? await r.json() : null
  } catch { return null }
}

/** A chave do pedido da folha: o objeto INTEIRO que vai ao gerador (prompt, sufixo, semente, janela, quadro). Só reaproveita a
 *  promessa adiantada se esta chave bater byte a byte com a do pedido de hoje. */
export function chaveDaFolha(pedido: unknown): string {
  return JSON.stringify([VELOCIDADE_3011_VERSAO, pedido ?? null])
}

/** O caderno das folhas adiantadas: guarda a promessa por chave; `tomar` devolve (e remove) só quando a chave bate. */
export function novoCadernoDeFolhas<T>(): { guardar: (chave: string, p: Promise<T>) => void; tomar: (chave: string) => Promise<T> | null; tamanho: () => number } {
  const m = new Map<string, Promise<T>>()
  return {
    guardar: (chave, p) => { p.catch(() => undefined) /* sem rejeição solta: quem tomar recebe a mesma falha de sempre */; m.set(chave, p) },
    tomar: (chave) => { const p = m.get(chave) ?? null; if (p) m.delete(chave); return p },
    tamanho: () => m.size,
  }
}
