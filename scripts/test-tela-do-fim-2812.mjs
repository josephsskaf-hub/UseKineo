// node scripts/test-tela-do-fim-2812.mjs — só arquivos locais, sem credencial, provedor ou banco.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import vm from 'node:vm'
import ts from 'typescript'

const arquivo = p => readFileSync(p, 'utf8').replaceAll('\r\n', '\n')
const git = (ref, p) => execFileSync('git', ['show', ref + ':' + p], { encoding: 'utf8', maxBuffer: 5_000_000 }).replaceAll('\r\n', '\n')
const carregar = createOfflineLoader({ globals: { AbortSignal } })
const leitor = carregar('lib/telaDoFim2812.ts')
const puro = x => JSON.parse(JSON.stringify(x))
const positivos = [
  ['The reel stops. Finish with a black title screen displaying:\nNight Cartography\nA map by Eli Ávila\n@north.maps', 'Night Cartography|A map by Eli Ávila|@north.maps'],
  ['End card: "A Room of Rain".', 'A Room of Rain'],
  ['She waves. End screen\n“Next ferry”\n“sails at noon”', 'Next ferry|sails at noon'],
  ['Closing title: Parallel 17', 'Parallel 17'],
  ['Final card:\nriver.test/maçã\n@ilhas', 'river.test/maçã|@ilhas'],
  ['End with a black screen reading “Lake  No. 9”', 'Lake  No. 9'],
  ['Finish on a title screen: Room 41\n\nMusic: cello only.', 'Room 41'],
  ['Última curva. Termine com uma tela preta com "Luz do Cais"', 'Luz do Cais'],
  ['Cartão de encerramento:\r\nSão Luís\r\npor Noé', 'São Luís|por Noé'],
  ['Tela final com o texto: Até amanhã!', 'Até amanhã!'],
  ['Pantalla final: Círculo de sal', 'Círculo de sal'],
  ['Cierra con una pantalla negra que diga «El muelle»', 'El muelle'],
  ['Terminez par un écran noir affichant «Nuit d’été»', 'Nuit d’été'],
  ['Carton de fin\nLes dunes\npar Agnès', 'Les dunes|par Agnès'],
  ['Schlussbild mit dem Text „Der Steg“', 'Der Steg'],
  ['Endkarte: Über das Moor', 'Über das Moor'],
  ['Schermata finale: La nostra via', 'La nostra via'],
  ['Eindkaart\nDe laatste boot', 'De laatste boot'],
  ['Ekran końcowy: Żółte światło', 'Żółte światło'],
  ['Kapanış kartı: Işık', 'Işık'],
  ['Финальный титр: Северное лето', 'Северное лето'],
  ['شاشة النهاية: على النهر', 'على النهر'],
  ['अंतिम स्क्रीन\nनदी की यात्रा', 'नदी की यात्रा'],
  ['エンドカード「灯台の町」', '灯台の町'],
  ['片尾卡：明日再見', '明日再見'],
  ['마지막 화면: "새벽의 문"', '새벽의 문'],
  ['Layar akhir: Jalan pulang', 'Jalan pulang'],
  ['Màn hình cuối: Bến xa', 'Bến xa'],
  ['Add an end card with the text "Aurora 28"', 'Aurora 28'],
  ['Termine com tela preta com:\nEstá na hora.\n@porto', 'Está na hora.|@porto'],
  ['Zakończ film na ekran końcowy: Woda', 'Woda'],
]
const negativos = [
  'Termine com a frase "Nunca desista".', 'End with the words "never give up".', // é fala do narrador, não cartão
  'A boy stares at the black screen: his own reflection moves.', 'The detective finds a black screen with "SOS" on her phone.',
  'Black screen. Then footsteps in a dark hallway.', 'No text on screen.',
  'Finish with a black screen.', 'End with a black screen with no text', 'Fade to black: distant trains',
  'Fade to black. "Tomorrow."', 'Put "The End" on a sign by the gate.', 'The last page of the book reads "Goodbye".',
  'Caption the last shot: Open late', 'Closing subtitles: Night walks', 'No end card: Never', 'Do not show an end screen: Now',
  'Narrator: "Subscribe to my channel!"', 'End with a CTA: Join today', 'End card: Narrator: Subscribe now',
  'Title of the film: Call me home. Open on the sea.', 'Start with a title screen: Arrival', 'Opening title card: The farm',
  'Title screen: Act I\n\nScene 1: A boat leaves.', 'End screen:', 'Final card: the channel name', 'End card: show my logo',
  'Tela preta sem texto', 'Cartão final: sem texto', 'Termina con una placa que dice «Sol»', 'Schwarzblende mit Musik.',
  'End card: <b>Été</b>', 'End card: [color #fff]No[/color]', 'End card: "unclosed', 'End card: ok\nnothing\nmore\nfourth',
  'End card: ' + 'x'.repeat(61), 'End card: ' + 'x'.repeat(60) + '\n' + 'ç'.repeat(60) + '\n!',
  'End card: "North" while the narrator says "Subscribe"', 'End card: \n\nMusic: strings', 'End card: Fade to black',
  'Narrator says "Follow us". End card: Follow us', 'Opening:\nTitle screen: The Car', 'End card: X\nEnd card: Y',
]
// Mesmas construções da revisão, com personagens e textos de teste.
const mar = 'A diver unrolls an old chart.'
const pedidos = [
  'End with the title: TIDAL ATLAS', 'End with a title card that says "TIDAL ATLAS".',
  'End with the title card "TIDAL ATLAS" in white letters.', 'End with a black screen and the words "TIDAL ATLAS".',
  'End with a black screen with the words "TIDAL ATLAS".', 'End on black with the title "TIDAL ATLAS".',
  'Fade to black, then the title "TIDAL ATLAS" appears.', 'The film ends with a title card: "TIDAL ATLAS".',
  'The video should end with a black screen that reads "TIDAL ATLAS".', 'At the end, show the title "TIDAL ATLAS" on a black screen.',
  'Final title card reads: TIDAL ATLAS', 'End title: TIDAL ATLAS', 'Ending: black screen with text "TIDAL ATLAS"',
  '\n- End card: TIDAL ATLAS', '\n**End card:** TIDAL ATLAS', '\nEND CARD - TIDAL ATLAS', '\n[END CARD: TIDAL ATLAS]',
  '\nScene 7: End card: TIDAL ATLAS', '\nEnd card text: TIDAL ATLAS',
  '"TIDAL ATLAS" in white letters at the end',
]
positivos.push(...pedidos.map(p => [mar + ' ' + p, 'TIDAL ATLAS']),
  ['Termine com tela preta escrito MARÉ ALTA', 'MARÉ ALTA'], ['Termine com tela preta escrito "MARÉ ALTA"', 'MARÉ ALTA'],
  ['Termine com o título "MARÉ ALTA".', 'MARÉ ALTA'], ['No final, uma tela preta com o texto "MARÉ ALTA".', 'MARÉ ALTA'],
  ['No fim, tela preta com a frase "MARÉ ALTA".', 'MARÉ ALTA'], ['Encerre com uma tela preta escrita "MARÉ ALTA".', 'MARÉ ALTA'],
  ['O vídeo termina com uma tela preta com "MARÉ ALTA".', 'MARÉ ALTA'],
  ['Termina con el título "MAREA ALTA".', 'MAREA ALTA'], ['Al final, una pantalla negra con el texto "MAREA ALTA".', 'MAREA ALTA'],
  ['Termina con una pantalla negra con la frase "MAREA ALTA".', 'MAREA ALTA'],
  ['Ende mit dem Titel „DIE FLUT“.', 'DIE FLUT'], ['Am Ende ein schwarzer Bildschirm mit dem Text „DIE FLUT“.', 'DIE FLUT'],
  ['Beende den Film mit einem schwarzen Bildschirm: „DIE FLUT“.', 'DIE FLUT'],
  ['Termine avec le titre « LA MARÉE ».', 'LA MARÉE'], ['À la fin, un écran noir avec le texte « LA MARÉE ».', 'LA MARÉE'],
  ['Terminez par un écran noir : « LA MARÉE ».', 'LA MARÉE'],
  ['No on-screen text. End card: Les îles', 'Les îles'], ['No text in the scenes.\nEnd card:\n\nPearl', 'Pearl'],
  ['结尾画面：「潮汐」', '潮汐'], ['最後の画面：「渦」', '渦'], ['End card: "keep the spaces  here"', 'keep the spaces  here'])
