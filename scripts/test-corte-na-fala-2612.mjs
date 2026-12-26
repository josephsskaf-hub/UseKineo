// CORTE-NA-FALA-2612 — a imagem troca quando a voz começa a frase da cena. Guardião sem rede e sem custo; as histórias são nossas.
// Trava: (a) pausa longa no meio: o corte vai atrás da voz, e a contagem de palavras errava; (b) línguas com acento, árabe, hindi e japonês (sem espaço); (c) soma igual ao clipe,
// piso de 2 s, cortes crescentes; (d) texto que não casa com a voz, voz sem palavras ou chave desligada = a conta de antes, byte a byte; (e) a frase repetida não puxa o corte para a
// primeira vez; (f) número escrito de outro jeito não derruba a conta; (g) o tempo das palavras não aparece no JSON da medida; (h) a rota e a frase de ação usam a mesma conta.
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const CORTE = 'lib/cinematic/corteNaFala2612.ts', K4 = 'lib/kling4Trial.ts', ACAO = 'lib/acaoAteOFim3011.ts', FALA = 'lib/kling4TrialScript.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const carrega = (mudar = {}) => createOfflineLoader({ globals: { setTimeout, clearTimeout }, source: (rel, t) => (mudar[rel] ? mudar[rel](t.replace(/\r\n/g, '\n')) : t) })
// a voz de mentira: cada fala começa num segundo e anda num passo; as pausas ficam entre as falas
const voz = (partes, passo = 0.3) => partes.flatMap(([inicio, texto]) => texto.split(/\s+/).filter(Boolean).map((word, k) => ({ word, start: +(inicio + k * passo).toFixed(2), end: +(inicio + (k + 1) * passo).toFixed(2) })))
const cortes = seg => seg.slice(0, -1).reduce((l, s) => [...l, (l.at(-1) ?? 0) + s], [])

const FAROL = ['The keeper climbs the stairs.', 'A storm hits the glass.', 'Then the lamp goes out.', 'Far below, someone lights a match.']
const FAROL_VOZ = [[0.2, FAROL[0]], [2.1, FAROL[1]], [8.2, FAROL[2]], [11.9, FAROL[3]]]
const LINGUAS = {
  espanhol: [['El niño encontró una llave dorada.', 'La puerta no existía ayer.', '¿Quién la abrió?'], [0.1, 6.2, 11.1]],
  arabe: [['وجدت الفتاة خريطة قديمة.', 'سارت نحو الجبل وحدها.', 'هناك كان الباب مفتوحا.'], [0.1, 3.4, 10.3]],
  hindi: [['लड़की को पुराना नक्शा मिला।', 'वह अकेली पहाड़ की ओर चली।', 'वहाँ दरवाज़ा खुला था।'], [0.1, 6.6, 9.8]],
  polones: [['Zegar stanął o północy.', 'Nikt nie słyszał kroków.', 'Ktoś zostawił świeże ślady.'], [0.1, 3.1, 10.2]],
}

