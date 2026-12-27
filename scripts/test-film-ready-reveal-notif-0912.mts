// KINEO-FILME-PRONTO-0912 — guardião com mutantes da entrega "filme pronto" (dono 09/12 ~04h; auditoria 09/12, item 2).
// Protege: (a) título da aba com o progresso, "🎬 Your film is ready" piscando e o som só com a página já tocada;
// (b) o convite "Notify me when it's ready", recusável, com a permissão pedida só no clique, e a notificação que volta à aba;
// (c) o link do e-mail de filme pronto (entrega e lembrete) abrindo a revelação do próprio filme, com a oferta;
// (d) os outros filmes da pessoa em voo, sem duplicar o andamento do palco; (e) os 3 eventos com o rótulo do que medem.
// Cada regra roda contra o código de verdade E contra mutantes: um mutante que passa é um guardião cego.
// Rodar: npx tsx scripts/test-film-ready-reveal-notif-0912.mts
import fs from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const ts = require('typescript')
const lf = (f: string) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
let pass = 0, fail = 0
const ok = (c: unknown, m: string) => { if (c) { pass++; console.log('  ok  ', m) } else { fail++; console.log('  FALHA', m) } }

// módulos puros: transpila e executa SEM nenhum import (se alguém puser rede/DOM neles, o carregador grita)
function carrega(src: string): any {
  const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const mod = { exports: {} as any }
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (dep: string) => { throw new Error('módulo deixou de ser puro: ' + dep) })
  return mod.exports
}
function troca(src: string, de: string, para: string): string {
  if (!src.includes(de)) throw new Error('mutante não aplicou (o trecho mudou): ' + de.slice(0, 80))
  return src.replace(de, para)
}

// ── regras executáveis (recebem o módulo; devolvem true se a regra vale) ────────────────────────────────────────────
const AVISO = lf('lib/growth/filmeProntoAviso0912.ts')
const EMVOO = lf('lib/renders/emVoo0912.ts')
const EMAIL = lf('lib/growth/emailFilmePronto.ts')

const regrasAviso: Record<string, (M: any) => boolean> = {
  'título da aba: "⏳ N% · Making your film — Kineo", N entre 1 e 99': (M) =>
    M.tituloDaEspera(42) === '⏳ 42% · Making your film — Kineo' && M.tituloDaEspera(0) === '⏳ 1% · Making your film — Kineo' &&
    M.tituloDaEspera(100) === '⏳ 99% · Making your film — Kineo' && M.tituloDaEspera(null).startsWith('⏳ Making your film'),
  'progresso da aba = cenas prontas/total na filmagem; senão o exibido': (M) =>
    M.progressoDaEspera({ prontas: 3, total: 10, exibido: 77 }) === 30 && M.progressoDaEspera({ prontas: 0, total: 0, exibido: 61.6 }) === 62 &&
    M.progressoDaEspera({ prontas: 12, total: 10, exibido: 5 }) === 100 && M.progressoDaEspera({ prontas: 0, total: 0, exibido: null }) === null,
  'som só se a pessoa já interagiu (userActivation ou a marca do hook); sem prova, mudo': (M) =>
    M.podeTocarSom({ hasBeenActive: true }) === true && M.podeTocarSom({ hasBeenActive: false, marcouInteracao: false }) === false &&
    M.podeTocarSom({ hasBeenActive: null, marcouInteracao: true }) === true && M.podeTocarSom({}) === false &&
    M.podeTocarSom({ hasBeenActive: false, marcouInteracao: true }) === true,
  'som curto e baixo (≤ 0,6 s, volume ≤ 0,1)': (M) => {
    const fim = Math.max(...M.SOM_DE_PRONTO.notas.map((n: any) => n.inicio + n.duracao))
    return fim <= 0.6 && M.SOM_DE_PRONTO.volume > 0 && M.SOM_DE_PRONTO.volume <= 0.1
  },
  'convite recusável: recusou, some; permissão dada, confirma; negada, só a aba pisca': (M) =>
    M.estadoDoConvite('default', false) === 'convite' && M.estadoDoConvite('default', true) === 'nada' &&
    M.estadoDoConvite('granted', true) === 'ligado' && M.estadoDoConvite('denied', false) === 'aba' && M.estadoDoConvite('unsupported', false) === 'aba',
  'texto do convite é o do dono': (M) => M.CONVITE_AVISO_TEXTO === "Notify me when it's ready" && M.CONVITE_AVISO_RECUSA === 'No thanks',
  'outros filmes em voo: tira o filme do palco; sem id, todos': (M) => {
    const l = [{ id: 'gen-aaaaaaaa', started_at: '2026-12-09T04:00:00Z', quality: null }, { id: 'gen-bbbbbbbb', started_at: '2026-12-09T04:01:00Z', quality: null }]
    return M.outrosFilmesEmVoo(l, 'gen-aaaaaaaa').map((f: any) => f.id).join() === 'gen-bbbbbbbb' && M.outrosFilmesEmVoo(l, null).length === 2 && M.outrosFilmesEmVoo(null, 'x').length === 0
  },
  'minutos desde o início: inteiros, nunca negativos': (M) =>
    M.minutosDesde('2026-12-09T04:00:00Z', Date.parse('2026-12-09T04:03:59Z')) === 3 && M.minutosDesde('2026-12-09T04:10:00Z', Date.parse('2026-12-09T04:00:00Z')) === 0,
  'os 3 eventos com nome exato e rótulo do que medem': (M) => {
    const e = M.FILM_READY_EVENTS
    const meta = M.filmReadyEventMeta('tabReturned', { surface: 'film' })
    return e.tabReturned.name === 'film_ready_tab_returned' && e.notificationClicked.name === 'film_ready_notification_clicked' &&
      e.emailOpenedReveal.name === 'film_ready_email_opened_reveal' &&
      /voltou à aba/.test(e.tabReturned.label) && /notificação/.test(e.notificationClicked.label) && /e-mail/.test(e.emailOpenedReveal.label) &&
      meta.label === e.tabReturned.label && meta.surface === 'film' && meta.version === M.FILME_PRONTO_0912_VERSION
  },
}

