#!/usr/bin/env node
// KINEO-NOME-SEM-FALANTE-2412 — o filme falado não se chama "Otter: This shell is mine…". Textos inventados ou da casa. Offline, sem custo.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const MOD = 'lib/library/nomeSemFalante2412.ts'
const LONTRA = "Otter: This shell is mine, no sharing today.\n\nOtter: I know it's pretty, but it's my treasure.\n\nOtter: Find your own shell, friend, I insist!\n\nOtter: Maybe I'll share it another day, okay?"
const T1 = LONTRA.split('\n')[0], LIMPO = 'This shell is mine, no sharing today.'
const DUPLA = 'Mia: Did you hear that?\n\nLeo: It came from the attic.'

function confere(troca = (_p, s) => s) {
  const load = createOfflineLoader({ env: {}, source: (p, s) => troca(p.replace(/\\/g, '/'), s) })
  const N = load(MOD), { nomeDoFilme } = load('lib/library/filmName2312.ts'), { emailFilme2412 } = load('lib/growth/emailFilmePronto2412.ts'), { tituloDoTema } = load('lib/scriptParser.ts')
  assert.equal(tituloDoTema(LONTRA), T1, 'o defeito: o título nasce com quem fala')

  // Library e e-mail, inclusive o filme já gravado
  assert.equal(nomeDoFilme({ title: T1, topic: LONTRA }), LIMPO)
  assert.equal(nomeDoFilme({ title: 'Your film', topic: LONTRA }), LIMPO.slice(0, -1))
  const mail = emailFilme2412({ appUrl: 'https://www.usekineo.com', videoId: '1db87ed9-3678-4e65-830e-4ad279106683', title: T1, topic: LONTRA, depois: '' })
  assert.equal(mail.subject, 'Your film is ready: ' + LIMPO)
  assert.ok(!mail.html.includes('Otter:') && !mail.text.includes('Otter:'))

  // Outras formas do rótulo
  for (const [linha, quer] of [
    ['Old Man (whispering): Stay close to me.', 'Stay close to me.'], ['**Emily:** where did you go?', 'Where did you go?'], ['BABA: Eve gel.', 'Eve gel.'],
    ['Mom: "Dinner is ready!"', 'Dinner is ready!'], ['ڈاکٹر: آپ ٹھیک ہیں', 'آپ ٹھیک ہیں'], ['小明：你好吗', '你好吗'], ["Jean-Luc: C'est à moi.", "C'est à moi."],
  ]) assert.equal(N.semFalante(linha, { tema: linha + '\n' + linha }), quer, linha)

  // Dois-pontos que não são fala: idêntico, em todos os caminhos
  for (const t of [
    'The Bermuda Triangle: what we really know', 'Pakistan: the hidden valley', 'POV: you wake up in 1950', 'Emergency Broadcast: stay inside', 'Midnight call: a true story',
    '10:30 at night', 'Day 1: the crossing', 'Discover the truth: ships vanish', 'Lontra e a concha', 'The Radio', '', 'Otter:', 'https://example.com/x',
  ]) {
    const tema = t + '\n\nIt began on a cold night. Nobody came back.'
    assert.equal(N.semFalante(t, { tema }), t, t)
    assert.equal(N.semFalante(t, { tema, falado: true, fala: DUPLA }), t, 'filme falado, mas isto não é fala: ' + t)
    assert.equal(N.nomeDoFilmeFalado(t, { tema, plano: 'A Nice Plan Title' }), t, 'o título do plano não entra em filme narrado: ' + t)
  }
  for (const r of ['Q', 'Fact', 'Myth', 'Tip', 'Pergunta', 'Dica', 'Note', 'Narrator']) assert.equal(N.semFalante(`${r}: something here`, { tema: `${r}: something here\n${r}: another one`, falado: true, fala: `${r}: something here` }), `${r}: something here`, r)

  // Um nome de cada: só com a prova do próprio filme
  const um = DUPLA.split('\n')[0]
  assert.equal(N.semFalante(um, { tema: DUPLA }), um, 'sem prova não mexe')
  assert.equal(N.semFalante(um, { tema: DUPLA, falado: true, fala: DUPLA.replace(/\n+/g, ' ') }), 'Did you hear that?')
  assert.equal(N.semFalante(um, { tema: DUPLA, falado: false, fala: DUPLA }), um)

  // O título que nasce: o do plano, quando é título mesmo
  const nasce = (plano) => N.nomeDoFilmeFalado(T1, { tema: LONTRA, plano })
  assert.equal(nasce("Otter's Shell Standoff!"), "Otter's Shell Standoff!")
  for (const p of [undefined, null, 7, '', 'The Truth Nobody Told You', 'My Short', T1, 'x'.repeat(81), '[Pexels: otter] Shell']) assert.equal(nasce(p), LIMPO, String(p))
  assert.equal(N.nomeDoFilmeFalado(null, { tema: LONTRA, plano: 'X Title' }), null)
}
confere()

