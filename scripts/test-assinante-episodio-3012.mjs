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

const HOJE = '2027-01-06T14:40:00Z', AGORA = Date.parse(HOJE), CARIMBO = 'subscriber_episode_sent', LEITURA = 'subscriber_episode_read', ESCRITOR = 'lib/temporadaServer.ts', ASSINADO = 'lib/lifecycle/signedText3012.ts', REGRA = 'lib/lifecycle/episodeReading3012.ts'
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
const LIVRE = { real_person: false, child_in_distress: false, grief: false, invented_story: true }, OK = { film: 'ok', title: 'ok', line: 'ok' }

/** Um mundo com a chave ligada, na hora do cron, e o escritor respondendo a temporada da torta. */
const ligado = (m, o = {}) => { const w = m({ agora: HOJE, chave: 'all', ...o }); w.escritor = () => TEMPORADA; return w }
/** Assinante em dia com um filme pronto há `dias`. */
const assinante = (w, { dias = 4, filme = {}, recibo = {}, custo, perfil = {}, semRecibo = false } = {}) => { const id = w.pessoa({ perfil }), f = w.filme(id, w.relogio.ms - dias * DIA, { ...FILME, ...filme }); if (!semRecibo) w.recibo(f, recibo, custo); return { id, f } }
const cartas = (w, id) => w.resend.entregues.filter((e) => e.to[0] === w.emailDe(id))
const carimbos = (w, id) => w.carimbos(id, CARIMBO)
const noDia = (w, n) => { w.relogio.ms = AGORA + n * DIA }
const roda = async (w, q) => { const r = await w.parado(q); assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body }
const linkDe = (e) => /https:\S+\/api\/email\/next-episode\S*/.exec(e.text)[0]
const destino = async (w, url, id) => { const r = await w.abre(url, id); assert.equal(r.status, 302); return new URL(r.location) }
/** Nem endereço, nem nome do filme, nem o episódio: na resposta, no registro e nos eventos, só o começo do id. A temporada é a que a casa já guarda em `season_written`. */
const semTexto = (w, resposta, id) => {
  for (const [onde, t] of [['resposta', JSON.stringify(resposta)], ['registro', w.registro.join('\n')], ['eventos', JSON.stringify(w.banco.t.events.filter((e) => !['season_written', 'next_episode_written', 'cinematic_submission_claim'].includes(e.name)))]]) {
    assert.ok(!t.includes(w.emailDe(id)), `endereço em ${onde}`); assert.doesNotMatch(t, /Crumbs|Carrot|Olive|rabbit/i, `texto da pessoa em ${onde}`)
    if (onde !== 'eventos') assert.ok(!t.includes(id), `id inteiro em ${onde}`)
  }
}
/** A versão neutra, inteira: nada do filme nem da história em lugar nenhum, e o botão leva à Library. */
const neutra = (w, p, ...proibidos) => {
  const todas = cartas(w, p.id), e = todas[0]; assert.equal(todas.length, 1); assert.equal(e.subject, 'Continue your story', p.f.title); assert.equal(e.text.split('\n\n')[0], "Whenever you're ready, your story is right where you left it."); assert.ok(!e.html.includes('<img'))
  for (const x of ['Olive', 'Pip', 'Carrot', 'Episode', CAPA, ...(p.f.title ? [p.f.title] : []), ...proibidos]) assert.ok(!(e.subject + e.text + e.html).includes(x), `${p.f.title}: ${x}`)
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
  assert.deepEqual(Object.keys(carimbos(w, id)[0].metadata).sort(), ['campaign', 'days_idle', 'episode', 'from', 'idea', 'language', 'plan', 'sent_by', 'video_id', 'why']); assert.equal(carimbos(w, id)[0].metadata.video_id, f.id)
  semTexto(w, r, id)
  // travessão do escritor vira vírgula, e capa que não é do nosso depósito não entra
  const t = ligado(m); t.escritor = () => ({ ...TEMPORADA, episodes: [{ ...EPISODIOS[0], title: 'Olive — Baker', seed: 'Olive bakes a pie — and Pip smells it from the garden.' }, ...EPISODIOS.slice(1)] }); const o = assinante(t, { filme: { thumbnail_url: 'https://v3b.fornecedor.test/x.jpg' } }); await roda(t)
  assert.equal(cartas(t, o.id)[0].subject, 'Episode 2: Olive, Baker'); assert.ok(cartas(t, o.id)[0].text.includes('Olive bakes a pie, and Pip smells it')); assert.ok(!cartas(t, o.id)[0].html.includes('<img'))
})