const T0 = '2026-12-09T04:00:00.000Z', T1 = '2026-12-09T04:02:00.000Z', T2 = '2026-12-09T04:05:00.000Z'
const regrasEmVoo: Record<string, (M: any) => boolean> = {
  'filme de cenas aceito pelo fornecedor (settled) e sem montagem = em voo, "scenes"': (M) => {
    const r = M.filmesEmVooDasClaims({ compose: [], cinematic: [{ session_id: 'gen-aaaaaaaa', created_at: T0, metadata: { status: 'settled' } }], falhas: [], renderIdsProntos: [] })
    return r.length === 1 && r[0].stage === 'scenes' && r[0].started_at === T0
  },
  'claim pending recente aparece somente nos primeiros três minutos e released nunca aparece': (M) => {
    const ler = (ms: number) => M.filmesEmVooDasClaims({ compose: [], cinematic: [
      { session_id: 'gen-aaaaaaaa', created_at: T0, metadata: { status: 'pending' } },
      { session_id: 'gen-bbbbbbbb', created_at: T0, metadata: { status: 'released' } },
    ], falhas: [], renderIdsProntos: [], agoraMs: Date.parse(T0) + ms })
    const recente = ler(179999)
    return recente.length === 1 && recente[0].id === 'gen-aaaaaaaa' && recente[0].stage === 'scenes' && ler(180000).length === 0
  },
  'claim de cenas pending antiga/released não é render andando': (M) =>
    M.filmesEmVooDasClaims({ compose: [], cinematic: [{ session_id: 'gen-aaaaaaaa', created_at: T0, metadata: { status: 'pending' } }, { session_id: 'gen-bbbbbbbb', created_at: T0, metadata: { status: 'released' } }], falhas: [], renderIdsProntos: [], agoraMs: Date.parse(T2) }).length === 0,
  'montagem sem linha em videos = em voo, "final_cut", contando do nascimento do filme': (M) => {
    const r = M.filmesEmVooDasClaims({ compose: [{ session_id: 'gen-aaaaaaaa', created_at: T1, metadata: { render_id: 'r1' } }], cinematic: [{ session_id: 'gen-aaaaaaaa', created_at: T0, metadata: { status: 'settled' } }], falhas: [], renderIdsProntos: [] })
    return r.length === 1 && r[0].stage === 'final_cut' && r[0].started_at === T0
  },
  'montagem que já virou filme não aparece': (M) =>
    M.filmesEmVooDasClaims({ compose: [{ session_id: 'gen-aaaaaaaa', created_at: T1, metadata: { render_id: 'r1' } }], cinematic: [{ session_id: 'gen-aaaaaaaa', created_at: T0, metadata: { status: 'settled' } }], falhas: [], renderIdsProntos: ['r1'] }).length === 0,
  'só a claim de montagem mais nova decide (retentativa pronta não ressuscita a velha)': (M) =>
    M.filmesEmVooDasClaims({ compose: [{ session_id: 'gen-aaaaaaaa', created_at: T1, metadata: { render_id: 'r-velho' } }, { session_id: 'gen-aaaaaaaa', created_at: T2, metadata: { render_id: 'r-novo' } }], cinematic: [], falhas: [], renderIdsProntos: ['r-novo'] }).length === 0,
  'geração com erro DEPOIS do nascimento some; erro antes, não': (M) => {
    const cin = [{ session_id: 'gen-aaaaaaaa', created_at: T1, metadata: { status: 'settled' } }]
    const depois = M.filmesEmVooDasClaims({ compose: [], cinematic: cin, falhas: [{ created_at: T2, metadata: { generation_id: 'gen-aaaaaaaa' } }], renderIdsProntos: [] })
    const antes = M.filmesEmVooDasClaims({ compose: [], cinematic: cin, falhas: [{ created_at: T0, metadata: { generation_id: 'gen-aaaaaaaa' } }], renderIdsProntos: [] })
    const outra = M.filmesEmVooDasClaims({ compose: [], cinematic: cin, falhas: [{ created_at: T2, metadata: { generation_id: 'gen-zzzzzzzz' } }], renderIdsProntos: [] })
    const montagemMorta = M.filmesEmVooDasClaims({ compose: [{ session_id: 'gen-aaaaaaaa', created_at: T1, metadata: { render_id: 'r1' } }], cinematic: [], falhas: [{ created_at: T2, metadata: { generation_id: 'gen-aaaaaaaa' } }], renderIdsProntos: [] })
    return depois.length === 0 && antes.length === 1 && outra.length === 1 && montagemMorta.length === 0
  },
  'rejeição de qualidade e refação de cena não contam como render andando': (M) =>
    M.filmesEmVooDasClaims({ compose: [{ session_id: 'gen-aaaaaaaa', created_at: T1, metadata: { quality_rejection: true } }, { session_id: 'gen-bbbbbbbb', created_at: T1, metadata: { scene_retry: true } }], cinematic: [], falhas: [], renderIdsProntos: [] }).length === 0,
  'id fora do formato não passa; no máximo 5; do mais velho para o mais novo': (M) => {
    const cin = Array.from({ length: 7 }, (_, i) => ({ session_id: `gen-${i}aaaaaaa`, created_at: new Date(Date.parse(T0) + (6 - i) * 60000).toISOString(), metadata: { status: 'settled' } }))
    const r = M.filmesEmVooDasClaims({ compose: [], cinematic: [...cin, { session_id: '"><x', created_at: T0, metadata: { status: 'settled' } }], falhas: [], renderIdsProntos: [] })
    return r.length === 5 && r.every((f: any, i: number) => i === 0 || Date.parse(r[i - 1].started_at) <= Date.parse(f.started_at)) && !r.some((f: any) => f.id.includes('<'))
  },
}

