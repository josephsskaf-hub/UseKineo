// KINEO-FALA-LONGA-30-2412 — fala entre personagens em 30 s (dois trechos de 15 s), só para a conta da casa. Tudo fora do ar: nenhum render, nenhuma rede.
//   A. o corte: entre duas falas inteiras, cada trecho cabendo em 15 s com o último segundo sem fala;  B. os dois pedidos: mesmas imagens, mesma voz;
//   C. a emenda do som;  D. o nosso escritor;  E. a rota: ensaio, envio e recusa inteira;  F. o acompanhamento e a montagem;  G. defeitos plantados.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { mp4De, pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const MOD = 'lib/cinematic/falaLonga30_2412.ts', FALA = 'lib/cinematic/falaDosPersonagens2511.ts', ESC = 'lib/cinematic/escritorDeDialogo2511.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts', STATUS = 'app/api/cinematic-clip-status/route.ts', MONTA = 'app/api/compose/route.ts', LIB = 'lib/compose.ts'
const ler = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const CASA = /FOUNDER_EMAIL = '(.+?)'/.exec(ler('lib/internalAccounts.ts'))[1], CLIENTE = 'cliente@example.com'
const FALAS = [['Elias', 'Someone lit this lamp before I got here.'], ['Mara', 'Nobody has climbed these stairs since last winter.'], ['Elias', 'Then tell me who left these footprints.'], ['Mara', 'They are still wet, and they only go up.'],
  ['Elias', 'Above that ladder is a room we sealed.'], ['Mara', 'Listen, somebody is winding the old clock.'], ['Elias', 'My father wound it every night before the storm.'], ['Mara', 'Elias, there is a letter here with your name.']]
const CUES = ['Elias, a 62-year-old man with a grey beard and a navy wool coat, stands in the lamp room of an old lighthouse at dusk', 'Mara, a 35-year-old woman with short dark hair and a yellow raincoat, climbs into the lamp room holding a lantern',
  'Elias points at wet footprints on the iron floor', 'Mara kneels and touches one footprint', 'Elias raises the lantern toward a narrow ladder', 'Mara stands and listens under the hatch', 'Elias rests one hand on the ladder', 'Mara opens the hatch and warm light falls in']
/** [volta do GPT] cortada no 1º "run", a última fala diz o contrário. */
const CORRE = FALAS.map((f, i) => (i === 7 ? ['Mara', 'Elias, I told you to run. Do not run!'] : f))
const SECOES = ['HOOK', 'MICRO REWARD 1', 'MICRO REWARD 2', 'MICRO REWARD 3', 'MICRO REWARD 4', 'MICRO REWARD 5', 'MICRO REWARD 6', 'PAYOFF']
const roteiro = (falas = FALAS, cues = CUES) => falas.map(([n, t], i) => `${SECOES[i]}: [Pexels: ${cues[i]}]\n${n}: ${t}`).join('\n\n')
const secoes = (falas = FALAS, cues = CUES) => falas.map(([n, t], i) => ({ voiceover: `${n}: ${t}`, pexelsQuery: cues[i] }))
const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } })
const wavDe = (seg) => { const n = seg * 96000, b = Buffer.alloc(44 + n); b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8, 'latin1'); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(48000, 24); b.writeUInt32LE(96000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36, 'latin1'); b.writeUInt32LE(n, 40); return b }
const RETRATO = { medium: 'photo_or_realistic_render', characters: 1, traits: [] }