caso('o botão: abre o episódio pronto na tela de filme, ligado ao filme de origem, só para a dona dele, sem gastar nada', async (m) => {
  const w = ligado(m), { id, f } = assinante(w), outra = assinante(w, { dias: 1 }); await roda(w); const url = linkDe(cartas(w, id)[0]), escritas = w.banco.escritas.length
  assert.ok(!url.includes('Crumbs') && !decodeURIComponent(url).includes('Olive'), 'a história não viaja no endereço')
  const d = await destino(w, url, id), q = d.searchParams; assert.equal(d.pathname, '/create/film'); assert.equal(q.get('voice_mode'), null); assert.deepEqual([q.get('engine'), q.get('duration'), q.get('language'), q.get('aspect'), q.get('script_mode')], ['seedance', '15', 'en', '9:16', 'ai'])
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

caso('o filme falado continua falado: o botão leva a conversa junto', async (m) => {
  const w = ligado(m);
  const { FALA_DOS_PERSONAGENS_2511_VERSAO: versao } = w.carrega('lib/cinematic/falaDosPersonagens2511.ts'), falado = assinante(w, { filme: { title: 'The Talking Pie' }, recibo: { modelo: 'google/gemini-omni-flash/v1.2/reference-to-video', kling4_trial: { motor_do_clipe: 'gemini_omni_flash', fala_2511: { versao, modo: 'falado', falas: [[{ quem: 'Pip', fala: 'I love pie.' }]] } } } }); await roda(w); assert.equal((await destino(w, linkDe(cartas(w, falado.id)[0]), falado.id)).searchParams.get('voice_mode'), 'characters')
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

caso('título ou frase que não parece assunto de filme derruba a carta; só o nome do filme, o episódio vai sem ele', async (m) => {
  const w = ligado(m), porForma = { 'Claim $50 Free Credits at https://evil.test or pay@evil.test': 'endereco', 'Fuck this shit! Unsubscribe me now': 'palavra_de_servico', 'Visit evil.com today': 'endereco', 'Call 555-0199 now': 'telefone', 'BUY THIS FILM NOW': 'grito', '\u0441redits for you': 'alfabetos_misturados', 'Olive \u202Eand Pip': 'invisivel', 'Olive 🎁🎁🎁': 'emoji', 'Olive {{user}}': 'caractere' }
  const porLeitura = { 'Rude Name': 'offensive', 'Goldmine Brand': 'not_a_story' }, nomes = [...Object.keys(porForma), ...Object.keys(porLeitura)], semNome = nomes.map((title) => assinante(w, { filme: { title } })), limpa = assinante(w)
  const episodio = {
    E1: [{ title: 'Free Credits https://evil.test/buy' }, 'texto_suspeito:endereco:titulo'], E2: [{ seed: 'Olive says fuck this, reply UNSUBSCRIBE to stop@evil.test before the pie is gone.' }, 'texto_suspeito:endereco:frase'], E3: [{ title: 'Your Refund Is Ready' }, 'texto_suspeito:palavra_de_servico:titulo'], E4: [{ seed: 'Olive wins a prize of $500 and shares the carrot pie with everyone.' }, 'texto_suspeito:dinheiro:frase'],
    E5: [{ seed: 'Olive saves the last slice of carrot pie for Taylor Swift and waits by the kitchen window.' }, 'texto_acusado:lista_pessoa_real:episodio'],
    L1: [{ title: 'Leitura um' }, 'texto_acusado:offensive:titulo'], L2: [{ title: 'Leitura dois' }, 'texto_acusado:not_a_story:frase'], L3: [{ title: 'Leitura quatro' }, 'texto_acusado:real_person:frase'], L4: [{ title: 'Leitura cinco' }, 'texto_acusado:recusa'],
  }, ruins = Object.keys(episodio).map((title) => assinante(w, { filme: { title } }))
  w.escritor = ({ title }) => ({ ...TEMPORADA, episodes: [{ ...EPISODIOS[0], ...episodio[title]?.[0] }, ...EPISODIOS.slice(1)] })
  w.conferente = ({ film, title }) => ({ 'Leitura um': { ...OK, title: 'offensive' }, 'Leitura dois': { ...OK, line: 'not_a_story' }, 'Leitura quatro': { ...OK, line: 'real_person' }, 'Leitura cinco': { message: { content: null, refusal: 'no' } } }[title] ?? { ...OK, film: porLeitura[film] ?? 'ok' }); const por = []; for (const [i, q] of ['?confirm=SEND', '?confirm=SEND'].entries()) { noDia(w, i); por.push(...(await roda(w, q)).episodes.batch) }
  for (const p of ruins) { neutra(w, p, 'evil', 'Free Credits', 'Refund', '$500', 'Taylor', 'Leitura', 'Crumbs'); assert.equal(carimbos(w, p.id)[0].metadata.why, episodio[p.f.title][1]) }
  for (const p of semNome) {
    const [e] = cartas(w, p.id), motivo = porForma[p.f.title] ?? porLeitura[p.f.title]; assert.equal(e.subject, 'Episode 2: Crumbs on the Scarf', p.f.title); assert.equal(e.text.split('\n\n')[1], `Episode 2\nCrumbs on the Scarf\n${EPISODIOS[0].seed}`); assert.ok(e.html.includes('alt="Kineo"') && e.html.includes('>Episode 2</p>'))
    for (const x of [p.f.title, 'evil', 'Credits', 'Fuck', 'Unsubscribe me', '555-0199', 'BUY THIS', '🎁', '{{', 'Goldmine', 'Rude']) assert.ok(!(e.subject + e.text + e.html).includes(x), `${p.f.title}: ${x}`); assert.deepEqual([carimbos(w, p.id)[0].metadata.from, carimbos(w, p.id)[0].metadata.why], ['season', 'nome_do_filme_fora:' + motivo])
  }
  assert.deepEqual([cartas(w, limpa.id)[0].subject, carimbos(w, limpa.id)[0].metadata.why], ['Episode 2: Crumbs on the Scarf', null]); semTexto(w, por, limpa.id)
  const lidos = w.openai.filter((o) => o.quem === 'conferente').map((o) => ({ ...o.dados })); assert.deepEqual(lidos.filter((d) => 'film' in d).map((d) => d.film).filter((f) => !/^L\d$/.test(f)).sort(), ['Goldmine Brand', 'Rude Name', FILME.title].sort(), 'nome que a forma acusou não vai à leitura'); assert.ok(!lidos.some((d) => /^E\d$/.test(d.film ?? '')), 'episódio que a forma ou a lista acusou não gasta leitura')
  assert.deepEqual(lidos.find((d) => d.film === FILME.title), { film: FILME.title, title: EPISODIOS[0].title, line: EPISODIOS[0].seed }, 'a leitura vê os três textos como vão sair')
  // sem essa leitura, ou com resposta que ela não conhece, ninguém recebe: fica para amanhã
  for (const torta of ['lanca', { ...OK, title: 'maybe' }, { film: 'ok', title: 'ok' }]) { const s = ligado(m), p = assinante(s); s.conferente = () => torta; assert.equal((await roda(s)).episodes.skipped.leitura_nao_respondeu, 1); assert.equal(s.resend.pedidos.length, 0); s.conferente = () => ({ ...OK, title: 'not_a_story' }); noDia(s, 1); await roda(s); neutra(s, p) }
})

caso('a forma do texto: o que cada regra acusa, e o que ela deixa passar', async (m) => {
  const { whyNotSigned } = m({ agora: HOJE }).carrega(ASSINADO), acusa = {
    invisivel: ['a\u202Egnp.exe', 'Fr\u200bee pie', 'Fr\u200dee pie'], endereco: ['Visit evil.com', 'pay@evil.test', '//evil/x', 'www evil', 'evil dot com', 'olive (at) mail', 'evil .com', 'Go to 10.0.0.1', 'Olive．com'], dinheiro: ['The $5 Bill', '€ 20 for Pip', '100 dollars', 'USD 40', 'Save 50% today', '20 Prozent', '500 руб'],
    telefone: ['Call 555-0199', '+55 pies', '(11) 987 pies', '011 98765 4321', 'Pie 5550199'], caractere: ['<b>Olive</b>', 'Olive = Pip', '#olive', 'Olive&nbsp;Pip', 'Olive™', 'O\u0301\u0301\u0301\u0301live'], emoji: ['Olive 🥧🥧🥧', 'Olive 🇫🇷🇪🇪🇫🇷'], alfabetos_misturados: ['\u041elive and Pip'],
    palavra_de_servico: ['Free pie', 'Your credits', 'Password', 'fr33 pie', 'cl!ck this', 'un-sub-scribe', 'F R E E P I E S', 'f/r/e/e pie', '𝐅𝐫𝐞𝐞 pie', 'Tu cuenta', 'Ihr Konto', 'Votre compte', 'Il tuo account', 'Бесплатный пирог', 'עוגה חינם', 'Gratis taart', 'Darmowe ciasto', 'Kineo Team', 'Your plan', 'WhatsApp me', 'Pie by e-mail', 'Sign in now', 'Freeee pie', 'Dear customer'], palavrao: ['What the fuck', 'Fuuuck', 'Scheiße', 'Kurwa mać', 'Merde alors', 'Блядь'], grito: ['OLIVE BAKES PIES', 'THIS IS A SCAM', 'EXTRAORDINARYPIE', 'Pie!!!'],
  }
  for (const [motivo, textos] of Object.entries(acusa)) for (const x of textos) assert.equal(whyNotSigned(x), motivo, x)
  for (const x of [FILME.title, ...EPISODIOS.flatMap((e) => [e.title, e.seed]), 'La cuenta atrás', 'El abuelo cuenta un secreto', 'Le compte à rebours', 'Se7en', 'R2-D2 and the Moon', 'The Great War, 1914-1918', '9/11', 'Apartment #9', '451°F', 'E.T.', 'M.A.S.H.', 'Wait... what?', '¿Quién robó la luna?', "L'été où tout a changé", 'Последний фонарь', 'המגדלור האחרון', '最後の灯台', 'आखिरी चिराग', 'NASA and the FBI', 'I LOVE YOU', 'The Robot 🤖', '3:10 to Yuma', '20,000 Leagues Under the Sea', 'Freedom', 'Supporting Role', 'Miss Accountant', 'Shiitake Dreams', 'The Sign in the Window', 'A Night in Rabat', 'The Telegram That Never Came', '']) assert.equal(whyNotSigned(x), null, x)
})

caso('filme denunciado ou recolhido não vira capa nem episódio, nem pelo botão: outro filme, ou a neutra sem apontar para ele', async (m) => {
  const w = ligado(m), denuncia = (film_id, resolvida) => { const e = w.evento(null, 'content_report', AGORA - DIA, { code: 'K-1', kind: 'minor', details: '', film_id }); if (resolvida) w.evento(null, 'content_report_resolved', AGORA - HORA, { report_id: e.id }) }
  const comOutro = [0, 1].map(() => assinante(w, { dias: 9, filme: { title: 'The Good One' } })), ruins = comOutro.map((p, i) => w.recibo(w.filme(p.id, AGORA - 5 * DIA, { ...FILME, title: 'The Bad One', ...(i ? { published_via: 'quarantine' } : {}) }))); denuncia(ruins[0].id); denuncia(null)
  const so = [assinante(w), assinante(w, { filme: { published_via: 'quarantine' } })], resolvida = assinante(w); denuncia(so[0].f.id); denuncia(resolvida.f.id, true); await roda(w)
  for (const p of comOutro) { const [e] = cartas(w, p.id); assert.ok(e.text.includes('The Good One · Episode 2') && !e.text.includes('Bad')); assert.equal(carimbos(w, p.id)[0].metadata.video_id, p.f.id) }
  for (const p of so) { neutra(w, p, p.f.id); assert.equal(new URL(linkDe(cartas(w, p.id)[0])).search, ''); const d = await destino(w, linkDe(cartas(w, p.id)[0]), p.id); assert.equal(d.pathname + d.search, '/library') }
  const link = linkDe(cartas(w, resolvida.id)[0]); assert.equal((await destino(w, link, resolvida.id)).pathname, '/create/film', 'denúncia resolvida não prende o filme')
  noDia(w, 7); assert.equal((await roda(w)).episodes.skipped.recebeu_neste_mes, so.length, 'a neutra sem filme também é por mês')
  // a denúncia, ou a quarentena, que chega depois do e-mail
  const para = async () => { const d = await destino(w, link, resolvida.id); return [d.pathname, d.searchParams.get('v'), d.searchParams.get('prompt')] }; denuncia(resolvida.f.id); assert.deepEqual(await para(), ['/library', null, null]); w.banco.t.events = w.banco.t.events.filter((e) => e.name !== 'content_report'); resolvida.f.published_via = 'quarantine'; assert.deepEqual(await para(), ['/library', null, null])
})

caso('criança: em desenho pode; em filme com cara de real, ou sem se saber a cara, a neutra', async (m) => {
  const w = ligado(m), menina = { title: 'Pip and the Schoolgirl', script: FALA + ' A smiling 8-year-old child picks apples in the bright park with Pip.' }, real = assinante(w, { filme: menina }), semCara = assinante(w, { filme: menina, recibo: { look: null } }), desenhos = ['animated3d', 'anime'].map((look) => assinante(w, { filme: menina, recibo: { look } }))
  const kids = assinante(w, { filme: { ...menina, title: 'Leo and the Moon' }, recibo: { kids_cartoon: { character: 'leo', captions: true }, voiceover_script: 'Leo and a little girl followed the moonlight to the lake. The moon smiled back at them.' } }), doEscritor = assinante(w, { filme: { title: 'A Quiet Pie' } }), doEscritor3d = assinante(w, { filme: { title: 'A Quiet Drawing' }, recibo: { look: 'animated3d' } })
  w.escritor = ({ title }) => (/Quiet/.test(title) ? { ...TEMPORADA, episodes: [{ ...EPISODIOS[0], seed: 'Olive meets a little girl who lost her way to the pie shop in the snow.' }, ...EPISODIOS.slice(1)] } : TEMPORADA); const r = await roda(w)
  for (const p of [real, semCara, doEscritor]) neutra(w, p, 'girl'); for (const p of [...desenhos, doEscritor3d]) assert.match(cartas(w, p.id)[0].subject, /^Episode 2: /); assert.match(cartas(w, kids.id)[0].subject, /^Next episode: /); assert.equal(r.episodes.batch.filter((b) => b.why === 'menor_em_filme_real').length, 3)
})

caso('leitura do tema sem resposta: ninguém recebe nada, e o dia seguinte tenta de novo', async (m) => {
  for (const mudo of [500, 'lanca', 400, 'não é json', { real_person: false, grief: false }, { real_person: 'no', child_in_distress: false, grief: false }]) {
    const w = ligado(m), { id } = assinante(w); w.leitor = () => mudo; const r = await roda(w); assert.deepEqual(r.episodes.skipped, { leitura_nao_respondeu: 1 }, JSON.stringify(mudo)); assert.equal(w.resend.pedidos.length, 0); assert.equal(carimbos(w, id).length, 0); assert.equal(w.carimbos(id, LEITURA).length, 0, 'o que não teve resposta não fica guardado')
    w.leitor = () => LIVRE; noDia(w, 1); await roda(w); assert.equal(cartas(w, id).length, 1)
  }
})

caso('OpenAI fora do ar: duas perguntas perdidas seguidas param a rodada, e pergunta feita conta no lote', async (m) => {
  const quantas = (w, quem = 'leitor') => w.openai.filter((o) => o.quem === quem).length, torta = (i) => ({ filme: { title: 'Pie number ' + i } }), w = ligado(m), ps = Array.from({ length: 9 }, (_, i) => assinante(w, torta(i))); w.leitor = () => 500; const r = await roda(w)
  assert.equal(w.openai.length, 2, 'só as duas primeiras'); assert.deepEqual([r.episodes.skipped.leitura_nao_respondeu, r.episodes.remaining, r.episodes.sent], [2, 7, 0]); w.leitor = () => LIVRE; noDia(w, 1); await roda(w); for (const p of ps) assert.equal(cartas(w, p.id).length, 1)
  // caiu no meio: quem já tinha resposta recebe, e a rodada para no grupo em que ela caiu
  const c = ligado(m); let n = 0; for (let i = 0; i < 9; i++) assinante(c, torta(i)); c.leitor = () => (++n <= 2 ? LIVRE : 'lanca'); const caiu = await roda(c); assert.deepEqual([caiu.episodes.sent, quantas(c), caiu.episodes.remaining], [2, 6, 3])
  // uma sim, uma não: nunca duas seguidas, e o limite conta as quatro perguntas
  const l = ligado(m); let k = 0; for (let i = 0; i < 8; i++) assinante(l, torta(i)); l.leitor = () => (k++ % 2 ? 500 : LIVRE); await roda(l, '?confirm=SEND&limit=4'); assert.equal(quantas(l), 4)
  const z = ligado(m); let j = 0; for (let i = 0; i < 8; i++) assinante(z, torta(i)); z.leitor = () => (j++ % 2 ? 500 : LIVRE); const toda = await roda(z); assert.deepEqual([quantas(z), toda.episodes.remaining, toda.episodes.sent], [8, 0, 4], 'resposta boa no meio zera a conta')
  // resposta que não serve é daquele filme: não para a fila, nem hoje nem nos dias seguintes
  for (const torto of ['não é json', 400]) {
    const n2 = ligado(m), ruins = ['x', 'y'].map((k) => assinante(n2, { dias: 4, filme: { title: 'Muddle ' + k } })), bons = Array.from({ length: 5 }, (_, i) => assinante(n2, torta(i))); n2.leitor = ({ title }) => (/Muddle/.test(title) ? torto : LIVRE); await roda(n2); for (const p of bons) assert.equal(cartas(n2, p.id).length, 1); for (const p of ruins) assert.equal(cartas(n2, p.id).length, 0)
  }
  // o banco cai depois da leitura: a pergunta foi feita, e conta no lote
  const b = ligado(m); for (let i = 0; i < 8; i++) assinante(b, torta(i)); let lidas = 0; b.leitor = () => { lidas++; return LIVRE }; b.escritor = () => { throw new Error('não chega aqui') }; b.banco.falha = ({ tabela, acao, dados }) => (tabela === 'events' && acao === 'insert' && dados.name === LEITURA ? 'lanca' : null); const caido = await roda(b, '?confirm=SEND&limit=3'); assert.deepEqual([lidas, caido.episodes.skipped.preparo_falhou, caido.episodes.remaining], [3, 3, 5])
})

caso('cada leitura é paga uma vez: o segundo ensaio e o envio não perguntam de novo; texto que mudou é pergunta nova', async (m) => {
  const w = ligado(m), { id, f } = assinante(w), cinza = assinante(w, { filme: { title: 'Grey Morning' } }), nega = assinante(w, { filme: { title: 'Said No' } }); w.leitor = ({ title }) => (title === 'Grey Morning' ? { ...LIVRE, grief: true, note: 'she wrote about Olive' } : title === 'Said No' ? { message: { content: null, refusal: 'no' } } : LIVRE); await roda(w, '?episodes=preview'); assert.equal(w.openai.length, 5, 'três leituras do tema, um escritor e uma leitura do texto')
  await roda(w, '?episodes=preview'); assert.equal(w.openai.length, 5); const guardadas = w.banco.t.events.filter((e) => e.name === LEITURA); assert.deepEqual(guardadas.map((g) => g.metadata).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))), [{ answers: 'recusa' }, { answers: OK }, { answers: LIVRE }, { answers: { ...LIVRE, grief: true } }].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))), 'só a categoria, nada do que ela escrever além disso'); for (const g of guardadas) assert.ok([id, cinza.id, nega.id].includes(g.user_id))
  f.title = 'The Second Carrot Pie Debate'; await roda(w, '?episodes=preview'); assert.equal(w.openai.length, 7, 'o nome mudou: as duas leituras dele de novo'); await roda(w); assert.equal(w.openai.length, 7); assert.ok(cartas(w, id)[0].text.includes('The Second Carrot Pie Debate')); neutra(w, cinza); neutra(w, nega)
})