const ID = 'f2e8cffc-b49e-495e-868d-e2470dce82d5'
const regrasEmail: Record<string, (M: any) => boolean> = {
  'destino do e-mail = a revelação do filme (/studio/film-ready?v=<id>), com a origem': (M) => {
    const d = M.emailFilmeDestino(ID)
    const q = new URLSearchParams(d.split('?')[1] ?? '')
    return d.startsWith('/studio/film-ready?') && q.get('v') === ID && q.get('utm_source') === 'video_ready_email' && q.get('utm_medium') === 'email' && !q.has('from')
  },
  'lembrete do cron marca from=nudge no link e no destino': (M) => {
    const h = M.emailFilmeHref('https://www.usekineo.com/', ID, 'nudge')
    const d = M.emailFilmeDestino(ID, 'nudge')
    return h === `https://www.usekineo.com/api/email/filme-pronto?v=${ID}&from=nudge` && new URLSearchParams(d.split('?')[1]).get('from') === 'nudge'
  },
  'link da entrega continua igual ao de antes (sem from)': (M) => M.emailFilmeHref('https://www.usekineo.com', ID) === `https://www.usekineo.com/api/email/filme-pronto?v=${ID}`,
  'origem só aceita "nudge"': (M) => M.emailFilmeOrigemValida('nudge') === 'nudge' && M.emailFilmeOrigemValida('x') === null && M.emailFilmeOrigemValida(null) === null,
  'interruptor desligado = o destino de antes (/history?v=<id>)': (M) => M.emailFilmeDestino(ID, null, false).startsWith('/history?') && M.emailFilmeDestino(ID, 'nudge', false) === M.emailFilmeDestino(ID, null, false),
}

