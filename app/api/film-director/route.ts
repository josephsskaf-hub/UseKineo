// O passo do diretor em Film. Dois pedidos: a linha vira história (step 'story') e a história aprovada vira cenas (step 'scenes').
// Só texto: exige conta, passa pelos mesmos filtros de conteúdo do escritor de sempre e não debita nada. O débito continua onde está, no filme.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { openai, OPENAI_SCRIPT_TIMEOUT_MS } from '@/lib/openai'
import { ENGINE_CAPACITY_MESSAGE, alertOpenAiExhausted, looksOpenAiHanging, looksOpenAiQuotaDead, openAiAlertKind } from '@/lib/openaiAlert'
import { decideSexualContentRefusal, sexualContentRefusalMessage } from '@/lib/contentPolicy/sexualContent'
import { moderateTopic } from '@/lib/safety/topicModeration'
import { MODEL_REFUSAL_MESSAGE, looksLikeModelRefusal } from '@/lib/modelRefusal'
import { buildRefusalEvent } from '@/lib/stageRefusal'
import { writeServerEvent } from '@/lib/serverEvents'
import { linguaDoRoteiro } from '@/lib/linguaDoRoteiro'
import { MAX_NEW_FILM_SECONDS } from '@/lib/create/publicFilmControls1112'
import { motorDaCaixa } from '@/lib/growth/studioSimples'
import { diretorVisivel } from '@/lib/create/diretorAcesso'
import { faixaDoDiretor } from '@/lib/create/diretorFaixa'
import {
  IDEIA_MAX, aplicarAjuste, batidasDe, cenasDoEscritor, faixaQueCabe, foraDaFaixa, historiaDoEscritor, lerHistoria, palavrasDasCenas,
  pedidoDaHistoria, pedidoDasCenas, pedidoDeAjuste, type Cena,
} from '@/lib/create/diretor'

export const maxDuration = 60
/** O que sobra do tempo da função para mais uma chamada. Abaixo do mínimo, fica o texto que já existe. */
const LIMITE_MS = 54_000, MINIMO_MS = 9_000

type Mensagem = { role: 'system' | 'user' | 'assistant'; content: string }

async function recusar(status: number, body: Record<string, unknown>, userId: string | null, extra: Record<string, unknown> = {}) {
  const e = buildRefusalEvent({ route: 'generate-script', httpStatus: status, detail: body.error, extra: { director: true, ...extra } })
  await writeServerEvent({ name: e.name, userId, path: '/api/film-director', metadata: e.metadata })
  return NextResponse.json(body, { status })
}