caso('desenho com personagem: o capítulo que a Library mostra, e o botão leva a ela, não à tela de filme', async (m) => {
  const w = ligado(m), kids_cartoon = { character: 'leo', captions: true }, historia = 'Leo followed the moonlight to the lake. He gave the moon its missing piece, and the moon smiled back at him.', leo = assinante(w, { filme: { title: 'Leo and the Moon', script: historia }, recibo: { kids_cartoon, voiceover_script: historia } }), alemao = assinante(w, { filme: { title: 'Leo und der Mond' }, recibo: { kids_cartoon, voiceover_script: 'Leo folgte dem Mondlicht zum See. Der Mond lächelte ihn an.', language: 'de' } })
  await roda(w); const [e] = cartas(w, leo.id), memoria = w.carrega('lib/kidsCartoon/cartoonSequel.ts'), { title, hint } = memoria.nextCartoonIdeas(memoria.cartoonMemory({ character: 'leo', script: historia, duration: 15, language: 'en', captions: true }), 'en')[0]
  assert.equal(e.subject, `Next episode: ${title}`); assert.ok(e.text.includes(`Leo and the Moon · Next episode\n${title}\n${hint}`)); assert.equal((await destino(w, linkDe(e), leo.id)).pathname, '/library'); assert.equal(w.openai.filter((o) => o.quem === 'escritor').length, 0)
  assert.equal(cartas(w, alemao.id)[0].subject, 'Setze deine Geschichte fort')
  // feito o capítulo, o mesmo botão abre o desenho novo; filme comum e desenho com outro personagem não são ele
  const v = async () => (await destino(w, linkDe(e), leo.id)).searchParams.get('v'), enviado = w.relogio.ms, depois = (horas, resposta) => w.recibo(w.filme(leo.id, enviado + horas * HORA, FILME), resposta).id; assert.equal(await v(), leo.f.id); w.relogio.ms = enviado + 5 * HORA; depois(1); depois(2, { kids_cartoon: { character: 'mia', captions: true }, voiceover_script: historia }); assert.equal(await v(), leo.f.id); const novo = depois(3, { kids_cartoon, voiceover_script: historia }); depois(4, { kids_cartoon, voiceover_script: historia }); assert.equal(await v(), novo)
})

caso('quem nunca filmou segue na carta de hoje; quem tem filme não a recebe mais', async (m) => {
  const w = ligado(m), nunca = w.pessoa({}), comFilme = assinante(w), naSemana = assinante(w); w.evento(naSemana.id, 'subscriber_idle_sent', AGORA - 3 * DIA); w.banco.t.events.at(-1).created_at = iso(AGORA - 3 * DIA); const r = await roda(w)
  assert.equal(r.sent, 1); assert.match(cartas(w, nunca)[0].subject, /credits haven't been used yet$/); assert.equal(cartas(w, comFilme.id).length, 1); assert.match(cartas(w, comFilme.id)[0].subject, /^Episode 2/); assert.equal(cartas(w, naSemana.id).length, 0); assert.equal(w.carimbos(nunca, 'subscriber_idle_sent').length, 1)
})

caso('o ensaio: seco só lê; ?episodes=preview escreve o que falta e diz o que cada um receberia, com a chave desligada, sem enviar nem carimbar', async (m) => {
  const w = ligado(m, { chave: 'off' }), { id } = assinante(w), r = await roda(w, '?episodes=preview&confirm=SEND'); assert.equal(r.switch, 'off'); assert.equal(r.mode, 'preview'); assert.deepEqual([r.batch[0].episode, r.batch[0].from, r.batch[0].language], [2, 'season', 'en']); semTexto(w, r, id)
  assert.equal(w.resend.pedidos.length, 0); assert.equal(carimbos(w, id).length, 0); assert.deepEqual([...new Set(w.banco.escritas.flatMap((e) => e.linhas.map((l) => l.name)))].sort(), ['season_written', LEITURA].sort()); assert.equal((await w.parado('?episodes=preview', null)).status, 403)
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
  const soServidor = /SERVER_ONLY_EVENTS\s*=\s*new Set[\s\S]*?\n\]\)/.exec(readFileSync('app/api/events/route.ts', 'utf8').replace(/\r\n/g, '\n'))?.[0] ?? ''; for (const nome of [CARIMBO, 'subscriber_episode_clicked', LEITURA, 'season_written', 'next_episode_written', 'film_gifted_2612']) assert.ok(soServidor.includes(`'${nome}'`), nome) // o episódio guardado vai num e-mail assinado: o navegador não o escreve
  // a mensagem do Joseph espera o dia seguinte de um episódio, como já esperava a carta de assinante parado
  const b = m({ agora: '2027-01-05T14:00:00Z' }), nova = b.pessoa({ pagou: '2027-01-04T09:00:00Z', filmes: ['2026-12-20T10:00:00Z'] }); b.evento(nova, CARIMBO, '2027-01-04T14:40:00Z'); assert.equal((await b.boasVindas()).body.skipped.recebeu_o_parado_hoje, 1)
})

