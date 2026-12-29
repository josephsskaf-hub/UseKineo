import { looksLikeModelRefusal, MODEL_REFUSAL_MESSAGE } from '@/lib/modelRefusal'
import { decideSexualContentRefusal, sexualContentRefusalMessage } from '@/lib/contentPolicy/sexualContent'
import { moderationRefusalMessage } from '@/lib/safety/moderationPolicy'
import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { normalizeSeriesSeed } from '@/lib/seriesContinuation'
import { garantirMarcadores } from '@/lib/nextEpisodeMarkers'
import {
  EPISODIO_ESCRITO_EVENT,
  lerGravado,
  memoriaAindaVale,
  prepararParaGravar,
  type EpisodioEscrito,
} from '@/lib/nextEpisodeMemoria'
import { LANGUAGE_NAMES, narrationLanguage } from '@/lib/textLanguage' // KINEO-IDIOMAS-15-2026-09-17
import { blocoDeContinuidade } from '@/lib/episodeContinuity' // KINEO-EPISODIO2-NO-ASSUNTO-2026-10-13
import { comFichaDoFilme } from '@/lib/episodeContinuity' // KINEO-PROXIMO-EPISODIO-0111 — a ficha do personagem vira MAIN CHARACTER
import { lerFichaDoFilme, type AuditoriaDaFicha } from '@/lib/fichaDoEpisodio' // KINEO-PROXIMO-EPISODIO-0111-SEMANTICA — a ficha por leitura semântica (falha segura)

// ═══ KINEO-PROXIMO-EPISODIO-2026-08-21 ═════════════════════════════════════
//
// O NÚMERO QUE MANDOU CONSTRUIR ISTO (medido em 14 dias):
//   436 cadastros → 251 fizeram vídeo → 164 fizeram EXATAMENTE UM → 63 viram
//   o preço → 3 pagaram.
// A queda brutal não é no checkout, é do vídeo 1 para o vídeo 2. E o detalhe
// que fecha o diagnóstico: 76 dessas 164 pessoas AINDA TINHAM crédito de
// sobra. Não foi falta de saldo. Foi falta de MOTIVO.
//
// Por que ninguém faz o segundo: quando o filme fica pronto, a tela oferece
// "gerar outro" — que é um formulário em branco. A pessoa teria que inventar
// um tema novo, do zero, com a empolgação já passando. Formulário em branco é
// o ponto onde a sessão morre.
//
// A INVERSÃO: em vez de pedir a próxima ideia, a gente ENTREGA. O filme
// termina com o EPISÓDIO 2 já escrito, no mesmo assunto e no mesmo formato,
// pronto para renderizar em um clique. Deixa de ser "faça outro vídeo" e vira
// "seu próximo vídeo está pronto, quer ver?".
//
// POR QUE ISSO VALE MAIS QUE CRÉDITO GRÁTIS: a conversão histórica salta de
// 0,33% (1 filme) para 11,76% (4-6 filmes). O fundador corretamente apontou
// que isso é CORRELAÇÃO — pode ser que quem já ia comprar seja quem faz 4.
// Mas há um lado causal defensável e barato: quem não tem a próxima ideia
// pronta certamente não faz o 4º vídeo. Remover o formulário em branco não
// garante a compra; deixá-lo lá garante a desistência.
//
// CUSTO: uma chamada de gpt-4o-mini por filme concluído (~$0.0002). Não gasta
// crédito do usuário, não chama fal, não renderiza nada — só escreve texto.
// Renderizar só acontece se a pessoa clicar, e aí é o fluxo normal, cobrado
// normalmente.
//
// ═══ KINEO-MEMORIA-SERIE-2026-09-04 — a rota passa a ter memória própria ═══
//
// O NÚMERO QUE MANDOU MEXER (30 dias, contas externas, medido em 04/09):
//   quem fez 1 filme paga 0,3%; 2-3 filmes 1,8%; 4-7 filmes 15,4%. Mover a
//   pessoa do filme 1 para o 2 é a jogada — e este cartão era a peça feita
//   para isso. Só que `next_episode_clicked` = 1 evento em 30 dias, 1 pessoa,
//   com 413 pessoas chegando na tela de filme pronto. E não existia NENHUM
//   evento de exposição: não dava para saber se o cartão apareceu uma vez.
//
// OS TRÊS DEFEITOS QUE ESTE BLOCO FECHA (todos confirmados lendo o código):
//   1. A memória da série não existia. `videos.script` está VAZIO em 774 de
//      774 filmes entregues em 30 dias (a coluna existe, é lida por
//      /api/video-summary, nunca foi escrita). O conteúdo real que EXISTE no
//      banco é `videos.topic` (média 399 caracteres).
//   2. `alreadyDone` nasceu morto: a rota aceitava a lista "já cobri isto,
//      não repita" e NENHUM caller no repo jamais preencheu o campo. É
//      exatamente o campo que impede o episódio 3 de repetir o 1 e o 2.
//   3. O caller mandava a ORDEM (`topic` = o que a pessoa digitou), não a
//      NARRAÇÃO que o filme falou (`voiceover_script`, no mesmo objeto). E
//      quando `lastFastRenderRef` estava vazio (mount novo, volta da Stripe),
//      o cartão simplesmente não aparecia.
//
// A RESPOSTA: o cliente manda `fromVideoId` (o handle durável do filme) e o
// servidor vira a fonte de verdade — lê o filme de origem RESTRITO AO DONO
// com o mesmo client autenticado (nunca service key), usa `videos.topic`
// como fallback de `previousTopic`, e monta `alreadyDone` sozinho com os
// últimos filmes concluídos da pessoa (excluindo o de origem, que já vai em
// EPISODE 1 — repetir seria dizer "não repita o que eu te mandei escrever").
// Toda leitura de banco falha FECHADA e SILENCIOSA: o caminho de escrever o
// episódio nunca depende do banco estar bom. Isto é um bônus de tela de
// sucesso; um 403 barulhento aqui seria pior que cartão nenhum.
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 30

