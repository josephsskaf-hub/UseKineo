// KINEO-PROMPT-LONGO-0312 — guardião OFFLINE (sem rede, sem banco, sem render) da recusa por tamanho do filme de IA. Caso real: em 02/12 um afiliado
// (conta 8a686106) levou 4 recusas mudas "Prompt is too long." em filme padrão de 60 s. Executa os trechos REAIS:
//   A. a rota (app/api/generate-video-cinematic/route.ts): mede o texto do CLIENTE (intake.text), não o que nós colamos (o episódio anterior da série);
//      a recusa diz o limite e o tamanho (reason 'prompt_too_long', max_chars, prompt_length, charged:false), grava só números, e vem antes do débito;
//      o teto da rota é o MESMO de CINEMATIC_DISPATCH_MAX_CHARS (lib/diretor/suggest), que a tela usa;
//   B. a tela (app/(dashboard)/generate/GenerateClient.tsx): acima do teto o filme de IA não sai (a condensação falha aberta); a recusa da rota com
//      'prompt_too_long' volta ao início com a frase do servidor (não à falha vermelha); outras recusas seguem o caminho de sempre;
//   M. mutantes: cada condição invertida derruba o guardião.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROUTE = 'app/api/generate-video-cinematic/route.ts', TELA = 'app/(dashboard)/generate/GenerateClient.tsx'
const lf = t => String(t).replace(/\r\n/g, '\n')
const local = f => lf(readFileSync(f, 'utf8'))
const igual = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m)
const js = (src) => ts.transpile(src, { target: ts.ScriptTarget.ES2022 })
const texto = (n) => 'a'.repeat(n)