function roda(nome: string, fonte: string, regras: Record<string, (M: any) => boolean>, mutantes: [string, string, string][]) {
  console.log(`\n${nome}`)
  const M = carrega(fonte)
  for (const [r, f] of Object.entries(regras)) { let v = false; try { v = f(M) } catch { v = false }; ok(v, r) }
  for (const [rotulo, de, para] of mutantes) {
    let pegou = false
    try {
      const MM = carrega(troca(fonte, de, para))
      pegou = Object.values(regras).some((f) => { try { return !f(MM) } catch { return true } })
    } catch (e) { pegou = String(e).includes('mutante não aplicou') ? false : true }
    ok(pegou, `mutante pego: ${rotulo}`)
  }
}

roda('lib/growth/filmeProntoAviso0912.ts', AVISO, regrasAviso, [
  ['título chega a 100%', 'Math.min(99, Math.round(pct))', 'Math.min(100, Math.round(pct))'],
  ['título pode mostrar 0%', 'Math.max(1, Math.min(99', 'Math.max(0, Math.min(99'],
  ['som sem prova de interação', "  if (input.hasBeenActive === true) return true\n", '  return true\n'],
  ['som ignora a marca do hook', '  return input.marcouInteracao === true\n}', '  return false\n}'],
  ['recusa do convite ignorada', "return recusou ? 'nada' : 'convite'", "return 'convite'"],
  ['filme do palco aparece de novo', 'f.id !== meu', 'true'],
  ['evento com nome trocado', "name: 'film_ready_tab_returned'", "name: 'film_ready_tab_back'"],
  ['rótulo some do metadata', 'label: FILM_READY_EVENTS[key].label, ', ''],
  ['som longo', 'duracao: 0.28', 'duracao: 1.5'],
])
roda('lib/renders/emVoo0912.ts', EMVOO, regrasEmVoo, [
  ['claim de cenas pendente conta', "if ((m.status !== 'settled' && !estaNascendo(row, agoraMs)) || !Number.isFinite(t)) continue", 'if (!Number.isFinite(t)) continue'],
  ['erro depois do nascimento ignorado', "    if (morreu(id, t)) continue\n    if (!saida.has(id))", '    if (!saida.has(id))'],
  ['filme pronto continua em voo', 'if (renderId && prontos.has(renderId)) continue', ''],
  ['começa a contar na montagem', 'Math.min(t, nasceuEm.get(id) ?? t)', 't'],
  ['claim velha decide', 'if (!id || comMontagem.has(id)) continue', 'if (!id) continue'],
  ['sem teto', '.slice(0, MAX_EM_VOO)', ''],
  ['rejeição de qualidade conta', 'if (m.quality_rejection || m.scene_retry) continue', ''],
])
roda('lib/growth/emailFilmePronto.ts', EMAIL, regrasEmail, [
  ['destino volta à Library solta', "export const EMAIL_FILME_REVELACAO_LIVE = true as boolean", "export const EMAIL_FILME_REVELACAO_LIVE = false as boolean"],
  ['link do lembrete perde from', '  if (origem) q.from = origem\n  if (para) q.to = para', '  if (para) q.to = para'],
  ['origem aceita qualquer coisa', "return raw === 'nudge' ? 'nudge' : null", "return (raw as any) ?? null"],
  ['revelação em outra página', "export const EMAIL_FILME_REVELACAO_PATH = '/studio/film-ready'", "export const EMAIL_FILME_REVELACAO_PATH = '/library'"],
])