interface Corpo {
  /** O tema/roteiro do filme que a pessoa ACABOU de fazer. Preferir a NARRAÇÃO
   *  real (`voiceover_script`); com `fromVideoId` válido, pode vir vazio. */
  previousTopic?: string
  /** Temas que ela já fez, para o GPT não repetir. O servidor SEMPRE acrescenta
   *  o que sabe (KINEO-MEMORIA-SERIE-2026-09-04). */
  alreadyDone?: string[]
  language?: string
  /** uuid do filme que a pessoa acabou de fazer (`videos.id`). Lido restrito
   *  ao dono; se não existir ou não for dela, segue sem memória. */
  fromVideoId?: string
}

/** Teto da lista montada pelo servidor. O `.slice(0, 8)` do corpo continua
 *  sendo o teto final depois da união com o que o cliente mandou. */
const MAX_JA_FEITOS_SERVIDOR = 6
/** Quantos filmes recentes ler para montar a lista (12 lidos → ≤6 sobrevivem
 *  depois de tirar o de origem, os vazios e os duplicados). */
const LIMITE_LEITURA_MEMORIA = 12
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface LinhaVideo {
  id: string
  title: string | null
  topic: string | null
  script?: string | null // KINEO-EPISODIO2-NO-ASSUNTO-2026-10-13 — a narração real do filme de origem
}

interface MemoriaSerie {
  /** `videos.topic` do filme de origem (fallback de `previousTopic`). */
  topicOrigem: string
  /** KINEO-EPISODIO2-NO-ASSUNTO-2026-10-13 — `videos.script` do filme de
   *  origem: a NARRAÇÃO que o filme falou, fonte preferida da âncora de assunto. */
  narracaoOrigem: string
  /** Se a linha do filme de origem foi lida (e era do dono). */
  hadMemory: boolean
  /** "ALREADY COVERED" montado pelo servidor, já normalizado, sem o de origem. */
  jaFeitos: string[]
}

/**
 * Lê o que o servidor sabe sobre a série da pessoa. NUNCA lança: qualquer
 * erro do Supabase vira `console.warn` e memória vazia — a rota segue.
 * Mesmo client autenticado da rota (RLS do dono), sem service key.
 */
