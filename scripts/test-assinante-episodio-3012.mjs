// ASSINANTE-VOLTA-3012 (parte 2) — o próximo episódio por semana, no lugar da carta de assinante parado, com a rota, a porta do botão, os recibos assinados e o escritor da casa rodando de
// verdade contra um banco, uma Resend e um modelo de mentira. A história da torta de cenoura foi inventada aqui.
// Cada contraprova repete a bateria com um defeito plantado, e ela tem de acusar. Sem rede, sem banco, sem relógio de verdade.
// Uso: npx tsx scripts/test-assinante-episodio-3012.mjs            (tudo)
//      MOSTRA=1 npx tsx scripts/test-assinante-episodio-3012.mjs   (diz o que cada contraprova acusou)
//      SO_LIMPA=1 npx tsx scripts/test-assinante-episodio-3012.mjs (só os casos, sem as contraprovas: 15 s)
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { DIA, EPISODIO, EPISODIO_SERVIDOR, HORA, iso, mundo, PARADO, PORTA, provar, uuid } from './test-support/mundo-assinante-3012.mjs'

const HOJE = '2027-01-06T14:40:00Z', AGORA = Date.parse(HOJE), CARIMBO = 'subscriber_episode_sent', ESCRITOR = 'lib/temporadaServer.ts'
const CAPA = 'https://exemplo.supabase.co/storage/v1/object/public/renders/a/capa.jpg'
const FALA = 'Pip the rabbit found an empty dish in the kitchen. The last carrot pie was gone, and Olive the owl had crumbs on her wing. Olive blinked twice, and then she laughed.'
const FILME = { title: 'The Great Carrot Pie Debate', topic: 'A rabbit and an owl argue about the last carrot pie', script: FALA, duration: 15, thumbnail_url: CAPA }
const EPISODIOS = [
  { title: 'Crumbs on the Scarf', seed: "Olive bakes a new carrot pie to say sorry, but by morning the crumbs lead straight to Pip's red scarf.", anchor: 'Olive', actors: ['Olive', 'Pip'] },
  { title: 'The Midnight Baker', seed: 'Someone is baking in the dark kitchen while Pip and Olive are both supposed to be asleep.', anchor: 'kitchen', actors: ['Pip', 'Olive'] },
  { title: 'The Third Plate', seed: 'Pip sets the table for two, and a third plate with carrot pie is already waiting.', anchor: 'Pip', actors: ['Pip'] },
  { title: 'A Slice for Everyone', seed: 'Olive finally meets the hungry visitor and shares the last slice of carrot pie.', anchor: 'Olive', actors: ['Olive'] },
]
const TEMPORADA = { kind: 'story', language: 'en', dead: [], episodes: EPISODIOS }
const LIVRE = { real_person: false, child_in_distress: false, grief: false }

