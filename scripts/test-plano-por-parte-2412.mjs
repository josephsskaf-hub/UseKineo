// KINEO-PLANO-POR-PARTE-2412 — a imagem de cada parte do roteiro aparece quando a voz conta aquela parte. Offline, história inventada.
// Executa o módulo e o planejador de blocos reais; cada contraprova troca uma linha e tem de reprovar.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { comParteDoAutor2612 } from './test-support/parte-do-autor-2612.mjs'

const MOD = 'lib/cinematic/planoPorParte2412.ts', BLOCOS = 'lib/cinematic/omniMultiBloco0612.ts'
const carrega = (rel, troca, daParte = 'public') => createOfflineLoader({
  source: (r, texto) => {
    if (!troca || r !== rel) return comParteDoAutor2612(daParte)(r, texto)
    const t = texto.replace(/\r\n/g, '\n')
    assert.equal(t.split(troca[0]).length, 2, 'contraprova sem alvo único: ' + troca[0].slice(0, 60))
    return t.replace(troca[0], () => troca[1])
  },
})(rel)

const PARTES = [
  { voiceover: 'Why did a whole village stop its clocks for one night?', pexelsQuery: 'a mountain village at dusk, an old clockmaker in a green apron looks up at a stone tower, lamps glowing' },
  { voiceover: 'In 1887 the great tower bell cracked and fell silent.', pexelsQuery: 'close view of a huge bronze bell splitting along its side inside a dusty wooden belfry, pigeons scattering' },
  { voiceover: 'The bakers lit ovens along the square, and hummed together.', pexelsQuery: 'bakers in white caps open glowing brick ovens around a cobbled square and hum together, flour drifting' },
  { voiceover: 'Then the children ran down to the frozen lake, and traded ribbons, marbles, even whistles with the fishermen.', pexelsQuery: 'at dawn, children in red scarves and fishermen in yellow oilskins meet on a frozen lake and exchange ribbons, marbles and tin whistles' },
  { voiceover: 'Marta was nine. She never forgot the hush before the first note, after a winter of storms.', pexelsQuery: 'close portrait of a nine year old girl with braids standing alone beside the lake, eyes closed, listening' },
  { voiceover: 'Marta kept one marble until the morning the tower finally rang again.', pexelsQuery: 'a single blue marble resting on a wooden windowsill while sunrise reaches the repaired tower' },
]
const CENAS = [[0, 1], [2, 3], [4], [5]]
const FALAS = CENAS.map((g) => g.map((k) => PARTES[k].voiceover).join(' '))
// o que o escritor de planos devolveu no caso medido: uma marca por cena, na ordem das marcas, e não na das cenas
const DESCRICOES = [
  'An old clockmaker in a green apron looks up at a stone tower in a mountain village at dusk, lamps glowing.',
  'Bakers in white caps open glowing brick ovens around a cobbled square and hum together, flour drifting.',
  'At dawn, children in red scarves and fishermen in yellow oilskins meet on a frozen lake, exchanging ribbons, marbles and tin whistles.',
  'Close portrait of a nine year old girl with braids standing alone beside the lake, eyes closed, listening.',
]
const pronto = (visual) => `photorealistic, ultra-detailed. ${visual} 9:16 vertical framing, no watermark, period piece set in 1887`
const iguais = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b)

function modulo(M) {
  iguais(M.partesPorCena2412(PARTES, FALAS), CENAS)
  iguais(M.partesPorCena2412(PARTES, [`Listen closely. ${FALAS[0]}`, ...FALAS.slice(1)]), CENAS) // fala antes da 1ª marca
  assert.equal(M.partesPorCena2412(PARTES, PARTES.map((p) => p.voiceover)), null) // uma cena por parte: nada a fazer
  assert.equal(M.partesPorCena2412(PARTES, [FALAS[0], 'Another line entirely.', FALAS[2], FALAS[3]]), null) // fala reescrita: sem prova
  assert.equal(M.partesPorCena2412(PARTES, FALAS.slice(0, 3)), null) // sobra parte
  const r = M.descricoesNaParteCerta2412(DESCRICOES, PARTES, CENAS)
  iguais(r.trocadas, [2, 3])
  assert.equal(r.descricoes[2], `${PARTES[4].pexelsQuery}.`); assert.equal(r.descricoes[3], `${PARTES[5].pexelsQuery}.`)
  assert.equal(r.descricoes[0], DESCRICOES[0]); assert.equal(r.descricoes[1], DESCRICOES[1])
  // descrição livre do escritor, que não é a marca de ninguém: intocada
  const livres = ['Wide aerial of rooftops under snow.', 'Steam rises over loaves.', 'A girl waits by the shore.', 'The tower at sunrise.']
  iguais(M.descricoesNaParteCerta2412(livres, PARTES, CENAS).trocadas, [])
  // marca curta (termo de busca) nunca vira o plano
  const curtas = PARTES.map((p, k) => (k >= 4 ? { ...p, pexelsQuery: 'foggy lake' } : p))
  iguais(M.descricoesNaParteCerta2412(DESCRICOES, curtas, CENAS).trocadas, [])
  const planos = (c, partes = PARTES) => M.planosDasPartes2412({ partes, grupo: CENAS[c], visualDaCena: r.descricoes[c], planoPronto: pronto(r.descricoes[c]) })
  const p = planos(1)
  assert.equal(p.length, 2)
  assert.match(p[0].prompt, /brick ovens/); assert.doesNotMatch(p[0].prompt, /marbles/)
  assert.match(p[1].prompt, /tin whistles/); assert.doesNotMatch(p[1].prompt, /ovens/)
  for (const x of p) { assert.ok(x.prompt.startsWith('photorealistic, ultra-detailed. ')); assert.match(x.prompt, /period piece set in 1887$/) }
  assert.equal(planos(2), null) // uma parte só
  assert.equal(M.planosDasPartes2412({ partes: PARTES, grupo: CENAS[1], visualDaCena: r.descricoes[1], planoPronto: 'texto que outra etapa reescreveu' }), null)
  const busca = PARTES.map((x, k) => (k === 3 ? { ...x, pexelsQuery: 'frozen lake' } : k === 0 ? { ...x, pexelsQuery: 'old tower' } : x))
  assert.match(planos(1, busca)[1].prompt, /Depict this exact action and setting: Then the children ran .* Surroundings: frozen lake/)
  assert.doesNotMatch(planos(0, busca)[0].prompt, /Why did/) // pergunta não vira ação
  assert.equal(M.planoPorParteLigado2412(false), true) // vale para todas as contas
  assert.equal(M.planoPorParteLigado2412(true, 'off'), false)
  return r.descricoes
}
const M = carrega(MOD)
const certas = modulo(M)