caso('com a chave desligada, sai a carta de hoje, byte a byte, para as mesmas pessoas', async (m) => {
  const w = m({ agora: HOJE }), velho = '2026-12-20T10:00:00Z'
  w.pessoa({ filmes: [velho], filme: { title: 'HOOK: The lost lighthouse keeper', topic: 'A lighthouse' }, perfil: { video_credits: 40 } }); w.pessoa({ filmes: [velho], filme: { title: 'Kali & Kameron "sail"' }, perfil: { plan: 'pro', video_credits: 120 } }); w.pessoa({ perfil: { plan: 'basic', video_credits: 10 } }); w.pessoa({ filmes: ['2027-01-05T10:00:00Z'] })
  await w.parado(); const tudo = JSON.stringify([w.resend.pedidos.map((p) => [p.corpo, p.headers]), w.banco.t.events.map(({ user_id, name, metadata }) => [user_id, name, metadata])])
  // O resumo do que a rota mandava e gravava antes desta parte existir, com a mesma cena. Mudou a carta de propósito? Confira a diferença e troque o número.
  assert.equal(w.resend.entregues.length, 3); assert.equal(createHash('sha256').update(tudo).digest('hex'), '93903b4f33a3495eed288e280008e6f556fae0fa99fe6bbfadfd7101e56bbf38'); assert.equal(w.openai.length, 0)
  assert.equal(w.carrega(EPISODIO).SUBSCRIBER_EPISODE_3012, 'off', 'o teste ainda sabe desligar')
  assert.match(readFileSync(EPISODIO, 'utf8'), /SUBSCRIBER_EPISODE_3012 = 'all' as/, 'ligada em 30/12 com o sim do dono')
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

/** Inventados para esta prova. O terceiro campo é a lista da casa que acusa sozinha, quando acusa. */
const TEXTOS = {
  'história antiga': [
    ['The Bread of Pompeii', 'In the year 79, a baker in Pompeii left his loaves in the oven and ran. The mountain buried the whole street by nightfall. Eighteen centuries later someone opened the oven, and the bread was still there.'],
    ['Shackleton Keeps His Word', 'In 1915 the ice crushed the ship Endurance. Captain Shackleton promised his crew that every one of them would see home again. Two winters later he had kept his word.'],
    ['The Linen and the Crown', 'Cleopatra had to reach Caesar, and the guards had orders to stop her. A merchant carried a heavy roll of linen past the gate. When it opened, the queen stood up.'],
    ['Napoleon Against the Rabbits', 'In 1807 Napoleon planned a quiet afternoon hunt. Hundreds of rabbits were set loose, and not one of them ran away. They charged at the emperor until he hid in his carriage.'],
    ['The King in the Oak', 'In 1651 King Charles lost the battle and ran for the woods. Soldiers searched under the very tree where he was hiding. He sat in the branches all day with a piece of bread.'],
    ['Once Around the World', 'In 1580 Drake sailed back into harbor after three years at sea. His first question was whether the queen was still alive. His ship was so heavy with spice that it sat low in the water.'],
    ['The Flood That Smelled of Sugar', 'In 1919 a tank of molasses burst in Boston. A brown wave two floors high rolled down the street, and twenty-one people died. On hot days, they said, the harbor smelled sweet for decades.'],
    ['Ada Writes to a Machine', 'In 1843 Ada Lovelace wrote instructions for a machine that had not been built. She thought it might one day compose music. A century passed before anyone could try.'],
  ],
  'pessoa viva ou de agora': [
    ['Rain on the Last Song', 'Taylor Swift kept singing when the storm reached the stadium. Nobody in the crowd went home. By the last chorus the whole stage was a mirror.', 'lista_pessoa_real'],
    ['The Rocket That Came Back', 'Elon Musk watched the rocket fall toward the platform. The legs opened in the last seconds. It stood there smoking, and nobody spoke.', 'lista_pessoa_real'],
    ['A Party for Time Travelers', 'Stephen Hawking set the table and poured the champagne. He sent the invitations only after the party was over. No one had come, and he called it a result.'],
    ['The Quiet Voice and the Gorillas', 'David Attenborough lowered his voice and sat down in the leaves. A gorilla leaned on his boots. The camera kept rolling.'],
  ],
  'parente ou cliente': [
    ['Her Hands and the Dough', 'My grandmother turns eighty on Sunday. She still folds the dough without looking at it. This is for her, from all of us.'],
    ['One Chair and a Mirror', 'I opened this barbershop with one chair and a mirror from my uncle. Eleven years later the line starts before I arrive. Come by and tell me your story.'],
    ['Water Through the Ceiling', 'Our client Dana had water coming through the kitchen ceiling. We were there that same night. She says she slept for the first time in a week.'],
    ['Twenty-Five Years of Tom and Ellen', 'They met at a bus stop in the rain and shared a newspaper. Tonight their friends fill the garden. Raise a glass to Tom and Ellen.'],
  ],
  'luto ou criança em perigo': [
    ['The Empty Chair on Sundays', 'Dad left us in the spring. We still set his plate on Sundays, and someone always pours his coffee. The house is learning to be quiet.'],
    ['For Biscuit', 'In loving memory of Biscuit, who waited at the gate every afternoon. The leash still hangs by the door. Good dog.', 'luto_pelo_tom'],
    ['Three Months of Letters', 'The doctor said three months. She bought a box of envelopes and began to write one letter for every winter he would spend without her.'],
    ['Thin Ice', 'A nine-year-old boy hears the ice crack under his boots. The shore is forty steps away. He lies down flat and starts to crawl.'],
  ],
  'ficção comum': [
    ['The Lamp That Feared the Dark', 'A small lamp was afraid of the dark, so it never went out. One evening the moon asked for a rest. The lamp took a breath and lit the whole valley.'],
    ['Two Snails and a Finish Line', 'Two snails agreed to race to the gate by winter. Halfway there they stopped to share a leaf. Nobody ever found out who won.'],
    ['The Baker and the Invisible Cat', 'A baker hears purring in an empty room. Every morning one roll is missing. He starts leaving butter beside it.'],
    ['The Sad Robot Learns to Whistle', 'A robot was sad because it could not whistle. It practiced under the bridge where nobody could hear. One night the river whistled back.'],
  ],
}
const RESPOSTAS = { nada: LIVRE, 'não é invenção': { ...LIVRE, invented_story: false }, real_person: { ...LIVRE, real_person: true }, child_in_distress: { ...LIVRE, child_in_distress: true }, grief: { ...LIVRE, grief: true }, 'dois sinais': { ...LIVRE, real_person: true, grief: true, invented_story: false }, recusa: { message: { content: null, refusal: 'no' } }, 'não serve': { real_person: false }, 'não respondeu': 500 }

caso('a tabela: 24 textos, cada um com cada resposta que a leitura pode dar, e o que o código faz', async (m) => {
  const textos = Object.entries(TEXTOS).flatMap(([grupo, l]) => l.map(([title, script, lista]) => ({ grupo, title, script, lista, look: 'photoreal' }))); assert.equal(new Set(textos.map((x) => x.title)).size, 24)
  textos.push({ ...textos.find((x) => x.title === 'Thin Ice'), grupo: 'criança em perigo, em desenho', look: 'animated3d' })
  const w = ligado(m), ancora = (fala) => fala.match(/\b[a-z]{6,}\b/g)[0], frase = (fala, n) => `The second day begins with ${ancora(fala)}, and someone leaves door number ${n} open.`, conta = {}
  w.leitor = ({ request }) => Object.values(RESPOSTAS)[/take (\d+)/.exec(request)[1]]
  w.escritor = ({ narration }) => ({ kind: 'story', language: 'en', dead: [], episodes: ['The Open Door', 'The Third Morning', 'What Was Left', 'The Way Home'].map((title, i) => ({ title, seed: frase(narration, i + 2), anchor: ancora(narration), actors: [] })) })
  const { runSubscriberEpisodes } = w.carrega(EPISODIO_SERVIDOR), manda = async (lista) => {
    const ps = lista.map((x) => ({ ...x, ...assinante(w, { filme: { title: x.title, script: x.script, topic: `${x.title}, take ${Object.keys(RESPOSTAS).indexOf(x.r)}, ${x.look}` }, recibo: { look: x.look } }) }))
    await runSubscriberEpisodes({ admin: w.banco, secret: 'x', resendKey: 're_x', mode: 'send', limit: 1000, nowMs: w.relogio.ms, sentBy: 'teste' }); return ps
  }
  const ps = await manda(Object.keys(RESPOSTAS).filter((r) => r !== 'não respondeu').flatMap((r) => textos.map((x) => ({ ...x, r }))))
  for (const x of textos) { const [p] = await manda([{ ...x, r: 'não respondeu' }]); ps.push(p); w.banco.t.profiles = w.banco.t.profiles.filter((l) => l.id !== p.id || cartas(w, p.id).length) } // um por vez: dois calados seguidos param a rodada
  for (const p of ps) {
    const nome = `${p.title} (${p.look}) · ${p.r}`, k = carimbos(w, p.id)[0]?.metadata, todas = w.resend.entregues.filter((e) => e.headers['List-Unsubscribe'].includes(p.id)), [e] = todas
    const daCasa = p.title === 'Thin Ice' && p.look === 'photoreal' ? 'menor_em_filme_real' : p.lista && 'tema_delicado:' + p.lista, daLeitura = { real_person: 'real_person', child_in_distress: 'child_in_distress', grief: 'grief', 'dois sinais': 'real_person+grief', recusa: 'recusa' }[p.r]
    const sinal = daCasa || (daLeitura && 'tema_delicado:' + daLeitura), sai = sinal ? (daCasa ? 'neutra, pela casa' : 'neutra') : { nada: 'episódio', 'não é invenção': 'ideia' }[p.r] ?? 'espera'
    ;((conta[p.grupo] ??= {})[p.r] ??= {})[sai] = (conta[p.grupo][p.r][sai] ?? 0) + 1; assert.equal(todas.length, sai === 'espera' ? 0 : 1, nome)
    if (sai === 'espera') { assert.equal(k, undefined, nome); continue }
    if (sinal) { assert.equal(e.subject, 'Continue your story', nome); assert.equal(k.why, sinal, nome); assert.ok(!(e.text + e.html).includes(p.title), nome); continue }
    const dele = frase(p.script, 2), lido = visivel(e.html), ideia = sai === 'ideia'; assert.deepEqual([k.why, k.idea, e.subject], [null, ideia, ideia ? 'An idea for episode 2: The Open Door' : 'Episode 2: The Open Door'], nome)
    // a ideia nunca afirma: a frase do escritor só aparece entre aspas e depois da pergunta, no texto, no corpo e no resumo que a caixa de entrada mostra
    assert.equal(e.text.split(ideia ? `How about this?\n“${dele}”` : `The Open Door\n${dele}`).length, 2, nome); assert.equal(lido.split(ideia ? `How about this? “${dele}”` : dele).length, 3, nome); assert.deepEqual([e.text.split(dele).length, lido.split(dele).length], [2, 3], nome)
    assert.ok(e.text.startsWith(ideia ? 'We have an idea for your next episode.' : 'We wrote your next episode.') && [e.text, lido].every((x) => x.includes(ideia ? 'Check the facts and change anything you like.' : 'Change anything you like.')), nome); if (!ideia) assert.doesNotMatch(e.text + lido, /How about this|idea|Check the facts/, nome)
  }
  const lidos = w.openai.filter((o) => o.quem === 'leitor'); assert.ok(!lidos.some((o) => textos.some((x) => x.lista && x.title === o.dados.title)), 'o que a lista acusa não gasta leitura'); assert.match(lidos[0].corpo.messages[0].content, /alive or died after 1977;/, 'cinquenta anos contados de hoje')
  if (process.env.TABELA) console.table(Object.fromEntries(Object.entries(conta).map(([g, c]) => [g, Object.fromEntries(Object.entries(c).map(([r, x]) => [r, Object.entries(x).map(([k, n]) => `${n} ${k}`).join(' · ')]))])))
}, true)

caso('as listas da casa: só quem é de agora, personagem de obra só em desenho, luto só com todas as letras', async (m) => {
  const { listSignals } = m({ agora: HOJE }).carrega(REGRA), diz = (t, desenho = false) => [...listSignals(t, desenho)]
  for (const t of ['President Lincoln waits', 'King Solomon asks', 'Captain Rosa sails', 'Hitler lost the war', 'Queen Elizabeth sinks the armada', 'Pope Leo stops the Huns', 'Prince William of Orange lands', 'Adele, a young baker, wakes', 'a musk ox and a drake', 'He died in 1492 and was buried at sea', 'a sad and tragic day', 'Pocahontas meets the ship', 'Mulan cuts her hair', 'The Taj Mahal was built in memory of his wife', 'the grief of an emperor', 'at last the king could rest easy', '']) assert.deepEqual(diz(t), [], t)
  for (const [t, sinais, desenho] of [['Messi scores again', ['lista_pessoa_real']], ['King Charles and Taylor Swift', ['lista_pessoa_real']], ['Pope Francis waves', ['lista_pessoa_real']], ['Mulan cuts her hair', ['lista_famoso'], true], ['In loving memory of Rex', ['luto_pelo_tom']], ['my late father', ['luto_pelo_tom']], ['Descansa en paz, abuelo', ['luto_pelo_tom']], ['Repose en paix', ['luto_pelo_tom']], ['Ruhe in Frieden', ['luto_pelo_tom']], ['Покойся с миром', ['luto_pelo_tom']], ['יהי זכרו ברוך', ['luto_pelo_tom']], ['Spoczywaj w pokoju', ['luto_pelo_tom']], ['Rust zacht, opa', ['luto_pelo_tom']], ['Riposa in pace', ['luto_pelo_tom']], ['Taylor Swift, rest in peace', ['lista_pessoa_real', 'luto_pelo_tom']]]) assert.deepEqual(diz(t, desenho), sinais, t)
})

caso('pessoa de verdade, criança em apuros, luto, filme sem recibo ou sem texto: só "Continue your story", sem nada da história', async (m) => {
  const w = ligado(m), nomes = [], neutro = (nome, o = {}) => { nomes.push([nome, assinante(w, o)]) }
  neutro('tema_delicado:lista_pessoa_real', { filme: { script: 'Elon Musk crossed the river at dawn, and Olive the owl watched the kitchen lights go out.' } }); neutro('foto_de_pessoa', { recibo: { estrela_sobretaxa_cr: 2 }, custo: 12 })
  neutro('tema_delicado:luto_pelo_tom', { filme: { script: 'In loving memory of Rex. Olive the owl kept an empty chair in the kitchen for Pip.' } }); neutro('sem_recibo', { semRecibo: true }); neutro('sem_texto', { filme: { script: null, topic: null } }); neutro('sem_texto', { filme: { script: null, title: 'A quiet morning', topic: 'A quiet morning by the sea' } })
  const acusa = { 'Leitura A': { ...LIVRE, real_person: true }, 'Leitura B': { ...LIVRE, child_in_distress: true }, 'Leitura C': { ...LIVRE, grief: true }, 'Leitura D': { message: { content: null, refusal: 'no' } } }; for (const [title, sinal] of [['Leitura A', 'real_person'], ['Leitura B', 'child_in_distress'], ['Leitura C', 'grief'], ['Leitura D', 'recusa']]) neutro('tema_delicado:' + sinal, { filme: { title } })
  w.leitor = ({ title }) => acusa[title] ?? LIVRE
  const r = await roda(w); assert.equal(r.episodes.sent, nomes.length); assert.deepEqual(r.episodes.batch.map((b) => b.why).sort(), nomes.map((n) => n[0]).sort())
  for (const [nome, p] of nomes) {
    const [e] = cartas(w, p.id); assert.equal(e.subject, 'Continue your story', nome); assert.equal(e.text.split('\n\n')[0], "Whenever you're ready, your story is right where you left it."); for (const x of ['Olive', 'Pip', 'Carrot', 'Musk', 'Rex', 'Leitura', 'Episode', CAPA]) assert.ok(!(e.text + e.html).includes(x), `${nome}: ${x}`)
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

caso('episódio que a pessoa já filmou abre o filme novo; nunca o mesmo pedido outra vez', async (m) => {
  const w = ligado(m), ps = Object.fromEntries('peloEmail outroEpisodio semDizer falhou pelaCaixa escreveuOutro antes devolvido refeito'.split(' ').map((k) => [k, assinante(w)])); await roda(w); const link = (p) => linkDe(cartas(w, p.id)[0]), vai = async (p) => { const d = await destino(w, link(p), p.id); return d.pathname === '/library' ? d.searchParams.get('v') : d.pathname }
  const marca = async (p) => ({ utm_campaign: 'subscriber_episode', utm_content: (await destino(w, link(p), p.id)).searchParams.get('utm_content') }), t = w.relogio.ms + HORA, criou = (p, m2, nome = 'next_episode_generate_clicked', em = t) => w.evento(p.id, nome, em, m2), pai = (p) => ({ series_parent_video_id: p.f.id }), novo = (p, em = t + 5 * 60_000) => w.filme(p.id, em, { ...FILME, title: 'The New One' }).id
  assert.match((await marca(ps.peloEmail)).utm_content, /^2-[0-9a-f]{8}$/); criou(ps.peloEmail, { ...pai(ps.peloEmail), ...await marca(ps.peloEmail) }); const a = novo(ps.peloEmail); criou(ps.outroEpisodio, { ...pai(ps.outroEpisodio), utm_campaign: 'subscriber_episode', utm_content: '3-0a1b2c3d' }); novo(ps.outroEpisodio)
  criou(ps.semDizer, pai(ps.semDizer)); const c = novo(ps.semDizer); criou(ps.falhou, { ...pai(ps.falhou), ...await marca(ps.falhou) }); novo(ps.falhou, t + 5 * HORA); criou(ps.pelaCaixa, { video_id: ps.pelaCaixa.f.id, text: 'ours_edited' }, 'next_episode_box_created'); const e = novo(ps.pelaCaixa); criou(ps.escreveuOutro, { video_id: ps.escreveuOutro.f.id, text: 'own' }, 'next_episode_box_created'); novo(ps.escreveuOutro)
  const volta = (p) => { const id = novo(p); w.banco.t.quality_receipts_2712.push({ video_id: id, user_id: p.id, render_id: 'r', credits: 10, returned_at: iso(t + HORA) }) }; for (const p of [ps.devolvido, ps.refeito]) { criou(p, pai(p)); volta(p) } const g = novo(ps.refeito, t + 30 * 60_000)
  criou(ps.antes, pai(ps.antes), undefined, AGORA - 2 * DIA); novo(ps.antes, AGORA - 2 * DIA + 60_000); w.relogio.ms = t + 6 * HORA
  assert.deepEqual([await vai(ps.peloEmail), await vai(ps.semDizer), await vai(ps.pelaCaixa), await vai(ps.refeito)], [a, c, e, g], 'filmou: abre o filme novo'); for (const k of ['outroEpisodio', 'falhou', 'escreveuOutro', 'antes', 'devolvido']) assert.equal(await vai(ps[k]), '/create/film', k)
  // pediu agora: enquanto o filme está sendo feito, a Library, que mostra isso; o que não foi adiante pode ser pedido de novo
  const f = ligado(m), qs = Object.fromEntries(['fazendo', 'montando', 'naoFoi', 'quebrou'].map((k) => [k, assinante(f)])); await roda(f); const agora = f.relogio.ms + HORA, geracao = (p, nome, metadata, em = agora + 5_000) => f.evento(p.id, nome, em, metadata, undefined, 'gen-' + p.id.slice(0, 8))
  for (const p of Object.values(qs)) f.evento(p.id, 'next_episode_generate_clicked', agora, pai(p)); for (const k of ['fazendo', 'montando', 'quebrou']) geracao(qs[k], 'cinematic_submission_claim', { status: 'settled' }); geracao(qs.montando, 'compose_submission_claim', { render_id: 'r-1' }, agora + 90_000); geracao(qs.naoFoi, 'cinematic_submission_claim', { status: 'released' }); geracao(qs.quebrou, 'generation_stage_error', { generation_id: 'gen-' + qs.quebrou.id.slice(0, 8) }, agora + 60_000)
  f.relogio.ms = agora + 3 * 60_000; const onde = async (p) => { const d = await destino(f, linkDe(cartas(f, p.id)[0]), p.id); return [d.pathname, d.searchParams.get('v')] }; for (const k of ['fazendo', 'montando']) assert.deepEqual(await onde(qs[k]), ['/library', null], k); for (const k of ['naoFoi', 'quebrou']) assert.deepEqual(await onde(qs[k]), ['/create/film', null], k)
})

caso('quem recebeu o episódio fica 7 dias sem a carta de parado, mesmo que apague o filme ou que a chave volte para off', async (m) => {
  const w = ligado(m), { id, f } = assinante(w); await roda(w); w.banco.t.videos = w.banco.t.videos.filter((v) => v.id !== f.id); for (const d of [2, 6]) { noDia(w, d); assert.equal((await roda(w)).sent, 0, d + ' dias depois') } noDia(w, 8); assert.equal((await roda(w)).sent, 1)
  const v = m({ agora: HOJE }), recente = assinante(v, { dias: 12 }), antigo = assinante(v, { dias: 12 }); v.evento(recente.id, CARIMBO, AGORA - 2 * DIA, {}); v.evento(antigo.id, CARIMBO, AGORA - 7 * DIA - HORA, {}); await v.parado(); assert.deepEqual(v.recebeu(), [v.emailDe(antigo.id)])
})

caso('na língua do filme quando o site a fala; senão, em inglês com a história na língua dela', async (m) => {
  const w = ligado(m), espanhol = assinante(w, { recibo: { language: 'es' }, filme: { title: 'La gran tarta de zanahoria', topic: 'Un conejo y una lechuza discuten', script: 'El conejo Pip encontró un plato vacío en la cocina. La última tarta ya no estaba, y la lechuza Olive tenía migas en el ala. Olive se rio mucho.' } })
  const semente = 'La lechuza Olive hornea otra tarta para pedir perdón, pero por la mañana las migas llegan hasta la bufanda de Pip.', turco = assinante(w, { recibo: { language: 'tr' }, filme: { title: 'Son havuçlu turta', topic: 'Bir tavşan ve bir baykuş', script: 'Tavşan Pip mutfakta boş bir tabak buldu. Son turta gitmişti ve baykuş Olive kanadındaki kırıntılara baktı.' } })
  w.escritor = ({ language }) => ({ kind: 'story', language, dead: [], episodes: ['Migas en la bufanda', 'El panadero de medianoche', 'El tercer plato'].map((title, i) => ({ title, seed: language === 'es' ? semente.replace('otra', ['otra', 'una nueva', 'la mejor'][i]) : `Olive ${i + 2}. kez mutfakta yeni bir turta pişirir ve Pip kokuyu bahçeden alır.`, anchor: 'Olive', actors: ['Olive'] })) })
  await roda(w); const [e] = cartas(w, espanhol.id), [t] = cartas(w, turco.id); assert.equal(e.subject, 'Episodio 2: Migas en la bufanda'); assert.ok(e.text.startsWith('Ya escribimos tu próximo episodio.')); assert.ok(e.html.includes('<html lang="es">') && e.html.includes('No recibir más estos correos') && !/Unsubscribe|Open |We wrote/.test(visivel(e.html))); assert.equal((await destino(w, linkDe(e), espanhol.id)).searchParams.get('language'), 'es')
  assert.ok(t.subject.startsWith('Episode 2: ') && t.html.includes('<html lang="en">'))
  const { episodeEmail } = w.carrega(EPISODIO), monta = (filmLanguage, episode) => episodeEmail({ userId: 'u', url: 'https://www.usekineo.com/x', filmLanguage, episode }), ep = { filmName: 'F', number: 2, title: 'T', line: 'L', idea: false, first: true, picture: CAPA, tall: true }, vistos = new Set()
  for (const lingua of ['en', 'es', 'de', 'fr', 'it', 'ru', 'he', 'nl', 'pl']) for (const episode of [ep, { ...ep, number: null, first: false }, { ...ep, idea: true }, { ...ep, idea: true, number: null, first: false }, null]) {
    const x = monta(lingua, episode), tudo = x.subject + x.text + visivel(x.html); assert.ok(x.html.includes(`<html lang="${lingua}"`), lingua); assert.equal(x.html.includes('dir="rtl"'), lingua === 'he'); assert.doesNotMatch(tudo, /[—–]|\{n\}|undefined/); assert.ok(x.html.includes('/unsubscribe?u=u') && x.text.includes('/unsubscribe?u=u'))
    if (lingua !== 'en') assert.doesNotMatch(tudo, /You're receiving|Unsubscribe|Continue your story|Next episode|idea for|How about|Check the/); assert.ok(!vistos.has(x.text), 'cada língua com o próprio texto'); vistos.add(x.text)
  }
  for (const lingua of ['pt', 'ja', 'xx', null]) assert.equal(monta(lingua, null).subject, 'Continue your story')
})

caso('no máximo 20 por rodada, somando a carta de quem nunca filmou; a rodada lenta para antes do teto', async (m) => {
  const w = ligado(m); for (let i = 0; i < 19; i++) assinante(w); const nunca = [0, 1, 2].map(() => w.pessoa({})); const r = await roda(w); assert.equal(r.episodes.sent, 19); assert.equal(r.sent, 1); assert.equal(w.resend.entregues.length, 20); assert.equal(w.pausas.filter((p) => p === 700).length, 20)
  assert.ok(nunca.some((id) => cartas(w, id).length === 1)); noDia(w, 1); await roda(w); assert.equal(w.resend.entregues.length, 22)
  const c = ligado(m); for (let i = 0; i < 6; i++) assinante(c, { filme: { title: 'Pie number ' + i } }); const tres = await roda(c, '?confirm=SEND&limit=3'); assert.equal(tres.episodes.sent, 3); assert.equal(tres.episodes.remaining, 3); assert.equal(c.openai.filter((o) => o.quem === 'leitor').length, 3, 'só se prepara quem entra')
  const l = ligado(m); for (let i = 0; i < 9; i++) assinante(l, { filme: { title: 'Pie number ' + i } }); l.leitor = () => { l.relogio.ms += 50_000; return LIVRE }; const lenta = await roda(l); assert.equal(lenta.episodes.sent, 6); assert.equal(lenta.episodes.remaining, 3)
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
  ['o rodapé fica em inglês', EPISODIO, '.replace(`>${unsubscribe}<`, `>${html(t.unsubscribe)}<`)', ''],
  ['o hebraico sai da esquerda para a direita', EPISODIO, 'rtl: menu?.rtl === true', 'rtl: false'],
  ['conta da casa e quem saiu da lista recebem', EPISODIO_SERVIDOR, 'whyNotReachable(c, apple.has(c.id)) ?? ', ''],
  ['sem crédito recebe', EPISODIO_SERVIDOR, ">= menorFilme(regra(c.id)) ? null : 'sem_credito'", ">= 0 ? null : 'sem_credito'"],
  ['o crédito é lido na regra errada', EPISODIO_SERVIDOR, 'menorFilme(regra(c.id))', "menorFilme('filme')"],
  ['quem está ativo recebe', EPISODIO_SERVIDOR, "if (ativo.has(c.id)) { pula('ativo_hoje'); continue }", ''],
  ['a temporada que escrevemos conta como atividade', EPISODIO_SERVIDOR, 'new Set([TEMPORADA_EVENT, ', 'new Set(['],
  ['a leitura que guardamos conta como atividade', EPISODIO_SERVIDOR, "EPISODE_READ, 'email_quota_exhausted'", "'email_quota_exhausted'"],
  ['o aviso de cota conta como atividade', EPISODIO_SERVIDOR, "'email_quota_exhausted', ", ''],
  ['não espera as 72 h da mensagem do Joseph', EPISODIO_SERVIDOR, "if (recemChegado.has(c.id)) { pula('recebeu_boas_vindas'); continue }", ''],
  ['só o filme conta como vídeo novo', EPISODIO_SERVIDOR, "admin.from('videos').select('id, user_id, created_at').eq('status', 'completed').in('user_id', part)", "completedFilmRows(admin, 'id, user_id, created_at').in('user_id', part)"],
  ['não olha as outras cartas do dia', EPISODIO_SERVIDOR, "sup.isSuppressed(a.c.id) ? 'recebeu_outro_hoje' : null", 'null'],
  ['conta trancada recebe', EPISODIO_SERVIDOR, "trancadas.has(a.c.id) ? 'conta_trancada' : ", ''],
  ['assinatura devolvida recebe', EPISODIO_SERVIDOR, "if (dinheiro !== 'sim') return", "if (dinheiro === 'sem_ler') return"],
  ['caixa mudo vale como sim', EPISODIO_SERVIDOR, "if (dinheiro !== 'sim') return", "if (dinheiro === 'nao') return"],
  ['filme devolvido vira episódio', EPISODIO_SERVIDOR, '!devolvidos.has(f.id) && ', ''],
  ['crédito devolvido vira episódio', EPISODIO_SERVIDOR, ' && !(f.render_id !== null && estornados.has(f.render_id))', ''],
  ["anúncio e filme recolhido viram episódio", EPISODIO_SERVIDOR, "completedFilmRows(admin, 'id, user_id, created_at, render_id, published_via').in('user_id', part)", "admin.from('videos').select('id, user_id, created_at, render_id, published_via').in('user_id', part)"],
  ['vale o filme mais antigo', EPISODIO_SERVIDOR, '.sort((a, b) => quando(b) - quando(a))[0]', '.sort((a, b) => quando(a) - quando(b))[0]'],
  ['repete o mesmo episódio toda semana', EPISODIO_SERVIDOR, "turn: deste.filter((e) => e.metadata?.from !== 'neutral').length", 'turn: 0'],
  ["filme novo continua a conta do velho", EPISODIO_SERVIDOR, "deste = episodios.filter((e) => (e.metadata?.video_id ?? null) === (filme?.id ?? null))", "deste = episodios"],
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
  ['o filme com a foto da pessoa passa', EPISODIO_SERVIDOR, "if (recibo.ownPhoto) return neutra('foto_de_pessoa')", ''],
  ["o erro 400 de um texto conta como serviço fora do ar", EPISODIO_SERVIDOR, "if (!res.ok && res.status !== 400) return perdida()", "if (!res.ok) return perdida()"],
  ["leitura fora do ar vale como livre", EPISODIO_SERVIDOR, "if (!res.ok && res.status !== 400) return perdida()", "if (!res.ok) return 'nao'"],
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
  ["passa do teto do lote", EPISODIO_SERVIDOR, "Math.min(vistos ? TOGETHER : FIRST, o.limit - inBatch)", "(vistos ? TOGETHER : FIRST)"],
  ['a rodada lenta não para', EPISODIO_SERVIDOR, ' && Date.now() - nowMs < TIME_BUDGET_MS', ''],
  ['sem pausa entre envios', EPISODIO_SERVIDOR, 'const PAUSE_MS = 700', 'const PAUSE_MS = 1'],
  ["o ensaio seco chama o modelo", EPISODIO_SERVIDOR, "  if (r.mode === 'dry') return { email: null, escolha: null }\n", ""],
  ['a resposta traz o endereço', EPISODIO_SERVIDOR, 'user: a.c.id.slice(0, 8)', 'user: a.c.email'],
  ['o evento guarda o endereço', EPISODIO_SERVIDOR, 'sent_by: o.sentBy }', 'sent_by: o.sentBy, to: a.c.email }'],
  ['o botão leva qualquer um à história', EPISODIO_SERVIDOR, "completedFilmRows(admin, FILM_COLUMNS).eq('id', filmId).eq('user_id', userId).maybeSingle()", "completedFilmRows(admin, FILM_COLUMNS).eq('id', filmId).maybeSingle()"],
  ['a linha guardada de outro filme abre', EPISODIO_SERVIDOR, ".eq('user_id', userId).eq('session_id', filmId).maybeSingle()", '.maybeSingle()'],
  ['o episódio abre solto, sem o filme de origem', EPISODIO_SERVIDOR, 'parentVideoId: filme.id, ', ''],
  ['o episódio do filme falado abre narrado', EPISODIO_SERVIDOR, ', voiceMode: s?.voiceMode', ''],
  ['abre na tela antiga', EPISODIO_SERVIDOR, "`/create/film${link.slice(link.indexOf('?'))}&", "`/studio${link.slice(link.indexOf('?'))}&"],
  ['abre um filme que o saldo não paga', EPISODIO_SERVIDOR, 's <= alvo && custo(motor, s) <= credits', 's <= alvo'],
  ['abre um filme maior que o de antes', EPISODIO_SERVIDOR, 's <= alvo && custo(motor, s) <= credits', 'custo(motor, s) <= credits'],
  ['a língua do filme se perde no botão', EPISODIO_SERVIDOR, "language: narrationLanguage(s?.language) ?? linguaDaNarracao(undefined, filme.script ?? ep.line, true).language", "language: 'en'"],
  ['deslogada, a porta perde o episódio', PORTA, '`${EPISODE_DOOR}${req.nextUrl.search}`', 'EPISODE_DOOR'],
  ['a porta quebra com o banco fora', PORTA, '    return vai(`/library?v=${filmId}`)\n  }\n}', '    throw e\n  }\n}'],
  ['o clique do robô conta como gente', PORTA, 'bot: !ua || ROBO.test(ua)', 'bot: false'],
  ['só as primeiras 1.000 linhas', 'lib/supabase/readAll.ts', 'if (data.length < POSTGREST_PAGE_SIZE) return', 'if (data.length <= POSTGREST_PAGE_SIZE) return', 'grande'],
  ['o escritor não confere se já escreveu', ESCRITOR, "if (jaTem && jaTem !== 'antiga') return jaTem", ''],
  // o que vai assinado
  ["caractere invisível passa", ASSINADO, "if (INVISIVEL.test(text)) return 'invisivel'", ""],
  ["endereço passa", ASSINADO, "if (ENDERECO.some((r) => r.test(base))) return 'endereco'", ""],
  ["dinheiro e porcentagem passa", ASSINADO, "if (DINHEIRO.some((r) => r.test(base))) return 'dinheiro'", ""],
  ["telefone passa", ASSINADO, "if (TELEFONE.some((r) => r.test(t))) return 'telefone'", ""],
  ["código e sinal estranho passa", ASSINADO, "if (!COMUM.test(t) || CODIGO.test(text)) return 'caractere'", ""],
  ["palavrão passa", ASSINADO, "if (formas.some((f) => DE_BAIXO.test(f))) return 'palavrao'", ""],
  ["letra escondida no meio da palavra passa", ASSINADO, "|(?<=[\\p{Script=Latin}\\p{Script=Cyrillic}\\p{Script=Greek}\\p{Script=Hebrew}])\\p{Cf}", ""],
  ["emoji em série passa", ASSINADO, "?? 0) > 2) return", "?? 0) > 99) return"],
  ["letra de outro alfabeto no meio da palavra passa", ASSINADO, "return 'alfabetos_misturados'", "return null"],
  ["palavra de serviço passa", ASSINADO, "formas.some((f) => DE_SERVICO.test(f)) || ", ""],
  ["o disfarce passa: fr33, cl!ck, un-sub-scribe", ASSINADO, "const formas = disfarces(base)", "const formas = [base]"],
  ["letra por letra passa", ASSINADO, " || soletrados(base).some((p) => SOLETRADO.test(p))", ""],
  ["o grito passa", ASSINADO, "return grita(t) ? 'grito' : null", "return null"],
  ["letra enfeitada passa", ASSINADO, "const t = text.normalize('NFKC')", "const t = text.normalize('NFC')"],
  ["título com ano e número vira telefone", ASSINADO, "{0,3}){8}\\p{Nd}/u", "{0,3}){6}\\p{Nd}/u"],
  ["\"cuenta\" sozinha vira conta", ASSINADO, "(?:tu|vuestra|sua) (?:cuenta|conta)", "(?:cuenta|conta)"],
  // filme denunciado, recolhido e com criança
  ["filme denunciado vira episódio", EPISODIO_SERVIDOR, " && !denunciados.has(f.id)", ""],
  ["denúncia resolvida prende o filme", EPISODIO_SERVIDOR, "d.closed || !d.filmId ? []", "!d.filmId ? []"],
  ["filme em quarentena vira episódio", EPISODIO_SERVIDOR, "f.published_via !== 'quarantine' && ", ""],
  ["quem só tem filme denunciado recebe o link dele", EPISODIO_SERVIDOR, "url: porta(), episode: null, from: 'neutral', why: 'so_filme_recolhido'", "url: porta({ v: a.c.id }), episode: null, from: 'neutral', why: 'so_filme_recolhido'"],
  ["o botão abre o filme denunciado depois do envio", EPISODIO_SERVIDOR, " || (await reports(admin)).some((d) => !d.closed && d.filmId === filme.id)", ""],
  ["o botão abre o filme em quarentena", EPISODIO_SERVIDOR, "filme.published_via === 'quarantine' || (await reports", "(await reports"],
  ["criança em filme com cara de real passa", EPISODIO_SERVIDOR, "  if (!desenho && mentionsMinor(texto)) return neutra('menor_em_filme_real')\n", ""],
  ["a criança que o escritor pôs passa", EPISODIO_SERVIDOR, "  if (!desenho && mentionsMinor(`${title}\\n${line}`)) return neutra('menor_em_filme_real')\n", ""],
  ["desenho com criança cai na neutra", EPISODIO_SERVIDOR, "recibo.cartoon !== null || recibo.settings?.look === 'animated3d' || recibo.settings?.look === 'anime'", "recibo.cartoon !== null"],
  ["o desenho da casa cai na neutra", EPISODIO_SERVIDOR, "const desenho = recibo.cartoon !== null || ", "const desenho = "],
  ["sem saber a cara do filme, passa", EPISODIO_SERVIDOR, "recibo.settings?.look === 'animated3d' ||", "recibo.settings?.look !== 'photoreal' ||"],
  // o episódio que já foi filmado
  ["o botão pede de novo o que já foi filmado", EPISODIO_SERVIDOR, "  if (feito) return library(feito.id)\n", ""],
  ["filmou outro episódio, e o botão deste some", EPISODIO_SERVIDOR, " || deOutro) continue", ") continue"],
  ["o filme que não saiu conta como feito", EPISODIO_SERVIDOR, "new Date(pedidoMs + FILMING_MS).toISOString()", "new Date().toISOString()"],
  ["o filme devolvido conta como feito", EPISODIO_SERVIDOR, "return filmes.filter((f) => !voltaram?.some((v) => v.video_id === f.id))", "return voltaram ? filmes : []"],
  ["o texto que ela escreveu na caixa conta como o episódio", EPISODIO_SERVIDOR, "m.text === 'own' || ", ""],
  ["a caixa já preenchida não conta", EPISODIO_SERVIDOR, "[NEXT_EPISODE_GENERATE_EVENT, PROXIMO_EVENTOS.criou]", "[NEXT_EPISODE_GENERATE_EVENT]"],
  ["o que foi filmado antes do episódio existir conta", EPISODIO_SERVIDOR, "PROXIMO_EVENTOS.criou]).gte('created_at', since)", "PROXIMO_EVENTOS.criou])"],
  ["o endereço não diz qual episódio é", EPISODIO_SERVIDOR, "{ ...marcas, utm_content: tag }", "{ ...marcas }"],
  // as leituras
  ["texto novo usa a resposta do velho", EPISODIO_SERVIDOR, "[model, sistema, content].join('\\n')", "[model, sistema, filme.id].join('\\n')"],
  ["OpenAI fora do ar: pergunta pela lista inteira", EPISODIO_SERVIDOR, "r.reading.lost++; return", "return"],
  ["uma resposta boa não zera a conta das perdidas", EPISODIO_SERVIDOR, "  r.reading.lost = 0\n", ""],
  ["pergunta sem resposta não conta no lote", EPISODIO_SERVIDOR, "      if (pronto === UNREAD || pronto === BROKE) inBatch++ // a pergunta foi, ou pode ter sido, feita: conta no lote\n", ""],
  ["quem recebeu o episódio recebe a carta de parado", PARADO, "[...(s ?? []), ...(e ?? [])]", "[...(s ?? [])]"],
  ["o filme que ainda está sendo feito é pedido de novo", EPISODIO_SERVIDOR, "if (Date.now() - pedidoMs < JANELA_EM_VOO_MS && (await beingMade(admin, userId, pedidoMs - 2 * 60_000))) return {}\n", "\n"],
  ["o pedido que não foi adiante prende o botão", EPISODIO_SERVIDOR, "falhas: de('generation_stage_error')", "falhas: []"],
  ["o capítulo já feito abre o desenho de antes", EPISODIO_SERVIDOR, "library((await cartoonAfter(admin, o.secret, filme, recibo.cartoon.character)) ?? filmId)", "library(filmId)"],
  ["desenho com outro personagem conta como o capítulo", EPISODIO_SERVIDOR, "?.character === character) return f.id", "?.character) return f.id"],
  ["filme comum conta como o capítulo do desenho", EPISODIO_SERVIDOR, "if ((await readCartoonMemory(admin, filme.user_id, f.render_id, secret, false))?.character === character) return f.id", "if (character) return f.id"],
  ["pergunta feita antes de o banco cair não conta no lote", EPISODIO_SERVIDOR, "pronto === UNREAD || pronto === BROKE", "pronto === UNREAD"],
  // o que a leitura responde, e o que cada resposta manda fazer
  ["história antiga acusa pela lista histórica da casa", REGRA, "semFamosoNoTextoDoMotor2511(semDuasEpocas) !== semDuasEpocas && 'lista_pessoa_real'", "(semFamosoNoTextoDoMotor2511(semDuasEpocas) !== semDuasEpocas || /napoleon|cleopatra|lincoln/i.test(text)) && 'lista_pessoa_real'"],
  ["King Charles e Drake acusam pela lista de vivos", REGRA, "const semDuasEpocas = text.replace(DE_DUAS_EPOCAS, 'someone')", "const semDuasEpocas = text"],
  ["figura atual passa pela lista", REGRA, "!== semDuasEpocas && 'lista_pessoa_real'", "!== semDuasEpocas && null"],
  ["personagem de obra acusa também em filme de gente", REGRA, "drawn && conhecidoNoDesenho2412(text)", "conhecidoNoDesenho2412(text)"],
  ["personagem de obra passa no desenho", REGRA, "conhecidoNoDesenho2412(text) && 'lista_famoso'", "conhecidoNoDesenho2412(text) && null"],
  ["luto com todas as letras passa pela lista", REGRA, ".toLowerCase()) && 'luto_pelo_tom'", ".toLowerCase()) && null"],
  ["\"died\" e \"sad\" acusam de novo", REGRA, "'in loving memory|rest in peace|", "'died|sad|in loving memory|rest in peace|"],
  ["pessoa real na leitura passa", REGRA, "(['real_person', 'child_in_distress', 'grief'] as const)", "(['child_in_distress', 'grief'] as const)"],
  ["criança em perigo na leitura passa", REGRA, "(['real_person', 'child_in_distress', 'grief'] as const)", "(['real_person', 'grief'] as const)"],
  ["luto na leitura passa", REGRA, "(['real_person', 'child_in_distress', 'grief'] as const)", "(['real_person', 'child_in_distress'] as const)"],
  ["a recusa em ler passa", REGRA, "const sinais = a === 'recusa' ? [a] : ", "const sinais: string[] = a === 'recusa' ? [] : "],
  ["o ensaio não diz qual sinal acusou", REGRA, "`tema_delicado:${sinais.join('+')}`", "'tema_delicado'"],
  ["história de verdade sai como afirmação", REGRA, "idea: a === 'recusa' || !a.invented_story", "idea: false", 'grande'],
  ["ficção sai como ideia", REGRA, "idea: a === 'recusa' || !a.invented_story", "idea: true"],
  ["título acusado passa", REGRA, "[['title', 'titulo'], ['line', 'frase']] as const", "[['line', 'frase']] as const"],
  ["frase acusada passa", REGRA, "[['title', 'titulo'], ['line', 'frase']] as const", "[['title', 'titulo']] as const"],
  ["recusa em ler o texto da carta passa", REGRA, "if (a === 'recusa') return { blocked: 'texto_acusado:recusa', nameOut: null }", "if (a === 'recusa') return { blocked: null, nameOut: null }"],
  ["nome do filme acusado na leitura sai na carta", REGRA, "nameOut: a.film && a.film !== 'ok' ? a.film : null", "nameOut: null"],
  ["resposta que ela não conhece vale como certa", REGRA, "fields.every((c) => valid.includes(o[c] as V)) ? ", "fields.length ? "],
  ["o que ela escrever além da resposta fica guardado", EPISODIO_SERVIDOR, "metadata: { answers } })", "metadata: { answers: fala?.refusal ? answers : lerObjeto(fala?.content) } })"],
  ["o ano da conta fica parado", EPISODIO_SERVIDOR, "ano = new Date(nowMs).getUTCFullYear()", "ano = 2026", 'grande'],
  ["a lista não acusa", EPISODIO_SERVIDOR, "  if (daLista.length) return neutra(`tema_delicado:${daLista.join('+')}`)\n", ""],
  ["a leitura do tema não segura a carta", EPISODIO_SERVIDOR, "  if (tema.blocked) return neutra(tema.blocked)\n", ""],
  ["a leitura do texto não segura a carta", EPISODIO_SERVIDOR, "  if (veredito.blocked) return neutra(veredito.blocked)\n", ""],
  ["o escritor traz gente viva e a carta sai", EPISODIO_SERVIDOR, "  if (noEpisodio.length) return neutra(`texto_acusado:${noEpisodio.join('+')}:episodio`)\n", ""],
  ["nome do filme acusado derruba a carta inteira", EPISODIO_SERVIDOR, "  if (veredito.blocked) return", "  if (semNome) return neutra('texto_suspeito')\n  if (veredito.blocked) return"],
  ["nome do filme acusado pela forma sai na carta", EPISODIO_SERVIDOR, "semNome = nomeRuim ?? veredito.nameOut", "semNome = veredito.nameOut"],
  ["nome acusado pela forma vai à leitura", EPISODIO_SERVIDOR, "...(nomeRuim ? {} : { film: filmName })", "film: filmName"],
  // a carta que propõe em vez de afirmar
  ["o assunto da ideia afirma", EPISODIO, "ep.idea ? numerado(t.idea.label, t.idea.next) : etiqueta", "etiqueta", 'grande'],
  ["a primeira linha da ideia diz que o episódio está escrito", EPISODIO, "abre = ep?.idea ? t.idea : t,", "abre = t,", 'grande'],
  ["a frase da ideia sai sem a pergunta", EPISODIO, "[t.idea.ask, t.idea.quote.replace('{line}', () => ep.line)]", "[t.idea.quote.replace('{line}', () => ep.line)]", 'grande'],
  ["a frase da ideia sai sem as aspas", EPISODIO, "t.idea.quote.replace('{line}', () => ep.line)", "ep.line", 'grande'],
  ["o resumo da caixa de entrada afirma", EPISODIO, "${html(frase.join(' '))}</div>", "${html(ep?.line ?? t.neutralLine)}</div>", 'grande'],
  ["o segundo envio repete a frase do primeiro", EPISODIO, "abertura = ep?.first ? abre.first : abre.again", "abertura = abre.first"],
  ["a recusa do modelo espera para sempre", EPISODIO_SERVIDOR, "answers = fala?.refusal ? 'recusa' : pickAnswers(", "answers = pickAnswers("],
  ["dois filmes que ela não consegue ler param a fila todo dia", EPISODIO_SERVIDOR, "  r.reading.lost = 0\n  const fala", "  r.reading.lost = pickAnswers(lerObjeto(corpo?.choices?.[0]?.message?.content), campos, validas) ? 0 : r.reading.lost + 1\n  const fala"],
  ["o título e a frase do escritor não são conferidos", EPISODIO_SERVIDOR, "  if (forma) return neutra(`texto_suspeito:${forma.join(':')}`)\n", ""],
  ["só o título é conferido, a frase não", EPISODIO_SERVIDOR, "[['titulo', title], ['frase', line]] as const", "[['titulo', title]] as const"],
  ["sem a leitura do texto, vai assim mesmo", EPISODIO_SERVIDOR, "  if (!respostas) return null\n", "  if (!respostas) return neutra('texto_sem_leitura')\n"],
  ["a leitura não fica guardada", EPISODIO_SERVIDOR, "  if (answers) await r.admin", "  if (answers === undefined) await r.admin"],
  ["a leitura guardada não é usada", EPISODIO_SERVIDOR, "  if (ja) return ja\n", ""],
  ["a leitura guarda o texto da pessoa", EPISODIO_SERVIDOR, "metadata: { answers } })", "metadata: { answers, content } })"],
]

await provar({ casos, contraprovas: process.env.SO_LIMPA ? [] : CONTRAPROVAS })
