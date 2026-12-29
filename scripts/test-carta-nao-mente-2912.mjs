// CARTA-NAO-MENTE-2912 — a carta "a bug on our side, and it is fixed now" só vai a quem parou numa quebra nossa. Recusa pelo conteúdo, filme grátis indisponível, motor que não atende o ajuste e texto
// longo não recebem, em língua nenhuma: a mesma ideia pararia no mesmo lugar. Roda a rota de verdade, em simulação.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ha = (min) => new Date(Date.now() - min * 60_000).toISOString()
async function simular(falhas, { mutar, estornos = [] } = {}) {
  const eventos = [...falhas.map(([quem, error, min]) => ({ user_id: quem, name: 'generate_failed', created_at: ha(min), metadata: { error } })), ...estornos.map((quem) => ({ user_id: quem, name: 'credits_refunded', created_at: ha(60), metadata: { reason: 'cinematic_abandoned_no_delivery' } }))]
  const consulta = (tabela) => {
    let nome = null, ids = null
    const q = new Proxy({}, { get: (_, p) => p === 'then' ? (ok) => ok({ data: tabela === 'profiles' ? [...new Set(eventos.map((e) => e.user_id))].filter((id) => ids.includes(id)).map((id) => ({ id, email: id + '@pessoa.example', email_opted_out: false, video_credits: 10 })) : tabela === 'events' ? eventos.filter((e) => e.name === nome) : [], error: null }) : (...a) => { if (p === 'eq' && a[0] === 'name') nome = a[1]; if (p === 'in' && a[0] === 'id') ids = a[1]; return q } })
    return q
  }
  const load = createOfflineLoader({
    env: { CRON_SECRET: 's', RESEND_API_KEY: 'r', NEXT_PUBLIC_SUPABASE_URL: 'https://banco.test', SUPABASE_SERVICE_ROLE_KEY: 'k' }, globals: { Response, Headers },
    mocks: {
      'next/server': { NextResponse: { json: (corpo, o) => ({ status: o?.status ?? 200, corpo }) } },
      '@supabase/supabase-js': { createClient: () => ({ from: consulta }) },
      '@/lib/supabase/readAll': { readAll: (f) => f() }, '@/lib/admin/filmNotesRead': { readBlockedUserIds: async () => new Set() },
      '@/lib/emailSuppression': { emailFooterHtml: () => '', emailFooterText: () => '', unsubscribeHeaders: () => ({}) },
      '@/lib/credits/regraDaConta2701': { regrasParaTexto: async () => () => 'legado' }, '@/lib/lifecycle/composerUrl': { composerUrl: () => 'https://kineo.test' },
    },
    source: (f, t) => mutar ? mutar(f, t) : t,
  })
  const { GET } = load('app/api/cron/send-failure-recovery/route.ts')
  const r = await GET({ headers: new Headers({ authorization: 'Bearer s' }), nextUrl: new URL('https://kineo.test/api/cron/send-failure-recovery') })
  assert.equal(r.status, 200, JSON.stringify(r.corpo))
  return Array.from(r.corpo.sample ?? [], (l) => l.split('@')[0] + ' ' + (l.match(/\((bug|script_short|script_long|film_long)/)?.[1] ?? '?')).sort()
}
const carrega = createOfflineLoader({}), { avisoDeConteudo } = carrega('lib/entrega/saidaDaFalha2312.ts'), { filmDispatchErrorMessage } = carrega('lib/cinematic/standardFilmOffer0212.ts')
const GRATIS = 'A free film is unavailable right now. No credits were used for this attempt. If your first film never arrived, contact Kineo support.'
const gratisEm = (ui) => filmDispatchErrorMessage(422, { error: GRATIS, reason: 'film_engine_unavailable', freeAttemptUnavailable: true, charged: false, retryable: false }, 15, '9:16', ui)
const LINGUAS = ['en', 'es', 'pt', 'fr', 'de', 'it', 'ru', 'ar', 'hi', 'tr', 'uk', 'ur', 'id', 'vi', 'ja', 'ko', 'zh', 'he', 'nl', 'pl']
// frases gravadas de verdade, com quem deve e com quem não deve receber
const QUEBRA = ['Our video provider did not accept the job — this is on our side, not yours. Nothing started, your credits were refunded automatically.', 'This generation stopped responding and we ended it here instead of leaving you waiting. Your credits are being returned automatically.', 'Could not store the voiceover. Please try again.', 'Could not submit clips to AI generator. Please try again.', 'Could not analyze that idea. Please try again.', 'Could not assemble the render: ent is not defined', 'Voiceover generation failed. Please try again.', 'Your video access could not be verified. Nothing was submitted. Please retry.', 'We could not verify this AI generation. Nothing was composed. Please try again.', 'These AI clips do not match their signed generation.', 'generation id belongs to a different cinematic request', 'All AI clips failed. Your credits were refunded automatically.', 'This cinematic generation was closed and its credits were refunded.']
const OUTRA_ACAO = ['Could not load your audio. Upload it again and retry.', 'Could not reach your recording. Please upload it again.', 'Could not start this film: the plan came back empty. Edit your text and try again.']
const NAO = [...LINGUAS.map((l) => avisoDeConteudo(l).detalhe), ...LINGUAS.map(gratisEm), 'sexual_content_refused', 'No compatible Gemini or Kling engine for this request. Try Standard in 9:16 with narration. No credits charged.', 'Two AI attempts were just refunded. Please wait a few minutes before starting another one.', 'no_detail:narration_over_short_clip|stage=failed|http=none', 'Your script needs about 90 s — choose 90 s (or shorten the script). Nothing was charged.', 'This looks like a shot plan (camera), not a story to narrate. Kineo would read it out loud over the footage.', 'Your request asks for 60 seconds, but the selected duration is 15 seconds. Review the duration.', 'The AI engine was part of your trial. Reactivate it to keep making AI videos.', 'Your free film is already in progress or done. Nothing was charged — see the plans to keep creating.', 'Something went wrong. Please try again.', ...OUTRA_ACAO, 'uma frase nova que ninguém conhece ainda']
const DICA = [['Your script is about 22 seconds of narration, but you asked for a 35-second video — that would leave roughly 13 seconds of music. Add about 23 more words.', 'script_short'], ['no_detail:narration_too_short|stage=failed|http=none', 'script_short'], ['Prompt is too long.', 'script_long'], ['This script reads for about 24 seconds — too long for a 15-second film. Shorten it to about 56 words to keep the 15-second price, or pick 35 s (21 credits).', 'film_long']]
const falhas = [...QUEBRA.map((e, i) => ['quebra' + String(i).padStart(2, '0'), e, 60]), ...NAO.map((e, i) => ['nao' + i, e, 60]), ...DICA.map(([e], i) => ['dica' + i, e, 60]),
  // o último acontecimento decide
  ['volta', avisoDeConteudo('en').detalhe, 90], ['volta', QUEBRA[2], 40], ['ida', QUEBRA[2], 90], ['ida', avisoDeConteudo('fr').detalhe, 40]]
const esperado = [...QUEBRA.map((_, i) => 'quebra' + String(i).padStart(2, '0') + ' bug'), ...DICA.map(([, k], i) => 'dica' + i + ' ' + k), 'servidor bug', 'volta bug'].sort()
// a rota mostra só 15 na simulação: em grupos menores, ninguém fica escondido
const recebem = async (o) => { const nomes = [...new Set(falhas.map((f) => f[0]))], tudo = []; for (let i = 0; i < nomes.length; i += 14) tudo.push(...await simular(falhas.filter((f) => nomes.slice(i, i + 14).includes(f[0])), { ...o, estornos: i ? [] : ['servidor'] })); return tudo.sort() }
assert.equal(new Set(LINGUAS.map(gratisEm)).size, 6); assert.ok(new Set(LINGUAS.map((l) => avisoDeConteudo(l).detalhe)).size >= 17)
assert.deepEqual(await recebem(), esperado)
const troca = (arquivo, alvo, por) => ({ mutar: (f, t) => { if (f !== arquivo) return t; assert.equal(t.split(alvo).length, 2, alvo); return t.replace(alvo, () => por) } }), ROTA = 'app/api/cron/send-failure-recovery/route.ts', LIB = 'lib/lifecycle/defeitoNosso2912.ts'
for (const m of [troca(ROTA, ' && !defeitoNosso2912(info.erro)', ' && false'), troca(ROTA, " && info.erro !== SERVER_REFUND_MARK", ''), troca(ROTA, "cls.kind === 'bug' && info.erro", 'info.erro'), troca(LIB, 'ASSUMIDO.test(e) || ', ''), troca(LIB, ' || QUEBROU.test(e)', '')]) assert.notDeepEqual(await recebem(m), esperado, 'contraprova sobreviveu')
console.log('ok: a carta só promete conserto do que quebrou do nosso lado (' + NAO.length + ' recusas de fora, 5 contraprovas)')