negativos.push(
  'A retired editor studies the end credits of her life.', 'She signs with the title of duchess and closes the envelope.',
  'No title card at the end.', 'O filme termina com o título de campeão do clube.',
  'Title card: WHITE CORAL\nA diver crosses a reef at dawn.\nHe finds a lost camera.',
  'Title card: "WHITE CORAL"\r\nA diver follows the reef.\r\nShe waves.',
  'Title screen: White Coral\nA diver opens the box.', 'Title card: White Coral. An eel passes the boat.',
  'She dives. Cut to black screen: "Two months earlier".', 'He dives.\n\nCut to title card: A year later\n\nShe sails.',
  'Scene 1: He rows.\nBlack screen: "Years later"\n\nScene 2: The ship returns.',
  'Black screen: "Two days later". Then a fly lands.', 'A storm. Then cut to black screen: "1894"\n\nA sailor sings.',
  'Tela preta: "Meses depois"\n\nUm remo cai.', 'O sol cai. Tela preta: "Ano seguinte". Ela volta.',
  'Pantalla negra: "Dos semanas antes". Cae la noche.', 'Black screen: a gull.', 'Black screen: we hear a bell.',
  'Black screen: the sound of boats.', 'Tela preta: ouvimos remos.', 'Pantalla negra: se oyen los barcos.',
  'Écran noir : on entend des mouettes.', 'Black screen\nWater drops\nThe boat rolls',
  'Two sailors play poker. Final card: the king of hearts.', 'He shows the final card: a red joker.',
  'Final screen: the ship turns into a bird.', 'Final card: the card he kept.', 'Carta final: o rei de copas.',
  'Schlussbild: Die Frau blickt ans Ufer.', '结尾画面：船驶入雾中', '最後の画面：船が出る', '마지막 화면: 배가 떠난다',
  'Do not include an end card.', "Don't end with a black screen: SHORE", 'Never finish with a title card: ATLAS',
  'Avoid:\nEnd screen\nSubtitles\nWatermark', 'Avoid:\n- Blur\n- End card: "SEA"', 'Do not include:\nEnd card\nMap',
  'Negative prompt: blurry, end screen, letters', 'Without an ending title: SUN', 'Não quero:\nTela final\nMapa',
  'Não termine com tela preta: MAR', 'No quiero:\nPantalla final\nAzul', 'Sem tela final: MAPA',
  ...['None', 'NO', 'Not needed', 'Skip it', 'YES', 'Optional', 'N/A', '5 seconds', 'No text', 'Watermark',
    'our logo and website', 'Our logo and website', 'Brand name and phone', 'call to action to subscribe',
    'a ship on the water', 'TIDAL ATLAS. Moody lighting.', 'TIDAL ATLAS, white on black', 'TIDAL ATLAS (fade in)',
    'the words TIDAL ATLAS in gold', 'logo and tagline "Buy now"', 'product shot with text "Fresh"'].map(s => 'End card: ' + s),
  'End card: "No"', 'Tela final: “Nenhuma”', 'End card: "none"', 'End card: ---', 'End card: ...', 'End card: No thanks', 'End card: Not required',
  'End card (3 seconds): "Blue"', 'Tela final: NÃO', 'Tela final: Nenhuma', 'Pantalla final: Ninguna',
  'Tela final: Logo da loja e telefone', 'End card:\nA\nB\nC\nD', 'End card:\nA\n' + 'B'.repeat(61),
  'End card:\n' + 'P'.repeat(60) + '\n' + 'Q'.repeat(60) + '\nR', 'End card:\n“one”\n“two”\n“three”\n“four”')