// ── a oferta da revelação: a régua da tela de pronto (módulo real, com os imports de verdade) ────────────────────────
console.log('\nlib/growth/ofertaDaRevelacao0912.ts')
{
  const { ofertaDaRevelacao } = await import('../lib/growth/ofertaDaRevelacao0912.ts')
  const gratis = { plan: 'free', hasPaid: false }
  ok(ofertaDaRevelacao({ ...gratis, quality: 'cinematic_ai', seconds: 15, delivered: true }) === 'full_version', 'filme curto grátis de conta que não paga → versão completa (a oferta da tela de pronto)')
  ok(ofertaDaRevelacao({ ...gratis, quality: 'cinematic_omni', seconds: 60, delivered: true }) === 'next_film', 'conta que não paga, outro filme → planos ("Make another film")')
  ok(ofertaDaRevelacao({ plan: 'creator', hasPaid: true, quality: 'cinematic_ai', seconds: 15, delivered: true }) === 'none', 'assinante não vê oferta')
  ok(ofertaDaRevelacao({ plan: null, hasPaid: null, quality: 'cinematic_ai', seconds: 15, delivered: true }) === 'none', 'plano não lido = sem oferta (falha fechada)')
  ok(ofertaDaRevelacao({ ...gratis, quality: 'cinematic_ai', seconds: 15, delivered: false }) === 'none', 'filme não entregue = sem oferta')
}

