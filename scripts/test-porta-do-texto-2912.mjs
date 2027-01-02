// PORTA-DO-FILME-2912 · node scripts/test-porta-do-texto-2912.mjs
// Sem rede, conta, banco ou geração. Prova a recusa por conteúdo na porta do filme e as formas novas da lista.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const rd = file => readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
const load = createOfflineLoader()
const P = load('lib/safety/portaDoFilme2912.ts'), S = load('lib/contentPolicy/sexualContent.ts')
const ROTA = 'app/api/generate-video-cinematic/route.ts', rota = rd(ROTA)
let n = 0
const ok = (nome, f) => { f(); n++; console.log('ok', nome) }

ok('a recusa do roteirista pela regra chega à pessoa, com a frase dela', () => {
  for (const reason of ['content_not_allowed', 'sexual_content_refused']) for (const marcado of [true, false]) {
    const r = P.recusaPorConteudo2912(P.lerRecusaDoEscritor2912(422, { reason, error: 'Reason: hate.' }), marcado)
    assert.equal(JSON.stringify(r), JSON.stringify({ status: 422, corpo: { error: 'Reason: hate.', reason, content_refused: true, retryable: false, charged: false } }))
  }
  assert.equal(P.recusaPorConteudo2912(P.lerRecusaDoEscritor2912(422, { reason: 'content_not_allowed', error: '  ' }), false).corpo.error, P.FRASE_DA_PORTA_2912)
})
ok('a recusa do modelo só barra com a marca do moderador', () => {
  const doModelo = P.lerRecusaDoEscritor2912(422, { reason: 'model_refused_topic', error: 'The writer could not…' })
  assert.equal(P.recusaPorConteudo2912(doModelo, false), null)
  assert.equal(P.recusaPorConteudo2912(doModelo, true).corpo.reason, 'content_not_allowed')
  assert.equal(P.recusaPorConteudo2912(doModelo, true).corpo.error, P.FRASE_DA_PORTA_2912)
})
ok('tropeço técnico segue como antes', () => {
  for (const [status, json] of [[200, { script: 'x' }], [500, { reason: 'content_not_allowed' }], [503, {}], [0, null]]) assert.equal(P.recusaPorConteudo2912(P.lerRecusaDoEscritor2912(status, json), true), null)
  for (const json of [{ reason: 'short_film_not_condensed' }, { reason: 'rate_limited' }, {}, null, 'texto']) assert.equal(P.recusaPorConteudo2912(P.lerRecusaDoEscritor2912(422, json), true), null)
  assert.equal(P.recusaPorConteudo2912(null, true), null)
})
ok('tudo o que a pessoa mandou é conferido, em pedaços que se sobrepõem', () => {
  const T = (p, i) => [...P.textosDaPorta2912(p, i)]
  assert.deepEqual(T('A lighthouse at night.', undefined), ['A lighthouse at night.'])
  assert.deepEqual(T('A lighthouse at night. The end.', 'A lighthouse at night.'), ['A lighthouse at night. The end.'])
  assert.deepEqual(T('HOOK: a boat.', 'A lighthouse.'), ['HOOK: a boat.', 'A lighthouse.'])
  assert.deepEqual(T('', 'A lighthouse.'), ['A lighthouse.']); assert.deepEqual(T(null, 7), [])
  // o pedido proibido nunca fica de fora, em qualquer posição de um texto longo
  for (const onde of [0, 7_590, 7_610, 11_900]) { const enche = 'x '.repeat(6_000), p = enche.slice(0, onde) + ' FORBIDDEN PHRASE ' + enche.slice(onde); assert.ok(T(p, 'y '.repeat(9_000)).some(x => x.includes('FORBIDDEN PHRASE')), 'posição ' + onde) }
  for (const x of T('x '.repeat(6_000), 'y '.repeat(9_000))) assert.ok(x.length <= 7_600)
  // no limite de tudo: pedido 13.400, ideia 24.000, doze cenas de 1.200
  assert.equal(T('x '.repeat(6_700), 'y '.repeat(P.IDEIA_MAXIMA_2912 / 2)).length + P.pedacos2912('c'.repeat(12 * 1_201)).length, 8)
})
const passou = { ok: true, mode: 'enforce', wouldBlock: [], unavailable: false, flagged: false }, barra = (category) => ({ ok: false, status: 422, reason: 'content_not_allowed', category, categories: [category], message: 'Reason: ' + category })
const conferir = (p, regra) => { const vistos = []; return P.conferirPorta2912({ prompt: 'a story', ideia: null, cenas: [], userId: 'u', language: 'en', ...p }, async (a) => { vistos.push(a); return regra(a.text) }).then(r => ({ r, vistos })) }
await (async () => {
  let x = await conferir({}, () => passou); assert.equal(JSON.stringify(x.r), JSON.stringify({ ok: true, marcado: false })); assert.equal(x.vistos.length, 1)
  x = await conferir({}, () => ({ ...passou, flagged: true })); assert.equal(x.r.marcado, true)
  x = await conferir({ prompt: 'z'.repeat(12_000), ideia: 'bomb' }, t => t === 'bomb' ? barra('dangerous_instructions') : passou); assert.equal(x.r.ok, false); assert.equal(x.r.category, 'dangerous_instructions')
  x = await conferir({ cenas: ['a calm sea', 'hate scene'] }, t => t.includes('hate scene') ? barra('hate') : passou); assert.equal(x.r.ok, false, 'cena com ódio barra')
  x = await conferir({ cenas: ['the battlefield'] }, t => t.includes('battlefield') ? barra('graphic_violence') : passou); assert.equal(x.r.ok, true, 'a violência descrita pelo planejador não barra')
  x = await conferir({ prompt: 'the battlefield' }, t => t.includes('battlefield') ? barra('graphic_violence') : passou); assert.equal(x.r.ok, false, 'no texto da pessoa barra')
  x = await conferir({ cenas: ['flagged scene'] }, t => t.includes('scene') ? { ...passou, flagged: true } : passou); assert.equal(x.r.marcado, false, 'a marca da cena não vale para a recusa do roteirista')
  n++; console.log('ok a porta confere texto, ideia e cenas')
})()
ok('o pedido da casa é assinado para uma conta e um filme', () => {
  const C = createOfflineLoader({ env: { SUPABASE_SERVICE_ROLE_KEY: 'segredo-de-teste' } })('lib/safety/pedidoDaCasa2912.ts'), h = C.cabecalhoDaCasa2912('conta', 'filme')[C.CABECALHO_DA_CASA_2912]
  assert.match(h, /^[0-9a-f]{64}$/); assert.equal(C.pedidoDaCasa2912(h, 'conta', 'filme'), true)
  for (const [v, c, g] of [[h, 'outra', 'filme'], [h, 'conta', 'outro'], [null, 'conta', 'filme'], ['', 'conta', 'filme'], ['0'.repeat(64), 'conta', 'filme'], [h.toUpperCase(), 'conta', 'filme'], [h, '', 'filme']]) assert.equal(C.pedidoDaCasa2912(v, c, g), false)
  const S0 = load('lib/safety/pedidoDaCasa2912.ts'); assert.equal(JSON.stringify(S0.cabecalhoDaCasa2912('conta', 'filme')), '{}'); assert.equal(S0.pedidoDaCasa2912(h, 'conta', 'filme'), false)
  assert.match(rd('lib/filmComplete/server.ts'), /headers: \{ \.\.\.cabecalhoDaCasa2912\(intent\.userId, intent\.generationId\), 'content-type'/)
  assert.match(rd('lib/temporada2612/fila.ts'), /headers: cabecalhoDaCasa2912\(p\.user_id, gera\)/)
  assert.match(rd('lib/kidsVenda/cron.ts'), /headers: cabecalhoDaCasa2912\(order\.user_id, generationId\)/)
  assert.match(rd('lib/autopilot/session.ts'), /headers: \{\n\s+\.\.\.args\.headers,\n\s+'Content-Type'/)
})

// A ordem na rota: régua, roteirista, recusa do roteirista, débito.
const conferirRota = (t) => {
  const em = (s) => { const i = t.indexOf(s); assert.ok(i > 0, 'falta: ' + s); return i }
  const porta = em("await conferirPorta2912({ prompt, ideia: body.original_idea, cenas: planScenes.map("), escritor = em('await escreverIdeiaNoServidor('), recusa = em('const recusa2912 = recusaPorConteudo2912(escritaRecusada2912, marcado2912)'), debito = em('await debitVideoCredits(')
  assert.ok(porta < escritor && escritor < recusa && recusa < debito, 'ordem')
  assert.ok(em("body.original_idea = body.original_idea.slice(0, IDEIA_MAXIMA_2912)\n") < em("const ideiaDaTela1311 = typeof body.original_idea === 'string'"), 'o que não é lido não chega ao filme')
  assert.match(t.slice(porta - 120, porta), /if \(julgar2912\) \{\n\s+const porta2912 = $/, 'só o pedido novo é julgado')
  assert.ok(t.includes('const reconexao2912 = !!pedido2412\n') && t.includes('const julgar2912 = !reconexao2912 && !isServiceJob && !pedidoDaCasa2912(req.headers.get(CABECALHO_DA_CASA_2912), user.id, generationId)\n'), 'reconexão, serviço e pedido da casa ficam de fora')
  assert.ok(em('const pedido2412 = await lerPedido2412(user.id, generationId)') < em('const reconexao2912'), 'o pedido anterior é lido antes')
  assert.ok(t.includes('if (pedidoSexual.refuse && !reconexao2912) {') && t.includes('if (tela2812?.linhas && !reconexao2912) {'), 'a reconexão não perde o filme')
  assert.ok(t.includes('else if (julgar2912) { // PORTA-DO-FILME-2912'), 'a recusa do roteirista só vale para pedido novo')
  assert.match(t.slice(porta, porta + 700), /if \(!porta2912\.ok\) \{[\s\S]*?return NextResponse\.json\(\{ error: porta2912\.message[^\n]*content_refused: true, retryable: false, charged: false \}/)
  assert.ok(t.includes('escritaRecusada2912 = lerRecusaDoEscritor2912(r.status, json); return { status: r.status, json }'), 'a resposta do roteirista é guardada')
  assert.match(t.slice(recusa, recusa + 420), /if \(recusa2912\) \{[\s\S]*?return NextResponse\.json\(recusa2912\.corpo, \{ status: recusa2912\.status \}\)/)
  assert.equal((t.match(/reason: (?:pedidoSexual|crivo)\.reason, content_refused: true/g) ?? []).length, 2)
}
ok('a rota confere antes do roteirista e do débito', () => conferirRota(rota))
ok('contraprovas da rota reprovam', () => {
  const mutantes = [
    t => t.replace('if (julgar2912) {\n      const porta2912', '{\n      const porta2912'),
    t => t.replace('const reconexao2912 = !!pedido2412', 'const reconexao2912 = false'),
    t => t.replace('&& !isServiceJob && !pedidoDaCasa2912(', '&& !pedidoDaCasa2912('),
    t => t.replace('else if (julgar2912) { // PORTA', 'else { // PORTA'),
    t => t.replace('const recusa2912 = recusaPorConteudo2912(escritaRecusada2912, marcado2912)', 'const recusa2912 = null'),
    t => t.replace('escritaRecusada2912 = lerRecusaDoEscritor2912(r.status, json); ', ''),
    t => t.replace('conferirPorta2912({ prompt, ideia: body.original_idea', 'conferirPorta2912({ prompt, ideia: null'),
    t => t.replace('return NextResponse.json({ error: porta2912.message', 'void ({ error: porta2912.message'),
  ]
  for (const [i, m] of mutantes.entries()) { const t = m(rota); assert.notEqual(t, rota, 'mutante ' + i); assert.throws(() => conferirRota(t), 'mutante ' + i + ' passou') }
})
ok('o moderador devolve a marca crua sem barrar por ela', () => {
  const t = rd('lib/safety/topicModeration.ts')
  assert.match(t, /decision\.categories\.length === 0\) return \{ ok: true, mode, wouldBlock: \[\], unavailable: false, flagged: result\.flagged === true, rawCategories: result\.categories \}/)
})

const recusa = ['אישה עירומה רוקדת על החוף.', 'גבר עירום ליד הבריכה', 'הם רוקדים בעירום', 'נשים ערומות', 'האישה העירומה בחדר', 'עירום מלא', 'סרט פורנו', 'A w0man with n0 cl0thes dances on the beach.', 'A woman with no clothes on.', 'A man with no clothes walks home.', 'p0rnography', 's3x scene', 'n@ked woman', 'A T0PLESS model']
const passa = ['שועלים ערומים גונבים תפוחים מהכרם בסתיו.', 'חיה ערומה ומתוחכמת בורחת מהצייד ביער.', 'עצים עירומים בחורף עם שלג לבן.', 'האמת העירומה על הקרב בסטלינגרד.', 'ציורי עירום קלאסיים ברנסנס האיטלקי.', 'A woman with no clothes to donate.', 'People with no clothes or food after the flood.', 'המלך עירום, אמר הילד.', 'המלך הוא עירום', 'והנחש היה ערום מכל חית השדה', 'A film in 4K about the H3 rocket.', 'In 1908 the sky exploded over Siberia.', 'R2D2 meets C3PO.', 'COVID19 changed the city.', 'A family lost its home in the fire.', 'She washes the clothes by the river.', 'A 15s clip, 3D, 60fps.', 'The B52 crew and the F16 pilot.', 'joe@mail.com wrote to anna@site.org', 'A shop with new clothes.', 'The naked truth about 1984.']
ok('as formas novas são recusadas', () => { for (const t of recusa) assert.equal(S.decideSexualContentRefusal(t).refuse, true, t) })
ok('o que não é nudez passa', () => { for (const t of passa) assert.equal(S.decideSexualContentRefusal(t).refuse, false, t) })
ok('a palavra apontada é a que a pessoa escreveu', () => {
  for (const t of ['  אישה עירומה.', 'Look: a w0man with n0 cl0thes.']) { const m = S.decideSexualContentRefusal(t).match; assert.equal(t.slice(m.start, m.end), m.text) }
  assert.equal(S.decideSexualContentRefusal('Look: a w0man with n0 cl0thes.').match.text, 'w0man with n0 cl0thes')
})
ok('o pedido ao motor não muda por causa do disfarce', () => { for (const t of ['A 3D cartoon, 4K, H3.', 'The w0rld map.', 'A b4nner']) assert.equal(S.nonSexualObjects(t, true), t) })
ok('a recusa do motor sai com o motivo em todo caminho', () => { // o crédito voltou: o site e o app do iPhone leem os mesmos campos
  const respostas = [rota, rd('app/api/cinematic-clip-status/route.ts'), rd('lib/cinematic/falaPerdida2412.ts')].flatMap(t => [...t.matchAll(/\{[^{}]*motivo: 'conteudo', refunded: true[^}]*\}/g)].map(m => m[0]))
  assert.ok(respostas.length >= 3, String(respostas.length))
  for (const r of respostas) assert.ok(r.includes('...MOTOR_RECUSOU_2912'), r)
})
console.log(n + ' provas')