const trinca = ['SILVER REEF', 'A dive after sunset by BZ', 'How deep can we go?']
const final = 'Finish with a black title screen displaying:\n\n' + trinca.slice(0, 2).join('\n') + '\n\n' + trinca[2]
for (const [fim, esperado, sobra] of [
  [final, trinca, ''], [final + '\n\nMusic: a waltz', trinca, 'Music: a waltz'],
  ['End card:\nGOLD\n@port\nDuration: 45 seconds\nLanguage: English', ['GOLD', '@port'], 'Duration: 45 seconds\nLanguage: English'],
  ['End card:\nGOLD\nNo text in the scenes.', ['GOLD'], 'No text in the scenes.'],
  ['End card: "GOLD"\nNarrator: Close the window.', ['GOLD'], 'Narrator: Close the window.'],
  ['End card: "GOLD" Use slow motion.', ['GOLD'], 'Use slow motion.'],
  ['End screen:\n“GOLD”\n“a film by Ava”\nShe runs home.', ['GOLD','a film by Ava'], 'She runs home.'],
  ['End card: GOLD\nA diver opens a hatch.\nHe dives.', ['GOLD'], 'A diver opens a hatch.\nHe dives.'],
  ...['Duration: 45 seconds\nLanguage: English', 'No captions, no text in shots.', 'Aspect ratio: 16:9', 'Tone: warm',
    'Soft strings.', 'Make it dark.', 'Cool, misty, 9:16\nNo speech'].map(s => ['End card: GOLD\n' + s, ['GOLD'], s]),
  ['Cartão final: MAR\nDuração: 15 segundos', ['MAR'], 'Duração: 15 segundos'],
  ['Tela final: MAR\nEstilo noir', ['MAR'], 'Estilo noir'], ['Pantalla final: SAL\nDuración: 45 segundos', ['SAL'], 'Duración: 45 segundos'],
  ['Écran final : SEL\nDurée : 45 secondes', ['SEL'], 'Durée : 45 secondes'],
]) {
  const p = mar + '\n' + fim
  assert.deepEqual(puro(leitor.separarTela2812(p, true)), { linhas: esperado, pedido: [mar, sobra].filter(Boolean).join('\n\n') }, p)
}
for (const [original, certo] of positivos) {
  assert.deepEqual(puro(leitor.telaDoFim2812(original)), certo.split('|'), original)
  assert.deepEqual(puro(leitor.separarTela2812(original, false)), { pedido: original, linhas: null })
  assert.equal(leitor.separarTela2812(original, true, 'off').pedido, original)
  assert.deepEqual(puro(leitor.separarTela2812(original, true).linhas), certo.split('|'))
}
for (const pedido of negativos) {
  assert.equal(leitor.telaDoFim2812(pedido), null, pedido)
  assert.equal(leitor.separarTela2812(pedido, true).pedido, pedido)
}
const limite = ['🌙'.repeat(60), 'É'.repeat(60)]
assert.deepEqual(puro(leitor.telaDoFim2812('End card:\n「' + limite.join('\n') + '」')), limite)
assert.equal(leitor.letras2812(limite), 120)
assert.equal(leitor.separarTela2812(positivos[6][0], true).pedido, 'Music: cello only.')
assert.equal(leitor.separarTela2812(positivos[0][0], true).pedido, 'The reel stops.')
assert.equal(leitor.TELA_DO_FIM_2812, 'internal')
console.log('Leitor OK', positivos.length, 'positivos,', negativos.length, 'negativos e limites')