// ── o código que liga as peças (fonte; com mutantes de texto) ───────────────────────────────────────────────────────
type Regra = [string, string, (src: string) => boolean, [string, string, string][]]
const fontes: Regra[] = [
  ['useReadyBeacon: pisca "🎬 Your film is ready" só com a aba no fundo, até voltar', 'components/video/useReadyBeacon.ts', (s) =>
    s.includes("titulo = '🎬 Your film is ready'") && s.includes('if (!document.hidden) return') && /restaurar = \(\) => \{\n\s*if \(document\.hidden\) return/.test(s),
    [['dispara com a aba visível', '    if (!document.hidden) return\n    jaAvisouRef', '    jaAvisouRef']]],
  ['useReadyBeacon: som só na tela que pede, pelo filtro de interação', 'components/video/useReadyBeacon.ts', (s) =>
    s.includes('if (somRef.current) tocarSomDePronto()') && /if \(!podeTocarSom\(\{ hasBeenActive: nav\?\.userActivation\?\.hasBeenActive \?\? null, marcouInteracao \}\)\) return/.test(s),
    [['som em toda tela', 'if (somRef.current) tocarSomDePronto()', 'tocarSomDePronto()'],
     ['som sem o filtro', '    if (!podeTocarSom({ hasBeenActive: nav?.userActivation?.hasBeenActive ?? null, marcouInteracao })) return\n', '']]],
  ['useReadyBeacon: nunca pede permissão sozinho; notificação clicada volta à aba e mede', 'components/video/useReadyBeacon.ts', (s) =>
    !/requestPermission/.test(s) && s.includes("Notification.permission === 'granted'") && /n\.onclick = \(\) => \{[\s\S]{0,200}window\.focus\(\)[\s\S]{0,300}'film_ready_notification_clicked'/.test(s),
    [['pede permissão no pronto', "if ('Notification' in window && Notification.permission === 'granted') {", "if ('Notification' in window) { void Notification.requestPermission()"],
     ['clique não volta à aba', 'try { window.focus() } catch { /* o navegador decide */ }', '']]],
  ['useReadyBeacon: a volta à aba depois do pronto vira film_ready_tab_returned, uma vez', 'components/video/useReadyBeacon.ts', (s) =>
    /if \(!voltou\) \{\n\s*voltou = true\n\s*void trackEvent\('film_ready_tab_returned'/.test(s),
    [['volta sem evento', "void trackEvent('film_ready_tab_returned'", "void Promise.resolve('film_ready_tab_returned'"]]],
  ['Premiere: convite "Notify me when it\'s ready" recusável; permissão só no clique', 'components/premiere/Premiere.tsx', (s) =>
    s.includes('{CONVITE_AVISO_TEXTO}') && s.includes('{CONVITE_AVISO_RECUSA}') && s.includes('localStorage.setItem(CONVITE_AVISO_RECUSADO_KEY') &&
    /onClick=\{async \(\) => \{\n\s*let next: Perm = 'default'\n\s*try \{ next = \(await Notification\.requestPermission\(\)\)/.test(s) && (s.match(/requestPermission/g) ?? []).length === 1,
    [['convite sem recusa', '{CONVITE_AVISO_RECUSA}', ''], ['permissão pedida ao montar', "confere(); setDeclined(readDeclined())", "void Notification.requestPermission(); confere(); setDeclined(readDeclined())"]]],
  ['GenerateClient: filme pede som e mede; título com progresso só na espera; outros filmes no palco', 'app/(dashboard)/generate/GenerateClient.tsx', (s) =>
    s.includes("readyKey: phase === 'done' && finalVideoUrl ? publicVideoId : null") &&
    s.includes("useReadyBeacon(filmReadyReveal.canSignal, '● Your film is ready', undefined, { som: true, surface: 'film', badgeFavicon: true })") &&
    /if \(typeof document === 'undefined' \|\| !isProcessingPhase\(phase\)\) return\n\s*document\.title = tituloDaEspera\(pctDaAba\)/.test(s) &&
    s.indexOf('document.title = tituloDaEspera(pctDaAba)') > s.indexOf("sprint-ui #12") && s.indexOf('const pctDaAba') > s.indexOf('const [displayProgress, setDisplayProgress]') &&
    s.indexOf('const outrosEmVoo = useOutrosFilmesEmVoo') < s.indexOf('KINEO-HOOK-ANTES-DO-RETURN-0312 — este hook mora ANTES') &&
    s.includes('const outrosEmVoo = useOutrosFilmesEmVoo(isProcessingPhase(phase), generationId)') && s.includes('<OutrosFilmesEmVoo filmes={outrosEmVoo} />'),
    [['filme sem som', "{ som: true, surface: 'film', badgeFavicon: true }", "{ surface: 'film', badgeFavicon: true }"],
     ['título com progresso no pronto também', "if (typeof document === 'undefined' || !isProcessingPhase(phase)) return\n    document.title = tituloDaEspera(pctDaAba)", "if (typeof document === 'undefined') return\n    document.title = tituloDaEspera(pctDaAba)"],
     ['hook depois do return antecipado (erro 310)', '  // KINEO-FILME-PRONTO-0912 [dono 09/12] — com a aba no fundo', '  // KINEO-HOOK-ANTES-DO-RETURN-0312 — este hook mora ANTES (simulado: o bloco ficou depois do return)\n  // KINEO-FILME-PRONTO-0912 [dono 09/12] — com a aba no fundo'],
     ['outros filmes incluem o do palco', 'useOutrosFilmesEmVoo(isProcessingPhase(phase), generationId)', 'useOutrosFilmesEmVoo(isProcessingPhase(phase), null)']]],
  ['cron do lembrete: os 3 links do filme vão à revelação (from=nudge); texto igual', 'app/api/cron/send-video-ready/route.ts', (s) =>
    s.includes("const filmUrl = videoIdValido(video.id) ? emailFilmeHref(APP_URL, video.id, 'nudge') : url") && (s.match(/\$\{filmUrl\}/g) ?? []).length === 3 &&
    !/href="\$\{url\}"/.test(s) && !s.includes('grab the download here: ${url}') && s.includes('Watch it and grab the download here: ${filmUrl}'),
    [['botão volta à Library solta', '<p style="margin:0 0 24px;"><a href="${filmUrl}"', '<p style="margin:0 0 24px;"><a href="${url}"'], ['lembrete sem from', "emailFilmeHref(APP_URL, video.id, 'nudge')", 'emailFilmeHref(APP_URL, video.id)']]],
  ['rota do clique: destino com a origem; evento diz de onde e se foi à revelação', 'app/api/email/filme-pronto/route.ts', (s) =>
    s.includes("const deOnde = emailFilmeOrigemValida(req.nextUrl.searchParams.get('from'))") && s.includes('emailFilmeDestino(videoId, deOnde)') && s.includes("from: deOnde ?? 'delivery'"),
    [['origem não chega ao destino', 'emailFilmeDestino(videoId, deOnde)', 'emailFilmeDestino(videoId)']]],
  ['revelação: lê só o filme da própria conta, pronto, e mede a abertura pelo e-mail', 'app/(dashboard)/studio/film-ready/page.tsx', (s) =>
    s.includes(".eq('id', videoId).eq('user_id', user.id).maybeSingle()") && s.includes("row.status === 'completed'") && s.includes('ofertaDaRevelacao({') && s.includes("robots: { index: false"),
    [['lê filme de qualquer conta', ".eq('id', videoId).eq('user_id', user.id).maybeSingle()", ".eq('id', videoId).maybeSingle()"], ['abre filme não pronto', "row.status === 'completed' && ", '']]],
  // revisor 09/12 — quem está deslogado vai ao login e VOLTA a esta revelação, com o id e a origem do e-mail
  ['revelação: deslogado vai ao login e volta ao próprio filme', 'app/(dashboard)/studio/film-ready/page.tsx', (s) =>
    s.includes('const { data: { user } } = await supabase.auth.getUser()') &&
    /if \(!user\) \{[\s\S]{0,260}redirect\(`\/login\?redirect=\$\{encodeURIComponent\(`\$\{REVELACAO_PATH\}\$\{qs\.size \? `\?\$\{qs\.toString\(\)\}` : ''\}`\)\}`\)/.test(s),
    [['deslogado perde o filme', "redirect(`/login?redirect=${encodeURIComponent(`${REVELACAO_PATH}${qs.size ? `?${qs.toString()}` : ''}`)}`)", "redirect('/login')"],
     ['sessão só do cookie, sem getUser', 'const { data: { user } } = await supabase.auth.getUser()', 'const { data: { session } } = await supabase.auth.getSession(); const user = session?.user']]],
  ['revelação (tela): uma medida por aba e filme (recarregar não é abrir o e-mail de novo)', 'app/(dashboard)/studio/film-ready/FilmReadyReveal.tsx', (s) =>
    /try \{ if \(sessionStorage\.getItem\(chave\) === '1'\) return; sessionStorage\.setItem\(chave, '1'\) \}/.test(s) &&
    s.indexOf('sessionStorage.getItem(chave)') < s.indexOf("void trackEvent('film_ready_email_opened_reveal'"),
    [['recarregar mede de novo', "try { if (sessionStorage.getItem(chave) === '1') return; sessionStorage.setItem(chave, '1') } catch { /* sem storage: mede como antes */ }", '']]],
  ['prévia /dev/filme-pronto: 404 em produção, antes de qualquer render', 'app/dev/filme-pronto/page.tsx', (s) =>
    /export default function Page\([^)]*\) \{\n\s*if \(process\.env\.NODE_ENV === 'production'\) notFound\(\)/.test(s) && s.includes("import { notFound } from 'next/navigation'"),
    [['prévia no ar', "  if (process.env.NODE_ENV === 'production') notFound()\n", ''], ['checa só a Vercel de produção', "process.env.NODE_ENV === 'production'", "process.env.VERCEL_ENV === 'production'"]]],
  ['revelação (tela): evento film_ready_email_opened_reveal só vindo do e-mail, com a oferta mostrada', 'app/(dashboard)/studio/film-ready/FilmReadyReveal.tsx', (s) =>
    s.includes("if (medido.current || !from) return") && s.includes("void trackEvent('film_ready_email_opened_reveal', filmReadyEventMeta('emailOpenedReveal'") &&
    s.includes("oferta === 'full_version' ? (\n          <FilmReadyFullVersionUpsell videoId={film.id}") && s.includes('<FilmDeliveryPlanOffer'),
    [['mede sem e-mail', 'if (medido.current || !from) return', 'if (medido.current) return'], ['sem a oferta', '<FilmReadyFullVersionUpsell videoId={film.id} actor={actor} umaOferta freeFilmSeconds={film.seconds} />', '<span />']]],
  ['sonda dos filmes em voo: só leitura, só da pessoa', 'app/api/renders/in-flight/route.ts', (s) =>
    (s.match(/\.eq\('user_id', user\.id\)/g) ?? []).length === 4 && !/\.(insert|update|upsert|delete)\(/.test(s) && s.includes('filmesEmVooDasClaims({'),
    [['lê claims de todos', ".eq('user_id', user.id).eq('name', COMPOSE_CLAIM_EVENT)", ".eq('name', COMPOSE_CLAIM_EVENT)"], ['passa a gravar', "return NextResponse.json({ films })", "await admin.from('events').insert({}); return NextResponse.json({ films })"]]],
]
for (const [rotulo, arq, regra, mutantes] of fontes) {
  console.log(`\n${arq}`)
  const src = lf(arq)
  ok(regra(src), rotulo)
  for (const [m, de, para] of mutantes) {
    let pegou = false
    try { pegou = !regra(troca(src, de, para)) } catch { pegou = false }
    ok(pegou, `mutante pego: ${m}`)
  }
}

console.log(`\n${pass} ok, ${fail} falhas`)
process.exit(fail ? 1 : 0)