async function suite(mut) {
  const source = mut ? (f, t) => (f === mut[0] ? t.replace(mut[1], () => mut[2]) : t) : undefined
  const load = createOfflineLoader({ evaluationTimeoutMs: 120000, source, env: { NODE_ENV: 'test' }, globals: { URL, TextEncoder, crypto: globalThis.crypto, AbortSignal, setTimeout, clearTimeout, console: { log() {}, warn() {}, error() {}, info() {} } } })
  const M = load('@/lib/cinematic/falaLonga30_2412'), igual = (a, b, m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b, m)
  const plano = (f, c) => M.planoDaFalaLonga2412(secoes(f, c), roteiro(f, c), null)

  // A — a chave e o corte
  assert.equal(M.FALA_LONGA_30_2412, 'internal')
  assert.equal(M.falaLongaLigada2412(CASA), true); assert.equal(M.falaLongaLigada2412(CLIENTE), false); assert.equal(M.falaLongaLigada2412(null), false); assert.equal(M.falaLongaLigada2412(CASA, 'off'), false)
  const ped = { voiceMode: 'characters', segundos: 30, padrao: true, email: CASA }
  assert.equal(M.falaLongaPedida2412(ped), true)
  for (const x of [{ segundos: 15 }, { segundos: 60 }, { padrao: false }, { voiceMode: 'narrator' }, { email: CLIENTE }]) assert.equal(M.falaLongaPedida2412({ ...ped, ...x }), false, JSON.stringify(x))
  for (const w of [[8, 8, 7, 9], [10, 10, 9, 9], [6, 6], [2, 3, 2, 3, 2, 2]]) { const t = M.temposDoTrecho2412(w); assert.equal(t.reduce((a, b) => a + b, 0), 15); w.forEach((n, i) => assert.ok(n <= 3 * (t[i] - (i === w.length - 1 ? 1 : 0)) && t[i] >= 2, `${w} ${t}`)) }
  assert.equal(M.temposDoTrecho2412([12, 12, 12, 9]), null, '15 s cheios de fala não deixam o segundo de silêncio')
  for (const [t, ok] of [['It is over.', true], ['Who is it?', true], ['Run!"', true], ['I thought...', false], ['I thought…', false], ['and then,', false], ['no end', false]]) assert.equal(M.fraseInteira2412(t), ok, t)
  const s = (n, fim = 'Done.') => ({ palavras: n, fim })
  assert.equal(M.corteDaFalaLonga2412([s(8), s(8), s(8), s(8), s(8), s(8), s(8), s(8)]), 4)
  assert.equal(M.corteDaFalaLonga2412([s(6), s(6), s(6), s(6, 'But then...'), s(6), s(6), s(6), s(6)]), 3, 'reticências na emenda: o corte vai para a fala inteira mais perto do meio')
  assert.equal(M.corteDaFalaLonga2412([s(20, 'and'), s(20)]), null); assert.equal(M.corteDaFalaLonga2412([s(4), s(30)]), null)
  const p = plano(); assert.ok(!('motivo' in p), p.motivo)
  igual(p.trechos.map((t) => t.planos.length), [4, 4]); igual(p.elenco.map((f) => f.nome), ['Elias', 'Mara'])
  igual(p.trechos.flatMap((t) => t.planos.flatMap((x) => x.falas.map((l) => [l.nome, l.texto]))), FALAS, 'nenhuma palavra some nem muda de dono')
  for (const t of p.trechos) { assert.equal(t.planos.reduce((n, x) => n + x.segundos, 0), 15); assert.ok(M.fraseInteira2412(t.planos.at(-1).falas.at(-1).texto)) }
  assert.equal(p.trechos[0].planos[0].cue, 'Elias stands in the lamp room of an old lighthouse at dusk')
  const curta = FALAS.map(([n]) => [n, 'Go now.']), longa = FALAS.map(([n]) => [n, 'One two three four five six seven eight nine ten eleven twelve.'])
  assert.equal(plano(curta).motivo, 'curto'); assert.equal(plano(longa).motivo, 'longo')
  assert.equal(plano(FALAS.map(([n, t]) => [n, t.replace(/\.$/, ',')])).motivo, 'sem_corte')
  assert.equal(M.planoDaFalaLonga2412(secoes().map((x) => ({ ...x, voiceover: x.voiceover.replace(/^\w+: /, '') })), '', null).motivo, 'sem_falas')
  assert.ok('motivo' in plano(FALAS.map((f, i) => (i === 5 ? ['Jonas', f[1]] : f)), CUES.map((c, i) => (i === 5 ? 'Jonas, a 40-year-old man in a red coat, listens under the hatch' : c))), 'três vozes não')
  // cada trecho com UMA pessoa: a trava de duas pessoas vale para o filme inteiro
  const sos = FALAS.map((f, i) => [i < 4 ? 'Elias' : 'Mara', f[1]]), cuesSos = CUES.map((c, i) => (i === 0 || i === 4 ? CUES[i === 0 ? 0 : 1] : c.replace(/Elias|Mara/g, i < 4 ? 'Elias' : 'Mara').replace(/, a 35.*raincoat,/, '')))
  assert.ok(!('motivo' in plano(sos, cuesSos)), plano(sos, cuesSos).motivo)
  assert.equal(M.planoDaFalaLonga2412(secoes(sos, cuesSos), roteiro(sos, cuesSos) + '\nMara is a schoolgirl', null).motivo, 'menor')

  assert.equal(M.planoDaFalaLonga2412(secoes(sos, cuesSos), roteiro(sos, cuesSos) + '\nМара школьница', null).motivo, 'menor', 'com duas pessoas, texto que a trava não lê não passa')

  // B — os dois pedidos
  const g = M.pedidosDaFalaLonga2412({ plano: p, elenco: p.elenco, fotos: ['https://x.test/a.png', 'https://x.test/b.png'], look: 'photorealistic', estilizado: false }); assert.ok('pedidos' in g, g.motivo)
  const [a, b] = g.pedidos, linha = (x, k) => x.prompt.split('\n')[0].split(k)[1].split(' Only the lines')[0]
  igual([...b.image_urls], [...a.image_urls]); igual([...a.image_urls], ['https://x.test/a.png', 'https://x.test/b.png'])
  assert.equal(linha(a, 'VOICES: '), linha(b, 'VOICES: ')); assert.equal(a.prompt.split('\n')[0], b.prompt.split('\n')[0], 'referências e vozes iguais, letra por letra')
  const vozes = M.vozesDaFalaLonga2412(p.elenco, false); assert.match(vozes[0], /man's voice/); assert.match(vozes[1], /woman's voice/); assert.notEqual(vozes[0].split(', ').slice(-1)[0], vozes[1].split(', ').slice(-1)[0])
  for (const x of [a, b]) { assert.equal(Number(x.duration), 15); assert.equal(x.resolution, '720p'); assert.match(x.prompt, /last word ends one second before the clip ends/); assert.match(x.prompt, /no music/); assert.match(x.prompt, /no narrator/)
    for (const k of Object.keys(x)) assert.ok(['prompt', 'image_urls', 'duration', 'resolution', 'aspect_ratio', 'reference_video_urls'].includes(k), 'campo que o fornecedor não tem: ' + k) }
  g.pedidos.forEach((x, k) => { let em = 0; for (const q of p.trechos[k].planos) { assert.ok(x.prompt.includes(`\n${em}-${em += q.segundos} s (shot `), 'o tempo do plano é o do pedido') } })
  // a roupa e o quadro em TODO plano, iguais nas duas metades; e nada diz que o filme acaba no 1º trecho
  for (const x of [a, b]) { const ls = x.prompt.split('\n').filter((l) => /^\d+-\d+ s \(shot/.test(l)); assert.equal(ls.length, 4); for (const l of ls) { const e = /\(Elias\)/.test(l); assert.ok(l.includes(e ? 'Elias wears a navy wool coat, the same clothes in every shot.' : 'Mara wears a yellow raincoat, the same clothes in every shot.'), l); assert.match(l, /stays in frame from the first instant/) } assert.doesNotMatch(x.prompt, /before the film ends/) }
  FALAS.forEach(([, t], i) => { assert.equal(a.prompt.includes(t), i < 4); assert.equal(b.prompt.includes(t), i >= 4) })
  assert.match(a.prompt, /first half/); assert.match(b.prompt, /second half/); assert.ok(b.prompt.includes('The scene opened with: Elias stands in the lamp room'))
  igual(M.custoDaFalaLonga2412(2), { gemini_dois_trechos: { motor_usd: 2.46, total_usd: 2.82 }, kling4_clipe_unico: { motor_usd: 4.71, total_usd: 5.07 } })

  // C — a emenda: até 0,3 s, nunca por cima de uma palavra
  const w = (ini, fim) => [{ word: 'a', start: ini, end: ini + 0.2 }, { word: 'b', start: fim - 0.2, end: fim }]
  const e = (f1, i2, d = [15, 15]) => M.emendaDaFalaLonga2412({ palavras: [w(0.4, f1), w(i2, 13)], segundos: d })
  igual(e(13.9, 0.5), { clipes: [15, 15], cruzamento: 0.3, inicio2: 14.7, total: 29.7 })
  assert.equal(e(14.88, 0.5).cruzamento, 0.12); assert.equal(e(13, 0.1).cruzamento, 0.1); assert.equal(e(13, 0.5, [15.04, 15]).total, 29.74)
  igual(e(15, 0), { clipes: [15, 15], cruzamento: 0, inicio2: 15, total: 30 }, 'sem silêncio: corte seco'); assert.equal(e(14.97, 0.5).cruzamento, 0); assert.equal(e(13, 0.02).cruzamento, 0)
  for (const [f1, i2] of [[15, 0], [14.9, 0], [14.7, 0.2], [13, 0.3], [14.99, 1]]) { const j = e(f1, i2), p = M.palavrasDoFilme2412([w(0.4, f1), w(i2, 13)], j); assert.ok(p[2].start >= p[1].end - 1e-9, `a 2ª fala não entra por cima da 1ª: ${f1} ${i2}`); assert.ok(j.cruzamento === 0 || (15 - j.cruzamento >= f1 - 1e-9 && j.cruzamento <= i2 + 1e-9), 'o som só desce e sobe no silêncio') }
  // o trecho inteiro: cada plano dito, a última palavra lá, e a duração lida no arquivo
  const doze = [[{ ref: 0, nome: 'Ana', texto: 'The boat never came back to us.' }], [{ ref: 0, nome: 'Ana', texto: 'So I built another one.' }]], dito = 'The boat never came back to us so I built another one'.split(' '), inteiro = (d, ...s) => { const c = M.conferirTrecho2412(d, doze, s.length ? s[0] : 15); return [c.ok, c.motivo] }
  igual(inteiro(dito), [true, null]); igual(inteiro(dito.slice(0, 6)), [false, 'incompleta']); igual(inteiro(dito.slice(0, 11)), [false, 'sem_fim'], 'a última palavra cortada'); igual(inteiro([...dito.slice(0, 10), 'one']), [true, null], 'uma palavra perdida no meio não derruba o filme'); igual(inteiro([]), [false, 'mudo'])
  igual(inteiro([...dito.slice(0, 7), 'and', 'that', 'was', 'it']), [false, 'incompleta']); igual(inteiro(dito.map((x) => (x === 'another' ? 'anothr' : x))), [true, null]); for (const s of [7, null, undefined, 0, 30, NaN]) igual(inteiro(dito, s), [false, 'duracao'], String(s)); igual(inteiro(dito, 14.2), [true, null])
  // a última frase em ordem, sem aproveitar a palavra que já apareceu, e as mesmas negações
  const linha1 = (t) => [[{ ref: 0, nome: 'Ana', texto: t }]], c1 = (t, d) => { const c = M.conferirTrecho2412(d.split(' '), linha1(t), 15); return c.ok ? 'ok' : c.motivo }, corre = 'My father wound it every night before the storm. Elias, I told you to run. Do not run!'
  for (const [t, d, quer] of [[corre, corre, 'ok'], [corre, 'My father wound it every night before the storm. Elias, I told you to run.', 'sem_fim'], [corre, "My father wound it every night before the storm. Elyas, I told you to run. Don't run!", 'ok'], [corre, 'My father wound it every night before the storm. Elias, I told you to run. Do run!', 'sem_fim'],
    ['We will open the door tonight and they will never come back.', 'We will open the door tonight and they will come back.', 'negacao'], ['We will open the door tonight and they will come back.', 'We will not open the door tonight and they will come back.', 'negacao'], ["I can't stay here and you won't leave me alone tonight.", 'I cannot stay here and you will not leave me alone tonight.', 'ok'],
    ['There are 3 boats in the harbor and I counted twelve lamps.', 'There are three boats in the harbor and I counted 12 lamps.', 'ok'], ['My father wound it every night before the storm. He said stop. Then he said go. Then he said stop.', 'My father wound it every night before the storm. He said stop. Then he said go.', 'sem_fim'], ['The storm is over. Step back now and go.', 'The storm is over. Step back now and glow.', 'ok'],
    // o sentido e a última palavra ouvida [volta do GPT, 25/12 23:44]
    ['My father wound it every night. Nobody could stop the storm.', 'My father wound it every night. Nobody could stop the stork.', 'sem_fim'], 
    // a negação presa ao verbo dela [volta do GPT, 26/12 00:34]
    ['My father wound it. I did promise. I will not leave her behind.', 'My father wound it. I did not promise. I will leave her behind.', 'negacao'], ['My father wound it. I did promise. I will not leave her behind.', 'My father wound it. I did promise. I will not leave her behind.', 'ok'], ['My father wound it. I did promise. I will not leave her behind.', "My father wound it. I did promise. I won't leave her behind.", 'ok'],
    ['He did not go but she did. My father wound the clock before the storm.', 'He did go but she did not. My father wound the clock before the storm.', 'negacao'], ['He did not go but she did. My father wound the clock before the storm.', 'She did not go but he did. My father wound the clock before the storm.', 'negacao'], ['We never open it when the sea is calm. Elias, close the hatch.', 'We open it when the sea is never calm. Elias, close the hatch.', 'negacao'],
    ['No, Elias is here tonight. My father wound the clock before the storm.', 'No, Elyas is here tonight. My father wound the clock before the storm.', 'ok'], ['Nobody opened the old hatch tonight. My father wound the clock.', 'Nobody opened the old hatch at night. My father wound the clock.', 'negacao'],
    [corre, corre + ' Run!', 'sem_fim'], [corre, corre + ' Okay.', 'sem_fim'], ['It is over now. Go, Elias. Go. Go.', 'It is over now. Go, Elias. Go. Go.', 'ok'], ['My father wound it every night. Elias, the door is locked.', 'My father wound it every night. Elias, the door is unlocked.', 'sem_fim'], ['My father wound it every night. Elias, the door is locked.', 'My father wound it every night. Elias, the door is locked.', 'ok'],
    ['The door is locked tonight. My father wound the clock before the storm.', 'The door is unlocked tonight. My father wound the clock before the storm.', 'negacao'], ['I am happy about the letter. My father wound the clock before the storm.', 'I am unhappy about the letter. My father wound the clock before the storm.', 'negacao'], ['Be careful with the letter. My father wound the clock before the storm.', 'Be careless with the letter. My father wound the clock before the storm.', 'negacao'],
    ['Open the old door tonight. My father wound the clock before the storm.', 'Close the old door tonight. My father wound the clock before the storm.', 'negacao'], ['It is possible to stay here. My father wound the clock before the storm.', 'It is impossible to stay here. My father wound the clock before the storm.', 'negacao'], ['The doors opened by themselves. Mara saw them close before the storm.', 'The doors open by themselves. Mara saw them close before the storm.', 'ok'],
    ['Then the room was under the stairs. My father wound the clock before the storm.', 'Then the room was under the stair. My father wound the clock before the storm.', 'ok'], ['The storm is over. Step back now and go.', 'The storm is over. Step back now and', 'sem_fim'], ['The storm is over. Keep the stairs well-lit.', 'The storm is over. Keep the stairs well lit.', 'ok'], ['The storm is over. Meet me at 7.', 'The storm is over. Meet me at seven.', 'ok'], ['Run to the boat now. You must not go.', 'Run to the boat now. You must', 'sem_fim'], ['The storm is over tonight. Please do not go.', 'The storm is over tonight. Please do go.', 'sem_fim'], ['The storm is over tonight. It was me, not you. Tell them no.', 'The storm is over tonight. It was me, not you. Tell them so.', 'sem_fim'], [corre, corre.replace('Do not run!', 'Do not stop!'), 'sem_fim'], [corre, corre.replace('Do not run!', 'Do not ran!'), 'ok'], ['The storm is over tonight. Leave the lamp on.', 'The storm is over tonight. Leave the lamp off.', 'sem_fim'], ['The storm is over tonight. I will not. Tell them not.', 'The storm is over tonight. I will not. Tell them now.', 'negacao'], ['The storm is over tonight. Bring it to me.', 'The storm is over tonight. Bring it to him.', 'sem_fim'], ['Leave the lamp on for Elias.', 'Leave the lamp on for Elyas.', 'ok'], ['Nobody could lift it, so I could not either.', 'Nobody could lift it, so I could either.', 'negacao']]) assert.equal(c1(t, d), quer, t + ' ← ' + d)
  // toda negação movida, tirada ou posta em QUALQUER lugar devolve; uma palavra mal ouvida longe dela e do fim, não
  for (const t of ['I will not save him. I will save her. Close the hatch behind you now.', 'I did promise. I will not leave her behind. My father wound the old clock.', 'Nobody opened it. Somebody closed it. We never found the key to the lamp room.', 'He did not go but she did. Elias, light the lamp before the storm comes back.', 'We can stay here. You can go home. Mara, do not open the hatch before morning.']) {
    const ws = t.split(' '), so = (x) => x.toLowerCase().replace(/[^a-z]/g, ''), negs = ws.flatMap((x, k) => (/^(?:not|never|nobody)$/.test(so(x)) ? [k] : [])), falhou = []
    assert.equal(c1(t, t), 'ok', t)
    for (const k of negs) { const sem = ws.filter((_, n) => n !== k); if (c1(t, sem.join(' ')) === 'ok') falhou.push('sem ' + k); for (let p = 0; p <= sem.length; p++) if (p !== k) { const d = [...sem.slice(0, p), so(ws[k]), ...sem.slice(p)]; if (d.map(so).join(' ') !== ws.map(so).join(' ') && c1(t, d.join(' ')) === 'ok') falhou.push(d.join(' ')) } }
    for (let p = 0; p <= ws.length; p++) if (c1(t, [...ws.slice(0, p), 'not', ...ws.slice(p)].join(' ')) === 'ok') falhou.push('a mais em ' + p)
    assert.deepEqual(falhou, [], t)
  }
  for (const [t, d] of [['My father wound the old clock. Do not open the hatch.', 'My brother wound the old clock. Do not open the hatch.'], ['The boat came back at noon. I did not see her.', 'The boat came back at new. I did not see her.']]) assert.equal(c1(t, d), 'ok', d)
  // afirmativa e negativa trocadas de ORDEM, com as mesmas palavras: devolve, seja qual for o tamanho, e no começo, no meio ou no fim
  for (const v of ['go back there', 'go', 'save him', 'open the old iron gate for you', 'tell my father about the boat tonight']) for (const [a, b] of [['Then go now. ', ''], ['', ' Hold the lamp for me.'], ['The clock stopped at noon. ', ' Hold the lamp for me.'], ['My father wound the old clock tonight. ', '']]) {
    const sim = 'I will ' + v + '.', nao = 'I will not ' + v + '.'
    for (const [x, y] of [[sim, nao], [nao, sim]]) { assert.equal(c1(a + x + ' ' + y + b, a + x + ' ' + y + b), 'ok', a + x + y + b); assert.notEqual(c1(a + x + ' ' + y + b, a + y + ' ' + x + b), 'ok', a + x + y + b) }
  }
  // a afirmativa contrária dita A MAIS, só antes ou só depois da frase com negação
  assert.equal(c1('I will not go back there. Hold the lamp for me now.', 'I will not go back there. I will go back there. Hold the lamp for me now.'), 'negacao'); assert.equal(c1('Hold the lamp for me now. I will not go back there. The clock stopped.', 'I will go back there. Hold the lamp for me now. I will not go back there. The clock stopped.'), 'negacao')
  // TODO par de contrários da lista, nos dois sentidos, devolve, também depois de unir as palavras de som igual ("buy" / "by")
  const pares = /const OPOSTOS = '([^']+)'/.exec(ler(MOD))[1].split('|').map((p) => p.split(' ')); assert.ok(pares.length > 25)
  assert.deepEqual(pares.flatMap(([a, b]) => [[a, b], [b, a]]).filter(([a, b]) => { const f = (w) => 'Mara, remember the word ' + w + ' for me tonight. The last train leaves before the storm.'; return c1(f(a), f(a)) !== 'ok' || c1(f(a), f(b)) === 'ok' }), [])
  // a palavra que muda o alcance do "not" não some
  for (const w of ['just', 'really', 'quite', 'only', 'simply', 'very', 'always']) for (const [x, y] of [['not ' + w, 'not'], ['not', 'not ' + w]]) { const f = (n) => 'He did ' + n + ' steal the money. He burned the bank to the ground.'; assert.notEqual(c1(f(x), f(y)), 'ok', f(x) + ' ← ' + f(y)) }
  assert.notEqual(c1('We do not live well here. Hold the lamp for me.', 'We do not live here. Hold the lamp for me.'), 'ok')
  // a mesma fala em outra escrita passa em qualquer lugar da fala, nos dois sentidos: número, título, contração, britânico e americano
  const OUTRA = [['I am forty-five years old', 'I am 45 years old'], ['We leave at seven thirty', 'We leave at 7:30'], ['It costs twenty dollars', 'It costs $20'], ['He won in nineteen ninety-nine', 'He won in 1999'], ['It sank in nineteen oh five', 'It sank in 1905'], ['We meet Mister Brown', 'We meet Mr. Brown'], ['I am going to win', "I'm gonna win"], ['We do this every day', 'We do this everyday'], ['I cannot stay', "I can't stay"], ['It is all right', "It's alright"], ['Ninety percent agreed', '90% agreed'], ['Good night old friend', 'Goodnight old friend'], ['The first train left', 'The 1st train left'], ['The twenty-first train left', 'The 21st train left'], ['A hundred ships sank', '100 ships sank'], ['Two thousand five hundred ships sank', '2,500 ships sank'], ['I do not live here any more', "I don't live here anymore"],
    ...'cancelled canceled|travelled traveled|modelling modeling|labelled labeled|signalling signaling|traveller traveler|jewellery jewelery|colour color|favourite favorite|neighbours neighbors|harbour harbor|theatre theater|centre center|metres meters|realise realize|organised organized|analyse analyze|defence defense|licence license|catalogue catalog|programme program|enrol enroll|fulfil fulfill|skilful skillful|mould mold|plough plow|cheque check|tyres tires|aeroplane airplane|moustache mustache|pyjamas pajamas|sceptical skeptical|judgement judgment|whisky whiskey|cosy cozy|learnt learned|burnt burned|dreamt dreamed|grey gray|greyer grayer|flour flower|theatres theaters'.split('|').map((p) => p.split(' ').map((w) => 'We all talked about the ' + w))]
  assert.deepEqual(OUTRA.flatMap(([a, b]) => [[a, b], [b, a]]).flatMap(([a, b]) => [[a + '.', b + '.'], [a + '. My father wound the clock.', b + '. My father wound the clock.'], ['My father wound the clock tonight. ' + a + '.', 'My father wound the clock tonight. ' + b + '.'], ['I will not go there. ' + a + '.', 'I will not go there. ' + b + '.']]).filter(([a, b]) => c1('Mara, listen to me now. ' + a, 'Mara, listen to me now. ' + b) !== 'ok').map((x) => x.join(' ← ')), [])
  // e o que NÃO é a mesma fala continua devolvendo
  for (const [a, b] of [['He locked the cabin door', 'He unlocked the cabin door'], ['It costs twenty dollars', 'It costs $90'], ['He won in nineteen ninety-nine', 'He won in 1945'], ['The flight was cancelled', 'The flight was confirmed'], ['The first train left', 'The last train left']]) assert.notEqual(c1('My father wound the clock tonight. ' + a + '.', 'My father wound the clock tonight. ' + b + '.'), 'ok', b)
  // número trocado devolve em fala curta e longa, no começo e no fim, nos dois sentidos; o mesmo número em outra escrita passa
  for (const [a, b, igualA] of [['$20', '$90', 'twenty dollars'], ['$2', '$4', 'two dollars'], ['$200', '$800', 'two hundred dollars'], ['15%', '50%', 'fifteen percent'], ['3 hours', '8 hours', 'three hours'], ['1999', '1990', 'nineteen ninety-nine'], ['one million', 'two million', 'one million'], ['twelve', 'twenty', '12'], ['$1,500', '$1,900', 'fifteen hundred dollars'], ['45', '49', 'forty-five']])
    for (const f of [(x) => 'I will pay you ' + x + '.', (x) => 'He said ' + x + ' and then he left the old house without his coat or his keys tonight.', (x) => 'My father wound the clock. Mara, I counted it twice and it is ' + x + '.']) { assert.notEqual(c1('Listen to me now, Mara. ' + f(a), 'Listen to me now, Mara. ' + f(b)), 'ok', f(a) + ' ← ' + f(b)); assert.notEqual(c1('Listen to me now, Mara. ' + f(b), 'Listen to me now, Mara. ' + f(a)), 'ok', f(b) + ' ← ' + f(a)); if (a !== '$1,500') assert.equal(c1('Listen to me now, Mara. ' + f(a), 'Listen to me now, Mara. ' + f(igualA)), 'ok', f(a) + ' ← ' + f(igualA)) }
  const CAUDA = ' My father wound the clock and went to bed before the storm.' // o fim da fala igual: quem devolve é a conferência do sentido
  // as mesmas palavras em outra ordem não são a mesma fala: todo par de contrários e quem faz o quê, na mesma frase e em frases vizinhas
  assert.deepEqual(pares.filter(([a, b]) => { const f = (x, y) => 'Mara, remember ' + x + ' for the boat tonight and ' + y + ' for the old house by the lake.' + CAUDA; return c1(f(a, b), f(a, b)) !== 'ok' || c1(f(a, b), f(b, a)) !== 'negacao' }), [])
  for (const [a, b] of [['Open the front door. Close the back window.', 'Close the front door. Open the back window.'], ['We all know that Mara saved Elias from the sea.', 'We all know that Elias saved Mara from the sea.'], ['I trust you with the lamp tonight, my friend.', 'You trust I with the lamp tonight, my friend.'], ['He lost the key and she found it by the lake.', 'She lost the key and he found it by the lake.'], ['Turn left at the bridge and then right at the mill.', 'Turn right at the bridge and then left at the mill.'], ['I have to pay $2 for parking.', 'I have to pay $4 for parking.'], ['We went to four shops for two coats and one hat.', 'We went to two shops for four coats and one hat.'], ['Give $20 to Elias and $50 to Mara tonight.', 'Give $50 to Elias and $20 to Mara tonight.']]) { for (const fim of ['', CAUDA]) { assert.equal(c1('Listen now, Mara. ' + a + fim, 'Listen now, Mara. ' + a + fim), 'ok', a); assert.notEqual(c1('Listen now, Mara. ' + a + fim, 'Listen now, Mara. ' + b + fim), 'ok', b); assert.notEqual(c1('Listen now, Mara. ' + b + fim, 'Listen now, Mara. ' + a + fim), 'ok', a) } }
  // nomes parecidos no mesmo filme: trocados devolvem, em toda posição; a grafia que não é de ninguém passa
  for (const [x, y, torto] of [['Mara', 'Mira', 'Marah'], ['Dan', 'Dean', 'Dann'], ['Elias', 'Elena', 'Elyas'], ['John', 'Joan', 'Jon'], ['Lena', 'Lina', 'Lenna'], ['Luca', 'Lucas', 'Lucca'], ['Jame', 'James', 'Jaime'], ['Marco', 'Marcus', 'Marko']]) for (const f of [(a, b) => 'Yesterday ' + a + ' saved ' + b + ' again.', (a, b) => 'We know that ' + a + ' left the boat and ' + b + ' took the lamp.', (a, b) => 'Tell ' + a + ' that ' + b + ' is waiting by the lake tonight.']) for (const fim of ['', CAUDA]) { const t = 'Listen to me now. ' + f(x, y) + fim; assert.equal(c1(t, t), 'ok', t); assert.notEqual(c1(t, 'Listen to me now. ' + f(y, x) + fim), 'ok', f(y, x)); assert.notEqual(c1(t, 'Listen to me now. ' + f(y, y) + fim), 'ok', f(y, y)); if (fim) assert.equal(c1(t, 'Listen to me now. ' + f(torto, y) + fim), 'ok', f(torto, y)) }
  // o nome no começo da frase, dito por outra pessoa, e o que só existe na outra metade do filme
  { const c2 = (t, d, filme = []) => M.conferirTrecho2412(d.split(' '), [[{ ref: 0, nome: 'Narrator', texto: t }]], 15, filme).motivo ?? 'ok', F2 = [{ ref: 0, nome: 'Narrator', texto: 'Mira never came back.' }]
    for (const fim of ['', CAUDA]) { assert.equal(c2('Mara saved Mira again.' + fim, 'Mara saved Mira again.' + fim), 'ok'); for (const d of ['Mara saved Mara again.', 'Mira saved Mira again.', 'Mira saved Mara again.']) assert.notEqual(c2('Mara saved Mira again.' + fim, d + fim), 'ok', d) }
    const t = 'Then the storm took Mara from us.' + CAUDA; assert.equal(c2(t, t.replace('Mara', 'Mira')), 'ok', 'sem Mira no filme, é a escuta'); assert.equal(c2(t, t.replace('Mara', 'Mira'), F2), 'negacao', 'Mira existe na outra metade'); assert.notEqual(c2('Then the storm took Mara.', 'Then the storm took Mira.', [{ ref: 0, nome: 'Narrator', texto: 'They never found Mira.' }]), 'ok', 'e no meio da frase, na outra metade'); assert.equal(c2('Then the storm took Mara.', 'Then the storm took Mira.'), 'ok') }
  { const monta = mut && mut[0] === MONTA ? ler(MONTA).replace(mut[1], () => mut[2]) : ler(MONTA); assert.ok(monta.includes('falaLonga2412.falas[k], lido.durationSeconds, falaLonga2412.falas.flat(2))'), 'a rota passa as falas do filme inteiro') }
  // número × palavras que soam como número em volta, em todas as posições
  for (const f of [(x) => 'I have to pay ' + x + ' dollars for parking tonight.', (x) => 'He ate too much and won ' + x + ' coins for the boat.', (x) => 'It was too late to buy ' + x + ' lamps for the two of us.', (x) => 'I waited for ' + x + ' hours to see you win.']) for (const a of ['one', 'two', 'four', 'eight', 'ten']) for (const b of ['one', 'two', 'four', 'eight', 'ten']) { const r = c1('Listen now, Mara. ' + f(a) + CAUDA, 'Listen now, Mara. ' + f(b) + CAUDA); if (a === b) assert.equal(r, 'ok', f(a)); else assert.notEqual(r, 'ok', f(a) + ' ← ' + f(b)) }
  assert.notEqual(c1('Mara, he found one hour of peace on the boat.' + CAUDA, 'Mara, he found an hour of peace on the boat.' + CAUDA), 'ok', '"one hour" é número'); assert.equal(c1('Mara, the old one is for you, my friend.' + CAUDA, 'Mara, the old is for you, my friend.' + CAUDA), 'ok', '"the old one" não é')
  // uma palavra comum que a escuta comeu ou trocou, longe do fim, continua com a folga
  for (const [a, b] of [['Come here and open the old door for me, please, before the storm.', 'Come and open the old door for me, please, before the storm.'], ['I think she lost her coat on the boat last winter.', 'I think he lost her coat on the boat last winter.'], ['Elias left his hat on the old boat last winter.', 'Elyas left his hat on the old boat last winter.'], ['We need two keys for the old lamp room tonight.', 'We need to keys for the cold lamp room tonight.']]) assert.equal(c1('Listen to me, Mara. ' + a, 'Listen to me, Mara. ' + b), 'ok', b)
  // número antes de QUALQUER coisa, simples ou composto, devolve quando troca, nos dois sentidos; a palavra que só soa como número não atrapalha
  { const N = ['2', '4', '8', '22', '24', '28', '21', '102', '104', '3', '30', '13']; for (const a of N) for (const b of N) if (a !== b) for (const f of [(x) => 'We need ' + x + ' keys.', (x) => 'Mara, my father kept ' + x + ' old clocks in this house and he wound them every night.']) assert.notEqual(c1('Listen to me now, Mara. ' + f(a), 'Listen to me now, Mara. ' + f(b)), 'ok', f(a) + ' ← ' + f(b)) }
  for (const t of ['I waited for hours. It was too late to go home.', 'We won too many times. I ate for two people.', 'No one came. The old one is for you.', 'It took one hour to find twenty-one keys for eight men.', 'I went to four towns for one reason.']) { const u = 'Mara, listen now. ' + t; assert.equal(c1(u, u), 'ok', t); assert.equal(c1(u, u.replace(/\bto\b/g, 'two').replace(/\bfor\b/g, 'four').replace(/\bate\b/g, 'eight')), 'ok', 'só o som: ' + t) }
  assert.equal(c1('Mara, the old boat waited for us near the harbour all night. My father wound the clock.', 'Mara, the old boat waited us near the harbour all night. My father wound the clock.'), 'ok', 'um "for" comido não é número')
  for (const [a, b] of [['We need two keys', 'We need to keys'], ['He has four boats', 'He has for boats'], ['I saw eight men', 'I saw ate men']]) assert.equal(c1('Mara, listen to me now. ' + a + ' tonight.', 'Mara, listen to me now. ' + b + ' tonight.'), 'ok', b)
  // "to", "for", "won" e "ate" fora de número não contam
  assert.equal(c1('I want to go home for the night. We won the old boat.', 'I want two go home four the night. We one the old boat.'), 'ok')
  // o que foi ouvido IGUAL ao escrito sempre passa: ênfase em qualquer lugar, antes e depois de cada negação e de cada ponto
  for (const n of ['no', 'not', 'never', 'nobody', 'nothing']) for (const w of ['really', 'even', 'actually', 'oh', 'just', 'quite']) for (const p of [' ', '. ', '? ', ', ']) { const cap = /[.?]/.test(p) ? w[0].toUpperCase() + w.slice(1) : w; for (const t of ['I asked him to stay and he said ' + n + p + cap + ' the boat left at noon.', 'I asked him to stay and he said ' + n + p + cap + '?', cap + p + n + ' the boat left at noon. My father wound the clock.']) assert.equal(c1(t, t), 'ok', t) }
  // trecho BOM não volta por jeito de escrever: som igual, grafia dupla, contração, ênfase comida, nome próprio sozinho
  for (const [t, d] of [['Wait here for me tonight. Their lights are still on.', 'Wait hear for me tonight. There lights are still on.'], ['The clock stopped at noon. The sky turned grey.', 'The clock stopped at noon. The sky turned gray.'], ['My father wound the clock. Hold on tight. Elias!', 'My father wound the clock. Hold on tight. Elyas!'], ["My father wound the clock tonight. It's over!", 'My father wound the clock tonight. It is over!'],
    ['I really will not leave her behind tonight. Hold the lamp.', 'I will not leave her behind tonight. Hold the lamp.'], ['We did not even open the iron gate. Hold the lamp.', 'We did not open the iron gate. Hold the lamp.'], ['We did not open the iron gate. Hold the lamp.', 'We did not even open the iron gate. Hold the lamp.'], ["I don't know her favourite colour. Hold the lamp.", 'I do not know her favorite color. Hold the lamp.'], ["That's my boat. Let's go home. She's waiting by the sea.", 'That is my boat. Let us go home. She is waiting by the see.']]) assert.equal(c1(t, d), 'ok', d)
  const curto = [[{ ref: 0, nome: 'Ana', texto: 'The boat never came back to us and nobody asked why it left.' }], [{ ref: 0, nome: 'Ana', texto: 'I know.' }]]; assert.equal(M.conferirTrecho2412('The boat never came back to us and nobody asked why it left'.split(' '), curto, 15).motivo, 'plano_sem_fala')
  igual(M.palavrasDoFilme2412([w(1, 2), w(1, 2)], e(13.9, 0.5)).map((x) => x.start), [1, 1.8, 15.7, 16.5])

  // D — o nosso escritor: 8 planos, a emenda no pedido e na conferência; sem o plano, o filme de 15 s de sempre
  const W = load('@/lib/cinematic/escritorDeDialogo2511')
  const nus = ['Elias stands in a lighthouse lamp room at dusk', 'Mara climbs into the lamp room with a lantern', ...CUES.slice(2)]
  const bruto = (falas = FALAS) => JSON.stringify({ speakers: ['Elias', 'Mara'], people: [{ name: 'Elias', role: 'keeper', kind: 'adult', age: 62, look: 'man' }], shots: falas.map(([speaker, line], i) => ({ cue: nus[i], lines: [{ speaker, line }] })) })
  const conf = (f) => W.conferirDialogo2511(bruto(f), [], W.PLANO_DE_30S_2412.limites, 30, W.PLANO_DE_30S_2412)
  assert.ok('dialogo' in conf(), conf().motivo); igual(conf().dialogo.secoes.map((x) => x.secao), SECOES)
  const emTudo = FALAS.map(([n, t]) => [n, t.replace(/\.$/, '...')]); assert.equal(conf(emTudo).motivo, 'sem_corte')
  assert.equal(W.conferirDialogo2511(bruto()).motivo, 'secoes', 'sem o plano, 8 seções não são o filme de 15 s')
  for (const f of [W.pedidoDoDialogoDoCliente2511, W.pedidoDeUmPersonagem2412]) { const t = JSON.stringify(f('Two keepers talk', 30, W.PLANO_DE_30S_2412).messages); assert.match(t, /exactly 8 shots/); assert.match(t, /MICRO REWARD 6, PAYOFF/); assert.match(t, /no sentence, no list and no trailing thought crosses from shot 4 to shot 5/)
    const c = JSON.stringify(f('Two keepers talk', 15).messages); assert.match(c, /exactly 4 shots/); assert.doesNotMatch(c, /shot 5/) }
  // a 1ª resposta deixa a frase no ar na emenda; a 2ª conserta, e o roteiro que sai é o que o leitor do filme divide em dois
  const doCliente = (falas) => { const d = JSON.parse(bruto(falas)); return JSON.stringify({ speakers: [{ role: 'lighthouse keeper', name: 'Elias', age: 62, gender: 'man', look: 'a grey beard and a navy wool coat' }, { role: 'sailor', name: 'Mara', age: 35, gender: 'woman', look: 'short dark hair and a yellow raincoat' }], shots: d.shots }) }
  const pedidosIa = [], IDEIA = 'Elias, a lighthouse keeper, and Mara, a sailor, talk about wet footprints in the lamp room'
  const escrito = await W.escreverDialogo2511({ ideia: IDEIA, segundos: 30, plano: W.PLANO_DE_30S_2412, regua: 'casa', agora: () => 0, chamar: async (c) => { pedidosIa.push(c); return doCliente(pedidosIa.length === 1 ? emTudo : FALAS) } })
  assert.ok(escrito.script, JSON.stringify(escrito.relato)); assert.equal(pedidosIa.length, 2, 'a frase na emenda pede UM acerto'); assert.ok(pedidosIa[0].max_tokens >= 1200); assert.match(pedidosIa[1].messages.at(-1).content, /no trailing thought crosses from shot 4 to shot 5/)
  const lido = load('@/lib/scriptParser').parseUserScript(escrito.script), doEscritor = M.planoDaFalaLonga2412(lido.segments, IDEIA + '\n' + escrito.script, null)
  assert.ok(!('motivo' in doEscritor), doEscritor.motivo); igual(doEscritor.trechos.map((x) => x.planos.length), [4, 4]); assert.match(doEscritor.elenco[0].canonica, /62-year-old/); assert.match(doEscritor.elenco[1].canonica, /35-year-old/)

  // E — a rota inteira
  const pedir = (x = {}) => pedirFilme({ email: CASA, script: roteiro(), idea: 'Two lighthouse keepers find wet footprints', folha: RETRATO, perfil: { video_credits: 100 }, source, ...x, corpo: { duration: 30, script_mode: 'verbatim', ...(x.corpo ?? {}) } })
  const aoMotor = (r) => r.pedidos.filter((x) => x.metodo === 'POST' && /queue\.fal\.run/.test(x.url) && !/flux/.test(x.url))
  const seco = await pedir({ corpo: { dry_run: true } })
  assert.equal(seco.status, 200, JSON.stringify(seco.json)); assert.equal(seco.json.verdict, 'PASS'); assert.equal(seco.saldo, 100); assert.equal(seco.envios.length, 0, 'o ensaio não chama ninguém')
  igual(seco.json.fala_longa_2412.trechos.map((t) => t.planos.flatMap((x) => x.falas).length), [4, 4]); assert.equal(seco.json.fala_longa_2412.mesma_voz.garantida, false)
  for (const [corpo, motivo] of [[{ prompt: roteiro(longa) }, 'longo'], [{ prompt: roteiro(FALAS.map(([, t]) => ['Elias', t]).map(([, t]) => ['Narrator', t])) }, 'sem_falas'], [{ aspect: '16:9' }, 'quadro']]) {
    const r = await pedir({ corpo }); assert.equal(r.status, 422, motivo + JSON.stringify(r.json).slice(0, 300)); assert.equal(r.json.reason, 'dialogue_not_possible'); assert.equal(r.json.detail, motivo); igual(r.credito, []); assert.equal(aoMotor(r).length, 0) }
  for (const [recusaDoMotor, n] of [[1, 1], [2, 2], ['rede2', 2]]) {
    const r = await pedir({ recusaDoMotor }); assert.equal(r.status, 422); assert.equal(r.json.reason, 'dialogue_not_possible'); igual(r.credito, [-18, 18], 'o crédito volta inteiro'); assert.equal(r.saldo, 100)
    assert.equal(aoMotor(r).length, n); assert.ok(aoMotor(r).every((x) => /google\/gemini-omni-flash\/v1\.2\/reference-to-video/.test(x.url)), 'nenhum outro motor entra no lugar')
    assert.equal(r.pedidos.filter((x) => /\/cancel$/.test(x.url)).length, n - 1, 'o trecho que já entrou é cancelado'); assert.ok(!r.mundo.registro.some((x) => x.tipo === 'voz'), 'narrador nenhum') }
  const cli = await pedir({ email: CLIENTE, corpo: { dialogue_or_ask: false } })
  assert.ok(!JSON.stringify(cli.json).includes('fala_longa_2412')); assert.equal(cli.evento('fala_longa_30_2412').length, 0, 'cliente nunca entra')

  // F — o acompanhamento e a montagem, com os dois clipes de mentira
  const cadeia = async (modo) => {
    const ditos = modo === 'troca' || modo === 'inverte' || modo === 'inteiro' ? CORRE : FALAS
    const ouvido = [0, 1].map((k) => ditos.slice(k * 4, k * 4 + 4).map((l) => l[1]).join(' ')); if (modo === 'mudo') ouvido[1] = ''; if (modo === 'metade') ouvido[0] = ouvido[0].split(' ').slice(0, 16).join(' '); if (modo === 'troca') ouvido[1] = ouvido[1].replace('Do not run!', 'Do not stop!'); if (modo === 'inverte') ouvido[1] = ouvido[1].slice(0, ouvido[1].indexOf('run.') + 4); if (modo === 'sem_fim') ouvido[1] = ouvido[1].split(' ').slice(0, -2).join(' '); if (modo === 'trocado') ouvido[1] = 'something else entirely happened to everybody today my good folks'
    const fontes = []; let ids = []
    const r = await pedir({ script: roteiro(ditos), escuta: async (c) => { const x = Buffer.from(await c.file.arrayBuffer()), v = ouvido[x[x.length - 1]].split(' ').filter(Boolean), colado = modo === 'colado', d = (colado ? 15 : 13.6) / Math.max(1, v.length), z = colado ? 0 : 0.4; return { text: '', words: v.map((word, i) => ({ word, start: z + i * d, end: z + (i + (colado ? 1 : 0.9)) * d })) } },
      redeAntes: async (url, init) => {
        const m = /queue\.fal\.run\/google\/.*requests\/([0-9a-f-]+)(\/status)?$/.exec(url)
        if (m) { const k = ids.indexOf(m[1]); return m[2] ? J({ request_id: m[1], status: 'COMPLETED' }) : modo === 'caiu' && k === 1 ? J({ detail: 'content policy' }, 422) : J({ video: { url: `https://fal.media/clipe${k}.mp4` } }) }
        // KINEO-VOLUME-DA-FALA-2612 — o nivelador da fal (só na casa) e o som que ele devolve
        if (/ffmpeg-api\/loudnorm$/.test(url)) return modo.startsWith('nivelado') ? J({ audio: { url: `https://fal.media/nivel${init.corpo.audio_url.match(/clipe(\d)/)?.[1] ?? 'x'}.wav` }, summary: { input_integrated: -22.4, input_true_peak: -7, output_integrated: modo === 'nivelado_meio' && /clipe1/.test(init.corpo.audio_url) ? -30 : -14.1 } }) : J({ detail: 'fora do ar' }, 503)
        if (/fal\.media\/nivel\d/.test(url)) return new Response(wavDe(modo === 'nivelado_curto' ? 1 : 15), { status: 200 })
        const c = /fal\.media\/clipe(\d)/.exec(url); if (c) return new Response(mp4De(modo === 'curto7' && c[1] === '1' ? 7 : 15, Number(c[1])), { status: 200 })
        if (/creatomate/.test(url)) { fontes.push(init.corpo); return J([{ id: 'render-1', status: 'planned' }]) }
        return null } })
    assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 400)); ids = r.json.fal_request_ids; const X = r.mundo
    igual(r.json.fal_models.map((m) => m), Array(2).fill('google/gemini-omni-flash/v1.2/reference-to-video')); const env = aoMotor(r).map((x) => x.corpo); igual(env[0].image_urls, env[1].image_urls); assert.equal(env[0].image_urls.length, 2); assert.notEqual(env[0].image_urls[0], env[0].image_urls[1])
    const st = await X.load('@/app/api/cinematic-clip-status/route.ts').GET(new X.NextRequest(`https://www.usekineo.com/api/cinematic-clip-status?generationId=${r.json.generationId}&ids=${encodeURIComponent(JSON.stringify(ids))}`)), sj = await st.json()
    const saida = { status: st.status, credito: r.credito, reenvios: aoMotor({ pedidos: X.registro.filter((x) => x.tipo === 'rede') }).length }; if (st.status !== 200) return saida
    const montar = () => X.load('@/app/api/compose/route.ts').POST(new X.NextRequest('https://www.usekineo.com/api/compose', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ generationId: r.json.generationId, clip_urls: sj.clips.map((c) => c.url),
      voiceover_script: r.json.voiceover_script, duration: 30, quality: 'cinematic_ai', aspect: '9:16', language: 'en', title: 'x', scene_captions: ['', ''] }) }))
    const cp = await montar(), denovo = cp.status === 200 ? null : (await montar()).status // a tela insiste: nem filme, nem segundo estorno
    return { ...saida, montagem: cp.status, denovo, voz: X.registro.filter((x) => x.tipo === 'voz').length, fonte: fontes[0]?.source ?? fontes[0] }
  }
  const caiu = await cadeia('caiu'); assert.equal(caiu.status, 502); igual(caiu.credito, [-18, 18], 'um trecho perdido devolve tudo'); assert.equal(caiu.reenvios, 2, 'nada é refeito sozinho')
  for (const modo of ['mudo', 'trocado', 'metade', 'sem_fim', 'curto7', 'inverte', 'troca']) { const r = await cadeia(modo); assert.equal(r.montagem, 422, modo); assert.ok(r.denovo >= 400, modo + ' de novo: ' + r.denovo); igual(r.credito, [-18, 18], modo + ': um estorno só, mesmo pedindo duas vezes'); assert.equal(r.fonte, undefined); assert.equal(r.voz, 0) }
  const ok = await cadeia('ok'); assert.equal(ok.montagem, 200); igual(ok.credito, [-18], 'o preço de um filme de 30 s de hoje'); assert.equal(ok.voz, 0, 'sem narrador')
  const el = ok.fonte.elements, v = el.filter((x) => x.type === 'video'); assert.equal(ok.fonte.duration, 29.7); assert.equal(v.length, 2); assert.ok(!el.some((x) => x.type === 'audio'), 'sem narração e sem música por cima')
  igual(v.map((x) => [x.track, x.time, x.duration, x.volume, x.audio_fade_out ?? null, x.audio_fade_in ?? null]), [[2, 0, 15, '100%', 0.3, null], [3, 14.7, 15, '100%', null, 0.3]])
  { const n = await cadeia('nivelado'), e = n.fonte.elements, sons = e.filter((x) => x.type === 'audio'); assert.equal(n.montagem, 200); igual(n.credito, [-18], 'nivelar não muda o preço'); igual(e.filter((x) => x.type === 'video').map((x) => x.volume), ['0%', '0%']); igual(sons.map((x) => [x.time, x.duration, x.volume]), [[0, 15, '100%'], [14.7, 15, '100%']]); assert.ok(sons.every((x, k) => new RegExp(`-fala-${k + 1}\\.wav$`).test(x.source) && !/fal\.media/.test(x.source)), 'o som mora no nosso bucket: ' + sons.map((x) => x.source)); assert.ok(!e.some((x) => x.type === 'text' && x.track === 11), 'sem cartão no rosto') }
  { const n = await cadeia('nivelado_meio'); assert.equal(n.montagem, 200); igual(n.fonte.elements.filter((x) => x.type !== 'text' && x.type !== 'shape').map((x) => [x.type, x.volume]), [['video', '188%'], ['video', '188%']], 'metade fora do pedido: os dois tocam o som do clipe, até onde o pico deixa') }
  { const n = await cadeia('nivelado_curto'); assert.equal(n.montagem, 200); igual(n.fonte.elements.filter((x) => x.type !== 'text' && x.type !== 'shape').map((x) => [x.type, x.volume]), [['video', '188%'], ['video', '188%']], 'som de 1 s não cala um clipe de 15 s') }
  assert.equal((await cadeia('inteiro')).montagem, 200, 'a mesma fala inteira vira filme')
  const grudado = await cadeia('colado'), vs = grudado.fonte.elements.filter((x) => x.type === 'video'); assert.equal(grudado.montagem, 200); assert.equal(grudado.fonte.duration, 30); igual(vs.map((x) => [x.time, x.duration, x.audio_fade_out ?? null, x.audio_fade_in ?? null]), [[0, 15, null, null], [15, 15, null, null]], 'sem silêncio, corte seco e nenhum som cruzado')
  assert.ok(el.filter((x) => x.type === 'shape').every((x) => x.track !== 3 && x.track !== 2), 'o véu não divide a trilha com o 2º trecho')
  const leg = el.filter((x) => x.type === 'text' && x.track === 5), texto = (x) => x.text.replace(/\[[^\]]*\]/g, '')
  assert.ok(leg.some((x) => x.time > 28 && /NAME/.test(texto(x))) && !leg.some((x) => /[.?!] \S/.test(texto(x))), 'a legenda cobre os dois trechos e não junta duas falas')
}
await suite(null)
console.log('PASS KINEO-FALA-LONGA-30-2412 · suíte')