const bruto = 'The fisherman takes the tiny compass back to the harbor. '.repeat(15) + '\nEnd card:\nEstuário 88\n@sal'
const roteiro = 'When the rains stopped, the last fisherman crossed the harbor with his compass.'
const ref = { ideia: bruto, roteiro }
const envio = leitor.originalComTela2812(ref, roteiro, null)
assert.equal(envio.pedido_com_tela_2812, bruto)
assert.deepEqual(puro(leitor.originalComTela2812(ref, 'outra história', bruto)), {})
assert.equal(leitor.originalComTela2812({ ...ref, pronta: true, ideia: 'close-up' }, roteiro, bruto).pedido_com_tela_2812, bruto)
const pedido = { ...envio, prompt: roteiro, original_idea: bruto.slice(0, 600), dialogue_idea: bruto, duration: 60 }
assert.equal(leitor.prepararTela2812(pedido, bruto, false), null)
const separado = leitor.prepararTela2812(pedido, bruto, true)
assert.equal(separado.limpo.duration, 60)
assert.equal(separado.limpo.prompt, roteiro)
assert.doesNotMatch(JSON.stringify([separado.limpo, separado.inteiro]), /End card|Estuário|@sal/)
assert.equal(pedido.dialogue_idea, bruto)
assert.equal(leitor.prepararTela2812({ prompt: positivos[0][0] }, null, true).limpo.prompt, 'The reel stops.')
assert.equal(leitor.prepararTela2812({ prompt: roteiro, tela_do_fim_2812: ['forjado'] }, null, true), null)
assert.equal(leitor.linhasDaTela2812(['<img>']), null)
const cortado = 'x'.repeat(578) + '.\nEnd card: The morning of the long voyage'
assert.equal(leitor.prepararTela2812({ prompt: roteiro, original_idea: cortado.slice(0, 600) }, cortado, true).limpo.original_idea, 'x'.repeat(578) + '.')

