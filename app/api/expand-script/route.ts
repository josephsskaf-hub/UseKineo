import { expansionRequest } from '@/lib/scriptAutofit3012'
import { reguaPorLetras3112 } from '@/lib/roteiroPorLetras3112'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { cenaInteira3012, GUARDAR_CENAS_3012, preservarCenas3012, planosCheios3012 } from '@/lib/roteiroComCena3012'
import { reguaDoEscritorEmBlocos0912, vaiEmBlocos0912 } from '@/lib/cinematic/reguaMultiBloco0912'
import { resolverViaMultiBloco0612 } from '@/lib/cinematic/omniPagante35s0612'
import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
import { looksLikeModelRefusal, registrarRecusaDoModelo } from '@/lib/modelRefusal' // KINEO-RECUSA-IA-2011 — a recusa do modelo nunca vira roteiro nem prompt de vídeo
import { writeServerEvent } from '@/lib/serverEvents' // KINEO-RECUSA-IA-2011 VOLTA 4 — o registro da guarda (model_refusal_blocked)
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { openai, OPENAI_SCRIPT_TIMEOUT_MS } from '@/lib/openai'
import { MIN_COVERAGE, minCoverageFor } from '@/lib/narrationFit'
import { speechRateForScript, narrationFitAt, speechSecondsAt } from '@/lib/speechRate'
import { gateRulerFor } from '@/lib/gateRuler0812' // KINEO-REGUA-DO-PORTAO-0812
// KINEO-P0A-MESMA-REGUA-2026-08-26 — o MESMO extrator de fala que o guard usa
// (app/api/generate-video-cinematic: `parseUserScript(prompt).narration`).
// Importar daqui é o que garante que as duas pontas nunca mais divirjam.
import { parseUserScript } from '@/lib/scriptParser'
// [TRAVA 8.2 — "vai conserta" do fundador, 29/09] KINEO-PONTAS-15S-IDIOMA-2026-09-29 — a régua do 15 s do Seedance na língua.
import { SEEDANCE_SHORT_SECONDS, VERBATIM_EST_WORDS_PER_SECOND, isSeedance15, ritmoDaVozNoIdioma } from '@/lib/durationByEngine'
import { isClassicShortEngine } from '@/lib/durationByEngine' // KINEO-DURACOES-CURTAS-2026-09-29
import { resolveNarrationLanguage } from '@/lib/textLanguage'
// KINEO-350-POLITICA — as regras puras (teto, preflight, preservação do autor,
// duração sugerida) moram em lib/expandPolicy para serem testáveis de verdade.
import {
  trimCandidateToBudget,
  MAX_GROWTH_FACTOR,
  authorPreserved,
  authorSentences,
  isSeedNotScript,
  largestFittingDuration,
  lostDirectives,
  lostMarkers,
  maximumFittingDuration,
  restoreDirectives,
  missingWords,
  needsAuthoring,
  requiredGrowth,
  resolveGrowthBase,
  withinGrowthLimit as withinAuthorLimit,
  type ExpandOutcome,
  maxCandidateWords,
  judgeTrimmedCandidate,
  type TrimVerdict,
  restoreAuthorSentences,
} from '@/lib/expandPolicy'

// ═══ KINEO-COMPLETAR-ROTEIRO-2026-08-22 ════════════════════════════════════
//
// O BURACO QUE O FUNDADOR APONTOU, e ele estava certo: o conserto de hoje
// tratava os dois caminhos de forma diferente.
//
//   a IA escreve  → mede e RE-PEDE ao GPT até chegar no tamanho   ✅
//   o cliente escreve → mede e RECUSA: "adicione 24 palavras"     ❌
//
// Ou seja: para o cliente a gente reclamava em vez de resolver. E doeu em mim
// primeiro: escrevi um roteiro de 127 palavras para o teste do Kling 3, tomei
// a recusa da régua que eu mesmo acabara de subir para 95%, e tive de
// reescrever na mão. Se irrita quem fez a trava, irrita muito mais quem só
// quer o vídeo.
//
// ─── POR QUE ISTO NÃO É AUTOMÁTICO, E POR QUE ISSO IMPORTA ─────────────────
//
// O Contrato C1 diz que quando a pessoa escolhe "use meu roteiro como está",
// o GPT NUNCA escreve fala. Expandir em silêncio quebraria isso.
//
// E o risco não é teórico. Hoje de manhã eu vetei um vídeo do lote de demos
// porque o GPT, ao preencher roteiro sozinho, tinha inventado cinco
// estatísticas — incluindo "200% de chance de atingir monetização", que é
// matematicamente impossível. Quando falta texto, o modelo preenche com
// números que soam autoritários. Se isso entrar no vídeo do cliente sem
// ninguém ler, o dano é dele e da marca junto.
//
// Por isso o desenho é OFERECER + MOSTRAR: esta rota devolve o texto
// expandido e o cliente lê antes de gastar crédito. Ele autoriza (C1
// preservado) e revisa (invenção não passa despercebida).
//
// ⚠️ A ROTA NUNCA RENDERIZA E NUNCA DEBITA. Ela só escreve texto. O custo é
// uma chamada de gpt-4o (~$0.01) contra 150 créditos de um render Hollywood
// entregue com um terço de música sem história.
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 45

// O teto de expansão (MAX_GROWTH_FACTOR) mudou de casa no #350: agora vive em
// lib/expandPolicy, onde o preflight e os testes o leem da MESMA fonte.