const cenas = (comPartes) => FALAS.map((voiceover, c) => {
  const partes = comPartes ? M.planosDasPartes2412({ partes: PARTES, grupo: CENAS[c], visualDaCena: certas[c], planoPronto: pronto(certas[c]) }) : null
  return { prompt: pronto(certas[c]), voiceover, seconds: 9, ...(partes ? { partes } : {}) }
})
const plano = (B, extra = {}) => B.montarBlocosOmni0612({ modo: 'public', casaExata: true, guias0812: true, manualShots: true, segundosAlvo: 35, aspecto: '9:16', cenas: cenas(true), narracaoCompleta: FALAS.join(' '), estiloVisual: 'photorealistic', ...extra })
const planos = (p) => p.blocos.flatMap((b) => b.planosCurtos)
function blocos(B, daParte = true) {
  const novo = plano(B), antes = plano(B, { cenas: cenas(false) })
  // o defeito: a cena que juntou duas partes tinha um plano só, e a troca no lago nunca aparecia nela
  assert.equal(planos(antes).filter((s) => s.cenaIndice === 1).length, 1)
  assert.doesNotMatch(planos(antes).filter((s) => s.cenaIndice === 1)[0].prompt, /whistles/)
  // depois: um plano por parte, na ordem da fala, e cada um só com a sua imagem
  const marcos = [/clockmaker/, /bronze bell/, /brick ovens/, /tin whistles/, /girl with braids/, /blue marble/]
  assert.equal(planos(novo).length, 6)
  planos(novo).forEach((s, i) => marcos.forEach((m, k) => assert.equal(m.test(s.prompt), i === k, `plano ${i + 1} x parte ${k + 1}`)))
  // a imagem entra quando a parte é dita (piso de 3 s por plano: até 1,5 s de folga)
  for (const b of novo.blocos) {
    const ps = b.planosCurtos, idx = ps.map((s) => planos(novo).indexOf(s)), n = idx.map((k) => PARTES[k].voiceover.split(' ').length), total = n.reduce((a, x) => a + x, 0)
    let dito = 0
    ps.forEach((s, k) => { assert.ok(Math.abs(s.start - (dito / total) * b.duration) <= 1.5, `bloco ${b.indice + 1} plano ${k + 1}`); dito += n[k]; assert.ok(s.end - s.start >= 3) })
    assert.equal(ps[ps.length - 1].end, b.duration)
  }
  // nada mais muda: cortes, segundos, fala de cada bloco, motor e custo
  const fixo = (p) => JSON.parse(JSON.stringify({ custo: p.custo, costura: p.costura, b: p.blocos.map((b) => [b.duration, b.narracaoDoBloco, b.model, b.cenasIndices]) }))
  assert.deepEqual(fixo(novo), fixo(antes))
  // conta de cliente: blocos cortados por segundos (a chave da sincronia é outra); a ordem e um plano por parte valem igual
  const cliente = planos(plano(B, { casaExata: false }))
  assert.equal(cliente.length, 6)
  cliente.forEach((s, i) => assert.match(s.prompt, marcos[i]))
  // roteiro sem plano do autor continua dividido por frase, com ou sem as partes
  const livre = (c) => JSON.stringify(plano(B, { manualShots: false, cenas: c }).blocos.map((b) => b.input))
  assert.equal(livre(cenas(true)), livre(cenas(false)))
  // bloco sem espaço: nunca menos de 3 s por plano, e a parte que sobra não some do pedido por erro. Com a PARTE-DO-AUTOR-2612, 2 s por plano, e nenhuma parte fica sem imagem
  const curto = plano(B, { segundosAlvo: 16 })
  if (!daParte) return curto.blocos.forEach((b) => assert.ok(b.planosCurtos.length <= Math.max(b.cenasIndices.length, Math.floor(b.duration / 3))))
  for (const b of curto.blocos) b.planosCurtos.forEach((s) => assert.ok(s.end - s.start >= 2))
  marcos.forEach((m, k) => assert.ok(planos(curto).some((s) => m.test(s.prompt)), `16 s: a parte ${k + 1} ficou sem plano`))
}
blocos(carrega(BLOCOS)); blocos(carrega(BLOCOS, null, 'off'), false)