assert.equal(leitor.prepararTela2812({ prompt: roteiro, original_idea: cortado.slice(0, 600) }, cortado + 'X'.repeat(60), true), null)
const base = '2b6d6f554e73f7b19732523f842ddd5f5d01a68a'
const path = 'lib/compose.ts', antes = git(base, path)
const anterior = createOfflineLoader({ source: (p, s) => p === path ? antes : s, globals: { AbortSignal } })(path)
const montar = carregar(path)
const texto = ['Noites de Âmbar', 'Marés por Ana Sá', '@luz.do.cais']
const music = 'https://cdn.example/trilha.mp3'
function filme(segundos, aspect, falado) {
  const n = segundos / 15, voz = falado ? 10 : segundos - 0.8
  const palavras = Array.from({ length: segundos * 2 }, (_, i) => ['Old', 'boats', 'carry', 'tiny', 'lights.'][i % 5])
  const passo = (falado ? 14.8 : voz) / palavras.length
  return {
    clipUrls: Array.from({ length: n }, (_, i) => 'https://cdn.example/cais' + i + '.mp4'),
    voiceoverUrl: 'https://cdn.example/voz.mp3', voiceoverScript: palavras.join(' '), sceneCaptions: Array(n).fill(''),
    whisperWords: palavras.map((word, i) => ({ word, start: i * passo, end: (i + 0.93) * passo })),
    duration: segundos, aspect, quality: 'cinematic_ai', realAudioDuration: voz, fimDaCasa2612: true,
    musicUrl: music, watermark: n === 1, captionLanguage: 'en',
    ...(n === 1 ? { kling4TrialEngine: aspect === '9:16' ? 'kling4' : null, seedanceShortFilm: aspect !== '9:16', falaDoMotor: falado }
      : { omniMultiBloco: true, clipSeconds: Array(n).fill(15), clipSpeech: { narrationWords: palavras, wordStarts: Array.from({ length: n }, (_, i) => i * 30) } }),
  }
}
const pares = []
function comparar(input) {
  const original = anterior.buildCreatomateSource(structuredClone(input))
  const atual = montar.buildCreatomateSource(structuredClone(input))
  const bytes = JSON.stringify(original)
  assert.equal(JSON.stringify(montar.anexarTelaDoFim2812(atual, null, 'en')), bytes, 'sem cartão, bytes de ' + base)
  const com = montar.anexarTelaDoFim2812(atual, texto, 'en')
  assert.equal(JSON.stringify(atual), bytes, 'não muta')
  assert.equal(com.duration, +(original.duration + 2.6).toFixed(3))
  const titulo = com.elements.filter(e => e.track >= 14 && e.track <= 16 && e.type === 'text')
  assert.deepEqual(puro(titulo.map(e => e.text)), texto)
  assert.ok(titulo.every(e => e.time === original.duration && e.duration === 2.6 && e.x === '50%' && e.x_alignment === '50%' && e.fill_color === '#ffffff' && e.enter_transition.type === 'fade'))
  assert.ok(titulo[0].font_size > titulo[1].font_size && titulo[0].font_size > titulo[2].font_size)
  const alturas = titulo.map(e => parseFloat(e.y)) // o grupo fica no centro pela altura de verdade de cada linha
  assert.ok(alturas[0] < alturas[1] && alturas[1] < alturas[2] && alturas[0] < 50 && alturas[2] > 50 && Math.abs(alturas[1] - 50) < 6, 'linhas em ordem, no centro: ' + alturas)
  assert.ok(com.elements.some(e => e.type === 'shape' && e.track === 1 && e.path && e.fill_color === '#000000' && e.duration === com.duration))
  assert.equal(com.elements.some(e => e.track === 9 && e.duration === com.duration), input.watermark)
  const musica = com.elements.find(e => e.track === 8)
  if (input.falaDoMotor) assert.ok(!musica)
  else {
    assert.equal(musica.source, music)
    assert.equal(musica.duration, com.duration)
    assert.equal(musica.volume, original.elements.find(e => e.track === 8).volume)
    assert.ok(musica.audio_fade_out > 0 && musica.audio_fade_out <= 2.6)
  }
  for (const e of com.elements) {
    if (titulo.includes(e) || [1, 8, 9].includes(e.track)) continue
    assert.ok((e.time ?? 0) + e.duration <= original.duration + 0.001, 'sem sobreposição ' + JSON.stringify(e))
  }
  for (const e of original.elements.filter(e => e.type === 'video' || e.track === 4 || e.track === 5)) {
    assert.ok(com.elements.some(f => f.track === e.track && e.time === f.time && f.source === e.source &&
      f.text === e.text && f.duration >= Math.min(e.duration, original.duration - e.time) - 0.001), 'a cena e a voz continuam inteiras')
  }
  pares.push({ original, com })
}
for (const aspecto of ['9:16', '1:1', '16:9']) for (const duracao of [15, 30, 45, 60, 90]) comparar(filme(duracao, aspecto, false))
comparar(filme(15, '9:16', true))
for (const formato of ['9:16', '1:1', '16:9']) {
  comparar({ ...filme(30, formato, false), falaDoMotor: true, falaNivelada: ['https://cdn.example/1.wav', 'https://cdn.example/2.wav'],
    falaLonga: { clipes: [15, 15], cruzamento: 0.1, inicio2: 14.9, total: 29.9 }, omniMultiBloco: false, clipSeconds: null, clipSpeech: null })
  const { original, com } = pares.at(-1)
  const vozes = s => s.elements.filter(e => [12, 13].includes(e.track))
  assert.equal(vozes(com).length, 2)
  assert.deepEqual(puro(vozes(com)), puro(vozes(original)))
}
const amostra = pares[0].original
for (const [width, height] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
  for (const palavras of [['W'.repeat(35)], ['FOG AND WIND OVER THE SOUTHERN ATOLL', 'A'.repeat(52), '@porto'],
    ['E\u0301'.repeat(30), '🌊'.repeat(60)], ['N'.repeat(60), 'R'.repeat(60)]]) {
    const base = { width, height, elements: [], duration: 30 }
    const e = montar.anexarTelaDoFim2812(base, palavras, 'en').elements
    assert.deepEqual(puro(e.map(x => x.text.replaceAll('\n', ''))), palavras)
    assert.equal(e.length, palavras.length)
    let anterior = 0
    for (const [i, linha] of e.entries()) {
      assert.ok(linha.font_size >= 40 && (!i || linha.font_size < e[0].font_size))
      const centro = parseFloat(linha.y) / 100 * height
      const metade = linha.text.split('\n').length * linha.font_size * 0.6
      assert.ok(centro - metade > anterior && centro + metade < height)
      assert.doesNotMatch(linha.text, /\n\p{M}/u)
      anterior = centro + metade
    }
    if (width === 1080 && palavras[0].length === 35) assert.match(e[0].text, /\n/)
  }
}
const estourou = { ...amostra, elements: [...amostra.elements, { type: 'text', track: 5, time: amostra.duration - 0.5, duration: 3, text: 'late' }] }
const arabe = montar.anexarTelaDoFim2812(estourou, ['بداية البحر'], 'ar')
assert.equal(arabe.elements.find(e => e.text === 'late').duration, 0.5)
assert.equal(arabe.elements.at(-1).text_direction, 'rtl')
assert.equal(arabe.elements.at(-1).font_family, carregar('lib/textLanguage.ts').captionFontFor('ar'))
const noPonto = carregar('lib/musicaNoPonto2712.ts').entrarNaMusica2712(amostra, music, { entra: 24, segundos: 120 })
assert.equal(montar.anexarTelaDoFim2812(noPonto, texto, 'en').elements.find(e => e.track === 8).trim_start, 24)
console.log('Montagens com e sem cartão OK', pares.length, 'pares contra', base)

