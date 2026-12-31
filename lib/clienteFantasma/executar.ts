import { randomUUID } from 'node:crypto'
import { callAsUser, type UserSession } from '@/lib/autopilot/session'
import { CRON_PUBLIC_ORIGIN } from '@/lib/cronSelfOrigin'
import type { RegraDoCredito } from '@/lib/credits/regraDoCredito2701'
import { castingIdea } from '@/lib/cinematic/characterContinuity'
import { temFaixaDoEscritor, decisaoDaTela, esperaRoteiro } from '@/lib/create/revisaoDaTela3012'
import { guardaDaFala3012 } from '@/lib/create/guardaDaFala3012'
import { falaColada3012 } from '@/lib/create/palavrasDaPessoa3012'
import { custoNoBotao } from '@/lib/create/motorOpcional'
import { STANDARD_DURATIONS, isStandardDuration } from '@/lib/standardDurations'
import { parseUserScript } from '@/lib/scriptParser'
import { reguaDoServidorNaTela } from '@/lib/contadorVoz'
import { roteiroFaladoNoPortao2511, falasDoRoteiroSemElenco2511, PALAVRAS_MIN_NO_FILME_FALADO_CLIENTE_2611 } from '@/lib/cinematic/roteiroFalado2511'
import type { Caso } from './casos'

type Passo = 'roteiro' | 'duracao' | 'fala' | 'filme'
type Motivo = 'tempo' | 'teto' | 'recusa' | 'palavras' | 'opcoes' | 'curto' | 'longo'
  | 'dialogo' | 'preco' | 'plano' | 'ensaio' | 'cenas' | 'erro'
export type Resultado = { caso: string; ok: boolean; parou_em: Passo | null; motivo: Motivo | null; ms: number; filme_ms?: number; custo: number }
type Conta = { session: UserSession; regra: RegraDoCredito; saldo: number }
type Roteiro = {
  script?: string; postagem?: string; palavras3012?: boolean; dialogueUnavailable?: unknown; voiceMode?: string
  targetSeconds?: number; pastedScript?: boolean; alreadyStructured?: boolean; narracaoPronta?: boolean
  minWords?: number; maxWords?: number
}
type Filme = {
  dry_run?: boolean; charged?: boolean; refunded?: boolean; family?: string; engine?: string
  target_seconds?: number; pass?: boolean; problems?: string[]; motivo?: string; reason?: string
  scenes?: { speech: string }[]; prompt_do_motor?: { etapas?: string[] }
  fala_2511?: { modo?: string; veredito?: string; falantes?: string[] }
}
const normal = (s: string) => s.trim().replace(/\s+/gu, ' ')
const teto = new Error('teto')
const tempo = new Error('tempo')
const MAX_CHAMADAS = 40

// Reserva síncrona antes do POST. Uma tentativa sem resposta também conta.
export function chamadasDaRodada() {
  let feitas = 0
  return {
    total: () => feitas,
    reservar() {
      if (feitas >= MAX_CHAMADAS) throw teto
      feitas++
    },
  }
}