async function lerMemoriaSerie(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  fromVideoId: string | undefined,
): Promise<MemoriaSerie> {
  const vazia: MemoriaSerie = { topicOrigem: '', narracaoOrigem: '', hadMemory: false, jaFeitos: [] } // KINEO-EPISODIO2-NO-ASSUNTO-2026-10-13
  const memoria: MemoriaSerie = { ...vazia }
  const origemId = fromVideoId && UUID_RE.test(fromVideoId) ? fromVideoId : undefined

  // (a) O filme de origem, RESTRITO AO DONO. `.eq('user_id', userId)` não é
  // enfeite: é o que impede ler o filme de outra pessoa por uuid adivinhado.
  if (origemId) {
    try {
      const { data, error } = await supabase
        .from('videos')
        .select('id, title, topic, script') // KINEO-EPISODIO2-NO-ASSUNTO-2026-10-13 — + script (a narração real)
        .eq('id', origemId)
        .eq('user_id', userId)
        .maybeSingle()
      if (error) {
        console.warn('[next-episode] memoria: leitura do filme de origem falhou', error.message)
      } else if (data) {
        const linha = data as LinhaVideo
        memoria.topicOrigem = (linha.topic ?? linha.title ?? '').trim()
        memoria.narracaoOrigem = typeof linha.script === 'string' ? linha.script.trim() : '' // KINEO-EPISODIO2-NO-ASSUNTO-2026-10-13
        memoria.hadMemory = true
      }
    } catch (e) {
      console.warn('[next-episode] memoria: filme de origem', e instanceof Error ? e.message : String(e))
    }
  }

  // Previously covered topics help avoid repetition, never determine the chapter number.
  try {
    const { data, error } = await supabase
      .from('videos')
      .select('id, title, topic')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .order('created_at', { ascending: false })
      .limit(LIMITE_LEITURA_MEMORIA)
    if (error) {
      console.warn('[next-episode] memoria: leitura dos filmes concluídos falhou', error.message)
    } else {
      const vistos = new Set<string>()
      for (const linha of (data ?? []) as LinhaVideo[]) {
        // O de origem é o EPISODE 1 do prompt — não entra em "já cobri".
        if (origemId && linha.id === origemId) continue
        // `topic` primeiro (é o conteúdo inteiro, média 399 chars); `title` é o
        // mesmo texto cortado em ~120. normalizeSeriesSeed tira o andaime da
        // ordem antiga ("Create the next episode in the same Short series
        // about…") e corta em 180 na fronteira — ver bloco A3 em
        // lib/seriesContinuation.ts.
        const semente = normalizeSeriesSeed(linha.topic || linha.title)
        if (!semente) continue
        const chave = semente.toLowerCase()
        if (vistos.has(chave)) continue
        vistos.add(chave)
        memoria.jaFeitos.push(semente)
        if (memoria.jaFeitos.length >= MAX_JA_FEITOS_SERVIDOR) break
      }
    }
  } catch (e) {
    console.warn('[next-episode] memoria: filmes concluídos', e instanceof Error ? e.message : String(e))
  }

  return memoria
}

// O mesmo esqueleto que o resto do pipeline espera (parseViralScriptSections
// procura estes marcadores em INGLÊS — ver CLAUDE.md e /api/analyze-idea).
// Se estes nomes mudarem aqui e não lá, a narração deixa de ser verbatim e o
// GPT volta a reescrever a fala do usuário, quebrando o Contrato C1.
const MARCADORES = ['HOOK', 'MICRO REWARD', 'ESCALATION', 'PAYOFF'] as const

// ⚠ COOLDOWN — e o motivo NÃO é o custo desta rota (~$0.0003 por chamada).
// É a COTA da OpenAI: um 429 aqui derruba `generate-script` E `analyze-idea`,
// ou seja, a geração de vídeo INTEIRA. Sem esta trava, uma sessão logada em
// loop transforma um card de bônus em queda do produto. Memória de processo é
// suficiente: a lambda é efêmera, o pior caso é o cooldown reiniciar junto com
// ela, e mesmo assim o teto por instância segura o loop.
const ULTIMA_CHAMADA = new Map<string, number>()
const COOLDOWN_MS = 45_000

// ═══ KINEO-EPISODIO2-MEMORIA-2026-09-06 (sprint-assinaturas #14) ═══════════
// Ver o cabeçalho de lib/nextEpisodeMemoria.ts para a medição. Em uma linha:
// a rota escrevia o episódio 2 inteiro e o jogava fora, então quem voltava
// pelo e-mail que PROMETE "seu próximo episódio já está escrito" recebia um
// episódio DIFERENTE — ou, dentro dos 45s de cooldown, um 429 e um card vazio.
//
// `events` é service-role-only desde o lockdown de 26/08: com o cliente do
// usuário a leitura voltaria VAZIA e viraria "não há memória", que é
// exatamente a mentira a corrigir. Sem chave de serviço, não há memória — e a
// rota segue escrevendo do zero, como antes desta mudança.
function adminOuNulo() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  try {
    return createServiceClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  } catch {
    return null
  }
}