// A mesma validação de assinatura e integridade usada pela montagem. Chave sintética, só em memória.
const c = carregar('lib/cinematic/claim.ts')
const userId = 'ator-local', generationId = 'filme-2812-a', quality = 'cinematic_ai'
const id = c.cinematicClaimId(userId, generationId), secret = 'teste-local-da-obra'
const response = { generationId, quality, fal_request_ids: ['clipe-local'], fal_models: ['video/ensaio'], tela_do_fim_2812: texto.slice(), casa_2612: true }
const fingerprint = c.cinematicRequestFingerprint({ prompt: roteiro, tela_do_fim_2812: texto })
assert.notEqual(fingerprint, c.cinematicRequestFingerprint({ prompt: roteiro, tela_do_fim_2812: ['Outra'] }))
const assinada = { claimId: id, userId, generationId, status: 'done', fingerprint, creditCost: 1, quality, engine: 'seedance',
  falRequestIds: response.fal_request_ids, falModels: response.fal_models, authorizedCompletedUrls: [null], responseHash: c.cinematicValueHash(response) }
const row = { id, name: c.CINEMATIC_CLAIM_EVENT, user_id: userId, path: c.CINEMATIC_CLAIM_PATH, session_id: generationId,
  metadata: { generation_id: generationId, status: 'done', fingerprint, credit_cost: 1, quality, engine: 'seedance', response,
    fal_request_ids: response.fal_request_ids, fal_models: response.fal_models, authorized_completed_urls: [null],
    response_hash: assinada.responseHash, authority: c.signCinematicClaim(secret, assinada) } }
const conferir = () => c.verifyCinematicClaimRow({ row, secret, userId, generationId })
assert.equal(conferir().ok, true, conferir().error)
response.tela_do_fim_2812[1] = 'Trocada'
assert.equal(conferir().ok, false)

const nascer = arquivo('app/api/generate-video-cinematic/route.ts'), montarRota = arquivo('app/api/compose/route.ts')
const escritor = arquivo('app/api/generate-script/route.ts')
function ordem(fonte, ...marcos) {
  let i = -1
  for (const marco of marcos) {
    i = fonte.indexOf(marco, i + 1)
    assert.ok(i >= 0, 'ordem: ' + marco)
  }
}
ordem(escritor, 'const { pedido: topic, linhas } = separarTela2812(topicOriginal',
  'decideSexualContentRefusal(topicOriginal)', 'if (sexual.refuse) {', 'return await recusar(400,',
  'const parentPair = episodeDialogue', 'm.writerPair(supabase, user.id, body.series_text_parent)',
  "if (parentPair === 'minor') return", 'const temaModerado = await moderateTopic(',
  'text: topicOriginal, language', 'if (!temaModerado.ok) return await recusar(', 'detectPastedScript(bordas3012?.fala ?? topic, !!bordas3012)',
  'const returning = alvoSegundos === 15 ? parentPair : null',
  'const realisticPair = returning && !desenhado2412 ? returning : null',
  'const story = realisticPair ?', "+ '\\n' + topic : topic",
  'escreverDialogo2511({ ideia: story, segundos: alvoSegundos, ...(returning && permiteDupla ? { returning } : {})')
assert.equal(escritor.match(/\bescreverDialogo2511\s*\(/g)?.length, 1, 'uma única entrada no escritor, depois das duas recusas')
ordem(arquivo('app/api/analyze-idea/route.ts'), 'await moderateTopic(', 'prompt = separarTela2812(', 'const pedirUltimoPlano')
ordem(arquivo('app/api/generate-broll-plan/route.ts'), 'const script = separarTela2812(', 'await brollEngine(input')
ordem(nascer, 'prepararTela2812(body', 'body = tela2812.limpo', 'const promptRaw', 'decideSexualContentRefusal([prompt', 'tela2812?.linhas ?? []', 'await moderateTopic(', 'escreverIdeiaNoServidor(', 'cinematicRequestFingerprint({', 'tela_do_fim_2812: tela2812.linhas', 'response.tela_do_fim_2812 = tela2812.linhas', 'await completeCinematicClaim(')
ordem(montarRota, 'loadVerifiedCinematicClaim(', 'cinematicBirthClaim?.response?.tela_do_fim_2812', 'source = captionSelection.source', 'source = entrarNaMusica2712(', 'source = anexarTelaDoFim2812(', 'renderId = await submitCreatomateOnce(source', 'registrarTela2812()')
assert.doesNotMatch(montarRota, /body\.(?:pedido_com_tela_2812|tela_do_fim_2812)/)
assert.match(montarRota, /name: 'tela_do_fim_2812'[^}]+metadata: \{ linhas: linhas2812\.length, letras: letras2812\(linhas2812\) \}/)
console.log('Assinatura, adulteração, moderação e ordem das rotas OK')

