import { NextRequest } from 'next/server'
import type { User } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'
import { POST as escrever, maxDuration as prazoServidor } from '@/app/api/generate-script/route'
import { POST as filmar } from '@/app/api/generate-video-cinematic/route'
import { temFaixaDoEscritor, decisaoDaTela, medirNaTela, esperaCinematico, esperaRoteiro } from '@/lib/create/revisaoDaTela3012'
import { guardaDaFala3012 } from '@/lib/create/guardaDaFala3012'
import { falaColada3012 } from '@/lib/create/palavrasDaPessoa3012'
import { custoNoBotao } from '@/lib/create/motorOpcional'
import { regraDeQuemChega } from '@/lib/credits/regraDoCredito2701'
import { limiteDoRoteiro } from '@/lib/create/roteiroLongo'
import { STANDARD_DURATIONS, isStandardDuration } from '@/lib/standardDurations'
import { parseUserScript } from '@/lib/scriptParser'
import { reguaDoServidorNaTela } from '@/lib/contadorVoz'
import { roteiroFaladoNoPortao2511, falasDoRoteiroSemElenco2511, PALAVRAS_MIN_NO_FILME_FALADO_CLIENTE_2611 } from '@/lib/cinematic/roteiroFalado2511'
import { interno, perfil } from './contexto'
import { Orcamento, usd } from './modelo'
import type { Caso } from './casos'

type Passo = 'roteiro' | 'duracao' | 'fala' | 'filme'
type Motivo = 'tempo' | 'teto' | 'sem_medicao' | 'recusa' | 'palavras' | 'opcoes' | 'curto' | 'longo'
  | 'dialogo' | 'preco' | 'idioma' | 'plano' | 'ensaio' | 'erro'
export type Resultado = { caso: string; ok: boolean; parou_em: Passo | null; motivo: Motivo | null; ms: number; custo: number }
const normal = (s: string) => s.trim().replace(/\s+/gu, ' ')
const tempo = new Error('tempo')
async function ate<T>(prazo: number, acao: () => Promise<T>) {
  const inicio = Date.now()
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const r = await Promise.race([acao(), new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(tempo), prazo)
    })])
    if (Date.now() - inicio > prazo) throw tempo
    return r
  } finally { clearTimeout(timer) }
}

export async function executar(c: Caso, pessoa: User, limite: Orcamento): Promise<Resultado> {
  const inicio = Date.now(), modelo = limite.porCaso(), regra = regraDeQuemChega(inicio)
  let passo: Passo = 'roteiro'
  const ctx = { pessoa, banco: perfil(pessoa, !!c.gratis, regra), modelo }
  const comum = { como_cliente: true, engine: 'seedance', aspect: '9:16', language: c.lingua, language_chosen: true,
    ...(c.personagens ? { voice_mode: 'characters', dialogue_or_ask: true, look: 'animated3d', look_source: 'create_film' }
      : { voice_mode: 'narrator' }) }
  const enviar = async (rota: string, post: typeof escrever | typeof filmar, corpo: object) => {
    const req = new NextRequest('https://www.usekineo.com/api/' + rota, {
      method: 'POST', body: JSON.stringify({ ...comum, ...corpo }), headers: {
        'content-type': 'application/json', authorization: 'Bearer ' + process.env.CRON_SECRET,
        'x-kineo-fantasma': '1', 'x-kineo-service-user': pessoa.id, 'x-kineo-service-credit-rule': regra, 'x-vercel-ip-country': 'US',
      },
    })
    const r = await post(interno(req, ctx))
    if (r.status === 504) throw tempo
    return { ok: r.ok, dados: await r.json() }
  }

  async function percorrer(): Promise<Motivo | null> {
    if (limite.parou) return limite.parou
    const { ok, dados: r } = await ate(Math.min(esperaRoteiro, prazoServidor * 1000), () => enviar('generate-script', escrever, {
      topic: c.texto, targetSeconds: c.segundos, duration_options: STANDARD_DURATIONS, align_short_plan: c.segundos === 15,
    }))
    if (limite.parou) return limite.parou
    if (c.personagens && (r.dialogueUnavailable || r.voiceMode !== 'characters')) return 'dialogo'
    if (!ok || typeof r.script !== 'string' || !r.script.trim()) return 'recusa'
    if (!modelo.custo()) return 'sem_medicao'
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
      const escolha = decisaoDaTela(duration, STANDARD_DURATIONS,
        s => medirNaTela(script, s, 'seedance', c.lingua, true, comum.aspect, STANDARD_DURATIONS))
      if (c.caso === '3' && escolha.acao !== 'alongar_ou_dividir') return 'opcoes'
      if (escolha.acao === 'alongar_ou_dividir' && ['2','3','4'].includes(c.caso)) {
        const opcao = limiteDoRoteiro({ script: falaColada3012(script), engine: 'seedance', language: c.lingua,
          duration, opcoes: STANDARD_DURATIONS, saldo: 500, custo: s => custoNoBotao('seedance',s,null,regra)!,
          falaDoServidor: escolha.medida.fit.speech })
        if (!opcao || !isStandardDuration(opcao.segundos)) return 'opcoes'
        if (opcao.tipo === 'divide') {
          if (!opcao.parte2 || normal(opcao.parte1 + ' ' + opcao.parte2) !== original) return 'palavras'
          script = opcao.parte1
          esperado = normal(script)
        }
        duration = opcao.segundos
      } else if (c.caso === '5') {
        if (escolha.acao !== 'completar' || escolha.curta !== 30) return 'opcoes'
        duration = escolha.curta
      } else if (escolha.acao !== 'confirmar') return 'opcoes'
    }
    const preco = custoNoBotao('seedance', duration, null, regra)
    if (preco == null) return 'preco'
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
    const { ok: aceito, dados: f } = await ate(esperaCinematico, () => enviar('generate-video-cinematic', filmar, {
      generationId: randomUUID(), prompt: script, original_idea: c.texto, duration, dry_run: true,
      script_mode: c.colado ? 'verbatim' : 'ai',
      ...(duration > 15 ? { revisao_3012: c.colado ? 'colado' : 'nosso', custo_3012: preco, segundos_3012: duration } : {}),
    }))
    if (!aceito) return f.motivo === 'preco' ? 'preco' : 'recusa'
    if (!f.dry_run || !f.como_cliente || f.charged !== false) return 'ensaio'
    if (f.duration !== duration || preco !== f.credits) return 'preco'
    if (!f.saldo || !!c.gratis !== f.gratis) return 'plano'
    if (c.colado && normal(f.fala) !== esperado) return 'palavras'
    if (c.personagens && !f.falado) return 'dialogo'
    if (f.language !== c.lingua) return 'idioma'
    return null
  }
  let motivo: Motivo | null
  try { motivo = await percorrer() }
  catch (e) { motivo = e === tempo ? 'tempo' : limite.parou ?? 'erro' }
  finally { await modelo.fechar() }
  return { caso: c.caso, ok: !motivo, parou_em: motivo ? passo : null, motivo,
    ms: Date.now() - inicio, custo: usd(modelo.custo()) }
}