export async function POST(req: NextRequest) {
  const inicio = Date.now()
  let userId: string | null = null
  try {
    const { data: { user } } = await (await createClient()).auth.getUser()
    if (!diretorVisivel(user)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (!user) return await recusar(401, { error: 'Unauthorized' }, null)
    userId = user.id
    const body = await req.json().catch(() => null) as Record<string, unknown> | null
    const passo = body?.step === 'scenes' ? 'scenes' : body?.step === 'story' ? 'story' : null
    const ideia = typeof body?.idea === 'string' ? body.idea.trim() : ''
    if (!passo || !ideia) return await recusar(400, { error: 'idea is required' }, user.id)
    if (ideia.length > IDEIA_MAX) return await recusar(400, { error: 'The director works from one line. Shorten your idea to a few sentences.' }, user.id)
    const historia = passo === 'scenes' ? lerHistoria(body?.story) : null
    if (passo === 'scenes' && !historia) return await recusar(400, { error: 'Answer every question first.' }, user.id)

    // Os mesmos filtros do escritor de sempre, sobre tudo o que a pessoa escreveu ou mudou.
    const texto = [ideia, ...(historia ? [historia.nome, historia.ficha, historia.fichaMotor ?? '', ...Object.values(historia.partes)] : [])].join('\n')
    const sexual = decideSexualContentRefusal(texto)
    if (sexual.refuse) return await recusar(400, { error: sexualContentRefusalMessage(sexual.namedPerson), reason: sexual.reason }, user.id, { reason: sexual.reason })
    const motor = motorDaCaixa(typeof body?.engine === 'string' ? body.engine : undefined)
    const pedida = typeof body?.language === 'string' && body.language !== 'auto' ? body.language : null
    const { language } = linguaDoRoteiro({ hint: pedida ?? 'en', explicita: pedida !== null, texto: ideia, motor })
    const tema = await moderateTopic({ entry: 'generate-script', userId: user.id, text: texto, language, meta: { director: passo } })
    if (!tema.ok) return await recusar(tema.status, { error: tema.message, reason: tema.reason, category: tema.category, retryable: false }, user.id, { reason: tema.reason })

    const sobra = () => LIMITE_MS - (Date.now() - inicio)
    const pedir = async (messages: Mensagem[], max_tokens: number, temperature: number) => {
      const r = await openai.chat.completions.create({ model: 'gpt-4o', temperature, max_tokens, response_format: { type: 'json_object' }, messages }, { timeout: Math.min(OPENAI_SCRIPT_TIMEOUT_MS, sobra()), maxRetries: 0 })
      return r.choices[0]?.message?.content?.trim() ?? ''
    }
    /** Uma segunda chance só quando a resposta veio incompleta e ainda há tempo. */
    const escrever = async <T,>(p: { system: string; user: string }, tokens: number, ler: (t: string) => T | null) => {
      const mensagens: Mensagem[] = [{ role: 'system', content: p.system }, { role: 'user', content: p.user }]
      let bruto = await pedir(mensagens, tokens, 0.85), lido = ler(bruto)
      if (!lido && !looksLikeModelRefusal(bruto) && sobra() > MINIMO_MS * 2) { bruto = await pedir(mensagens, tokens, 0.6); lido = ler(bruto) }
      return { bruto, lido, mensagens }
    }
    const semTexto = (bruto: string) => looksLikeModelRefusal(bruto)
      ? recusar(422, { error: MODEL_REFUSAL_MESSAGE, reason: 'model_refused_topic', retryable: false }, user.id, { reason: 'model_refused_topic' })
      : recusar(502, { error: 'The director lost the thread. Try again.', retryable: true }, user.id, { incomplete: true })

    if (!historia) {
      const { bruto, lido } = await escrever(pedidoDaHistoria(ideia, language), 900, historiaDoEscritor)
      if (!lido) return await semTexto(bruto)
      await writeServerEvent({ name: 'director_story_written', userId: user.id, path: '/api/film-director', metadata: { language, idea_chars: ideia.length, other_turns: lido.outras.length, ms: Date.now() - inicio } })
      return NextResponse.json({ story: lido, language })
    }

    const segundos = Number(body?.duration)
    if (!Number.isInteger(segundos) || segundos < 5 || segundos > MAX_NEW_FILM_SECONDS) return await recusar(400, { error: 'Select an available length for this engine.' }, user.id)
    const faixa = faixaDoDiretor({ motor, segundos, language, amostra: Object.values(historia.partes).join(' ') })
    const { bruto, lido, mensagens } = await escrever(pedidoDasCenas({ ideia, historia, segundos, language, faixa }), 2200, t => cenasDoEscritor(t, batidasDe(segundos).length))
    if (!lido) return await semTexto(bruto)
    let cenas: Cena[] = lido, ajustes = 0
    const cabe = () => faixaQueCabe(cenas, faixa, segundos, language)
    const primeira = palavrasDasCenas(cenas, language)
    while (ajustes < 2 && foraDaFaixa(palavrasDasCenas(cenas, language), cabe()) && sobra() > MINIMO_MS) {
      ajustes++
      try {
        const alvo = cabe(), resposta = JSON.stringify({ say: cenas.map(c => c.fala) })
        cenas = aplicarAjuste(cenas, await pedir([...mensagens, { role: 'assistant', content: resposta }, { role: 'user', content: pedidoDeAjuste(cenas, alvo, language) }], 1100, 0.6), alvo, language)
      } catch { break } // as cenas já estão prontas: o ajuste é melhoria, não requisito
    }
    await writeServerEvent({ name: 'director_scenes_written', userId: user.id, path: '/api/film-director', metadata: { language, engine: motor, seconds: segundos, scenes: cenas.length, words_first: primeira, words: palavrasDasCenas(cenas, language), words_min: faixa.min, words_max: faixa.max, fixes: ajustes, ms: Date.now() - inicio } })
    return NextResponse.json({ scenes: cenas, seconds: segundos, language, min_words: cabe().min })
  } catch (err) {
    console.error('[film-director] error:', err instanceof Error ? err.name : 'unknown')
    const semSaldo = looksOpenAiQuotaDead(err)
    if (semSaldo || looksOpenAiHanging(err)) {
      const tipo = semSaldo ? openAiAlertKind(err) : 'hang'
      await alertOpenAiExhausted('/api/film-director', tipo)
      return await recusar(503, { error: ENGINE_CAPACITY_MESSAGE, code: 'engine_capacity' }, userId, { openai_kind: tipo })
    }
    return await recusar(500, { error: 'Internal server error' }, userId, { error_name: err instanceof Error ? err.name : 'unknown' })
  }
}