// Exercitar os trechos de produção em memória, com uma edição e com uma nova ideia.
const caminhoEditor = 'app/(dashboard)/generate/GenerateClient.tsx'
const editor = arquivo(caminhoEditor)
function avaliar(tsCode, ctx) {
  const js = ts.transpileModule(tsCode, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
  return vm.runInNewContext(js, ctx)
}
const alterado = '[Pexels: white sail] ' + roteiro
const edicao = { revisaoDoDialogo: { current: null }, filmPlanEditOrigin: { current: null }, showDialoguePlan: false, ideiaDoRoteiroRef: { current: ref }, telaEditadaRef: { current: null }, telaFinal2812: true, duration: 60, aiEngine: 'seedance', language: 'en', revised: alterado, filmPlanSource: roteiro }
const salvar = editor.slice(editor.indexOf('const origemTela = '), editor.indexOf('setFilmPlanEdit(null)', editor.indexOf('const origemTela = ')))
avaliar('(() => {' + salvar + '})()', edicao) // o trecho tem um return: a edição da narração pronta que não couber para ali
const enviar = (r, t) => leitor.originalComTela2812(r, t, null, edicao.telaEditadaRef.current).pedido_com_tela_2812
assert.equal(enviar(ref, alterado), bruto)
assert.equal(enviar({ ...ref }, alterado), undefined)
assert.equal(enviar(ref, alterado + '!'), undefined)
assert.match(editor, /originalComTela2812\(ideiaDoRoteiroRef.current, trimmed, ideiaDoPlanoRef.current, telaEditadaRef.current\)/)
const { ideiaDoRoteiroEscrito } = carregar('lib/cinematic/ideiaDoEscritor1311.ts')
const { impressaoDoRoteiro2212 } = carregar('lib/cinematic/falaLongaGratis2212.ts')
const longo = roteiro.repeat(4)
const metadata = avaliar(escritor.match(/const cartao2812 = .*/)[0] + '\ncartao2812(longo)', { longo, linhas: texto, impressaoDoRoteiro2212 })
assert.match(escritor, /\.\.\.cartao2812\(dialogo2511.script\)/)
assert.match(escritor, /\.\.\.cartao2812\(script\)/)
const registro = { created_at: new Date(1000).toISOString(), metadata: { ...metadata, script_head: longo.slice(0,200), original_idea: mar } }
const aoCasar = nascer.match(/aoCasar\(meta\) \{[\s\S]+?\n +\}/)[0]
for (const [prompt, eventos, esperado] of [[longo, [registro], texto], [longo + '!', [registro], null],
  [longo, [registro, { created_at: new Date(2000).toISOString(), metadata: { original_idea: mar, script_head: longo.slice(0,200) } }], null]]) {
  const body = { prompt }
  const gravada = avaliar('let gravada2812; ideiaDoRoteiroEscrito(body.prompt, eventos, 3000, 600, ({' + aoCasar + '}).aoCasar); gravada2812',
    { ideiaDoRoteiroEscrito, body, eventos, impressaoDoRoteiro2212 })
  assert.deepEqual(puro(leitor.prepararTela2812(body, null, true, gravada)?.linhas ?? null), esperado)
  assert.equal(leitor.prepararTela2812(body, null, false, gravada), null)
}
assert.equal(leitor.prepararTela2812({ prompt: longo }, null, true, ['<x>']), null)
const integrado = git('b6b5b4f0ab21ee61bf2b758464ffe8611e45343e', caminhoEditor)
const revisar = integrado.slice(integrado.indexOf('function revisarNarracao2812('), integrado.indexOf('\n  }', integrado.indexOf('function revisarNarracao2812(')) + 4)
for (const [campo, pedido] of [['data', 'ideia'], ['sgData', 'rawSource']]) {
  const guarda = editor.split('\n').find(l => l.includes('if (' + campo + '?.narracaoPronta && telaFinal2812'))
  assert.ok(guarda)
  const chamada = 'revisarNarracao2812(' + campo + ', ' + pedido + ')'
  assert.ok(integrado.includes(chamada))
  for (const ideia of [mar, mar + '\nEnd card: SALT']) {
    const ctx = { telaFinal2812: true, ideiaDoPlanoRef: { current: bruto }, ideiaDoRoteiroRef: { current: null }, [pedido]: ideia,
      [campo]: { script: longo, targetSeconds: 90, narracaoPronta: { falaSegundos: 150, direcao: 'blue' } },
      revision: 1, editorRevisionRef: { current: 1 }, staleIdea: () => false, opcoesDeDuracao: [{ value: 90 }],
      narrationLanguage: () => 'en', setLanguage() {}, setVoiceMode() {}, abrirRoteiroLongo() {},
      medirRoteiro: () => ({ tipo: 'divide', parte1: roteiro, segundos: 90 }) }
    assert.equal(avaliar(revisar + '\n' + guarda + '\n' + chamada, ctx), true)
    assert.equal(ctx.ideiaDoPlanoRef.current, ideia)
    const saida = leitor.originalComTela2812(ctx.ideiaDoRoteiroRef.current, roteiro, ctx.ideiaDoPlanoRef.current)
    assert.equal(saida.pedido_com_tela_2812, ideia === mar ? undefined : ideia)
    avaliar(guarda, { ...ctx, [pedido]: bruto, revision: 0, staleIdea: () => true })
    assert.equal(ctx.ideiaDoPlanoRef.current, ideia)
  }
}
console.log('Edição, recuperação pelo roteiro inteiro e narração dividida OK')

// Conferir também o leitor da primeira versão da Obra 34.
const rev34 = '8aca881e65af2a2a09b11b52adde54357937772d'
const plano = 'lib/create/planoNarracao2812.ts'
const ler34 = p => git(rev34, p)
function outraObra(p, mocks = {}) {
  const exports = {}
  const js = ts.transpileModule(ler34(p), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  vm.runInNewContext(js, { exports, require: id => mocks[id] ?? carregar(id) })
  return exports
}
const pronto = outraObra(plano, { '@/lib/narracaoPronta2812': outraObra('lib/narracaoPronta2812.ts'),
  '@/lib/cinematic/textoDoLook2712': outraObra('lib/cinematic/textoDoLook2712.ts') })
ordem(ler34('app/api/generate-script/route.ts'), 'const topic = ', 'lerNarracao2812(topic,', 'planoNarracao2812(pronta2812', 'if (plano2812)')
const fala = 'Every winter we looked for the little boats beyond the fog. On the last morning of the year three sails appeared above the waves. Our old friends had finally come home.'
for (const texto of ['Narration: ' + fala, 'Voiceover: "' + fala + '"']) {
  const original = texto + '\nFinish with a black title screen displaying:\nNOCTURNE XV\n@luzdoporto'
  const sem = leitor.separarTela2812(original, true)
  const narracao = pronto.lerNarracao2812(sem.pedido, null, 'public')
  assert.equal(narracao.fala, fala)
  const gerado = pronto.planoNarracao2812(narracao, 15, 'seedance', 'en', [15, 30, 60])
  assert.ok(gerado?.resposta.script)
  assert.doesNotMatch(JSON.stringify(gerado), /NOCTURNE|luzdoporto|title screen/i)
}
console.log('Leitura e plano da Obra 34 OK', rev34)

// O fiscal do filme de 15 s continua vendo oito imagens, sem escolher a tela preta como cena.
const gate = carregar('lib/free15Gate.ts')
assert.equal(gate.fimDasCenas2812(amostra), undefined)
assert.equal(gate.fimDasCenas2812(pares[0].com), amostra.duration)
const curto = montar.anexarTelaDoFim2812({ ...amostra, duration: 13 }, texto, 'en')
assert.equal(gate.decideFree15Gate({ source: curto }, { durationSeconds: curto.duration }, null, []).reason, 'duration_below_14')
const pixel = createOfflineLoader({ globals: { AbortController, setTimeout, clearTimeout } })('lib/regua95/pixelScore.ts')
const requisicoes = []
const amostrar = (endCard, reserva = false) => pixel.extractFramesFal('https://cdn.example/ensaio', amostra.duration, {
  fps: 24, exactFrameTimes: true, endCard, falKey: 'offline',
  fetchImpl: async (_url, req) => {
    const dados = JSON.parse(req.body)
    requisicoes.push(dados)
    const length = dados.max_frames ? reserva ? 0 : dados.max_frames : 1
    return { ok: true, json: async () => ({ images: Array.from({ length }, (_, i) => ({ url: 'https://cdn.example/' + i + '.jpg' })) }) }
  },
})
await amostrar(false)
assert.equal(requisicoes[0].max_frames, pixel.PIXEL_FRAMES + 2)
const cenas = await amostrar(true)
assert.equal(cenas.frames.length, pixel.PIXEL_FRAMES)
assert.ok(cenas.frames.every(f => f.t < amostra.duration))
await amostrar(true, true)
assert.ok(!requisicoes.some(r => r.frame_type === 'last'))
assert.match(arquivo('lib/free15GateServer.ts'), /fimDasCenas2812\(state.source\)[\s\S]+scorePixel\(media.url, fim \?\? media.durationSeconds,[\s\S]+endCard: true/)
console.log('Verificação de imagem e piso de duração OK')