export async function executar(c: Caso, conta: Conta, limite: ReturnType<typeof chamadasDaRodada>): Promise<Resultado> {
  const inicio = Date.now()
  const { session, regra, saldo } = conta
  let passo: Passo = 'roteiro', custo = 0
  let filmeMs: number | undefined
  const comum = { engine: 'seedance', language: c.lingua,
    ...(c.personagens ? { voice_mode: 'characters', dialogue_or_ask: true, look: 'animated3d', look_source: 'create_film' }
      : { voice_mode: 'narrator' }) }

  async function enviar<T>(rota: 'generate-script' | 'generate-video-cinematic', campos: object) {
    const filme = rota === 'generate-video-cinematic'
    const body = { ...comum, ...campos, como_cliente: true, ...(filme ? { dry_run: true } : {}) }
    limite.reservar()
    custo++
    const inicioPost = Date.now()
    const r = await callAsUser<T>({ baseUrl: CRON_PUBLIC_ORIGIN, path: '/api/' + rota, session, body,
      timeoutMs: filme ? 150_000 : esperaRoteiro })
    if (filme) filmeMs = Date.now() - inicioPost
    if (r.status === 504 || r.status === 408 || (r.status === 0 && /abort|timeout|timed out/i.test(r.errorText ?? ''))) throw tempo
    return r
  }

  async function percorrer(): Promise<Motivo | null> {
    const { ok, body: r } = await enviar<Roteiro>('generate-script', {
      topic: c.texto, targetSeconds: c.segundos, duration_options: STANDARD_DURATIONS, language_chosen: true,
      ...(c.segundos === 15 && !c.personagens ? { align_short_plan: true } : {}),
    })
    if (r?.dialogueUnavailable || (c.personagens && ok && r?.voiceMode !== 'characters')) return 'dialogo'
    if (!ok || typeof r?.script !== 'string' || !r.script.trim()) return 'recusa'
    let script: string = r.script.trim()
    // A referência não passa pelo separador sob teste.
    const original = normal(c.fala ?? c.texto)
    if (c.fala && (!r.postagem?.includes('#light #sky') || !r.postagem.includes('🍃'))) return 'palavras'
    let esperado = original
    if (c.colado && (normal(falaColada3012(script)) !== original || r.palavras3012 !== true)) return 'palavras'
    passo = 'duracao'
    let duration = c.segundos
    if (r.targetSeconds !== duration) return 'opcoes'
    if (!c.colado && duration > 15 && (r.pastedScript !== false || !temFaixaDoEscritor(r, duration))) return 'opcoes'
    if (c.colado) {
      const escolha = decisaoDaTela({ script, engine: 'seedance', language: c.lingua,
        duration, opcoes: STANDARD_DURATIONS, saldo, custo: s => custoNoBotao('seedance',s,null,regra)! })
      if (c.caso === '3' && escolha.acao !== 'alongar_ou_dividir') return 'opcoes'
      if (escolha.acao === 'alongar_ou_dividir' && ['2','3','4'].includes(c.caso)) {
        const opcao = escolha.limite
        if (!opcao || !isStandardDuration(opcao.segundos)) return 'opcoes'
        if (opcao.tipo === 'divide') {
          if (!opcao.parte2 || normal(opcao.parte1 + ' ' + opcao.parte2) !== original) return 'palavras'
          script = opcao.parte1
          esperado = normal(script)
        }
        duration = opcao.segundos
      } else if (c.caso === '5' || c.caso === '13') {
        if (escolha.acao !== 'completar' || escolha.curta !== (c.caso === '13' ? 35 : 30)) return 'opcoes'
        duration = escolha.curta
      } else if (escolha.acao !== 'confirmar') return 'opcoes'
    }
    const preco = custoNoBotao('seedance', duration, null, regra)
    if (preco == null) return 'preco'
    if (saldo < preco) return 'plano'
    passo = 'fala'
    const lido = parseUserScript(script)
    if (c.personagens) {
      const secoes = lido.segments.map(s => s.voiceover)
      if (!roteiroFaladoNoPortao2511({ voiceMode: 'characters', ligada: true, ingles: true, secoes,
        piso: PALAVRAS_MIN_NO_FILME_FALADO_CLIENTE_2611 }) ||
        falasDoRoteiroSemElenco2511(secoes)?.falantes !== c.personagens) return 'dialogo'
    } else {
      const { rate, persona } = reguaDoServidorNaTela({ engine: 'seedance', script, language: c.lingua, seconds: duration })
      const guarda = guardaDaFala3012({ fala: c.colado ? falaColada3012(script) : lido.narration,
        segundos: duration, rate, opcoes: STANDARD_DURATIONS, blocos: !!c.colado, persona: persona?.defaultSpeed }, true)
      if (guarda.motivo) return guarda.motivo
    }
    passo = 'filme'
    const { ok: aceito, body: f, status } = await enviar<Filme>('generate-video-cinematic', {
      generationId: randomUUID(), prompt: script, duration, script_mode: c.colado ? 'verbatim' : 'ai',
      ...(c.personagens ? { dialogue_idea: c.texto } : {}),
      ...(script === r.script.trim() ? { original_idea: castingIdea(c.texto, script) } : {}),
      custo_3012: preco, segundos_3012: duration,
      ...(duration > 15 ? { revisao_3012: c.colado ? 'colado' : 'nosso' } : {}),
    })
    if (!aceito) {
      if (f?.motivo === 'preco' || f?.motivo === 'curto' || f?.motivo === 'longo') return f.motivo
      if (f?.reason === 'dialogue_not_possible') return 'dialogo'
      if (f?.reason === 'scene_description_requires_review') return 'cenas'
      return status === 402 || f?.reason === 'plan_ai_engine' ? 'plano' : 'recusa'
    }
    if (f?.dry_run !== true || f.charged === true || f.refunded === false) return 'ensaio'
    if (c.personagens) {
      const fala = f.fala_2511
      if (fala?.veredito !== 'PASS' || fala.modo !== 'falado' || !Array.isArray(fala.falantes) ||
          fala.falantes.length !== c.personagens) return 'dialogo'
      // A saída antecipada da dupla precede o débito e o relatório clássico.
      if (c.personagens === 2 && f.charged === false && !f.family) return null
    }
    if (f.family !== 'classic' || f.engine !== 'seedance' || f.refunded !== true) return 'ensaio'
    if (f.target_seconds !== duration) return 'opcoes'
    if (c.personagens) return null // pass é o veredito do narrador.
    if (!Array.isArray(f.scenes) || !f.scenes.length || f.scenes.some(s => typeof s?.speech !== 'string')) return 'ensaio'
    const fala = normal(f.scenes.map(s => s.speech).join(' '))
    if (!fala || (c.colado && fala !== esperado)) return 'palavras'
    if (c.caso === '7-15' && !f.prompt_do_motor?.etapas?.includes('eixos_do_filme_gratis')) return 'ensaio'
    if (f.pass === true) return null
    // A pessoa confirmou a duração na tela. Só o aviso de fala curta é aceitável.
    if (c.colado) {
      const apenasCurto = f.pass === false && Array.isArray(f.problems) && f.problems.length > 0 &&
        f.problems.every(p => typeof p === 'string' && /(?:^|: )o filme sairia curto$/.test(p))
      return apenasCurto ? null : 'ensaio'
    }
    return f.problems?.some(p => p.includes('filme sairia curto')) ? 'curto' : 'ensaio'
  }
  let motivo: Motivo | null
  try { motivo = await percorrer() }
  catch (e) { motivo = e === tempo ? 'tempo' : e === teto ? 'teto' : 'erro' }
  return { caso: c.caso, ok: !motivo, parou_em: motivo ? passo : null, motivo, ms: Date.now() - inicio, filme_ms: filmeMs, custo }
}