const SISTEMA = `You EXPAND an existing short-form video script so its narration fills the requested duration. You are not rewriting it — you are continuing it.

ABSOLUTE RULES — breaking any of these makes the output unusable:

1. NEVER change, reword, shorten or "improve" a single sentence the author already wrote. Every existing sentence must appear in your output EXACTLY as it was, in the same order.
2. You may ONLY ADD new sentences, placed where they fit the narrative.
3. ONLY REAL, VERIFIABLE FACTS. No invented statistics, no invented percentages, no invented quotes, no invented people, no invented dates. If you are not certain a detail is true, leave it out and add a different true detail instead.
   This is the hard one and it is why a human reads your output before it airs: a model filling space tends to produce authoritative-sounding numbers that do not exist. Percentages above 100 for a probability, "studies show", "experts say" and round-number claims with no source are all forbidden.
4. Keep the author's voice, register and language. If the script is in English, stay in English.
5. Preserve the existing section markers (HOOK, MICRO REWARD, ESCALATION, RHYTHM, PAYOFF) and the [Pexels: ...] cues exactly as written. If you add a beat that needs its own footage cue, write a new [Pexels: two to five lowercase words] line for it.
6. The PAYOFF must remain the last section and must still deliver a concrete answer.
7. There is a HARD MAXIMUM number of spoken words, given in the request. Going over it makes your output unusable and it is thrown away — the author gets nothing. Land at or under that maximum. If the extra true material you have would push you over, add less of it.

Output ONLY the full expanded script. No preamble, no explanation, no markdown fences.`