const mutantes = [
  [MOD, "modo === 'internal' && contaDaCasaExata(email)", "modo === 'internal'"],
  [MOD, 'a.segundos === SEGUNDOS_DO_FILME_2412 &&', ''],
  [MOD, 'if (!fraseInteira2412(porSecao[c - 1].fim)) continue', ''],
  [MOD, '+ (i === n - 1 ? SILENCIO_NO_FIM_2412 : 0))\n', ')\n'],
  [MOD, 'Math.min(antes, total - antes) < PALAVRAS_MIN_DO_TRECHO_2412 || ', ''],
  [MOD, "if (elenco.length === 2 && (textoDizMenor2511(textoDoFilme)", "if (false && (textoDizMenor2511(textoDoFilme)"],
  [MOD, 'image_urls: [...a.fotos]', 'image_urls: k ? [...a.fotos].reverse() : [...a.fotos]'],
  [MOD, '{ fichas: a.elenco ', '{ '], [MOD, ".replace(` ${FIM_COM_FOLGA_2512}`, '')", ''],
  [MOD, 'CRUZAMENTO_2412, c1 - fim1, ini2)', 'CRUZAMENTO_2412)'], [MOD, 'folga >= CRUZAMENTO_MIN ? folga : 0', 'Math.max(CRUZAMENTO_MIN, folga)'], [MOD, "nota < 0.75 ? 'incompleta' as const : por_plano", 'por_plano'], [MOD, "por_plano.some((x) => x < 0.5) ? 'plano_sem_fala' as const : ", ''], [MOD, "!fim ? 'sem_fim' as const : ", ''], [MOD, "!negacao ? 'negacao' as const : null", 'null'], [MOD, 'comTudo === semUltima + 1 && ', ''], [MOD, 'comTudo === daCauda[cauda.length - 1] + 1 && ', ''], [MOD, 'if (k + f.length > ditas.length) return false', ''], [MOD, 'return bate(entre, de, ditas.length)', 'return true'], [MOD, '!(bate(entre, de, k) && ', '!(true && '], [MOD, 'if (contaNoSentido(w, anterior)) f.push(w); anterior = w', 'f.push(w)'], [MOD, 'f.push(w); anterior = w }', 'f.push(w); anterior = w } anterior = undefined'], [MOD, ".map(umaEscrita)) // na mesma", ') // na mesma'], [MOD, " || (w === 'really' && NEGACAO.test(anterior ?? ''))", ''], [MOD, 'MESMO_SOM.get(w) ?? BRITANICO', 'BRITANICO'], [MOD, 'return MESMO_SOM.get(x) ?? x }', 'return x }'], [MOD, 'return preso <= livre', 'return true'], [MOD, 'if ((nomes as NomesDoFilme).doFilme?.has(d)) return false', ''], [MOD, 'if (nomeDoFilme(e) && nomeDoFilme(d)) return false', ''], [MOD, "...filme.flatMap((l) => ouvidas2412(`${l.nome}. ${l.texto}`)), ", ''], [MONTA, ', falaLonga2412.falas.flat(2))', ')'], [MOD, ' ?? ((nomes as NomesDoFilme).noComeco?.has(w) ? w : null)', ' ?? null'], [MOD, 'return preso <= livre', 'return preso < Infinity'], [MOD, 'a.fixa || b.fixa || contrario(a.w, b.w)', 'a.fixa || b.fixa'], [MOD, 'a.fixa || b.fixa || contrario(a.w, b.w)', 'contrario(a.w, b.w)'], [MOD, 'return x !== null && y !== null && x !== y }', 'return false }'], [MOD, 'NUMERO.has(w) || ', ''], [MOD, "(w === 'one' && (UNIDADE.has(l[n + 1] ?? '') || DEZENAS.includes(l[n - 1] ?? '-')))", 'false'], [MOD, ' && pronomesNaOrdem(escritas, ditas)', ''], [MOD, '? porExtenso(w) : ', '? [w] : '], [MOD, 'MESMA_FALA.reduce((p, [de, para]) => p.replace(de, para), ', '((_f: unknown, x: string) => x)(0, '], [MOD, "'$1 is'", "'$1s'"], [MOD, '(?:un|in|im|il|ir|dis|non|mis)', '(?:zz)'], [MOD, 'OPOSTOS.some(', 'false && OPOSTOS.some('], [MOD, 'if (!nomes.has(e) || c.length < 3', 'if (c.length < 3'], [MOD, ' && daFinal >= final.length - folga(final.length)', ''], [MOD, 'curtaTrocada || ', ''], [MOD, "soaParecido(ultima, ditas[ditas.length - 1] ?? '') && ", ''], [MOD, "d === null ? 'duracao' as const : ", ''],
  [MOD, 'start: tres(w.start + e.inicio2)', 'start: w.start'],
  [MOD, 'for (const job of aceitos) await deps.cancelar(job).catch(() => null)', 'void 0'],
  [MOD, 'garantida: false', 'garantida: true'],
  [FALA, 'opcoes.tempos && opcoes.tempos.length === falas.length ? opcoes.tempos : duracoesDaFala2511(falas)', 'duracoesDaFala2511(falas).map((x, i, t) => (i === 0 ? x + 1 : i === t.length - 1 ? x - 1 : x))'],
  [ESC, "if (planoLongo && corteDaFalaLonga2412(", "if (false && corteDaFalaLonga2412("],
  [ESC, 'max_tokens: plano?.tokens ?? 700', 'max_tokens: 700'],
  [ROTA, "await releaseBirthClaim('long_dialogue_not_possible_no_charge')", 'void 0; ctxDespacho().totalPosts++; await submitGeminiTrialVideo({} as never, { apiKey: "k", onPost: () => {} })'],
  [ROTA, "if ('motivo' in envio2412) return pararSemFalaAgora2412(envio2412.motivo, null, envio2412.ambiguo)", "if ('motivo' in envio2412) return NextResponse.json({ reason: 'dialogue_not_possible' }, { status: 422 })"],
  [STATUS, 'failedCount > 0 && Boolean(durableClaim.response?.fala_longa_2412)', 'false'],
  [MONTA, '!!falaLonga2412 || falaPedida2611 &&', 'falaPedida2611 &&'],
  [MONTA, 'if (notas.some((n) => !n.ok) || s1 === null || s2 === null) return semFala2412()', 'if (s1 === null || s2 === null) return semFala2412()'],
  [MONTA, 'marcarFimDeFraseDoRoteiro(palavrasDoFilme2412(palavras2412, emenda), texto2412)', 'palavrasDoFilme2412(palavras2412, emenda)'],
  [LIB, 'if (falaLongaAtiva) for (const e of elements)', 'if (false) for (const e of elements)'],
  [LIB, '...(falaLongaAtiva.cruzamento > 0 ? { audio_fade_in: falaLongaAtiva.cruzamento } : {})', ''],
]
let mortos = 0
for (const m of mutantes) {
  assert.equal(ler(m[0]).split(m[1]).length, 2, 'mutante não aplica: ' + m[1])
  let caiu = false; try { await suite(m) } catch (e) { if (e?.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT') throw e; caiu = true } // máquina lenta não é defeito pego
  if (caiu) mortos++; else console.error('SOBREVIVEU: ' + m[1])
}
assert.equal(mortos, mutantes.length)
console.log(`PASS KINEO-FALA-LONGA-30-2412 · ${mortos}/${mutantes.length} defeitos plantados pegos`)