// a rota usa as duas metades, no 1º e no 2º despacho, e nunca sem marca
const rota = fs.readFileSync(new URL('../app/api/generate-video-cinematic/route.ts', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
assert.equal(rota.split('{ partes: partesDaCena2412(i)! }').length, 3)
assert.match(rota, /parsedScript\.hasMarkers && planoPorParteLigado2412\([^\n]+partesPorCena2412\(/)
assert.match(rota, /aiPrompt: certas2412\.descricoes\[i\]/)
// o ensaio seco usa o mesmo cálculo do envio, e o texto dele traz a imagem de cada parte juntada
assert.equal(rota.split('calcularPartes2412()').length, 5)
assert.match(rota, /const buscarPessoas3012 =[\s\S]*?const partes = calcularPartes2412\(\)[\s\S]*?partes: partes\(i\)/)
assert.ok(rota.indexOf('const calcularPartes2412 = () => {') < rota.indexOf('const partesDoEnsaio2512 ='))
const ensaio = (troca, extra = {}) => { const E = carrega('lib/cinematic/omniMultiBlocoRota0612.ts', troca); return E.montarEnsaioOmniMultiBloco0612({ modo: 'public', casaExata: true, segundosAlvo: 35, aspecto: '9:16', narracaoCompleta: FALAS.join(' '), estiloVisual: 'photorealistic', manualShots: true, guias0812: true,
  cenas: FALAS.map((voiceover, i) => ({ prompt: DESCRICOES[i], voiceover, seconds: 8, ...(CENAS[i].length > 1 ? { partes: CENAS[i].map((k) => ({ prompt: PARTES[k].pexelsQuery, voiceover: PARTES[k].voiceover })) } : {}) })), ...extra }) }
const textoDoEnsaio = (e) => JSON.stringify(e.blocos.map((b) => b.planos_curtos))
assert.match(textoDoEnsaio(ensaio()), /brick ovens[\s\S]*frozen lake/); assert.match(textoDoEnsaio(ensaio()), /bronze bell/)
assert.doesNotMatch(textoDoEnsaio(ensaio(['{ manualShots: args.manualShots }', '{}'])), /bronze bell/)

const contra = [
  [MOD, "if (deOutra < 0.5 || deOutra < 2 * daCena", 'if (true || deOutra < 2 * daCena', modulo],
  [MOD, "if (!proprias.includes(k)) deOutra", 'if (proprias.includes(k)) deOutra', modulo],
  [MOD, 'const minha = limpa(partes[proprias[0]].pexelsQuery)', 'const minha = limpa(partes[c].pexelsQuery)', modulo],
  [MOD, ': /[?？]\\s*["”’\']?$/u.test(dita) ? daPergunta', ': false ? daPergunta', modulo],
  [MOD, "PLANO_POR_PARTE_2412: ModoPlanoPorParte2412 = 'public'", "PLANO_POR_PARTE_2412: ModoPlanoPorParte2412 = 'internal'", modulo],
  [BLOCOS, 'const partes = manualShots ? (comOlhares ? g.cena.partes ?? [] : semOlhares2612(g.cena.partes ?? [])) : []', 'const partes: any[] = []', blocos],
  [BLOCOS, 'const partes = manualShots ? (comOlhares ? g.cena.partes ?? [] : semOlhares2612(g.cena.partes ?? [])) : []', 'const partes = g.cena.partes ?? []', blocos],
  [BLOCOS, 'peso: g.peso * (daVez.reduce((a, b) => a + b, 0) / soma)', 'peso: g.peso * (1 - daVez.reduce((a, b) => a + b, 0) / soma)', blocos],
  [BLOCOS, 'const parte = partes[k + daVez.indexOf(Math.max(...daVez))]', 'const parte = partes[qtd - 1 - k]', blocos],
]
let mortas = 0
for (const [rel, de, para, prova] of contra) {
  let passou = true
  const alvo = carrega(rel, [de, para])
  try { prova(alvo) } catch (e) { if (!(e instanceof assert.AssertionError)) throw e; passou = false }
  assert.equal(passou, false, 'contraprova sobreviveu: ' + para)
  mortas++
}
console.log(`ok: plano por parte (${mortas}/${contra.length} contraprovas reprovadas)`)