export async function POST(req: NextRequest) {
  try {
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
    if (!user) return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 })

    let body: { cena_inteira?: unknown; aspect?: string; aspect_ratio?: string; voice_mode?: string; script?: string; targetSeconds?: number; baseScript?: string; engine?: string; language?: string; gateWordsPerSecond?: number; writerMinWords?: number; writerMaxWords?: number; writerLetters?: boolean; speed?: number }
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'invalid body' }, { status: 400 })
    }

    const original = (body.script ?? '').trim()
    const target = Number(body.targetSeconds)
    // KINEO-REGUA-UNICA-2026-09-14 (Board): a expansão mede na régua da FAMÍLIA do
    // motor. A 2,3 para todos, um Kineo 1 de 60 s era expandido para ~138
    // palavras e o portão clássico (3,1) pedia 177: expandir → curto de novo →
    // loop. As três funções abaixo têm os nomes de sempre de propósito: as
    // fórmulas desta rota não mudam, só a régua que entra nelas.
    const regua = speechRateForScript(body.engine, original) // família do motor + velocidade escrita no roteiro
    // [TRAVA 8.2 — "vai conserta" do fundador, 29/09] KINEO-PONTAS-15S-IDIOMA-2026-09-29 — no filme de 15 s do Seedance 1.5 a
    // régua da família (3,1 pal/s) não é a do portão: a rota do cinematic mede na voz do 15 s (limitada à régua da casa, 2,5
    // × a velocidade escrita) no ritmo da LÍNGUA (ritmoDaVozNoIdioma: tr 2,03, de 2,12, en/pt/es 2,5). A 3,1, a expansão
    // mirava 47 palavras para 15 s — 23 s de fala turca, acima do teto de 45 da guarda (422 'script_too_long_for_short_film').
    // Aqui ela mira a voz MAIS RÁPIDA do 15 s na língua: o texto expandido passa no portão com qualquer voz e cabe na guarda.
    // Língua: a que o cliente manda, resolvida contra o texto como a rota resolve. Fora do 15 s do Seedance: nada muda.
    if (target === SEEDANCE_SHORT_SECONDS && typeof body.engine === 'string' && body.engine.trim() !== '' && (isSeedance15(body.engine) || isClassicShortEngine(body.engine))) { // KINEO-DURACOES-CURTAS-2026-09-29: + Kling 2.5 e Veo 3.1 (a mesma voz do 15 s)
      regua.wordsPerSecond = ritmoDaVozNoIdioma(Math.round(VERBATIM_EST_WORDS_PER_SECOND * regua.speed * 100) / 100, resolveNarrationLanguage(body.language, parseUserScript(original).narration || original).language)
    } else if (gateRulerFor(target, body.gateWordsPerSecond) !== null) {
      // KINEO-REGUA-DO-PORTAO-0812 — fora do 15 s, a expansão mede na régua que o PORTÃO usou na recusa (a voz da persona
      // escolhida no servidor, ~2,3 pal/s), não na base da família (3,1). Caso 66c9f9ed (08/12 20:58, pagante, 35 s Seedance):
      // o portão mediu 26 s, a expansão 20 s; ela cresceu até "29 s" na régua dela (≈39 s na do portão, que passaria) e
      // desistiu por teto. O número só muda o tamanho do texto proposto: o portão do render mede de novo antes de qualquer débito.
      regua.wordsPerSecond = gateRulerFor(target, body.gateWordsPerSecond) as number
    }
    // Só o plano do escritor ainda confirmado traz esta marca. A expansão
    // comum preserva o pedido e o contrato do autor, inclusive com marcadores.
    const letras = body.writerLetters === true && body.writerMinWords && body.writerMaxWords && body.voice_mode !== 'characters'
      ? reguaPorLetras3112({ segundos: target, language: body.language ?? '', speed: parseUserScript(original).speed ?? body.speed ?? regua.speed,
          casa: contaDaCasaExata(user.email), nosso: true, emBlocos: isSeedance15(body.engine) && ['9:16', '16:9'].includes(body.aspect ?? body.aspect_ratio ?? '9:16') }) : null
    const excesso = (fala: string) => !!letras && letras.contar(fala) > letras.teto
    if (letras) regua.wordsPerSecond = letras.palavrasPorSegundo
    const WORDS_PER_SECOND = regua.wordsPerSecond
    const narrationFit = (texto: string, alvo: number) => {
      const fit = narrationFitAt(texto, alvo, regua)
      if (!letras) return fit
      const palavras = Math.round(fit.speech * WORDS_PER_SECOND)
      return { ...fit, ok: letras.cabe(texto, palavras), missingWords: Math.max(0, letras.piso(texto, palavras) - palavras) }
    }
    const speechSeconds = (texto: string) => speechSecondsAt(texto, regua)
    if (!original) return NextResponse.json({ error: 'script is required' }, { status: 400 })
    if (!Number.isFinite(target) || target <= 0) {
      return NextResponse.json({ error: 'targetSeconds is required' }, { status: 400 })
    }

    // KINEO-350-BASE-IMUTAVEL — a BASE do teto de crescimento é sempre o texto
    // que a PESSOA escreveu, nunca o que a IA já produziu. Sem isto, a 2ª
    // rodada mediria 2,5× em cima de um texto que já era 2,5× o original:
    // crescimento composto de 6,25× pela porta dos fundos, que é exatamente o
    // "a IA escreveu o roteiro inteiro" que o teto existe para impedir.
    const base = (body.baseScript ?? '').trim() || original

    // ═══ KINEO-P0A-MESMA-REGUA-2026-08-26 — A CAUSA DO LOOP INFINITO ═══════
    //
    // INCIDENTE (ofirshu555, 26/08 08:31→08:32, vindo do ChatGPT): o guard
    // barrou com 38s/45s e 12 palavras faltando; o autoexpand disparou; o
    // servidor respondeu "já enche"; a pessoa aceitou; a geração seguinte
    // reprovou com EXATAMENTE os mesmos 38s e as mesmas 12 palavras. Duas
    // voltas em 32 segundos. Ela foi embora sem nenhum vídeo.
    //
    // O QUE ESTAVA ERRADO — as duas pontas mediam TEXTOS DIFERENTES com a
    // mesma régua:
    //   · o guard mede `parseUserScript(prompt).narration` — só a FALA, depois
    //     de remover HOOK/PAYOFF, blocos de metadados, [Pexels: ...], prefixos
    //     de cena e markdown;
    //   · esta rota media o texto CRU, marcadores e cabeçalhos inclusos.
    // Num roteiro estruturado o texto cru tem muito mais palavras que a fala,
    // então `antes.ok` dava TRUE e o early-return devolvia o roteiro
    // INALTERADO — sem `stillShort`, sem before/after (por isso a produção
    // registrou still_short:false com after_seconds:null). O cliente exibia o
    // mesmo texto como se fosse a expansão, a pessoa aprovava, e caía no
    // mesmo guard. Loop garantido para todo roteiro com marcadores.
    //
    // A correção é uma só: DECIDIR pela fala, exatamente como o guard. A
    // expansão continua operando sobre o roteiro inteiro (para preservar
    // marcadores e estrutura), mas o veredito usa a mesma medida do dono da
    // decisão. Hipótese "a geração recebia o roteiro original" — CONTRADITA
    // pela evidência: o roteiro devolvido ERA o original, por decisão da rota.
    const falaOriginal = parseUserScript(original).narration || original
    const antes = narrationFit(falaOriginal, target)
    const palavrasOriginais = Math.round(antes.speech * WORDS_PER_SECOND)
    const vozOriginal = letras?.sugestao(falaOriginal, palavrasOriginais)
    const originalLongo = !!letras && (excesso(falaOriginal) || palavrasOriginais > letras.faixa.max)
    const sugerir = (speech: number) => {
      if (!letras) return largestFittingDuration(speech)
      return originalLongo ? vozOriginal?.suggestedDuration ?? null : null
    }
    const medida = (s: number, alvo: number) => ({
      words: Math.round(s * WORDS_PER_SECOND),
      seconds: Math.round(s),
      coverage: Number((s / alvo).toFixed(2)),
    })
    // Já enche pela régua do guard: nada a fazer. Devolve o original intacto
    // e DIZ que nada mudou (expanded:false + stillShort:false explícitos), com
    // as medidas — o cliente precisa saber que não houve expansão para não
    // oferecer "Use this script" como se houvesse.
    if (antes.ok) {
      return NextResponse.json({
        outcome: 'already_fits' as ExpandOutcome,
        script: original,
        expanded: false,
        stillShort: false,
        coverage: antes.coverage,
        before: medida(antes.speech, target),
        after: medida(antes.speech, target),
      })
    }

    // ═══ KINEO-350-PREFLIGHT-IDEIA-vs-ROTEIRO (D1) ════════════════════════
    //
    // 19joschaschuetz96, 25/08 20:41 e 20:44: fala de 7s e depois de 2s para um
    // vídeo de 60s. O mínimo é 57s de fala. Nenhuma expansão dentro do teto de
    // 2,5× chega lá — 2 × 2,5 = 5. Ele levava 422 e tentava de novo, para sempre.
    //
    // A resposta certa NÃO é afrouxar o teto: 2s virando 60s significa a IA
    // escrevendo 96% do roteiro sem ninguém pedir, e o fundador vetou isso em
    // 26/08. A resposta certa é reconhecer que ISTO NÃO É UM ROTEIRO CURTO, é
    // uma IDEIA — e ideia se ESCREVE, com clique e preview, pelo caminho que já
    // existe (/api/generate-script).
    //
    // Então: descobrimos ANTES de gastar a chamada, ANTES de gastar a espera e
    // ANTES de gastar uma rodada. E devolvemos 200: isto é um resultado
    // ESPERADO do domínio, não uma falha do servidor. 4xx/5xx ficam reservados
    // para autenticação, limite e indisponibilidade de verdade.
    if (!originalLongo && needsAuthoring(antes.speech, target)) {
      const maxCabivel = maximumFittingDuration(antes.speech)
      console.log(
        `[expand-script] needs_authoring: fala ${antes.speech.toFixed(1)}s para alvo ${target}s ` +
        `(precisaria crescer ${requiredGrowth(antes.speech, target).toFixed(1)}x, teto ${MAX_GROWTH_FACTOR}x)`,
      )
      return NextResponse.json({
        outcome: 'needs_authoring' as ExpandOutcome,
        script: original,
        expanded: false,
        stillShort: true,
        coverage: antes.coverage,
        before: medida(antes.speech, target),
        after: medida(antes.speech, target),
        targetSeconds: target,
        missingWords: missingWords(antes.speech, target),
        requiredGrowth: Number(requiredGrowth(antes.speech, target).toFixed(2)),
        maxGrowthFactor: MAX_GROWTH_FACTOR,
        maximumFittingSeconds: Number(maxCabivel.toFixed(1)),
        // Duração VÁLIDA do seletor, ou null. Nunca um número que a tela não
        // consegue selecionar — botão falso é pior que botão ausente.
        suggestedDuration: sugerir(antes.speech),
      })
    }

    // Alvo: 100% de cobertura, não o mínimo. Mirar exatamente MIN_COVERAGE
    // deixaria o resultado na borda — qualquer variação da fala real na TTS
    // reprovaria de novo, e a pessoa faria a viagem duas vezes.
    const palavrasAlvo = Math.ceil(target * WORDS_PER_SECOND)
    const palavrasAtuais = Math.round(antes.speech * WORDS_PER_SECOND)

    // ═══ KINEO-TETO-NO-PROMPT-2026-09-01 (sprint v1-v4 #37) ════════════════
    //
    // A base do teto era resolvida DEPOIS da chamada, só para julgar. Agora ela
    // é resolvida ANTES, para que o pedido possa CARREGAR o teto — é o mesmo
    // cálculo, com as mesmas entradas, movido de lugar. O veredito lá embaixo
    // reusa exatamente estas constantes: teto contado duas vezes seria a mesma
    // doença das duas réguas do #349.
    const falaBase = parseUserScript(base).narration || base
    const baseResolvida = resolveGrowthBase(speechSeconds(falaBase), antes.speech)
    const speechBase = baseResolvida.speech
    if (baseResolvida.repaired) {
      console.warn('[expand-script] base de crescimento reparada (nao era ancestral)', {
        recebida: Math.round(speechSeconds(falaBase)), usada: Math.round(speechBase),
      })
    }
    // O limite de crescimento protege a autoria. Sozinho deixava 74 palavras virarem 162 em 35 s.
    const palavrasTeto = maxCandidateWords(speechBase)
    const longa = target > SEEDANCE_SHORT_SECONDS
    const pisoDaVoz = Math.ceil(target * minCoverageFor(target) * WORDS_PER_SECOND - 1e-9)
    const { writerMinWords, writerMaxWords } = body
    const tetoDoFilme = letras ? letras.faixa.max : longa ? Math.min(palavrasAlvo,
      writerMaxWords && Number.isSafeInteger(writerMaxWords) && writerMaxWords >= pisoDaVoz ? writerMaxWords : Infinity) : Infinity
    const piso = letras ? Math.min(letras.faixa.max, letras.piso(falaOriginal, palavrasAtuais)) : longa && writerMinWords && Number.isSafeInteger(writerMinWords) && writerMinWords <= tetoDoFilme
      ? Math.max(pisoDaVoz, writerMinWords) : pisoDaVoz
    const limite = Math.min(palavrasTeto, tetoDoFilme)
    const excedeDuracao = (s: number) => Math.round(s * WORDS_PER_SECOND) > tetoDoFilme

    // O alvo NUNCA pode ser maior que o teto — pedir 104 palavras e recusar
    // acima de 100 é mandar a pessoa numa viagem que já está reprovada. O
    // preflight `needsAuthoring` garante base × 2,5 ≥ alvo × 0,95, então a
    // faixa de choque é estreita (até 5%), mas existe: aqui ela morre.
    const palavrasPedido = Math.min(palavrasAlvo, palavrasTeto)
    const palavrasAdicionar = Math.max(0, palavrasPedido - palavrasAtuais)

    const usuario = longa ? expansionRequest(palavrasAtuais, target, { min: Math.min(piso, limite), max: limite })
      + (letras ? ` Keep the narration between ${letras.pisoLetras} and ${letras.teto} characters including spaces and punctuation.` : '')
      + '\nEvery sentence already in this script must survive untouched.\n\nSCRIPT:\n' + original : `The script below is ${palavrasAtuais} spoken words, which is about ${Math.round(antes.speech)} seconds of narration. It needs to fill a ${target}-second video, so it needs roughly ${palavrasPedido} spoken words in total.

Add about ${palavrasAdicionar} words of NEW, TRUE material that deepens this same story — more of the specific facts, the mechanism, the consequences. Do not pad with generalities, rhetorical questions or filler.

HARD MAXIMUM: ${palavrasTeto} spoken words in the whole script. This is a limit, not a target — aim for ${palavrasPedido}, never go past ${palavrasTeto}. Output longer than ${palavrasTeto} spoken words is discarded and the author is left with nothing.

Every sentence already in this script must survive untouched.

SCRIPT:
${original}`

    const comCena3012 = await (async () => {
      const casaExata = contaDaCasaExata(user.email)
      if (!isSeedance15(body.engine) || body.language !== 'en' || body.voice_mode === 'characters' ||
        (body.aspect ?? body.aspect_ratio ?? '9:16') !== '9:16' || !planosCheios3012(original) ||
        !cenaInteira3012(body.cena_inteira, casaExata, target, true, undefined, reguaDoEscritorEmBlocos0912(body.language) !== null)) return false
      try {
        let paganteAtivo = false
        if (!casaExata) {
          const { isPayingPlan } = await import('@/app/api/admin/_shared/mrr')
          const { data } = await supabase.from('profiles').select('plan').eq('id', user.id).maybeSingle()
          paganteAtivo = isPayingPlan(String(data?.plan ?? 'free'))
        }
        const aspecto = body.aspect ?? body.aspect_ratio ?? '9:16'
        const via = resolverViaMultiBloco0612({ casaExata, paganteAtivo, segundosAlvo: target, aspecto, ehStandard: true,
          estrelaAtiva: false, modoVoz: body.voice_mode === 'characters' ? 'personagens' : 'narrador' })
        return vaiEmBlocos0912({ viaAtiva: via.ativa, hollywoodPath: false, ehStandard: true, estrelaAtiva: false, segundos: target, aspecto, kling4Candidato: false })
      } catch { return false }
    })()

    // Se a entrada já excede o teto, passa pela mesma tesoura e pelo mesmo veredito sem pedir mais texto.
    let expandido = original
    if (!originalLongo) {
      const res = await openai.chat.completions.create(
        {
          model: 'gpt-4o',
          temperature: 0.5, // baixa: expandir fato pede precisão, não criatividade
          max_tokens: comCena3012 ? 1180 : 900,
          messages: [
            { role: 'system', content: comCena3012 ? SISTEMA.replace(/ If you add a beat[^\n]+/, GUARDAR_CENAS_3012) : SISTEMA },
            { role: 'user', content: usuario },
          ],
        },
        { timeout: OPENAI_SCRIPT_TIMEOUT_MS, maxRetries: 0 },
      )

      expandido = (res.choices[0]?.message?.content ?? '').trim()
      if (expandido && looksLikeModelRefusal(expandido)) registrarRecusaDoModelo(writeServerEvent, { guarda: 'expandir', rota: '/api/expand-script', texto: expandido, refunded: null, userId: user.id }) // KINEO-RECUSA-IA-2011 VOLTA 4
      if (!expandido || looksLikeModelRefusal(expandido)) { // KINEO-RECUSA-IA-2011 — a recusa do modelo não substitui o roteiro do cliente: falha transitória, o texto dele fica
        return NextResponse.json(
          { outcome: 'transient_failure' as ExpandOutcome, error: 'Could not expand the script. Please try again.' },
          { status: 502 },
        )
      }
    }

    // KINEO-350-DIRETIVAS (D3, segunda metade) — `Voice:`, `Music:`, `Format:`
    // são recado de produção do PRÓPRIO autor. Se o modelo os engoliu, a gente
    // devolve as linhas DELE de volta — não inventa substitutas e não reprova a
    // expansão por isso, porque não é fala e o Contrato C1 protege a fala.
    //
    // KINEO-351 — a volta agora é NA POSIÇÃO ORIGINAL. O #350 empilhava tudo no
    // fim do arquivo, o que para uma diretiva é feio e para um marcador seria
    // destruir a estrutura fingindo consertar.
    const diretivasPerdidas = lostDirectives(original, expandido)
    expandido = restoreDirectives(original, expandido)

    // KINEO-351 — MARCADOR ESTRUTURAL PERDIDO NÃO SE REMENDA. Se o modelo comeu
    // o HOOK ou o PAYOFF, o roteiro que ele devolveu não é o roteiro da pessoa:
    // reinserir o cabeçalho no fim faria o texto MENTIR sobre a própria forma.
    // Melhor devolver o problema com alternativas do que entregar isso.
    const restaurado = comCena3012 ? preservarCenas3012(original, expandido) : expandido
    if (restaurado) expandido = restaurado
    const marcadoresPerdidos = restaurado === null ? ['Pexels'] : lostMarkers(original, expandido)
    if (marcadoresPerdidos.length > 0) {
      console.warn('[expand-script] recusado: estrutura perdida', marcadoresPerdidos)
      return NextResponse.json(
        {
          outcome: 'structure_lost' as ExpandOutcome,
          error: 'The writer dropped part of your script structure. Your original was left untouched.',
          lostMarkers: marcadoresPerdidos,
          before: medida(antes.speech, target),
          suggestedDuration: sugerir(antes.speech),
        },
        { status: 422 },
      )
    }

    // ─── VERIFICAÇÕES, porque "o modelo prometeu" não é garantia ────────────
    // KINEO-P0A-MESMA-REGUA — o veredito do "depois" também é pela FALA (a
    // régua do guard). Medir o texto cru aqui aprovaria expansões que o guard
    // recusaria em seguida: era metade do loop.
    let falaExpandida = parseUserScript(expandido).narration || expandido
    let depois = narrationFit(falaExpandida, target)
    const withinGrowthLimit = (base: number, speech: number, fala = falaExpandida) =>
      withinAuthorLimit(base, speech) && !excedeDuracao(speech) && !excesso(fala)
    let aparado = false
    // KINEO-EXPANSOR-DEGRAU-2026-09-03 — a duração que o RENDER vai usar. Só
    // difere de `target` quando a apara foi aceita pela descida do #1.
    let duracaoEfetiva = target
    let descidoPeloRender = false
    let aparaRecusada: TrimVerdict | null = null

    // ═══ KINEO-APARAR-2026-09-02 — ANTES DE RECUSAR, APARAR ═══════════════
    // 41% das falhas da semana eram esta parede. Se o modelo escreveu demais
    // (estourou o teto de 2,5x) mas o texto ENCHE o alvo, a resposta certa nao
    // e jogar fora: e cortar o excesso por frase, preservando cada frase do
    // autor (C1), ate o orcamento do alvo. So se depois de aparar ainda nao
    // couber (ou o autor tiver sido reescrito) e que cai na recusa antiga.
    if (!withinGrowthLimit(speechBase, depois.speech) && (letras ? depois.missingWords === 0 : depois.ok)) {
      const orcamento = letras && excesso(falaExpandida)
        ? Math.min(limite, Math.max(piso, Math.floor(depois.speech * WORDS_PER_SECOND * letras.teto / letras.contar(falaExpandida))))
        : longa ? limite : Math.min(palavrasTeto, Math.ceil(target * WORDS_PER_SECOND) + 8)
      const corte = trimCandidateToBudget(expandido, falaOriginal, orcamento)
      // Se a tesoura perdeu uma seção, o original não passa na prova de crescimento.
      const cortado = comCena3012 || (letras && parseUserScript(original).hasMarkers) ? preservarCenas3012(original, corte) ?? original : corte
      const falaCortada = parseUserScript(cortado).narration || cortado
      // ═══ KINEO-EXPANSOR-DEGRAU-2026-09-03 — A RÉGUA VIROU UMA SÓ ═════════
      // MEDIDO (03/09 22:08 BRT, 14d, externos): 32 pessoas com expansão
      // auto-disparada, 15 com `script_expand_failed`, só 12 aceitaram texto.
      // O `growth_limit` com `candidate_fits: true` — texto que ENCHE o alvo,
      // jogado fora — ainda acontecia às 22:45 de 03/09 (mehmetcakoglu, do
      // chatgpt.com: base 13s, teto 77 palavras, candidato 96).
      //
      // A apara sozinha não salvava esse caso: para ser aceita, ela tinha de
      // cair na janela [0,95 × alvo , 2,5 × base] = [33,25s , 33,7s] — MEIA
      // PALAVRA de largura, e a tesoura corta por frase. Janela que existe no
      // papel e é intransponível na prática.
      //
      // O que mudou é o vizinho: o #1 de hoje (6c822b36, em produção) fez o
      // RENDERIZADOR descer o alvo sozinho a partir de 60% de cobertura, antes
      // do custo. Ele entrega um filme de 30s para um pedido de 35s. O expansor
      // continuava exigindo os 35s exatos — duas réguas de novo, a doença do
      // #349. `judgeTrimmedCandidate` é a régua única: teto de 2,5× intacto,
      // Contrato C1 intacto, e um terceiro veredito honesto quando o texto
      // aparado enche a duração que o render REALMENTE vai usar.
      const prova = judgeTrimmedCandidate({
        originalRaw: original,
        originalSpeech: falaOriginal,
        trimmedRaw: cortado,
        trimmedSpeech: falaCortada,
        baseSpeechSeconds: speechBase,
        targetSeconds: target,
      })
      // A prova antiga mede segundos na voz padrão. Na duração longa voltamos
      // a medir a fala na mesma voz que recusou o roteiro.
      const medidaCorte = narrationFit(falaCortada, target)
      const dentro = withinGrowthLimit(speechBase, medidaCorte.speech, falaCortada)
      const veredito: TrimVerdict = longa ? { ...prova, trimmedSpeechSeconds: medidaCorte.speech,
        withinCap: dentro, fitsTarget: medidaCorte.ok,
        accepted: prova.authorOk && prova.markersOk && medidaCorte.speech > antes.speech &&
          dentro && medidaCorte.ok,
        effectiveSeconds: target, reason: !dentro ? 'over_cap' : !prova.authorOk ? 'author_rewritten' :
          !prova.markersOk ? 'structure_lost' : medidaCorte.speech <= antes.speech ? 'no_growth' :
          medidaCorte.ok ? 'fits_target' : 'too_short_even_lower' } : prova
      if (veredito.accepted) {
        console.log(`[expand-script] aparado (${veredito.reason}): ${Math.round(depois.speech * WORDS_PER_SECOND)} → ${Math.round(veredito.trimmedSpeechSeconds * WORDS_PER_SECOND)} palavras (orcamento ${orcamento}, pedido ${target}s, efetivo ${veredito.effectiveSeconds}s)`)
        expandido = cortado
        falaExpandida = falaCortada
        depois = narrationFit(falaCortada, target)
        aparado = true
        duracaoEfetiva = veredito.effectiveSeconds
        descidoPeloRender = veredito.reason === 'fits_lower_duration'
      } else {
        // A apara falhou. O 422 abaixo passa a DIZER por quê: sem isto, a
        // próxima rodada teria de adivinhar qual das quatro condições caiu —
        // foi exatamente o que custou esta investigação inteira.
        aparaRecusada = veredito
        console.warn('[expand-script] apara recusada', {
          motivo: veredito.reason,
          teto: veredito.withinCap,
          autor: veredito.authorOk,
          marcadores: veredito.markersOk,
          enche: veredito.fitsTarget,
        })
      }
    }

    // (a) Cresceu demais = reescreveu em vez de completar.
    // KINEO-350 — o teto agora é medido contra a BASE IMUTÁVEL do autor, não
    // contra o texto da rodada anterior (que já pode ser obra da IA).
    // KINEO-BASE-DE-CRESCIMENTO-2026-08-31 (#9) — base que nao e ancestral do
    // roteiro de entrada e base errada: o teto seria menor que o proprio
    // texto que a pessoa mandou completar, e o growth_limit sairia SEMPRE.
    // #37: `speechBase`/`palavrasTeto` ja foram resolvidos ANTES da chamada,
    // para que o pedido carregasse o mesmo teto que esta linha cobra.
    const recusarCrescimento = () => {
      // Um desvio inferior a um segundo permite continuar a edição sem descartar a fala.
      if (originalLongo && vozOriginal?.suggestedDuration && vozOriginal.segundos < target + 1) {
        return NextResponse.json({
          outcome: 'review_duration', originalTooLong: true, expanded: false, script: original,
          speechSeconds: vozOriginal.speechSeconds, suggestedDuration: vozOriginal.suggestedDuration,
        })
      }
      console.warn('[expand-script] recusado: crescimento excessivo sobre a base', {
        base: Math.round(speechBase), depois: Math.round(depois.speech), teto: MAX_GROWTH_FACTOR,
      })
      return NextResponse.json(
        {
          outcome: 'growth_limit' as ExpandOutcome,
          ...(originalLongo && vozOriginal ? { script: original, originalTooLong: true, speechSeconds: vozOriginal.speechSeconds, expanded: false } : {}),
          error: originalLongo ? 'The narration is already too long to expand. Your original was left untouched.'
            : 'The expansion changed too much of your script. Please add the extra lines yourself.',
          before: { ...medida(antes.speech, target), ...(vozOriginal ? { seconds: vozOriginal.speechSeconds } : {}) },
          after: medida(depois.speech, target),
          baseSeconds: Math.round(speechBase),
          baseRepaired: baseResolvida.repaired,
          // #37 — o juiz desta rodada: o teto agora vai NO PEDIDO, entao a
          // distancia entre `maxWords` e `candidateWords` diz se o modelo
          // obedeceu. Estouro pequeno = ajustar a frase; estouro grande = o
          // modelo ignora o limite e a resposta e outra.
          maxWords: limite,
          candidateWords: Math.round(depois.speech * WORDS_PER_SECOND),
          suggestedDuration: sugerir(antes.speech),
          // ═══ sprint-v1v4 #30 — O TEXTO DESCARTADO VOLTA COMO OFERTA ═══
          //
          // MEDIDO: 13 pessoas bateram na parede de narracao em 14 dias e
          // TODAS as 13 tinham ZERO video antes dela. 5 nunca fizeram video
          // nenhum. O caso souzadelima135 (01/09 14:21, vindo do chatgpt.com,
          // roteiro colado de 21s pedindo 35s) mostra o beco inteiro em 5
          // segundos de eventos: o expansor disparou sozinho, o modelo
          // escreveu texto QUE ENCHE o alvo, e nos JOGAMOS FORA por estourar
          // o teto de 2,5x. Sobrou na tela uma frase ("we kept yours") e
          // nenhum botao: 21s de fala nao cabe em 35/60/90, entao
          // largestFittingDuration devolve null e o botao de duracao menor
          // nem aparece. Ela foi embora com 0 videos.
          //
          // O teto de 2,5x NAO muda e o C1 NAO afrouxa: nada disto vira
          // video sozinho. O que muda e que o candidato para de ser
          // destruido em silencio e volta ROTULADO como o que ele e — um
          // roteiro NOVO, nao o dela terminado — para ela LER e decidir.
          // E exatamente o padrao ja sancionado nesta tela ("Read it before
          // we render"): olhos humanos antes do render.
          candidate: expandido,
          candidateSeconds: Math.round(depois.speech),
          candidateFits: depois.ok && !excedeDuracao(depois.speech) && !excesso(falaExpandida),
          // KINEO-EXPANSOR-DEGRAU-2026-09-03 — POR QUE A TESOURA NAO SALVOU.
          // A apara existe desde 02/09 e continuava falhando em silencio; sem
          // este campo, so restava aritmetica de botequim sobre o evento.
          trimAttempt: aparaRecusada
            ? {
                reason: aparaRecusada.reason,
                trimmedSeconds: Math.round(aparaRecusada.trimmedSpeechSeconds),
                withinCap: aparaRecusada.withinCap,
                authorOk: aparaRecusada.authorOk,
                markersOk: aparaRecusada.markersOk,
                fitsTarget: aparaRecusada.fitsTarget,
              }
            : null,
        },
        { status: 422 },
      )
    }
    if (!withinGrowthLimit(speechBase, depois.speech)) return recusarCrescimento()

    // (b) O TEXTO ORIGINAL SOBREVIVEU? Esta é a checagem que protege o C1.
    //
    // KINEO-350-MESMA-REGUA-NA-CHECAGEM-IRMA (D3) — antes ela fatiava o texto
    // CRU e exigia que bullets e `Voice:`/`Format:` voltassem palavra por
    // palavra. O modelo reformata linha de produção o tempo todo, então
    // roteiro vindo do ChatGPT era reprovado por engano: 3 de 3 no canário de
    // hoje. É o MESMO erro de duas réguas do #349, cometido no vizinho.
    //
    // Agora compara FALA com FALA, na ordem, com normalização à prova de
    // Unicode e SEM o filtro de "≥ 5 palavras" — que deixava "Ninguém
    // acreditou." sair sem verificação nenhuma.
    const totalFrasesAutor = authorSentences(falaOriginal).length
    // ═══ KINEO-RESTAURA-AUTOR-2026-09-13 — frase mexida volta a ser a do autor.
    // 13 recusas em 14 d eram o modelo reescrevendo 1 frase entre várias com o
    // candidato cabendo no alvo. Reparo cirúrgico ANTES do veredito: a frase
    // EXATA do autor no lugar da parente reescrita; frase apagada de vez segue
    // para a recusa. `preservado` abaixo é medido sobre o texto já reparado.
    let autorRestaurado = 0
    {
      const prova = authorPreserved(falaOriginal, falaExpandida)
      if (!prova.ok) {
        const reparo = restoreAuthorSentences(falaOriginal, expandido)
        if (reparo && (!comCena3012 || preservarCenas3012(original, reparo.text) === reparo.text)) {
          const falaReparada = parseUserScript(reparo.text).narration || reparo.text
          if (authorPreserved(falaOriginal, falaReparada).ok) {
            expandido = reparo.text
            falaExpandida = falaReparada
            depois = narrationFit(falaExpandida, target)
            autorRestaurado = reparo.restored
            console.log(`[expand-script] autor_restaurado: ${reparo.restored} frase(s) do autor devolvida(s) ao candidato`)
          }
        }
      }
    }
    // A restauração de uma frase pode aumentar novamente o texto.
    if (longa && !withinGrowthLimit(speechBase, depois.speech)) return recusarCrescimento()
    const preservado = authorPreserved(falaOriginal, falaExpandida)
    // ═══ KINEO-SEMENTE-NAO-E-ROTEIRO-2026-09-03 (sprint-assinaturas #8) ═══
    //
    // ANTES de acusar o modelo de ter reescrito "parte do seu roteiro",
    // perguntar se havia roteiro. Quando NADA do autor sobreviveu E o autor
    // tinha 1 ou 2 frases, o que ele mandou era uma SEMENTE — e a resposta
    // honesta para uma semente ja existe nesta rota, 150 linhas acima:
    // `needs_authoring`, o 200 que diz "isto e uma ideia, a gente escreve, com
    // o seu consentimento, e voce le antes".
    //
    // POR QUE ISTO E A JOGADA, e nao uma preferencia de copy (medido 04/09
    // 00:30 BRT; as contagens estao no comentario de `isSeedNotScript`):
    //   · `author_rewrite_rejected`: 11 recusas, 7 pessoas, e o botao de saida
    //     que o #42 construiu (`script_rewrite_candidate_opened`) foi clicado
    //     ZERO vezes. 4 das 7 nunca fizeram um filme na vida. A ultima foi as
    //     00:05 de hoje, vinda do chatgpt.com.
    //   · `needs_authoring`: 8 ocorrencias, 6 pedidos de autoria, 4 aceites,
    //     3 filmes entregues em 2h.
    // Mesma pessoa, mesma situacao, duas portas. Ela recebia a fechada.
    //
    // O C1 NAO AFROUXA, e o teste tranca isso nas duas direcoes: autor com 3+
    // frases continua protegido palavra por palavra, e autor com UMA frase de
    // pe entre as mexidas continua caindo na recusa — a promessa do C1 so quer
    // dizer alguma coisa exatamente ai. Nada renderiza sozinho por causa desta
    // mudanca: `needs_authoring` tambem exige clique e leitura.
    if (!preservado.ok && isSeedNotScript(totalFrasesAutor, preservado.missing.length)) {
      console.log(
        `[expand-script] semente_reescrita: ${totalFrasesAutor} frase(s) do autor, ` +
        `${preservado.missing.length} mexida(s) — vai para needs_authoring em vez da recusa`,
      )
      return NextResponse.json({
        outcome: 'needs_authoring' as ExpandOutcome,
        // O ORIGINAL DELA, nunca o candidato: `needs_authoring` significa que
        // o roteiro ainda vai ser escrito com o consentimento dela.
        script: original,
        expanded: false,
        stillShort: true,
        coverage: antes.coverage,
        before: medida(antes.speech, target),
        after: medida(antes.speech, target),
        targetSeconds: target,
        missingWords: missingWords(antes.speech, target),
        requiredGrowth: Number(requiredGrowth(antes.speech, target).toFixed(2)),
        maxGrowthFactor: MAX_GROWTH_FACTOR,
        maximumFittingSeconds: Number(maximumFittingDuration(antes.speech).toFixed(1)),
        suggestedDuration: sugerir(antes.speech),
        // Discriminador: este `needs_authoring` nasceu DEPOIS da chamada ao
        // modelo (a semente passou no preflight de crescimento e so se revelou
        // semente no fim), nao no preflight. Sem isto a medicao mistura os
        // dois e ninguem sabe se a mudanca funcionou.
        authoringReason: 'seed_rewritten',
        authorSentenceCount: totalFrasesAutor,
        rewrittenSentences: preservado.missing.length,
        // O texto do modelo NAO e jogado fora — continua disponivel para a
        // tela oferecer como leitura, exatamente como no #42.
        candidate: expandido,
        candidateSeconds: Math.round(depois.speech),
        candidateFits: depois.ok,
      })
    }

    if (!preservado.ok) {
      console.warn(`[expand-script] recusado: ${preservado.missing.length} frase(s) do autor foram alteradas`)
      return NextResponse.json(
        {
          outcome: 'author_rewrite_rejected' as ExpandOutcome,
          error: 'The expansion rewrote part of your script instead of adding to it. Your original was left untouched.',
          rewroteAuthor: true,
          before: medida(antes.speech, target),
          after: medida(depois.speech, target),
          suggestedDuration: sugerir(antes.speech),
          // ═══ sprint-v1v4 #42 — O MESMO CONSERTO DO #30, NO IRMAO ESQUECIDO ═
          //
          // MEDIDO: suarezgarciakevin6 (vinda do chatgpt.com) bateu AQUI as
          // 20:12 e as 20:15 de 01/09 — duas recusas em tres minutos, fala de
          // 20s e depois 23s contra um alvo de 35s. Ela ESTAVA OBEDECENDO:
          // escreveu mais a cada tentativa. Saiu com ZERO video.
          //
          // O que ela via era um beco IDENTICO ao que o #30 fechou do lado do
          // `growth_limit`: frase vermelha, nenhum botao. Nenhum botao porque
          // 23s de fala nao enche 35/60/90 — `largestFittingDuration` devolve
          // null e o unico caminho alternativo da tela nao aparece.
          //
          // E ha um agravante que o `growth_limit` nao tem: aqui o texto do
          // modelo pode ENCHER o alvo e ser jogado fora INTEIRO porque UMA
          // frase foi mexida. Nunca soubemos se era uma de doze ou doze de
          // doze — o evento nao carregava o numero. Agora carrega.
          //
          // O Contrato C1 NAO afrouxa: este texto continua reprovado como
          // "o roteiro dela terminado". Ele volta ROTULADO como o que e — uma
          // REESCRITA, com a contagem de frases mexidas na cara — para ela LER
          // e decidir. Nada renderiza sozinho, e o original dela fica intacto.
          candidate: expandido,
          candidateSeconds: Math.round(depois.speech),
          candidateFits: depois.ok,
          rewrittenSentences: preservado.missing.length,
          authorSentenceCount: totalFrasesAutor,
        },
        { status: 422 },
      )
    }

    // (c) Ainda curto: devolve mesmo assim, com o número, para a UI decidir.
    // Não é erro — é informação. Um roteiro que foi de 53% para 88% ajudou a
    // pessoa mesmo sem fechar a conta.
    console.log(
      `[expand-script] ${palavrasAtuais} → ${Math.round(depois.speech * WORDS_PER_SECOND)} palavras ` +
      `(cobertura ${(antes.coverage * 100).toFixed(0)}% → ${(depois.coverage * 100).toFixed(0)}%, ` +
      `mínimo ${(MIN_COVERAGE * 100).toFixed(0)}%)`,
    )

    return NextResponse.json({
      // KINEO-EXPANSOR-DEGRAU-2026-09-03 — `descidoPeloRender` conta como
      // PRONTO. Não é afrouxar o portão do #26 ("o painel só aparece com
      // expansão real e suficiente"): é o portão passando a medir contra a
      // duração que o render vai usar de verdade, em vez de contra um número
      // que o próprio servidor já não usa mais desde o #1 de hoje.
      outcome: (depois.ok || descidoPeloRender ? 'expanded_ready' : 'still_short') as ExpandOutcome,
      script: expandido,
      expanded: true,
      trimmed: aparado,
      stillShort: !(depois.ok || descidoPeloRender),
      // A duração que o filme REALMENTE vai ter. Igual ao pedido em todo caso
      // que não passou pela descida. A tela ainda mostra o botão (35s); o
      // pedido ao Codex está em docs/PEDIDOS-ENTRE-PISTAS-2026-09-03.md.
      effectiveDuration: duracaoEfetiva,
      autofitDown: descidoPeloRender,
      restoredDirectives: diretivasPerdidas.length,
      // KINEO-RESTAURA-AUTOR-2026-09-13 — quantas frases do autor voltaram ao lugar (0 = o modelo não mexeu).
      authorRestored: autorRestaurado,
      // #9 — tripwire: depois do conserto do cliente isto tem de ser sempre
      // false. true em producao = alguem voltou a mandar base nao-ancestral.
      baseRepaired: baseResolvida.repaired,
      before: {
        words: palavrasAtuais,
        seconds: Math.round(antes.speech),
        coverage: Number(antes.coverage.toFixed(2)),
      },
      after: {
        words: Math.round(speechSeconds(falaExpandida) * WORDS_PER_SECOND), // KINEO-P0A: fala, não texto cru
        seconds: Math.round(depois.speech),
        coverage: Number(depois.coverage.toFixed(2)),
      },
      // Sempre presente: se a expansão parar curta, a tela precisa saber se
      // existe uma duração honesta para oferecer — ou se não existe nenhuma.
      suggestedDuration: sugerir(depois.speech),
    })
  } catch (e) {
    console.error('[expand-script]', e instanceof Error ? e.message : String(e))
    // Erro de infraestrutura é transitório por definição: a tela deve oferecer
    // "tentar de novo" e NÃO deve queimar uma das duas rodadas da pessoa.
    return NextResponse.json(
      { outcome: 'transient_failure' as ExpandOutcome, error: 'Could not expand the script right now.' },
      { status: 500 },
    )
  }
}