async function suite(change) {
  const fonte = (file, src) => change && file === change[0] ? lf(src).split(change[1]).join(change[2]) : src
  const route = fonte(ROUTE, local(ROUTE)), tela = fonte(TELA, local(TELA))
  const suggest = createOfflineLoader({ globals: { AbortSignal } })('@/lib/diretor/suggest.ts')

  // ═══ A. a rota ═══
  const iR = route.indexOf('    // KINEO-PROMPT-LONGO-0312 [CEO 03/12')
  const iIf = route.indexOf('    if (intake.text.length > ', iR)
  assert.ok(iR > 0 && iIf > iR, 'A0 o bloco da recusa por tamanho')
  const fimR = route.indexOf('\n    }\n', iIf) + 7
  assert.ok(iR > route.indexOf("return NextResponse.json({ error: 'Prompt is required.' }") && iR < route.indexOf('const upfrontDebit = await ensureCinematicDebit(cost)'), 'A0 a recusa vem antes de qualquer débito')
  const teto = Number(route.slice(iIf).match(/^    if \(intake\.text\.length > (\d+)\) \{/)?.[1])
  assert.equal(teto, suggest.CINEMATIC_DISPATCH_MAX_CHARS, 'A1 o teto da rota é o da tela (CINEMATIC_DISPATCH_MAX_CHARS)')
  const rodarRota = (cliente, enviado = cliente, extra = {}) => {
    const eventos = []
    const NextResponse = { json: (body, init) => ({ body, status: init?.status ?? 200 }) }
    const out = Function('intake', 'prompt', 'body', 'user', 'writeServerEvent', 'NextResponse', js('return (() => {\n' + route.slice(iR, fimR) + '\nreturn null })()'))(
      { text: cliente }, enviado, { script_mode: 'ai', engine: 'h3max', ...extra }, { id: 'u1' }, (e) => { eventos.push(e); return Promise.resolve() }, NextResponse)
    return { out, eventos }
  }
  igual(rodarRota(texto(12000)).out, null, 'A2 12.000 passa')
  const r = rodarRota(texto(12001))
  assert.equal(r.out?.status, 400, 'A3 12.001 recusa')
  igual([r.out.body.reason, r.out.body.max_chars, r.out.body.prompt_length, r.out.body.charged], ['prompt_too_long', 12000, 12001, false], 'A3 motivo, limite, tamanho e nada cobrado')
  assert.ok(/12,001/.test(r.out.body.error) && /12,000/.test(r.out.body.error) && /\b1 over\b/.test(r.out.body.error), 'A3 a frase diz o tamanho, o limite e o excesso')
  assert.equal(r.eventos.length, 1, 'A4 um evento')
  igual(r.eventos[0].metadata, { version: 'prompt_longo_0312', prompt_length: 12001, dispatched_length: 12001, max_chars: 12000, script_mode: 'ai', engine: 'h3max' }, 'A4 o evento só com números (nunca o texto)')
  igual(rodarRota(texto(11000), texto(12500)).out, null, 'A5 o que NÓS colamos (episódio anterior) não conta contra o cliente')
  assert.equal(rodarRota(texto(12001), texto(11000)).out?.status, 400, 'A5 o texto do cliente acima do teto recusa')

  // ═══ B. a tela ═══
  const iL = tela.indexOf('    // KINEO-PROMPT-LONGO-0312 [CEO 03/12')
  const iLif = tela.indexOf("    if (mode === 'cinematic_ai' && trimmed.length > ", iL)
  assert.ok(iL > tela.indexOf("void trackEvent('long_text_condensed_before_dispatch'") && iLif > iL, 'B0 a trava local vem depois da condensação')
  assert.ok(iL < tela.indexOf("trackEvent('generate_started', dispatchMetadata)") && iL < tela.indexOf("res = await fetch('/api/generate-video-cinematic'"), 'B0 a trava local vem antes de qualquer envio')
  const fimL = tela.indexOf('\n    }\n', iLif) + 7
  const telaFake = () => {
    const st = { erro: null, fase: null, falhas: [] }
    const deps = { generationInFlightRef: { current: true }, setError: (e) => { st.erro = e }, setPhase: (f) => { st.fase = f }, trackGenerationFailure: (...a) => { st.falhas.push(a) }, CINEMATIC_DISPATCH_MAX_CHARS: suggest.CINEMATIC_DISPATCH_MAX_CHARS, scriptMode: 'ai', aiEngine: 'h3max' }
    return { st, deps }
  }
  const rodarLocal = (mode, trimmed) => {
    const { st, deps } = telaFake()
    const saiu = Function(...Object.keys(deps), 'mode', 'trimmed', js('return (() => {\n' + tela.slice(iL, fimL) + '\nreturn "seguiu" })()'))(...Object.values(deps), mode, trimmed)
    return { saiu, st, emVoo: deps.generationInFlightRef.current }
  }
  const barrado = rodarLocal('cinematic_ai', texto(12001))
  assert.equal(barrado.saiu, undefined, 'B1 acima do teto o filme de IA não sai')
  assert.ok(/12,001/.test(barrado.st.erro) && /12,000/.test(barrado.st.erro), 'B1 a tela diz o tamanho e o limite')
  igual([barrado.st.fase, barrado.emVoo, barrado.st.falhas[0]?.[1]], ['idle', false, 'cinematic_prompt_too_long'], 'B1 volta ao início, libera o botão e mede')
  igual(rodarLocal('cinematic_ai', texto(12000)).saiu, 'seguiu', 'B2 12.000 sai')
  igual(rodarLocal('fast', texto(12001)).saiu, 'seguiu', 'B3 o Kineo 1 não passa por aqui')

  const iS = tela.indexOf('        // KINEO-PROMPT-LONGO-0312 — a rota recusou pelo tamanho')
  const iSif = tela.indexOf("        if (res.status === 400 && data?.reason === 'prompt_too_long') {", iS)
  assert.ok(iS > 0 && iSif > iS && iSif < tela.indexOf('        if (!res.ok) {\n          setError(filmDispatchErrorMessage(', iS), 'B4 a recusa por tamanho é tratada antes da falha genérica')
  const fimS = tela.indexOf('\n        }\n', iSif) + 11
  const rodarResposta = (status, data) => {
    const { st, deps } = telaFake()
    const saiu = Function(...Object.keys(deps), 'res', 'data', 'trimmed', js('return (() => {\n' + tela.slice(iS, fimS) + '\nreturn "seguiu" })()'))(...Object.values(deps), { status }, data, texto(13000))
    return { saiu, st, emVoo: deps.generationInFlightRef.current }
  }
  const frase = 'Your text is 13,000 characters, 1,000 over the 12,000 limit for AI films. Trim it and try again. Nothing was charged.'
  const resp = rodarResposta(400, { error: frase, reason: 'prompt_too_long', max_chars: 12000, prompt_length: 13000 })
  igual([resp.saiu, resp.st.erro, resp.st.fase, resp.emVoo, resp.st.falhas[0]?.[1]], [undefined, frase, 'idle', false, 'cinematic_prompt_too_long'], 'B5 a frase do servidor, de volta ao início')
  assert.ok(/prompt_len=13000 limite=12000/.test(resp.st.falhas[0]?.[2]?.detail), 'B5 mede o tamanho e o limite')
  const semFrase = rodarResposta(400, { reason: 'prompt_too_long', max_chars: 12000, prompt_length: 13000 })
  assert.ok(/13,000/.test(semFrase.st.erro) && /12,000/.test(semFrase.st.erro), 'B6 sem frase do servidor, a tela monta a dela')
  igual(rodarResposta(400, { error: 'Prompt is required.' }).saiu, 'seguiu', 'B7 outra recusa 400 segue o caminho de sempre')
  igual(rodarResposta(422, { reason: 'prompt_too_long' }).saiu, 'seguiu', 'B7 outro status segue o caminho de sempre')
}

await suite(null)
console.log('ok: guardião verde')
await suite([ROUTE, 'KINEO-PROMPT-LONGO-0312', 'KINEO-PROMPT-LONGO-0312']) // controle: a troca que não muda nada não derruba
const MUT = [
  [ROUTE, '    if (intake.text.length > 12000) {', '    if (prompt.length > 12000) {'],
  [ROUTE, '    if (intake.text.length > 12000) {', '    if (intake.text.length > 12001) {'],
  [ROUTE, "reason: 'prompt_too_long', max_chars: 12000,", "reason: 'prompt_too_long', max_chars: 5000,"],
  [ROUTE, "reason: 'prompt_too_long', max_chars: 12000,", 'max_chars: 12000,'],
  [ROUTE, 'prompt_length: intake.text.length, charged: false }', 'prompt_length: intake.text.length, charged: true }'],
  [ROUTE, "      void writeServerEvent({ name: 'cinematic_prompt_too_long'", "      if (false) void writeServerEvent({ name: 'cinematic_prompt_too_long'"],
  [ROUTE, '${(intake.text.length - 12000).toLocaleString', '${(intake.text.length).toLocaleString'],
  [TELA, "    if (mode === 'cinematic_ai' && trimmed.length > CINEMATIC_DISPATCH_MAX_CHARS) {", "    if (trimmed.length > CINEMATIC_DISPATCH_MAX_CHARS) {"],
  [TELA, "    if (mode === 'cinematic_ai' && trimmed.length > CINEMATIC_DISPATCH_MAX_CHARS) {", "    if (mode === 'cinematic_ai' && trimmed.length >= CINEMATIC_DISPATCH_MAX_CHARS) {"],
  [TELA, "    if (mode === 'cinematic_ai' && trimmed.length > CINEMATIC_DISPATCH_MAX_CHARS) {", "    if (false) {"],
  [TELA, "local=1`, responded: false })\n      setPhase('idle')", "local=1`, responded: false })\n      setPhase('failed')"],
  [TELA, "local=1`, responded: false })\n      setPhase('idle')", "local=1`, responded: false })"],
  [TELA, "        if (res.status === 400 && data?.reason === 'prompt_too_long') {", "        if (res.status === 400) {"],
  [TELA, "        if (res.status === 400 && data?.reason === 'prompt_too_long') {", "        if (data?.reason === 'prompt_too_long') {"],
  [TELA, "        if (res.status === 400 && data?.reason === 'prompt_too_long') {", "        if (false) {"],
  [TELA, "data.error.trim() ? data.error.trim() : `Your text is", "data.error.trim() ? 'Something went wrong.' : `Your text is"],
  [TELA, "motor=${aiEngine}`, responded: true })\n          setPhase('idle')", "motor=${aiEngine}`, responded: true })\n          setPhase('failed')"],
  [TELA, "          generationInFlightRef.current = false\n          const tetoDaRota", "          const tetoDaRota"],
]
let mortos = 0
for (const m of MUT) {
  assert.ok(local(m[0]).split(m[1]).length === 2, 'mutante não aplica (ou aplica mais de uma vez): ' + m[1])
  let morreu = false
  try { await suite(m) } catch { morreu = true }
  assert.ok(morreu, 'mutante SOBREVIVEU: ' + m[2])
  mortos++
}
console.log(`ok: ${mortos}/${MUT.length} mutantes mortos`)