/** O episódio que a casa JÁ escreveu para este filme, ou null. Falha SEMPRE
 *  aberta: qualquer erro devolve null e a rota escreve um novo — perder a
 *  memória custa uma chamada de GPT; derrubar o card custa o segundo filme. */
async function episodioJaEscrito(userId: string, fromVideoId: string): Promise<EpisodioEscrito | null> {
  const admin = adminOuNulo()
  if (!admin) return null
  try {
    const { data, error } = await admin
      .from('events')
      .select('metadata, created_at')
      .eq('user_id', userId)
      .eq('name', EPISODIO_ESCRITO_EVENT)
      .eq('session_id', fromVideoId)
      .order('created_at', { ascending: false })
      .limit(1)
    if (error) return null
    const linha = Array.isArray(data) && data[0] ? data[0] : null
    if (!linha) return null
    if (!memoriaAindaVale(linha.created_at as string | null, Date.now())) return null
    return lerGravado(linha.metadata)
  } catch {
    return null
  }
}

/** Guarda o episódio recém-escrito. Fire-and-forget de propósito: um erro de
 *  gravação NUNCA pode transformar um episódio pronto em resposta de erro. */
async function guardarEpisodio(userId: string, fromVideoId: string, ep: EpisodioEscrito, ficha?: AuditoriaDaFicha | null): Promise<void> {
  const admin = adminOuNulo()
  if (!admin) return
  try {
    await admin.from('events').insert({
      user_id: userId,
      name: EPISODIO_ESCRITO_EVENT,
      session_id: fromVideoId.slice(0, 64),
      path: '/api/next-episode',
      metadata: { ...ep, ...(ficha ? { ficha_semantica: ficha } : {}) }, // KINEO-PROXIMO-EPISODIO-0111-SEMANTICA — auditoria da leitura da ficha (lerGravado ignora)
    })
  } catch {
    /* a memória é bônus; o episódio na tela não é. */
  }
}

// KINEO-EPISODIO2-MARCADORES-2026-09-05: a checagem por substring saiu daqui.
// Medido em 05/09: 12 de 16 chamadas voltavam 502 "sem marcadores" porque o
// modelo, recebendo o episodio 1 em prosa, responde em prosa (sonda local:
// 0 de 8 com marcadores). A rota agora ROTULA em vez de descartar — ver
// lib/nextEpisodeMarkers.ts. As palavras da narracao nao mudam.