// O fio: tela → claim (as duas gravações) → videos.title → e-mail
const rd = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const tela = rd('app/(dashboard)/generate/GenerateClient.tsx'), compose = rd('app/api/compose/route.ts'), status = rd('app/api/compose/status/[renderId]/route.ts')
const fio = (t, c, s) => {
  assert.match(t, /const composePayload = \{\n\s+\.\.\.\(analysis\?\.title \? \{ film_title: analysis\.title \} : \{\}\)/)
  assert.equal((c.match(/\{ film_title: body\.film_title\.trim\(\)\.slice\(0, 120\) \}/g) ?? []).length, 2, 'o claim é regravado inteiro: as duas gravações levam o título')
  assert.equal((s.match(/filmTitleFromClaim = n?[mM]d\.film_title/g) ?? []).length, 2)
  assert.match(s, /nomear: \(titulo, tema\) => nomeDoFilmeFalado\(titulo, \{ tema, plano: filmTitleFromClaim, falado: falaEnviadaNoClaim2611\(prepaidCinematicClaim\?\.response\), fala: claimNarration \}\)/)
  assert.match(s, /title: tituloGravado,\n/)
  assert.match(s, /title: tituloDoFilme === undefined \? tituloDoTema\(topicFinal\) : tituloDoFilme/)
}
fio(tela, compose, status)

const troca = (arq, a, b) => (p, s) => { if (!p.endsWith(arq)) return s; const n = s.replace(/\r\n/g, '\n'); assert.ok(n.includes(a), 'mutante sem alvo: ' + a); return n.replace(a, b) }
let mortos = 0
const mutantes = [
  ['sem conserto', troca(MOD, 'if (!m) return titulo', 'return titulo')],
  ['qualquer dois-pontos vira fala', troca(MOD, "if (falasDe(nome, prova.tema) < 2 && !(prova.falado && falasDe(nome, prova.fala) > 0)) return titulo", '')],
  ['uma linha basta', troca(MOD, 'prova.tema) < 2', 'prova.tema) < 1')],
  ['falado sem conferir a fala', troca(MOD, 'falasDe(nome, prova.fala) > 0', 'true')],
  ['fala sem o filme ser falado', troca(MOD, 'prova.falado && ', '')],
  ['rótulo vira pessoa', troca(MOD, 'if (ROTULOS.has(chave(nome))) return titulo', '')],
  ['título do plano em todo filme', troca(MOD, 'if (sem === titulo) return titulo\n', '')],
  ['título de reserva aceito', troca(MOD, '!DE_RESERVA.test(t) && ', '')],
  ['plano com falante aceito', troca(MOD, 'plano && semFalante(plano, prova) === plano', 'plano')],
  ['Library e e-mail como antes', troca('lib/library/filmName2312.ts', 'semFalante(t, { tema: filme.topic })', 't')],
]
for (const [nome, m] of mutantes) { let vivo = true; try { confere(m) } catch (e) { if (/mutante sem alvo/.test(e.message)) throw e; vivo = false } assert.ok(!vivo, 'mutante vivo: ' + nome); mortos++ }
for (const [a, b] of [['title: tituloGravado,', 'title: derivedTitle,'], ['filmTitleFromClaim = nMd.film_title', '']]) { assert.ok(status.includes(a)); assert.throws(() => fio(tela, compose, status.replace(a, b))); mortos++ }
console.log(`PASS nome sem falante · ${mortos}/${mutantes.length + 2} mutantes mortos`)