async function problemas(mudar = {}, rota = readFileSync(ROTA, 'utf8').replace(/\r\n/g, '\n')) {
  const p = [], abre = carrega(mudar), C = abre(CORTE), K = abre(K4), A = abre(ACAO)
  // (a)
  const seg = C.segundosPelaFala2612(FAROL, voz(FAROL_VOZ), 15, 2)
  if (JSON.stringify(cortes(seg ?? [])) !== '[2,8,12]') p.push(`(a) cortes ${JSON.stringify(seg)}`)
  const antes = K.kling4TrialSceneDurationsPelaVoz(FAROL, 14), agora = K.kling4TrialSceneDurationsPelaVoz(FAROL, 14, 15, voz(FAROL_VOZ))
  if (JSON.stringify(agora) !== JSON.stringify(seg)) p.push(`(a) o montador não usa o corte pela fala: ${JSON.stringify(agora)}`)
  if (Math.abs(cortes(antes)[1] - 8.2) < 1) p.push('(a) a contagem de palavras já acertava: o exemplo não prova nada')
  // (b)
  for (const [nome, [falas, ini]] of Object.entries(LINGUAS)) {
    const r = C.iniciosDasFalas2612(falas, voz(falas.map((f, i) => [ini[i], f])))
    if (!r || r.slice(1).some((x, i) => Math.abs(x - ini[i + 1]) > 0.05)) p.push(`(b) ${nome}: ${JSON.stringify(r)}`)
  }
  const ja = ['少女は古い地図を見つけた。', '彼女は一人で山へ向かった。', '扉は開いていた。'], jaVoz = [['少女は', 0.1], ['古い', 0.9], ['地図を', 1.6], ['見つけた', 2.2], ['彼女は', 6.4], ['一人で', 7], ['山へ', 7.6], ['向かった', 8.1], ['扉は', 11.3], ['開いていた', 12]].map(([word, start]) => ({ word, start }))
  if (JSON.stringify(cortes(C.segundosPelaFala2612(ja, jaVoz, 15, 2) ?? [])) !== '[6,11]') p.push('(b) japonês')
  // (c)
  for (const [falas, partes] of [[['One.', 'Two now.', 'And three little words here.'], [[0.1, 'One.'], [0.6, 'Two now.'], [1.3, 'And three little words here.']]], [FAROL, [[0.1, FAROL[0]], [12.4, FAROL[1]], [13.4, FAROL[2]], [14.2, FAROL[3]]]]]) {
    const s = C.segundosPelaFala2612(falas, voz(partes, 0.1), 15, 2)
    if (!s || s.reduce((a, b) => a + b, 0) !== 15 || s.some(x => x < 2 || !Number.isInteger(x))) p.push(`(c) ${JSON.stringify(s)}`)
  }
  if (C.segundosPelaFala2612(FAROL, voz([[0.2, FAROL[0]], [5, FAROL[1]], [9, FAROL[2]], [15.2, FAROL[3]]]), 15, 2) !== null) p.push('(c) fala que começa depois do fim do clipe')
  // (d)
  const semCampo = JSON.stringify(K.kling4TrialSceneDurationsPelaVoz(FAROL, 14))
  for (const [nome, w] of [['sem palavras', []], ['nulo', null], ['outro texto', voz([[0.1, 'Bread rises slowly in the warm kitchen while the baker hums'], [7, 'an old song about the sea and the wind and the road home again']])], ['voz cortada no meio', voz(FAROL_VOZ.slice(0, 2))], ['tempo quebrado', voz(FAROL_VOZ).map((x, i) => (i === 6 ? { ...x, start: NaN } : x))]])
    if (JSON.stringify(K.kling4TrialSceneDurationsPelaVoz(FAROL, 14, 15, w)) !== semCampo) p.push(`(d) ${nome}: saiu da conta de antes`)
  if (!C.corteNaFalaLigado2612('public') || C.corteNaFalaLigado2612('off') || C.CORTE_NA_FALA_2612 !== 'public') p.push('(d) a chave')
  const vai = pv => JSON.stringify(K.buildKling4TrialInput(['a', 'b', 'c', 'd'], [], { voiceovers: FAROL, wordsPerSecond: 2.4, pelaVoz: pv }).input.multi_prompt.map(x => x.duration))
  if (vai({ segundosDaVoz: 14, palavras: voz(FAROL_VOZ) }) !== JSON.stringify(seg) || vai({ segundosDaVoz: 14 }) !== semCampo) p.push('(d) o pedido do motor')
  // (e)
  const eco = ['She opens the door.', 'She opens the door again.', 'She opens the door one last time.'], ecoIni = C.iniciosDasFalas2612(eco, voz([[0.1, eco[0]], [4.2, eco[1]], [9.1, eco[2]]]))
  if (JSON.stringify(ecoIni) !== '[0,4.2,9.1]') p.push(`(e) ${JSON.stringify(ecoIni)}`)
  // (i) contraexemplos da revisão: número que a voz escreve de outro jeito, palavra perdida, e frases curtas em fila
  const casa = (falas, partes, espera) => { const r = C.iniciosDasFalas2612(falas, voz(partes)); if (!r || r.some((x, k) => Math.abs(x - espera[k]) > 0.05)) p.push(`(i) ${falas[1].slice(0, 30)}: ${JSON.stringify(r)}`) }
  casa(['All through the night the light stayed on.', 'One year later the house was still empty.', 'Then a shadow stepped out of the doorway.'], [[0.1, 'All through the night the light stayed on.'], [5, '1 year later the house was still empty.'], [10.2, 'Then a shadow stepped out of the doorway.']], [0, 5, 10.2])
  casa(['Every autumn a thick silver mist rolled slowly over the quiet mountain town.', 'Two strangers arrived at midnight carrying a locked wooden chest.', 'By sunrise only deep muddy footprints remained along the road.'], [[0.1, 'Every autumn a thick silver mist rolled slowly over the quiet mountain town.'], [6.9, '2 strangers arrived at midnight carrying a locked wooden chest.'], [11.3, 'By sunrise only deep muddy footprints remained along the road.']], [0, 6.9, 11.3])
  casa(['The band marched toward the park.', 'Then a strange light covered the lake.', 'Nobody played another note.'], [[0.1, 'The band marched toward the park.'], [7, 'a strange light covered the lake.'], [11, 'Nobody played another note.']], [0, 7, 11])
  casa(['The harbor slept.', 'Twenty five boats left before dawn.', 'Only one came home.'], [[0.1, 'The harbor slept.'], [4.4, '25 boats left before dawn.'], [9.8, 'Only one came home.']], [0, 4.4, 9.8])
  if (C.iniciosDasFalas2612(['The sea was calm.', 'The sailors slept.', 'The storm came fast.'], voz([[0.1, 'The sea was calm for many long years before the old king ordered them out.'], [5, 'The sailors slept in the hold with their boots on and their knives close.'], [10, 'The storm came fast over the reef and broke the first mast in half.']], 0.25)) !== null) p.push('(i) voz de outro texto aceita')
  casa(['Nobody dared to move.', 'Ha ha ha ha ha ha ha ha ha ha, the clown laughed.', 'Then the lights died.'], [[0.1, 'Nobody dared to move.'], [4.3, 'Ha ha ha ha ha ha ha ha ha ha, the clown laughed.'], [10.5, 'Then the lights died.']], [0, 4.3, 10.5])
  if (C.iniciosDasFalas2612(['The harbor slept under heavy snow.', 'Morning bells woke the fishermen.', 'Only one came home.'], voz([[0.1, 'The harbor slept under heavy snow.'], [4.4, 'Mourn in bales folk of ethermen.'], [9.8, 'Only one came home.']])) !== null) p.push('(i) fala que a voz escreveu toda errada: tinha de voltar à conta de antes')
  const fila = ['She heard a knock at the front door.', 'She froze.', 'Another knock.', 'Her missing father stood outside with the same red suitcase he had taken away.'], filaVoz = voz([[0.1, fila[0]], [5.6, fila[1]], [6.4, fila[2]], [7.3, fila[3]]])
  if (JSON.stringify(cortes(C.segundosPelaFala2612(fila, filaVoz, 15, 2) ?? [])) !== '[4,6,8]') p.push(`(i) frases curtas em fila: ${JSON.stringify(C.segundosPelaFala2612(fila, filaVoz, 15, 2))}`)
  // em 400 falas sorteadas (sorteio fixo), o pior corte novo nunca passa do pior corte da conta de antes
  let s = 7; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (let v = 0; v < 400; v++) {
    const n = 2 + Math.floor(sorte() * 3), falas = [], partes = []; let t = 0.1
    for (let k = 0; k < n; k++) { const m = 2 + Math.floor(sorte() * 9), f = Array.from({ length: m }, (_, q) => 'word' + String.fromCharCode(97 + k) + String.fromCharCode(97 + q) + 'x').join(' '); falas.push(f); partes.push([+t.toFixed(2), f]); t += m * 0.3 + sorte() * 2.2 }
    if (t > 15) continue
    const w = voz(partes), ini = partes.map(x => x[0]), erro = seg => Math.max(...cortes(seg).map((c, k) => Math.abs(c - ini[k + 1])))
    const novo = K.kling4TrialSceneDurationsPelaVoz(falas, Math.min(15, t), 15, w), velho = K.kling4TrialSceneDurationsPelaVoz(falas, Math.min(15, t))
    if (novo && velho && erro(novo) > erro(velho) + 1e-6) { p.push(`(i) ficou pior que antes: ${JSON.stringify(ini)} → ${JSON.stringify(cortes(novo))}, antes ${JSON.stringify(cortes(velho))}`); break }
  }
  // (f)
  const ano = ['In 1931 the harbor froze.', '1931 people walked across it.', 'Only one turned back.'], anoVoz = voz([[0.1, 'In 1931 the harbor froze.'], [4.3, 'Nineteen people walked across it.'], [9.4, 'Only one turned back.']])
  const anoIni = C.iniciosDasFalas2612(ano, anoVoz)
  if (!anoIni || Math.abs(anoIni[1] - 4.3) > 0.05 || Math.abs(anoIni[2] - 9.4) > 0.05) p.push(`(f) ${JSON.stringify(anoIni)}`)
  // (g)
  const F = abre(FALA), medida = await F.medirFalaDoKling4Trial({ voiceoverScript: FAROL.join(' '), verbatim: true, scriptSpeed: null, voz: { id: null, voice: 'onyx', vertical: null, speedFactor: 1, defaultSpeed: 1 }, language: 'en', quality: 'cinematic_ai' }, { aquecivel: () => ({ chave: 'k', produzir: async () => true }), lookup: async () => ({ audioDuration: 14, words: voz(FAROL_VOZ) }) })
  if (medida.palavras?.length !== voz(FAROL_VOZ).length) p.push('(g) a medida não traz o tempo das palavras')
  if (/word|start|keeper/.test(JSON.stringify({ narration_fit: medida })) || 'palavras' in { ...medida }) p.push('(g) o texto da fala vazou para o JSON')
  // (h)
  const planos = ['The keeper climbs.', 'Rain on glass.', 'Dark room.', 'A match below.'], timing = { voiceovers: FAROL, wordsPerSecond: 2.4, pelaVoz: { segundosDaVoz: 14, palavras: voz(FAROL_VOZ) } }
  const comFrase = A.planosComAcaoAteOFim(planos, timing), semTempo = A.planosComAcaoAteOFim(planos, { ...timing, pelaVoz: { segundosDaVoz: 14 } })
  if (!A.comAcaoAteOFim || JSON.stringify(comFrase) !== JSON.stringify(A.comAcaoAteOFim(planos, seg)) || JSON.stringify(semTempo) !== JSON.stringify(A.comAcaoAteOFim(planos, JSON.parse(semCampo)))) p.push('(h) a frase de ação usa outros segundos')
  if (!rota.includes('if (kling4Timing.pelaVoz && kling4Fala?.palavras?.length) kling4Timing.pelaVoz.palavras = kling4Fala.palavras')) p.push('(h) a rota não passa o tempo das palavras')
  if (!rota.includes('pelaVoz: { segundosDaVoz: fala.seconds, ...(fala.palavras?.length ? { palavras: fala.palavras } : {})')) p.push('(h) o ensaio não mostra os mesmos cortes')
  return p
}