/** Um mundo com a chave ligada, na hora do cron, e o escritor respondendo a temporada da torta. */
const ligado = (m, o = {}) => { const w = m({ agora: HOJE, chave: 'all', ...o }); w.escritor = () => TEMPORADA; return w }
/** Assinante em dia com um filme pronto há `dias`. */
const assinante = (w, { dias = 4, filme = {}, recibo = {}, custo, perfil = {}, semRecibo = false } = {}) => { const id = w.pessoa({ perfil }), f = w.filme(id, w.relogio.ms - dias * DIA, { ...FILME, ...filme }); if (!semRecibo) w.recibo(f, recibo, custo); return { id, f } }
const cartas = (w, id) => w.resend.entregues.filter((e) => e.to[0] === w.emailDe(id))
const carimbos = (w, id) => w.carimbos(id, CARIMBO)
const noDia = (w, n) => { w.relogio.ms = AGORA + n * DIA }
const roda = async (w, q) => { const r = await w.parado(q); assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body }
const linkDe = (e) => /https:\S+\/api\/email\/next-episode\S+/.exec(e.text)[0]
const destino = async (w, url, id) => { const r = await w.abre(url, id); assert.equal(r.status, 302); return new URL(r.location) }
/** Nem endereço, nem nome do filme, nem o episódio: na resposta, no registro e nos eventos, só o começo do id. A temporada é a que a casa já guarda em `season_written`. */
const semTexto = (w, resposta, id) => {
  for (const [onde, t] of [['resposta', JSON.stringify(resposta)], ['registro', w.registro.join('\n')], ['eventos', JSON.stringify(w.banco.t.events.filter((e) => !['season_written', 'next_episode_written', 'cinematic_submission_claim'].includes(e.name)))]]) {
    assert.ok(!t.includes(w.emailDe(id)), `endereço em ${onde}`); assert.doesNotMatch(t, /Crumbs|Carrot|Olive|rabbit/i, `texto da pessoa em ${onde}`)
    if (onde !== 'eventos') assert.ok(!t.includes(id), `id inteiro em ${onde}`)
  }
}
/** O que a pessoa lê, sem as marcas do HTML. */
const visivel = (h) => h.replace(/<style>[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&middot;/g, '·').replace(/&amp;/g, '&').replace(/\s+/g, ' ')

const casos = []
const caso = (nome, fn, grande = false) => casos.push([nome, fn, grande])

caso('o e-mail: o episódio da história da pessoa, a capa do filme dela e um botão só', async (m) => {
  const w = ligado(m), { id, f } = assinante(w), r = await roda(w); assert.equal(r.episodes.sent, 1, JSON.stringify(r)); assert.equal(r.sent, 0)
  const [e] = cartas(w, id), { FROM_EMAIL, REPLY_TO } = w.carrega('lib/lifecycle/subscriberIdle.ts'); assert.equal(e.from, FROM_EMAIL); assert.equal(e.reply_to, REPLY_TO); assert.ok(e.headers['List-Unsubscribe'])
  assert.equal(e.subject, 'Episode 2: Crumbs on the Scarf')
  assert.deepEqual(e.text.split('\n\n').slice(0, 6), ['We wrote your next episode.', `The Great Carrot Pie Debate · Episode 2\nCrumbs on the Scarf\n${EPISODIOS[0].seed}`, `Open episode 2:\n${linkDe(e)}`, 'Change anything you like. Nothing is filmed until you say so.', 'Joseph', "You're receiving this because you created a Kineo account.\nKineo · usekineo.com\n" + e.text.split('\n').pop()])
  const lido = visivel(e.html); for (const t of ['We wrote your next episode.', 'The Great Carrot Pie Debate · Episode 2', EPISODIOS[0].title, EPISODIOS[0].seed, 'Open episode 2', 'Joseph', 'Unsubscribe']) assert.ok(lido.includes(t), t)
  assert.deepEqual([...e.html.matchAll(/<img[^>]+src="([^"]+)"/g)].map((x) => x[1]), [CAPA]); assert.match(e.html, /max-height:440px/)
  assert.deepEqual([...new Set([...e.html.matchAll(/href="([^"]+)"/g)].map((x) => x[1].replace(/&amp;/g, '&')))].filter((h) => !h.includes('/unsubscribe')), [linkDe(e)], 'a foto e o botão levam ao mesmo lugar, e não há outro')
  assert.doesNotMatch(e.text + lido, /[—–]|credit|engine|seedance|kling|gemini|minute|second|\$|\bfree\b/i)
  assert.deepEqual(Object.keys(carimbos(w, id)[0].metadata).sort(), ['campaign', 'days_idle', 'episode', 'from', 'language', 'plan', 'sent_by', 'video_id', 'why']); assert.equal(carimbos(w, id)[0].metadata.video_id, f.id)
  semTexto(w, r, id)
  // travessão do escritor vira vírgula, e capa que não é do nosso depósito não entra
  const t = ligado(m); t.escritor = () => ({ ...TEMPORADA, episodes: [{ ...EPISODIOS[0], title: 'Olive — Baker', seed: 'Olive bakes a pie — and Pip smells it from the garden.' }, ...EPISODIOS.slice(1)] }); const o = assinante(t, { filme: { thumbnail_url: 'https://v3b.fornecedor.test/x.jpg' } }); await roda(t)
  assert.equal(cartas(t, o.id)[0].subject, 'Episode 2: Olive, Baker'); assert.ok(cartas(t, o.id)[0].text.includes('Olive bakes a pie, and Pip smells it')); assert.ok(!cartas(t, o.id)[0].html.includes('<img'))
})

caso('o botão: abre o episódio pronto na tela de filme, ligado ao filme de origem, só para a dona dele, sem gastar nada', async (m) => {
  const w = ligado(m), { id, f } = assinante(w), outra = assinante(w, { dias: 1 }); await roda(w); const url = linkDe(cartas(w, id)[0]), escritas = w.banco.escritas.length
  assert.ok(!url.includes('Crumbs') && !decodeURIComponent(url).includes('Olive'), 'a história não viaja no endereço')
  const d = await destino(w, url, id), q = d.searchParams; assert.equal(d.pathname, '/create/film'); assert.deepEqual([q.get('engine'), q.get('duration'), q.get('language'), q.get('aspect'), q.get('script_mode')], ['seedance', '15', 'en', '9:16', 'ai'])
  assert.deepEqual([q.get('utm_source'), q.get('utm_medium'), q.get('utm_campaign')], ['lifecycle', 'email', 'subscriber_episode'])
  const { chegadaNaTelaNova } = w.carrega('lib/create/chegadaNaTelaNova2412.ts'), { filmParamsSupported } = w.carrega('lib/create/entry.ts'), { limpos, origem } = chegadaNaTelaNova(Object.fromEntries(q))
  assert.equal(origem.episodioDe, f.id); assert.equal(filmParamsSupported(limpos, { arrival: true }), true, 'a tela nova aceita o endereço inteiro')
  const lido = w.carrega('lib/create/episodioPronto2912.ts').lerEpisodioPronto(q.get('prompt')); assert.deepEqual({ ...lido }, { numero: 2, serie: FILME.title, titulo: EPISODIOS[0].title, gancho: EPISODIOS[0].seed, daCasa: false }); assert.match(q.get('prompt'), /keep the same characters/)
  const novas = w.banco.escritas.slice(escritas).flatMap((x) => x.linhas.map((l) => [x.tabela, l.name])); assert.deepEqual(novas, [['events', 'subscriber_episode_clicked']])
  assert.deepEqual(w.banco.t.events.at(-1).metadata, { video_id: f.id, episode: 2, opens: 'film', signed_in: true, bot: false })
  // deslogada: entra e volta para a mesma porta
  const login = await destino(w, url, null); assert.equal(login.pathname, '/login'); const volta = login.searchParams.get('redirect'); assert.equal(volta, url.replace('https://www.usekineo.com', '')); assert.equal((await destino(w, 'https://www.usekineo.com' + volta, id)).href, d.href)
  assert.equal(w.carrega('lib/growth/ideiaPousaNoStudio.ts').destinoDaIdeia(volta), volta); assert.equal(w.carrega('lib/authRedirect.ts').resolveAuthRedirect(volta), volta)
  // outra conta nunca lê a história, nem trocando o filme do endereço pelo dela
  const alheia = await destino(w, url, outra.id); assert.equal(alheia.pathname, '/create/film'); assert.equal(alheia.searchParams.get('prompt'), null)
  const trocado = await destino(w, url.replace(f.id, outra.f.id), outra.id); assert.equal(trocado.pathname, '/library'); assert.equal(trocado.searchParams.get('v'), outra.f.id)
  await w.abre(url, null, 'GoogleImageProxy'); assert.equal(w.banco.t.events.at(-1).metadata.bot, true)
  for (const ruim of ['', '?v=x', "?v=<script>&s=1", `?v=${uuid(77)}&s=${uuid(78)}&e=2`, `?v=${f.id}&s=${uuid(78)}&e=99999`]) { const r = await destino(w, 'https://www.usekineo.com/api/email/next-episode' + ruim, id); assert.ok(['/create/film', '/library'].includes(r.pathname) && !r.searchParams.get('prompt'), ruim) }
  w.banco.falha = ({ tabela }) => (tabela === 'videos' ? 'lanca' : null); assert.equal((await destino(w, url, id)).pathname, '/library', 'banco fora do ar: a Library')
})

caso('quem recebe: assinante em dia, de fora, na lista, com crédito para um filme e sem filmar há 3 dias', async (m) => {
  const w = ligado(m), sim = [assinante(w), assinante(w, { dias: 3 }), assinante(w, { perfil: { video_credits: 10 } })], nao = {}
  const fora = (motivo, o, depois) => { const a = assinante(w, o); depois?.(a); nao[motivo] = (nao[motivo] ?? 0) + 1; return a }
  fora('conta_da_casa', { perfil: { email: 'joseph+x@exemplo.test' } }); fora('saiu_da_lista', { perfil: { email_opted_out: true } }); fora('sem_credito', { perfil: { video_credits: 9 } }); fora('sem_credito', { perfil: { video_credits: 14, credit_rule: 'segundo' } })
  for (const perfil of [{ plan: 'free' }, { is_pro: false }, { stripe_subscription_id: null }]) fora('nao_assina', { perfil })
  fora('filmou_ha_pouco', { dias: 2.99 }); fora('filmou_ha_pouco', {}, ({ id }) => w.filme(id, AGORA - 2 * DIA, { quality_mode: 'clip', platform: 'Studio Ads' }))
  fora('ativo_hoje', {}, ({ id }) => w.evento(id, 'page_view', AGORA - 23 * HORA)); fora('recebeu_boas_vindas', {}, ({ id }) => w.evento(id, 'subscriber_welcome_sent', AGORA - 71 * HORA))
  fora('recebeu_outro_hoje', {}, ({ id }) => w.banco.t.trial_emails_log.push({ user_id: id, email_kind: 'x', sent_at: iso(AGORA - 5 * HORA) })); fora('conta_trancada', {}, ({ id }) => w.banco.trancadas.add(id))
  fora('encerrada_ou_devolvida', {}, ({ id }) => w.stripe.set(w.banco.t.profiles.find((p) => p.id === id).stripe_subscription_id, { cobranca: { refunded: true, amount_refunded: 990 } })); fora('caixa_nao_respondeu', {}, ({ id }) => w.stripe.set(w.banco.t.profiles.find((p) => p.id === id).stripe_subscription_id, 'fora_do_ar'))
  const seco = await roda(w, '?limit=20'), escritas = w.banco.escritas.length; assert.equal(escritas, 0); assert.equal(w.openai.length, 0, 'o ensaio seco não chama modelo'); assert.equal(seco.episodes.mode, 'dry')
  const r = await roda(w); assert.deepEqual(r.episodes.skipped, nao); assert.deepEqual(w.recebeu(), sim.map((s) => w.emailDe(s.id)).sort()); assert.equal((await w.parado('?confirm=SEND', null)).status, 403)
})

caso('no máximo um por semana; dois sem a pessoa voltar, um por mês; voltou, volta à semana; filmou, recomeça com o filme novo', async (m) => {
  const w = ligado(m), some = assinante(w), volta = assinante(w), filma = assinante(w), recebeu = new Map([some, volta, filma].map((p) => [p.id, []]))
  for (let d = 0; d <= 70; d++) {
    noDia(w, d)
    if (d === 11) w.evento(volta.id, 'visit_page_seen', AGORA + 10 * DIA + HORA)
    if (d === 8) { w.evento(some.id, 'subscription_invoice_paid', AGORA + 7 * DIA + HORA, { billing_reason: 'subscription_cycle' }); w.evento(some.id, 'season_written', AGORA + 7 * DIA + 2 * HORA) } // o servidor escreve em nome da pessoa: não é volta
    if (d === 10) w.recibo(w.filme(filma.id, AGORA + 9 * DIA, { ...FILME, title: 'Pip and the Snow' }))
    const antes = new Map([...recebeu.keys()].map((id) => [id, cartas(w, id).length])); await roda(w)
    for (const [id, dias] of recebeu) for (let i = antes.get(id); i < cartas(w, id).length; i++) dias.push([d, cartas(w, id)[i].subject.split(':')[0]])
  }
  assert.deepEqual(recebeu.get(some.id).map(([d]) => d), [0, 7, 37, 67]); assert.deepEqual(recebeu.get(volta.id).map(([d]) => d), [0, 7, 14, 21, 51])
  assert.deepEqual(recebeu.get(filma.id), [[0, 'Episode 2'], [7, 'Episode 3'], [14, 'Episode 2'], [21, 'Episode 3'], [51, 'Episode 4']]); assert.ok(cartas(w, filma.id)[2].text.includes('Pip and the Snow · Episode 2'))
  assert.equal(new Set(carimbos(w, some.id).map((c) => c.id)).size, 4)
  // a carta de assinante parado de antes da troca conta como envio
  const z = ligado(m), idas = assinante(z), velha = assinante(z); z.evento(idas.id, 'subscriber_idle_sent', AGORA - 6 * DIA); z.evento(velha.id, 'subscriber_idle_sent', AGORA - 7 * DIA); const s = await roda(z); assert.equal(s.episodes.skipped.recebeu_nesta_semana, 1); assert.equal(cartas(z, velha.id).length, 1)
})

caso('o número: filme que já é episódio continua a conta; sem saber qual é, sem número', async (m) => {
  const w = ligado(m), terceiro = assinante(w, { filme: { title: 'The Third Plate', topic: `Episode 3 of my series "${FILME.title}".\nThis episode: The Third Plate.` } }), semNumero = assinante(w); w.evento(semNumero.id, 'next_episode_generate_clicked', AGORA - 4 * DIA - HORA)
  // o filme que a casa refez e deu de presente: vale o recibo da conta da casa; sem ele, sabe-se que é um filme comum
  const casa = w.pessoa({ perfil: { email: 'joseph+casa@exemplo.test', has_paid: false } }), dado = (title, comRecibo) => { const o = w.filme(casa, AGORA - 6 * DIA, { ...FILME, title }); if (comRecibo) w.recibo(o, { requested_duration: 60, aspect: '16:9' }); const p = assinante(w, { semRecibo: true, filme: { title, duration: 63, script: FALA } }); w.evento(p.id, 'film_gifted_2612', AGORA - 4 * DIA, { de: o.id, video_id: p.f.id, segundos: 63, marca: false }); return p }, comMedida = dado('Gift One', true), semMedida = dado('Gift Two', false)
  const antigo = assinante(w, { filme: { quality_mode: 'fast', title: 'The Old Pie' }, semRecibo: true }); await roda(w); assert.equal(cartas(w, antigo.id)[0].subject, 'Episode 2: Crumbs on the Scarf', 'o motor mais antigo não tem este recibo, e não precisa dele'); assert.equal((await destino(w, linkDe(cartas(w, antigo.id)[0]), antigo.id)).searchParams.get('series_parent'), antigo.f.id)
  for (const [p, aspecto] of [[comMedida, '16:9'], [semMedida, null]]) { assert.equal(cartas(w, p.id)[0].subject, 'Episode 2: Crumbs on the Scarf'); const q = (await destino(w, linkDe(cartas(w, p.id)[0]), p.id)).searchParams; assert.equal(q.get('series_parent'), p.f.id); assert.equal(q.get('duration'), '60'); assert.equal(q.get('aspect'), aspecto) }
  const [a] = cartas(w, terceiro.id), [b] = cartas(w, semNumero.id); assert.equal(a.subject, 'Episode 4: Crumbs on the Scarf'); assert.ok(a.text.includes(`${FILME.title} · Episode 4\n`)); assert.match((await destino(w, linkDe(a), terceiro.id)).searchParams.get('prompt'), /^Episode 4 of my series "The Great Carrot Pie Debate"\./)
  assert.equal(b.subject, 'Next episode: Crumbs on the Scarf'); assert.ok(b.text.includes('Open the next episode:')); assert.equal((await destino(w, linkDe(b), semNumero.id)).searchParams.get('prompt'), `Crumbs on the Scarf. ${EPISODIOS[0].seed}`)
})

caso('filme devolvido, recolhido, apagado ou anúncio não vira episódio: vale o último que ficou com a pessoa', async (m) => {
  const w = ligado(m), ps = [0, 1, 2, 3].map(() => assinante(w, { dias: 9, filme: { title: 'The Good One' } })), ruim = (p, o) => w.recibo(w.filme(p.id, AGORA - 5 * DIA, { ...FILME, title: 'The Bad One', ...o }))
  const f = ruim(ps[0]); w.banco.t.quality_receipts_2712.push({ video_id: f.id, user_id: ps[0].id, render_id: f.render_id, credits: 10, returned_at: iso(AGORA - 4 * DIA) }); const g = ruim(ps[1]); w.banco.t.credit_debits.push({ render_id: g.render_id, user_id: ps[1].id, kind: 'video', amount: 10, created_at: g.created_at, refunded_at: iso(AGORA - 4 * DIA), credit_rule: null })
  ruim(ps[2], { status: 'failed', published_via: 'quarantine' }); ruim(ps[3], { platform: 'Studio Ads' }); const so = assinante(w); w.banco.t.quality_receipts_2712.push({ video_id: so.f.id, user_id: so.id, render_id: so.f.render_id, credits: 10, returned_at: iso(AGORA - DIA) })
  const r = await roda(w); for (const p of ps) { const [e] = cartas(w, p.id); assert.ok(e?.text.includes('The Good One · Episode 2') && !e.text.includes('Bad')); assert.equal(carimbos(w, p.id)[0].metadata.video_id, p.f.id) }
  assert.equal(r.episodes.skipped.filme_devolvido, 1); assert.equal(cartas(w, so.id).length, 0); assert.equal(r.sent, 0, 'nem a carta de assinante parado')
})

caso('leitura do tema sem resposta: ninguém recebe nada, e o dia seguinte tenta de novo', async (m) => {
  const mudos = { A: 500, B: 'lanca', C: 'não é json', D: { real_person: false, grief: false }, E: { real_person: 'no', child_in_distress: false, grief: false } }, w = ligado(m), ps = Object.keys(mudos).map((title) => assinante(w, { filme: { title } }))
  w.leitor = ({ title }) => mudos[title]; const r = await roda(w); assert.deepEqual(r.episodes.skipped, { leitura_nao_respondeu: ps.length }); assert.equal(w.resend.pedidos.length, 0); assert.equal(carimbos(w).length, 0); assert.equal(w.openai.filter((o) => o.quem === 'escritor').length, 0)
  w.leitor = () => LIVRE; noDia(w, 1); await roda(w); for (const p of ps) assert.equal(cartas(w, p.id).length, 1)
})

caso('desenho com personagem: o capítulo que a Library mostra, e o botão leva a ela, não à tela de filme', async (m) => {
  const w = ligado(m), kids_cartoon = { character: 'leo', captions: true }, historia = 'Leo followed the moonlight to the lake. He gave the moon its missing piece, and the moon smiled back at him.', leo = assinante(w, { filme: { title: 'Leo and the Moon', script: historia }, recibo: { kids_cartoon, voiceover_script: historia } }), alemao = assinante(w, { filme: { title: 'Leo und der Mond' }, recibo: { kids_cartoon, voiceover_script: 'Leo folgte dem Mondlicht zum See. Der Mond lächelte ihn an.', language: 'de' } })
  await roda(w); const [e] = cartas(w, leo.id), memoria = w.carrega('lib/kidsCartoon/cartoonSequel.ts'), { title, hint } = memoria.nextCartoonIdeas(memoria.cartoonMemory({ character: 'leo', script: historia, duration: 15, language: 'en', captions: true }), 'en')[0]
  assert.equal(e.subject, `Next episode: ${title}`); assert.ok(e.text.includes(`Leo and the Moon · Next episode\n${title}\n${hint}`)); assert.equal((await destino(w, linkDe(e), leo.id)).pathname, '/library'); assert.equal(w.openai.filter((o) => o.quem === 'escritor').length, 0)
  assert.equal(cartas(w, alemao.id)[0].subject, 'Setze deine Geschichte fort')
})

caso('quem nunca filmou segue na carta de hoje; quem tem filme não a recebe mais', async (m) => {
  const w = ligado(m), nunca = w.pessoa({}), comFilme = assinante(w), naSemana = assinante(w); w.evento(naSemana.id, 'subscriber_idle_sent', AGORA - 3 * DIA); w.banco.t.events.at(-1).created_at = iso(AGORA - 3 * DIA); const r = await roda(w)
  assert.equal(r.sent, 1); assert.match(cartas(w, nunca)[0].subject, /credits haven't been used yet$/); assert.equal(cartas(w, comFilme.id).length, 1); assert.match(cartas(w, comFilme.id)[0].subject, /^Episode 2/); assert.equal(cartas(w, naSemana.id).length, 0); assert.equal(w.carimbos(nunca, 'subscriber_idle_sent').length, 1)
})

caso('o ensaio: seco só lê; ?episodes=preview escreve o que falta e diz o que cada um receberia, com a chave desligada, sem enviar nem carimbar', async (m) => {
  const w = ligado(m, { chave: 'off' }), { id } = assinante(w), r = await roda(w, '?episodes=preview&confirm=SEND'); assert.equal(r.switch, 'off'); assert.equal(r.mode, 'preview'); assert.deepEqual([r.batch[0].episode, r.batch[0].from, r.batch[0].language], [2, 'season', 'en']); semTexto(w, r, id)
  assert.equal(w.resend.pedidos.length, 0); assert.equal(carimbos(w, id).length, 0); assert.deepEqual([...new Set(w.banco.escritas.flatMap((e) => e.linhas.map((l) => l.name)))], ['season_written']); assert.equal((await w.parado('?episodes=preview', null)).status, 403)
  // o que o ensaio escreveu não faz a pessoa parecer ativa: no mesmo dia, ligada, ela recebe
  const y = ligado(m), p = assinante(y); await roda(y, '?episodes=preview'); y.relogio.ms += 2 * HORA; await roda(y); assert.equal(cartas(y, p.id).length, 1); assert.equal(y.openai.filter((o) => o.quem === 'escritor').length, 1)
})

caso('a medida do filme anterior, ou a maior que o saldo paga', async (m) => {
  const { measureFor } = m({ agora: HOJE }).carrega(EPISODIO_SERVIDOR), mede = (...a) => { const r = measureFor(...a); return [r.engine, r.seconds] }
  assert.deepEqual(mede(100, 'filme', 'seedance', 60), ['seedance', 60]); assert.deepEqual(mede(34, 'filme', 'seedance', 60), ['seedance', 45]); assert.deepEqual(mede(100, 'filme', 'seedance', 17), ['seedance', 15], 'nunca maior que o de antes'); assert.deepEqual(mede(20, 'segundo', undefined, 60), ['seedance', 15]); assert.deepEqual(mede(0, 'filme', undefined, null), ['seedance', 15])
  assert.equal(mede(500, 'filme', 'hollywood', 60)[0], 'hollywood'); assert.equal(mede(12, 'filme', 'hollywood', 60)[0], 'seedance', 'sem saldo para o premium, o padrão')
  const w = ligado(m), rico = assinante(w, { recibo: { requested_duration: 60 }, filme: { duration: 63 } }), curto = assinante(w, { recibo: { requested_duration: 60 }, filme: { duration: 63 }, perfil: { video_credits: 12 } }); await roda(w)
  assert.equal((await destino(w, linkDe(cartas(w, rico.id)[0]), rico.id)).searchParams.get('duration'), '60'); assert.equal((await destino(w, linkDe(cartas(w, curto.id)[0]), curto.id)).searchParams.get('duration'), '15')
})

caso('mais de 1.000 linhas: a pessoa do fim da lista é achada, e a que já recebeu não recebe de novo', async (m) => {
  const w = ligado(m); for (let i = 0; i < 1100; i++) w.pessoa({ perfil: { email_opted_out: true } }); const { id } = assinante(w), avisada = assinante(w); for (let i = 0; i < 1100; i++) w.evento(uuid(1), CARIMBO, AGORA - 400 * DIA); w.evento(avisada.id, CARIMBO, AGORA - 2 * DIA, { video_id: avisada.f.id })
  for (let i = 0; i < 1050; i++) w.evento(avisada.id, 'page_view', AGORA - 50 * DIA - i); await roda(w); assert.equal(cartas(w, id).length, 1); assert.equal(cartas(w, avisada.id).length, 0)
}, true)

caso('leitura que falha derruba a rodada antes de qualquer envio', async (m) => {
  const w = ligado(m), { id } = assinante(w), auth = w.banco.auth; w.banco.auth = { admin: { getUserById: async () => ({ data: { user: null }, error: { status: 503 } }) } }; assert.equal((await w.parado()).status, 500, 'cadastro fora do ar'); w.banco.auth = auth
  for (const tabela of ['quality_receipts_2712', 'credit_debits', 'apple_subscriptions', 'videos', 'profiles', 'events']) { w.banco.falha = (q) => (q.tabela === tabela && q.acao === 'select' ? { message: 'down' } : null); assert.equal((await w.parado()).status, 500, tabela) }
  assert.equal(w.resend.pedidos.length, 0); assert.equal(carimbos(w, id).length, 0)
  // um filme que não se consegue ler fica para o dia seguinte, sem atrapalhar os outros e sem contar o que tinha nele
  const outro = assinante(w); let n = 0; w.banco.falha = (q) => (q.tabela === 'videos' && q.acao === 'select' && ++n === 3 ? { message: 'row of Olive is broken' } : null); const r = await roda(w); assert.equal(r.episodes.skipped.preparo_falhou, 1); assert.equal(r.episodes.sent, 1); for (const p of [id, outro.id]) semTexto(w, r, p)
})

caso('o carimbo segura as outras cartas da casa, e o navegador não o escreve', async (m) => {
  const w = ligado(m), { id } = assinante(w); await roda(w); w.banco.t.email_send_log = []; assert.ok(w.carrega('lib/lifecycle/emailEvents.ts').LIFECYCLE_EMAIL_EVENT_NAMES.includes(CARIMBO)); assert.equal((await w.carrega('lib/lifecycle/suppression.ts').loadLifecycleSuppression(w.banco, [id])).isSuppressed(id), true)
  const soServidor = /SERVER_ONLY_EVENTS\s*=\s*new Set[\s\S]*?\n\]\)/.exec(readFileSync('app/api/events/route.ts', 'utf8').replace(/\r\n/g, '\n'))?.[0] ?? ''; for (const nome of [CARIMBO, 'subscriber_episode_clicked', 'season_written', 'next_episode_written', 'film_gifted_2612']) assert.ok(soServidor.includes(`'${nome}'`), nome) // o episódio guardado vai num e-mail assinado: o navegador não o escreve
  // a mensagem do Joseph espera o dia seguinte de um episódio, como já esperava a carta de assinante parado
  const b = m({ agora: '2027-01-05T14:00:00Z' }), nova = b.pessoa({ pagou: '2027-01-04T09:00:00Z', filmes: ['2026-12-20T10:00:00Z'] }); b.evento(nova, CARIMBO, '2027-01-04T14:40:00Z'); assert.equal((await b.boasVindas()).body.skipped.recebeu_o_parado_hoje, 1)
})

caso('com a chave desligada, sai a carta de hoje, byte a byte, para as mesmas pessoas', async (m) => {
  const w = m({ agora: HOJE }), velho = '2026-12-20T10:00:00Z'
  w.pessoa({ filmes: [velho], filme: { title: 'HOOK: The lost lighthouse keeper', topic: 'A lighthouse' }, perfil: { video_credits: 40 } }); w.pessoa({ filmes: [velho], filme: { title: 'Kali & Kameron "sail"' }, perfil: { plan: 'pro', video_credits: 120 } }); w.pessoa({ perfil: { plan: 'basic', video_credits: 10 } }); w.pessoa({ filmes: ['2027-01-05T10:00:00Z'] })
  await w.parado(); const tudo = JSON.stringify([w.resend.pedidos.map((p) => [p.corpo, p.headers]), w.banco.t.events.map(({ user_id, name, metadata }) => [user_id, name, metadata])])
  // O resumo do que a rota mandava e gravava antes desta parte existir, com a mesma cena. Mudou a carta de propósito? Confira a diferença e troque o número.
  assert.equal(w.resend.entregues.length, 3); assert.equal(createHash('sha256').update(tudo).digest('hex'), '93903b4f33a3495eed288e280008e6f556fae0fa99fe6bbfadfd7101e56bbf38'); assert.equal(w.openai.length, 0)
  assert.equal(w.carrega(EPISODIO).SUBSCRIBER_EPISODE_3012, 'off', 'nasce desligada')
})

caso('cada envio leva o episódio seguinte; o que já está guardado é usado antes de escrever outro', async (m) => {
  const w = ligado(m), texto = 'HOOK\nOlive swore the kitchen was empty. But something was still chewing under the table.\n\nMICRO REWARD\nPip lifted the cloth and found a very small mouse with a very big slice of carrot pie.\n\nPAYOFF\nNow the pie has three owners.', escreveu = (p) => w.openai.filter((o) => o.quem === 'escritor' && o.dados.title === p.f.title).length
  const nova = assinante(w, { filme: { title: 'Nova' } }), pronto = assinante(w, { filme: { title: 'Pronto' } }), igual = assinante(w, { filme: { title: 'Igual' } }), guardada = assinante(w, { filme: { title: 'Guardada' } }), velha = assinante(w, { filme: { title: 'Velha' } })
  const escrito = (p, title) => w.evento(p.id, 'next_episode_written', AGORA - 3 * DIA, { title, script: texto, words: 44, episodeNumber: 2, markersVia: null }, undefined, p.f.id), linha = escrito(pronto, 'The Guest Under the Table'); escrito(igual, 'the midnight baker!')
  w.evento(guardada.id, 'season_written', AGORA - 3 * DIA, { version: 2, language: 'en', fromTitle: 'Guardada', episodes: EPISODIOS.map((e, i) => ({ n: i + 2, title: 'Saved ' + e.title, seed: e.seed, anchor: e.anchor })) }, undefined, guardada.f.id); w.evento(velha.id, 'season_written', AGORA - 3 * DIA, { language: 'en', episodes: [] }, undefined, velha.f.id)
  await roda(w); for (const [p, n] of [[nova, 1], [pronto, 0], [igual, 0], [guardada, 0], [velha, 1]]) assert.equal(escreveu(p), n, p.f.title + ' na primeira semana'); noDia(w, 7); await roda(w); for (const p of [nova, pronto, igual, velha]) assert.equal(escreveu(p), 1, p.f.title + ': a temporada é escrita uma vez'); assert.equal(escreveu(guardada), 0)
  const assuntos = (p) => cartas(w, p.id).map((e) => e.subject); assert.deepEqual(assuntos(nova), ['Episode 2: Crumbs on the Scarf', 'Episode 3: The Midnight Baker']); assert.deepEqual(assuntos(velha), assuntos(nova)); assert.deepEqual(assuntos(guardada), ['Episode 2: Saved Crumbs on the Scarf', 'Episode 3: Saved The Midnight Baker'])
  const [a, b] = cartas(w, nova.id); assert.ok(a.text.startsWith('We wrote your next episode.\n') && b.text.startsWith('And the story goes on.\n')); assert.match((await destino(w, linkDe(b), nova.id)).searchParams.get('prompt'), /^Episode 3 of my series[\s\S]*This episode: The Midnight Baker\. Someone is baking/)
  // o episódio que a tela do filme já tinha escrito é o 2; a temporada continua dele, sem repetir, nem quando traz o mesmo título
  const [c] = cartas(w, pronto.id); assert.deepEqual(assuntos(pronto), ['Episode 2: The Guest Under the Table', 'Episode 3: The Midnight Baker']); assert.ok(c.text.includes('Olive swore the kitchen was empty. But something was still chewing under the table.')); assert.ok(linkDe(c).includes(linha.id)); assert.match((await destino(w, linkDe(c), pronto.id)).searchParams.get('prompt'), /This episode: The Guest Under the Table\. Olive swore/)
  assert.deepEqual(assuntos(igual), ['Episode 2: the midnight baker!', 'Episode 3: Crumbs on the Scarf'])
})

caso('pessoa de verdade, criança em apuros, luto, filme sem recibo ou sem texto: só "Continue your story", sem nada da história', async (m) => {
  const w = ligado(m), nomes = [], neutro = (nome, o = {}) => { nomes.push([nome, assinante(w, o)]) }
  neutro('tema_delicado', { filme: { script: 'Napoleon crossed the river at dawn, and Olive the owl watched the kitchen lights go out.' } }); neutro('foto_de_pessoa', { recibo: { estrela_sobretaxa_cr: 2 }, custo: 12 })
  neutro('tema_delicado', { filme: { script: 'After the funeral, Olive the owl kept an empty chair in the kitchen for Pip.' } }); neutro('sem_recibo', { semRecibo: true }); neutro('sem_texto', { filme: { script: null, topic: null } }); neutro('sem_texto', { filme: { script: null, title: 'A quiet morning', topic: 'A quiet morning by the sea' } })
  const acusa = { 'Leitura A': { ...LIVRE, real_person: true }, 'Leitura B': { ...LIVRE, child_in_distress: true }, 'Leitura C': { ...LIVRE, grief: true }, 'Leitura D': { message: { content: null, refusal: 'no' } } }; for (const title of Object.keys(acusa)) neutro('tema_delicado', { filme: { title } })
  w.leitor = ({ title }) => acusa[title] ?? LIVRE
  const r = await roda(w); assert.equal(r.episodes.sent, nomes.length); assert.deepEqual(r.episodes.batch.map((b) => b.why).sort(), nomes.map((n) => n[0]).sort())
  for (const [nome, p] of nomes) {
    const [e] = cartas(w, p.id); assert.equal(e.subject, 'Continue your story', nome); assert.equal(e.text.split('\n\n')[0], "Whenever you're ready, your story is right where you left it."); for (const x of ['Olive', 'Pip', 'Carrot', 'Napoleon', 'Leitura', 'Episode', CAPA]) assert.ok(!(e.text + e.html).includes(x), `${nome}: ${x}`)
    assert.equal(new URL(linkDe(e)).search, `?v=${p.f.id}`); const d = await destino(w, linkDe(e), p.id); assert.equal(d.pathname, '/library'); assert.equal(d.searchParams.get('v'), p.f.id)
  }
  assert.equal(w.openai.filter((o) => o.quem === 'escritor').length, 0, 'não se escreve episódio que não vai sair'); assert.deepEqual(w.openai.filter((o) => o.quem === 'leitor').map((o) => o.dados.title).sort(), Object.keys(acusa), 'o que a lista da casa já acusou não gasta leitura')
  // a neutra é sempre a mesma: não sai de novo na semana seguinte, só no mês
  noDia(w, 7); assert.equal((await roda(w)).episodes.skipped.recebeu_neste_mes, nomes.length); noDia(w, 30); assert.equal((await roda(w)).episodes.sent, nomes.length)
  // o escritor não conseguiu, ou o que ele escreveu não ficou guardado: neutra naquele dia, e na semana seguinte o episódio 2, porque nenhum tinha saído
  const z = ligado(m), falhou = assinante(z, { filme: { title: 'Falhou' } }), perdeu = assinante(z, { filme: { title: 'Perdeu' } }); z.escritor = ({ title }) => (title === 'Falhou' ? 'isto não é json' : TEMPORADA); z.banco.falha = ({ tabela, acao, dados }) => (tabela === 'events' && acao === 'insert' && dados.name === 'season_written' ? { code: '500' } : null)
  assert.deepEqual((await roda(z)).episodes.batch.map((b) => b.why), ['nao_escrito', 'nao_escrito']); z.escritor = () => TEMPORADA; z.banco.falha = () => null; noDia(z, 7); await roda(z)
  for (const p of [falhou, perdeu]) { assert.deepEqual(cartas(z, p.id).map((e) => e.subject), ['Continue your story', 'Episode 2: Crumbs on the Scarf']); assert.ok(cartas(z, p.id)[1].text.startsWith('We wrote your next episode.')) }
})

caso('na língua do filme quando o site a fala; senão, em inglês com a história na língua dela', async (m) => {
  const w = ligado(m), espanhol = assinante(w, { recibo: { language: 'es' }, filme: { title: 'La gran tarta de zanahoria', topic: 'Un conejo y una lechuza discuten', script: 'El conejo Pip encontró un plato vacío en la cocina. La última tarta ya no estaba, y la lechuza Olive tenía migas en el ala. Olive se rio mucho.' } })
  const semente = 'La lechuza Olive hornea otra tarta para pedir perdón, pero por la mañana las migas llegan hasta la bufanda de Pip.', turco = assinante(w, { recibo: { language: 'tr' }, filme: { title: 'Son havuçlu turta', topic: 'Bir tavşan ve bir baykuş', script: 'Tavşan Pip mutfakta boş bir tabak buldu. Son turta gitmişti ve baykuş Olive kanadındaki kırıntılara baktı.' } })
  w.escritor = ({ language }) => ({ kind: 'story', language, dead: [], episodes: ['Migas en la bufanda', 'El panadero de medianoche', 'El tercer plato'].map((title, i) => ({ title, seed: language === 'es' ? semente.replace('otra', ['otra', 'una nueva', 'la mejor'][i]) : `Olive ${i + 2}. kez mutfakta yeni bir turta pişirir ve Pip kokuyu bahçeden alır.`, anchor: 'Olive', actors: ['Olive'] })) })
  await roda(w); const [e] = cartas(w, espanhol.id), [t] = cartas(w, turco.id); assert.equal(e.subject, 'Episodio 2: Migas en la bufanda'); assert.ok(e.text.startsWith('Ya escribimos tu próximo episodio.')); assert.ok(e.html.includes('<html lang="es">') && e.html.includes('No recibir más estos correos') && !/Unsubscribe|Open |We wrote/.test(visivel(e.html))); assert.equal((await destino(w, linkDe(e), espanhol.id)).searchParams.get('language'), 'es')
  assert.ok(t.subject.startsWith('Episode 2: ') && t.html.includes('<html lang="en">'))
  const { episodeEmail } = w.carrega(EPISODIO), monta = (filmLanguage, episode) => episodeEmail({ userId: 'u', url: 'https://www.usekineo.com/x', filmLanguage, episode }), ep = { filmName: 'F', number: 2, title: 'T', line: 'L', first: true, picture: CAPA, tall: true }, vistos = new Set()
  for (const lingua of ['en', 'es', 'de', 'fr', 'it', 'ru', 'he', 'nl', 'pl']) for (const episode of [ep, { ...ep, number: null, first: false }, null]) {
    const x = monta(lingua, episode), tudo = x.subject + x.text + visivel(x.html); assert.ok(x.html.includes(`<html lang="${lingua}"`), lingua); assert.equal(x.html.includes('dir="rtl"'), lingua === 'he'); assert.doesNotMatch(tudo, /[—–]|\{n\}|undefined/); assert.ok(x.html.includes('/unsubscribe?u=u') && x.text.includes('/unsubscribe?u=u'))
    if (lingua !== 'en') assert.doesNotMatch(tudo, /You're receiving|Unsubscribe|Continue your story|Next episode/); assert.ok(!vistos.has(x.text), 'cada língua com o próprio texto'); vistos.add(x.text)
  }
  for (const lingua of ['pt', 'ja', 'xx', null]) assert.equal(monta(lingua, null).subject, 'Continue your story')
})

caso('no máximo 20 por rodada, somando a carta de quem nunca filmou; a rodada lenta para antes do teto', async (m) => {
  const w = ligado(m); for (let i = 0; i < 19; i++) assinante(w); const nunca = [0, 1, 2].map(() => w.pessoa({})); const r = await roda(w); assert.equal(r.episodes.sent, 19); assert.equal(r.sent, 1); assert.equal(w.resend.entregues.length, 20); assert.equal(w.pausas.filter((p) => p === 700).length, 20)
  assert.ok(nunca.some((id) => cartas(w, id).length === 1)); noDia(w, 1); await roda(w); assert.equal(w.resend.entregues.length, 22)
  const c = ligado(m); for (let i = 0; i < 6; i++) assinante(c); const tres = await roda(c, '?confirm=SEND&limit=3'); assert.equal(tres.episodes.sent, 3); assert.equal(tres.episodes.remaining, 3); assert.equal(c.openai.filter((o) => o.quem === 'leitor').length, 3, 'só se prepara quem entra')
  const l = ligado(m); for (let i = 0; i < 9; i++) assinante(l); l.leitor = () => { l.relogio.ms += 50_000; return LIVRE }; const lenta = await roda(l); assert.equal(lenta.episodes.sent, 4); assert.equal(lenta.episodes.remaining, 5)
})

caso('duas rodadas ao mesmo tempo mandam um e-mail; envio que falha não fica como enviado; na dúvida, nunca dois', async (m) => {
  const w = ligado(m), { id } = assinante(w), [a, b] = await Promise.all([roda(w), roda(w)]); assert.equal(cartas(w, id).length, 1); assert.equal(carimbos(w, id).length, 1); assert.equal(a.episodes.sent + b.episodes.sent, 1); assert.equal(w.resend.pedidos.length, 1, 'a que perdeu nem pede')
  // Cada pessoa com o próprio roteiro de respostas da Resend: a última se repete.
  const f = ligado(m), roteiro = new Map(), com = (...respostas) => { const p = assinante(f); roteiro.set(p.id, [...respostas]); return p }
  const pedidosDe = (p) => f.resend.pedidos.filter((q) => q.corpo.to[0] === f.emailDe(p.id)), recusadas = [], duvidas = [] // na fila, nunca duas dúvidas seguidas: isso é a Resend fora do ar, mais abaixo
  duvidas.push(com('lanca')); recusadas.push(com(422)); duvidas.push(com(500)); recusadas.push(com(429)); duvidas.push(com(408)); const perdida = com('entrega_e_lanca', 'ok'); duvidas.push(com(409)); const saiuEErro = com('entrega_e_lanca', 500); duvidas.push(com('lanca', 429))
  f.resend.responde = ({ chave }) => { const fila = roteiro.get(chave.split('/')[1].split(':')[0]); return fila.length > 1 ? fila.shift() : fila[0] }
  const um = await roda(f), saidas = um.episodes.batch.map((x) => x.outcome).sort(); assert.deepEqual(saidas, ['no_answer', 'no_answer', 'no_answer', 'no_answer', 'no_answer', 'resend_422', 'resend_429', 'sent', 'sent']); assert.equal(um.episodes.sent, 2); assert.equal(um.episodes.failed, 7)
  for (const p of recusadas) { assert.equal(carimbos(f, p.id).length, 0, 'recusa certa solta a linha'); assert.equal(pedidosDe(p).length, 1) }
  for (const p of [perdida, saiuEErro, ...duvidas]) { assert.equal(carimbos(f, p.id).length, 1, 'na dúvida a linha fica'); assert.equal(pedidosDe(p).length, 2); assert.equal(new Set(pedidosDe(p).map((q) => q.chave)).size, 1, 'a repetição leva a mesma chave') }
  for (const p of [perdida, saiuEErro]) assert.equal(cartas(f, p.id).length, 1)
  for (const k of roteiro.keys()) roteiro.set(k, ['ok']); noDia(f, 1); await roda(f); for (const p of recusadas) assert.deepEqual(cartas(f, p.id).map((e) => e.subject), ['Episode 2: Crumbs on the Scarf']); for (const p of duvidas) assert.equal(cartas(f, p.id).length, 0)
  noDia(f, 7); await roda(f); for (const p of duvidas) assert.deepEqual(cartas(f, p.id).map((e) => e.subject), ['Episode 3: The Midnight Baker'])
  // fora do ar: depois de duas dúvidas seguidas a rodada para, e quem falta recebe no dia seguinte
  const y = ligado(m), seis = [1, 2, 3, 4, 5, 6].map(() => assinante(y)); y.resend.responde = () => 'lanca'; const caiu = await roda(y); assert.equal(carimbos(y).length, 2); assert.equal(caiu.episodes.remaining, 4); assert.equal(caiu.episodes.failed, 2)
  y.resend.responde = () => 'ok'; noDia(y, 1); await roda(y); assert.deepEqual(seis.map((p) => cartas(y, p.id).length), [0, 0, 1, 1, 1, 1])
  // sem gravar a linha, não envia
  const g = ligado(m); assinante(g); g.banco.falha = ({ acao, dados }) => (acao === 'insert' && dados?.name === CARIMBO ? { code: '500' } : null); assert.equal((await roda(g)).episodes.batch[0].outcome, 'claim_failed'); assert.equal(g.resend.pedidos.length, 0)
})

const CONTRAPROVAS = [
  ['a chave desligada roda o episódio', PARADO, "SUBSCRIBER_EPISODE_3012 === 'all' ? await rodada", "SUBSCRIBER_EPISODE_3012 !== 'x' ? await rodada"],
  ['com a chave desligada, a carta de hoje some', PARADO, '!episodios?.filmed.has(s.id)', 'episodios?.filmed.has(s.id)'],
  ['quem tem filme recebe as duas', PARADO, ' && !episodios?.filmed.has(s.id)', ''],
  ['o ensaio envia', PARADO, "(await rodada('preview'))", "(await rodada('send'))"],
  ['a carta de quem nunca filmou não desconta do lote', PARADO, 'Math.max(0, batch - episodios.inBatch)', 'batch'],
  ['dois dias parado já bastam', EPISODIO, 'EPISODE_IDLE_DAYS = 3', 'EPISODE_IDLE_DAYS = 2'],
  ['seis dias viram uma semana', EPISODIO, 'EPISODE_EVERY_DAYS = 7', 'EPISODE_EVERY_DAYS = 6'],
  ['nunca passa a ser por mês', EPISODIO, 'EPISODE_UNSEEN_LIMIT = 2', 'EPISODE_UNSEEN_LIMIT = 99'],
  ['voltar ao site não recomeça', EPISODIO, 'Math.max(f.lastVisitMs ?? 0, f.lastDeliveryMs)', 'f.lastDeliveryMs'],
  ['o que o servidor escreve conta como volta', EPISODIO, "RETURN_EVENTS = ['visit_page_seen'", "RETURN_EVENTS = ['subscription_invoice_paid', 'visit_page_seen'"],
  ['conta por 24 h exatas, e não por dia', EPISODIO, 'Math.floor(f.nowMs / DIA) - Math.floor(Math.max(...f.sentMs) / DIA)', '(f.nowMs - Math.max(...f.sentMs)) / DIA'],
  ['o travessão do escritor passa', EPISODIO, ".replace(/\\s*[—–]\\s*/g, ', ')", ''],
  ['a imagem do fornecedor entra', EPISODIO, 'https:\\/\\/[a-z0-9-]+\\.supabase\\.co\\/storage\\/v1\\/object\\/public\\/', 'https:\\/\\/'],
  ['o segundo envio repete a frase do primeiro', EPISODIO, "ep.first ? t.first : t.again, `", 't.first, `'],
  ['o rodapé fica em inglês', EPISODIO, '.replace(`>${unsubscribe}<`, `>${html(t.unsubscribe)}<`)', ''],
  ['o hebraico sai da esquerda para a direita', EPISODIO, 'rtl: menu?.rtl === true', 'rtl: false'],
  ['conta da casa e quem saiu da lista recebem', EPISODIO_SERVIDOR, 'whyNotReachable(c, apple.has(c.id)) ?? ', ''],
  ['sem crédito recebe', EPISODIO_SERVIDOR, ">= menorFilme(regra(c.id)) ? null : 'sem_credito'", ">= 0 ? null : 'sem_credito'"],
  ['o crédito é lido na regra errada', EPISODIO_SERVIDOR, 'menorFilme(regra(c.id))', "menorFilme('filme')"],
  ['quem está ativo recebe', EPISODIO_SERVIDOR, "if (ativo.has(c.id)) { pula('ativo_hoje'); continue }", ''],
  ['a temporada que escrevemos conta como atividade', EPISODIO_SERVIDOR, "new Set([TEMPORADA_EVENT, 'email_quota_exhausted'", "new Set(['email_quota_exhausted'"],
  ['o aviso de cota conta como atividade', EPISODIO_SERVIDOR, "'email_quota_exhausted', ", ''],
  ['não espera as 72 h da mensagem do Joseph', EPISODIO_SERVIDOR, "if (recemChegado.has(c.id)) { pula('recebeu_boas_vindas'); continue }", ''],
  ['só o filme conta como vídeo novo', EPISODIO_SERVIDOR, "admin.from('videos').select('id, user_id, created_at').eq('status', 'completed').in('user_id', part)", "completedFilmRows(admin, 'id, user_id, created_at').in('user_id', part)"],
  ['não olha as outras cartas do dia', EPISODIO_SERVIDOR, "sup.isSuppressed(a.c.id) ? 'recebeu_outro_hoje' : null", 'null'],
  ['conta trancada recebe', EPISODIO_SERVIDOR, "trancadas.has(a.c.id) ? 'conta_trancada' : ", ''],
  ['assinatura devolvida recebe', EPISODIO_SERVIDOR, "if (dinheiro !== 'sim') return", "if (dinheiro === 'sem_ler') return"],
  ['caixa mudo vale como sim', EPISODIO_SERVIDOR, "if (dinheiro !== 'sim') return", "if (dinheiro === 'nao') return"],
  ['filme devolvido vira episódio', EPISODIO_SERVIDOR, '!devolvidos.has(f.id) && ', ''],
  ['crédito devolvido vira episódio', EPISODIO_SERVIDOR, ' && !(f.render_id !== null && estornados.has(f.render_id))', ''],
  ['anúncio e filme recolhido viram episódio', EPISODIO_SERVIDOR, "completedFilmRows(admin, 'id, user_id, created_at, render_id').in('user_id', part)", "admin.from('videos').select('id, user_id, created_at, render_id').in('user_id', part)"],
  ['vale o filme mais antigo', EPISODIO_SERVIDOR, '.sort((a, b) => quando(b) - quando(a))[0]', '.sort((a, b) => quando(a) - quando(b))[0]'],
  ['repete o mesmo episódio toda semana', EPISODIO_SERVIDOR, "turn: deste.filter((e) => e.metadata?.from !== 'neutral').length", 'turn: 0'],
  ['filme novo continua a conta do velho', EPISODIO_SERVIDOR, 'deste = episodios.filter((e) => e.metadata?.video_id === filme.id)', 'deste = episodios'],
  ['a neutra conta como episódio, e o 2 nunca chega', EPISODIO_SERVIDOR, "deste.filter((e) => e.metadata?.from !== 'neutral').length", 'deste.length'],
  ['a neutra se repete toda semana', EPISODIO, 'f.sameAsLast === true || ', ''],
  ['um dia ruim do escritor cala o mês', EPISODIO_SERVIDOR, " && ultimo.why !== NOT_WRITTEN", ''],
  ['a carta de antes da troca não conta', EPISODIO_SERVIDOR, "[EPISODE_STAMP, IDLE_STAMP]).in('user_id', part)", "[EPISODE_STAMP]).in('user_id', part)"],
  ['escreve outro em vez do que já está guardado', EPISODIO_SERVIDOR, 'if (guardado && primeiro && turn === 0)', 'if (guardado && primeiro && turn < 0)'],
  ['o guardado volta na semana seguinte', EPISODIO_SERVIDOR, 'primeiro && turn === 0', 'primeiro'],
  ['o título repetido sai duas vezes', EPISODIO_SERVIDOR, 'chaveTitulo(e.title) !== chaveTitulo(primeiro.title)', 'true'],
  ['a temporada da versão velha fica', EPISODIO_SERVIDOR, 'renovarAntiga: true', 'renovarAntiga: false'],
  ['o filme que já é episódio volta ao 2', EPISODIO_SERVIDOR, 'if (numero > 2) return numero', ''],
  ['o filme do motor mais antigo só recebe a neutra', EPISODIO_SERVIDOR, "if (filme.quality_mode === 'fast') return FILME_COMUM", ''],
  ['o filme que a casa refez só recebe a neutra', EPISODIO_SERVIDOR, 'if (!presente?.length) return null', 'return null'],
  ['o presente perde as medidas do original', EPISODIO_SERVIDOR, '(original && await reciboAssinado(admin, secret, original.user_id, original.render_id)) || FILME_COMUM', 'FILME_COMUM'],
  ['sem narração, o escritor é chamado à toa', EPISODIO_SERVIDOR, ' || (!filme.script?.trim() && !recibo.cartoon)', ''],
  ['com a Resend fora do ar, todos perdem a semana', EPISODIO_SERVIDOR, "semResposta = linha.outcome === 'no_answer' ? semResposta + 1 : 0", 'semResposta = 0'],
  ['inventa o número que não sabe', EPISODIO_SERVIDOR, 'return error || data?.length ? null : 2', 'return 2'],
  ['nome famoso passa', EPISODIO_SERVIDOR, 'mentionsRealPerson(texto) || temFamoso(texto) || ', ''],
  ['o luto da lista da casa passa', EPISODIO_SERVIDOR, " || tomDoRoteiro(texto) === 'grief'", ''],
  ['o filme com a foto da pessoa passa', EPISODIO_SERVIDOR, "if (recibo.ownPhoto) return neutra('foto_de_pessoa')", ''],
  ['a leitura do tema é ignorada', EPISODIO_SERVIDOR, "respostas.includes(true) ? 'delicado' : 'livre'", "'livre'"],
  ['a recusa do modelo vale como livre', EPISODIO_SERVIDOR, "if (fala?.refusal) return 'delicado'", "if (fala?.refusal) return 'livre'"],
  ['resposta pela metade vale como livre', EPISODIO_SERVIDOR, "if (respostas.some((r) => typeof r !== 'boolean')) return 'sem_resposta'", ''],
  ['leitura fora do ar vale como livre', EPISODIO_SERVIDOR, "if (!res.ok) return 'sem_resposta'", "if (!res.ok) return 'livre'"],
  ['filme sem recibo vira episódio', EPISODIO_SERVIDOR, "if (!recibo) return neutra('sem_recibo')\n  if (recibo.ownPhoto)", "if (recibo?.ownPhoto)"],
  ['promete episódio que não foi guardado', EPISODIO_SERVIDOR, 'if (!linha || !episodios) return null', "if (!linha || !episodios) return { row: id, n: 2, written: { title: 'Episode', line: 'A new story.', script: 'A new story.' }, from: 'season' }"],
  ['o desenho abre na tela de filme', EPISODIO_SERVIDOR, "if (recibo.cartoon) {\n", "if (recibo.cartoon && turn < 0) {\n"],
  ['o desenho em alemão sai com capítulo em inglês', EPISODIO_SERVIDOR, "if (code !== 'en' && code !== 'es') return neutra('desenho_em_outra_lingua')", ''],
  ['envia sem reservar', EPISODIO_SERVIDOR, "if (error) return error.code === '23505' ? 'already_claimed' : 'claim_failed'", ''],
  ['a reserva não tem id fixo', EPISODIO_SERVIDOR, 'id = onceId(EPISODE_STAMP, chave)', 'id = onceId(EPISODE_STAMP, chave + Math.random())'],
  ['cadastro fora do ar deixa passar', EPISODIO_SERVIDOR, 'nowMs, true)', 'nowMs, false)'],
  ['erro do servidor da Resend solta a linha', EPISODIO_SERVIDOR, 'res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 409', 'res.status >= 400'],
  ['a recusa depois de uma dúvida solta a linha', EPISODIO_SERVIDOR, 'if (recusou && vez === 1) return', 'if (recusou) return'],
  ['o registro traz o que quebrou por extenso', EPISODIO_SERVIDOR, "e instanceof Error ? e.name : 'unknown'", 'e instanceof Error ? e.message : String(e)'],
  ['o ensaio mostra o assunto', EPISODIO_SERVIDOR, "if (!email || !escolha || o.mode !== 'send') continue", "if (!email || !escolha || o.mode !== 'send') { linha.subject = email?.subject; continue }"],
  ['a falha fica como enviada', EPISODIO_SERVIDOR, "if (desfecho !== 'sent' && desfecho !== 'no_answer') await", "if (desfecho === 'x') await"],
  ['sem resposta, manda outro no dia seguinte', EPISODIO_SERVIDOR, "if (desfecho !== 'sent' && desfecho !== 'no_answer') await", "if (desfecho !== 'sent') await"],
  ['a repetição troca de chave', EPISODIO_SERVIDOR, "'Idempotency-Key': chave }", "'Idempotency-Key': chave + vez }"],
  ['passa do teto do lote', EPISODIO_SERVIDOR, 'Math.min(TOGETHER, o.limit - inBatch)', 'TOGETHER'],
  ['a rodada lenta não para', EPISODIO_SERVIDOR, ' && Date.now() - nowMs < TIME_BUDGET_MS', ''],
  ['sem pausa entre envios', EPISODIO_SERVIDOR, 'const PAUSE_MS = 700', 'const PAUSE_MS = 1'],
  ['o ensaio seco chama o modelo', EPISODIO_SERVIDOR, "if (o.mode === 'dry') return { email: null, escolha: null }", ''],
  ['a resposta traz o endereço', EPISODIO_SERVIDOR, 'user: a.c.id.slice(0, 8)', 'user: a.c.email'],
  ['o evento guarda o endereço', EPISODIO_SERVIDOR, 'sent_by: o.sentBy }', 'sent_by: o.sentBy, to: a.c.email }'],
  ['o botão leva qualquer um à história', EPISODIO_SERVIDOR, "completedFilmRows(admin, FILM_COLUMNS).eq('id', filmId).eq('user_id', userId).maybeSingle()", "completedFilmRows(admin, FILM_COLUMNS).eq('id', filmId).maybeSingle()"],
  ['a linha guardada de outro filme abre', EPISODIO_SERVIDOR, ".eq('user_id', userId).eq('session_id', filmId).maybeSingle()", '.maybeSingle()'],
  ['o episódio abre solto, sem o filme de origem', EPISODIO_SERVIDOR, 'parentVideoId: filme.id, ', ''],
  ['abre na tela antiga', EPISODIO_SERVIDOR, "`/create/film${link.slice(link.indexOf('?'))}&", "`/studio${link.slice(link.indexOf('?'))}&"],
  ['abre um filme que o saldo não paga', EPISODIO_SERVIDOR, 's <= alvo && custo(motor, s) <= credits', 's <= alvo'],
  ['abre um filme maior que o de antes', EPISODIO_SERVIDOR, 's <= alvo && custo(motor, s) <= credits', 'custo(motor, s) <= credits'],
  ['a língua do filme se perde no botão', EPISODIO_SERVIDOR, "language: narrationLanguage(s?.language) ?? linguaDaNarracao(undefined, filme.script ?? ep.line, true).language", "language: 'en'"],
  ['deslogada, a porta perde o episódio', PORTA, '`${EPISODE_DOOR}${req.nextUrl.search}`', 'EPISODE_DOOR'],
  ['a porta quebra com o banco fora', PORTA, '    return vai(`/library?v=${filmId}`)\n  }\n}', '    throw e\n  }\n}'],
  ['o clique do robô conta como gente', PORTA, 'bot: !ua || ROBO.test(ua)', 'bot: false'],
  ['só as primeiras 1.000 linhas', 'lib/supabase/readAll.ts', 'if (data.length < POSTGREST_PAGE_SIZE) return', 'if (data.length <= POSTGREST_PAGE_SIZE) return', 'grande'],
  ['o escritor não confere se já escreveu', ESCRITOR, "if (jaTem && jaTem !== 'antiga') return jaTem", ''],
]

await provar({ casos, contraprovas: process.env.SO_LIMPA ? [] : CONTRAPROVAS })