export async function POST(req: NextRequest) {
  try {
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
    if (!user) return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 })

    let body: Corpo
    try {
      body = (await req.json()) as Corpo
    } catch {
      return NextResponse.json({ error: 'invalid body' }, { status: 400 })
    }

    // (a) `fromVideoId` é o handle durável do filme. Ele já era lido mais
    // abaixo para montar a memória da série; subiu para cá porque a MEMÓRIA DO
    // EPISÓDIO precisa dele antes de qualquer decisão cara.
    const policy = decideSexualContentRefusal([body.previousTopic, ...(Array.isArray(body.alreadyDone) ? body.alreadyDone : [])].filter(s => typeof s === 'string').join('\n'))
    if (policy.refuse) return NextResponse.json({ content_refused: true, error: sexualContentRefusalMessage(policy.namedPerson, policy.match) }, { status: 400 })
    const fromVideoId = typeof body.fromVideoId === 'string' ? body.fromVideoId.trim() : undefined

    // ═══ KINEO-EPISODIO2-MEMORIA-2026-09-06 — A LEMBRANÇA VEM ANTES DE TUDO.
    // Ordem é o contrato desta mudança, e ela é deliberada:
    //   · ANTES do cooldown de 45s — quem volta do e-mail no mesmo minuto (ou
    //     recarrega a tela) recebia 429 e um card VAZIO, logo depois de a casa
    //     lhe prometer por escrito que o episódio já estava pronto;
    //   · ANTES do OpenAI — devolver o que já foi escrito não gasta modelo e,
    //     acima disso, garante que é O MESMO episódio, palavra por palavra.
    // Sem `fromVideoId` não há chave durável: cai no caminho de sempre.
    if (fromVideoId) {
      const lembrado = await episodioJaEscrito(user.id, fromVideoId)
      if (lembrado) {
        return NextResponse.json({
          title: lembrado.title,
          script: lembrado.script,
          words: lembrado.words,
          markersVia: lembrado.markersVia,
          episodeNumber: 2, // historic counts were account-wide, not series positions
          hadMemory: true,
          cached: true,
        })
      }
    }

    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) return NextResponse.json({ error: 'unavailable' }, { status: 503 })

    const agora = Date.now()
    const ultima = ULTIMA_CHAMADA.get(user.id) ?? 0
    if (agora - ultima < COOLDOWN_MS) {
      return NextResponse.json({ error: 'Too soon.', retryAfterMs: COOLDOWN_MS - (agora - ultima) }, { status: 429 })
    }
    ULTIMA_CHAMADA.set(user.id, agora)
    // Limpeza preguiçosa: sem isto o Map cresce sem teto numa lambda quente.
    if (ULTIMA_CHAMADA.size > 500) {
      for (const [k, v] of ULTIMA_CHAMADA) if (agora - v > COOLDOWN_MS * 4) ULTIMA_CHAMADA.delete(k)
    }

    // KINEO-MEMORIA-SERIE-2026-09-04 — o servidor lê o que sabe ANTES de
    // decidir se tem com o que escrever. Falha fechada: memória vazia nunca
    // derruba a rota.
    const memoria = await lerMemoriaSerie(supabase, user.id, fromVideoId || undefined)

    // (b) `previousTopic` com fallback de servidor: o cliente manda a narração
    // real quando a tem (melhor fonte); vazio + `fromVideoId` válido cai em
    // `videos.topic`. O 400 só acontece DEPOIS dos dois caminhos.
    const anteriorCliente = (body.previousTopic ?? '').trim()
    const anterior = (anteriorCliente || memoria.topicOrigem).slice(0, 4000)
    if (!anterior) return NextResponse.json({ error: 'previousTopic is required' }, { status: 400 })

    // (c) "ALREADY COVERED" = o que o cliente mandou + o que o servidor sabe.
    // O servidor é a fonte de verdade; o cliente nunca preencheu isto em 30
    // dias (0 callers no repo). União sem duplicata (case-insensitive), teto 8.
    const jaFeitosCliente = Array.isArray(body.alreadyDone)
      ? body.alreadyDone.filter((t): t is string => typeof t === 'string').map((t) => t.trim()).filter(Boolean)
      : []
    const jaFeitos: string[] = []
    {
      const vistos = new Set<string>()
      for (const t of [...memoria.jaFeitos, ...jaFeitosCliente]) {
        const chave = t.toLowerCase()
        if (vistos.has(chave)) continue
        vistos.add(chave)
        jaFeitos.push(t)
      }
    }
    const jaFeitosFinal = jaFeitos.slice(0, 8)

    // The script contract calls the source EPISODE 1. This is a relative pair.
    const episodeNumber = 2

    const idioma = LANGUAGE_NAMES[narrationLanguage(body.language) ?? 'en'] // KINEO-IDIOMAS-15

    // A instrução carrega a regra da casa: 150-165 palavras, que é o que dá
    // 60s+ de narração a 2,3 palavras/s — o piso do TikTok Creator Rewards.
    //
    // ═══ KINEO-EPISODIO2-NO-ASSUNTO-2026-10-13 (vai do fundador 13/10) ═══
    // ESTE BLOCO ERA A CAUSA do episódio 2 fora do assunto (Milo → pizza,
    // Mila → floresta, dinossauro → água-viva, janela de avião → mel): o
    // `sistema` mandava "a different story in the same subject area" e "Same
    // curiosity, new subject", num "knowledge/curiosity channel" cujo "no
    // invented people" proibia a própria personagem da história. Agora a ordem
    // é CONTINUAR: mesmo assunto, mesmos personagens, mesmo mundo; a regra de
    // fatos vale para episódio factual; e o prompt do usuário leva a âncora
    // de assunto (lib/episodeContinuity.ts). Guardião:
    // scripts/test-episodio2-no-assunto-1310.mjs. Até o fim do `usuario`.
    const sistema = `You write short-form video scripts for a creator's ongoing series.
You will be given the episode the creator JUST made. Write the NEXT EPISODE of that
same series: same subject, same characters, same world, same voice, same format.

HARD RULES
- Output ONLY the script, using these four markers on their own lines, in this order:
HOOK / MICRO REWARD / ESCALATION / PAYOFF
- Episode 1 below is shown as plain prose. Do NOT copy that shape. Your output MUST
  use the four marker lines even though episode 1 does not.
OUTPUT SHAPE (copy this shape exactly, replace only the <...> parts):
TITLE: <4-8 words>
HOOK
<one sentence that opens a loop>
MICRO REWARD
<2-4 sentences: the first concrete, surprising fact>
ESCALATION
<3-5 sentences: it gets bigger, stranger, or more consequential>
PAYOFF
<1-2 sentences that close the loop opened in the HOOK>
- 150 to 165 words of narration total. This is a contract: shorter fails.
- Language: ${idioma}.
- STAY ON THE SUBJECT of episode 1. If it is a story, continue it with the SAME characters
  (same names) in the SAME world: what happens to them next. If it is factual (history,
  science, facts, an explainer), stay on the SAME theme and take the next angle or the
  next chapter of it. Never switch to an unrelated topic. Never turn a story into a
  documentary.
- Do not rephrase episode 1: new events, new facts, a fresh payoff, inside the same subject.
- ALREADY COVERED (if present) lists episodes the creator already made: do not repeat
  their exact events, but never leave the subject of episode 1 to avoid them.
- When the episode is factual: only real, verifiable facts. No invented statistics, no
  invented quotes, no invented people. If you are not certain a detail is true, leave it
  out. The creator will publish this publicly and a false claim damages them. In a story,
  the characters are fiction by design; any real-world fact in it must still be true.
- The HOOK is one sentence that creates an open loop. The PAYOFF closes it.
- Plain spoken language. No "in this video", no "subscribe", no emoji, no stage directions.

Also output, on the very first line and prefixed with "TITLE: ", a 4-8 word title for
this episode. The title line is NOT part of the narration word count.`

    // KINEO-EPISODIO2-NO-ASSUNTO-2026-10-13 — a âncora de assunto vem da
    // narração real do filme de origem (`videos.script`) e, sem ela, do próprio
    // EPISODE 1. '' (filme sem assunto utilizável) = o prompt de antes.
    // KINEO-PROXIMO-EPISODIO-0111 — a ficha do personagem vira a linha MAIN CHARACTER. Medido 13/10→01/11: com o assunto já
    // preso, o escritor ainda trocava o protagonista (o robô virou coadjuvante de uma "little girl, named Mia" inventada).
    // KINEO-PROXIMO-EPISODIO-0111-SEMANTICA — a ficha sai do rótulo do autor ("Main character: …", sem modelo) ou de UMA
    // leitura semântica do pedido + narração (lib/fichaDoEpisodio.ts: só nome + ser que age; lugar, empresa, moeda e metáfora
    // nunca). Só é lida quando há âncora (sem âncora o prompt é o de antes, byte a byte). Falhou, demorou (teto de 5 s, para
    // caber nos 30 s da rota) ou veio lixo = ficha null = o bloco de 13/10 sai igual. A leitura vai para a auditoria do evento.
    const ancoraDoFilme = blocoDeContinuidade({ anterior, narracaoOrigem: memoria.narracaoOrigem })
    const inicioFicha = Date.now()
    const fichaLida = ancoraDoFilme ? await lerFichaDoFilme({ pedido: memoria.topicOrigem, narracao: memoria.narracaoOrigem || anterior }, { prazoTotalMs: 5_000 }) : null
    const gastoFicha = Date.now() - inicioFicha
    const continuidade = comFichaDoFilme(ancoraDoFilme, fichaLida?.aplicada ?? null)
    const usuario = `EPISODE 1 (just produced):
${anterior}
${continuidade ? `\n${continuidade}\n` : ''}
${jaFeitosFinal.length ? `ALREADY COVERED — do not repeat these:\n${jaFeitosFinal.map((t) => `- ${t.slice(0, 120)}`).join('\n')}` : ''}

Write EPISODE ${episodeNumber}.`

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.8,
        max_tokens: 700,
        messages: [
          { role: 'system', content: sistema },
          { role: 'user', content: usuario },
        ],
      }),
      signal: AbortSignal.timeout(Math.max(18_000, 25_000 - gastoFicha)), // KINEO-PROXIMO-EPISODIO-0111-SEMANTICA — a leitura da ficha sai do mesmo orçamento de 30 s
    })

    if (!res.ok) {
      console.error('[next-episode] openai', res.status)
      return NextResponse.json({ error: 'could not write the next episode' }, { status: 502 })
    }

    const json = (await res.json()) as { choices?: { finish_reason?: string; message?: { content?: string; refusal?: string } }[] }
    if (json.choices?.[0]?.message?.refusal || json.choices?.[0]?.finish_reason === 'content_filter') {
      return NextResponse.json({ content_refused: true, error: moderationRefusalMessage('blocked') }, { status: 422 })
    }
    const bruto = (json.choices?.[0]?.message?.content ?? '').trim()
    if (looksLikeModelRefusal(bruto)) return NextResponse.json({ content_refused: true, error: MODEL_REFUSAL_MESSAGE }, { status: 422 })
    if (!bruto) return NextResponse.json({ error: 'empty' }, { status: 502 })

    // Separa o título da narração. O título é só para a UI ("Episode 2:
    // <título>"); o script que vai para o pipeline não pode carregá-lo, senão
    // a narração verbatim leria o título em voz alta.
    let titulo = ''
    let script = bruto
    const linhas = bruto.split('\n')
    if (/^\s*TITLE\s*:/i.test(linhas[0] ?? '')) {
      titulo = linhas[0].replace(/^\s*TITLE\s*:/i, '').trim().replace(/^["']|["']$/g, '')
      script = linhas.slice(1).join('\n').trim()
    }

    // Se os marcadores não vieram, o fast-path verbatim NÃO ativa e o GPT do
    // analyze-idea reescreveria a narração — exatamente o que o Contrato C1
    // proíbe. Melhor devolver erro e não mostrar o card do que entregar um
    // episódio que sai diferente do que está escrito na tela.
    // KINEO-EPISODIO2-MARCADORES-2026-09-05: antes, resposta sem os 4 rotulos
    // era DESCARTADA (502) — e era 12 de 16 chamadas. Agora: aceita rotulo
    // decorado, ou rotula a prosa por frases sem tocar numa palavra. So o
    // irrecuperavel (menos de 4 frases) continua sendo 502.
    const garantido = garantirMarcadores(script)
    if (!garantido) {
      console.warn('[next-episode] sem marcadores e sem frases para rotular, descartado')
      return NextResponse.json({ error: 'malformed script' }, { status: 502 })
    }
    if (garantido.via !== 'model') console.info('[next-episode] marcadores via', garantido.via)

    const palavras = garantido.script
      .replace(/^(HOOK|MICRO REWARD|ESCALATION|PAYOFF)\s*$/gim, '')
      .split(/\s+/)
      .filter(Boolean).length

    const tituloFinal = titulo || 'Next chapter'

    // KINEO-EPISODIO2-MEMORIA-2026-09-06 — a casa guarda o que acabou de
    // escrever. Depois do texto estar pronto e ANTES de responder, para que a
    // próxima leitura (outra aba, o clique do e-mail, o recarregar) encontre
    // ESTE episódio e não um diferente. `await` de propósito: sem ele a lambda
    // pode encerrar antes do insert e a memória nasce vazia de vez em quando —
    // um bug intermitente é pior que um `await` de ~40ms. A função inteira é
    // try/catch por dentro, então isto não tem como derrubar a resposta.
    if (fromVideoId) {
      const paraGravar = prepararParaGravar({
        title: tituloFinal,
        script: garantido.script,
        words: palavras,
        episodeNumber,
        markersVia: garantido.via,
      })
      if (paraGravar) await guardarEpisodio(user.id, fromVideoId, paraGravar, fichaLida?.auditoria ?? null)
    }

    // `title`/`script`/`words` mantêm o formato: o cliente depende deles. Os
    // três campos novos são a instrumentação que faltava (KINEO-MEMORIA-SERIE).
    return NextResponse.json({
      title: tituloFinal,
      script: garantido.script,
      words: palavras,
      markersVia: garantido.via,
      episodeNumber,
      hadMemory: memoria.hadMemory,
      alreadyDoneCount: jaFeitosFinal.length,
    })
  } catch (e) {
    console.error('[next-episode]', e instanceof Error ? e.message : String(e))
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