const troca = (de, para) => t => { if (t.split(de).length !== 2) throw new Error('mutante sem alvo: ' + de.slice(0, 60)); return t.replace(de, () => para) }
const erros = await problemas()
if (erros.length) { console.error('FALHOU\n' + erros.join('\n')); process.exit(1) }
const MUTANTES = [
  ['chave desligada', { [CORTE]: troca("CORTE_NA_FALA_2612: 'off' | 'public' = 'public'", "CORTE_NA_FALA_2612: 'off' | 'public' = 'off'") }],
  ['montador ignora as palavras', { [K4]: troca('timing.pelaVoz.segundosDaVoz, total, timing.pelaVoz.palavras)', 'timing.pelaVoz.segundosDaVoz, total)') }],
  ['frase de ação ignora as palavras', { [ACAO]: troca('timing.pelaVoz.segundosDaVoz, total, timing.pelaVoz.palavras)', 'timing.pelaVoz.segundosDaVoz, total)') }],
  ['a última palavra da fala anterior vira começo', { [CORTE]: troca(' || (b > 0 && textos[i - 1].inteiro.endsWith(m.texto))', '') }],
  ['palavra perdida ganha da escrita de outro jeito', { [CORTE]: troca('n - 2 * Math.max(a, b) - 3 * Math.abs(a - b)', 'n - 2 * (a + b)') }],
  ['voz de outro tamanho aceita', { [CORTE]: troca('Math.abs(fita.length - total) > Math.max(8, total * SOBRA_MAX)', 'false') }],
  ['uma letra igual basta', { [CORTE]: troca('BASTA = 6, BASTA_SEM_ESPACO = 3', 'BASTA = 1, BASTA_SEM_ESPACO = 1') }],
  ['sem pular a palavra escrita de outro jeito', { [CORTE]: troca('BASTA_SEM_ESPACO = 3, PULA = 3', 'BASTA_SEM_ESPACO = 3, PULA = 0') }],
  ['sem o piso', { [CORTE]: troca('for (let c = cortes[i - 1] + piso; c <= total - piso * (n - i); c++)', 'for (let c = cortes[i - 1] + 1; c <= total; c++)') }],
  ['piso empurra em fila', { [CORTE]: troca('const cortes = cortesDeMenorErro2612(inicios, total, piso)', 'const cortes = inicios.reduce((l: number[], x, i) => i ? [...l, Math.min(Math.max(Math.round(x), l[i - 1] + piso), total - piso * (inicios.length - i))] : [0], [])') }],
  ['a mais longe ganha o empate', { [CORTE]: troca('longe < melhor.longe', 'longe > melhor.longe') }],
  ['palavras no JSON', { [FALA]: troca('enumerable: false', 'enumerable: true') }],
  ['tempo quebrado aceito', { [CORTE]: troca('if (!Number.isFinite(p.start) || p.start < 0) return null', 'if (!Number.isFinite(p.start)) continue') }],
  ['fala depois do fim aceita', { [CORTE]: troca('if (!inicios || inicios[inicios.length - 1] >= total) return null', 'if (!inicios) return null') }],
]
let vivos = 0
for (const [nome, mudar] of MUTANTES) { let r; try { r = await problemas(mudar) } catch (e) { r = ['lançou: ' + e.message]; if (/sem alvo/.test(e.message)) { console.error(e.message); process.exit(1) } } if (!r.length) { vivos++; console.error('contraprova viva:', nome) } }
for (const [nome, de] of [['rota sem as palavras', ' && kling4Fala?.palavras?.length) kling4Timing.pelaVoz.palavras = kling4Fala.palavras'], ['ensaio sem as palavras', '...(fala.palavras?.length ? { palavras: fala.palavras } : {})']]) {
  const r = await problemas({}, readFileSync(ROTA, 'utf8').replace(/\r\n/g, '\n').replace(de, '')); if (!r.length) { vivos++; console.error('contraprova viva:', nome) }
}
if (vivos) process.exit(1)
console.log(`OK · corte na fala: 8 grupos de cenas e ${MUTANTES.length + 2} contraprovas`)
