// ESTILO-ANIMADO-2612 e LETREIRO-DA-FICHA-2612 — guardião offline: "cortometraje animado en 3D" nasce desenho em todas as línguas, clima "animado" não, e a descrição entre aspas da ficha não vira letreiro.
// Módulos reais, zero rede. Frases e histórias inventadas.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const EST = 'lib/cinematic/estiloBlocos2412.ts', CENA = 'lib/cinematic/sceneStyle.ts', ESC = 'lib/cinematic/escritaEmObjeto1112.ts', TELA = 'lib/cinematic/filmLook2511.ts'
const lf = (t) => t.replace(/\r\n/g, '\n'), ler = (f) => lf(readFileSync(new URL('../' + f, import.meta.url), 'utf8'))
const DESENHO = [
  'Crea un cortometraje infantil animado en 3D de 60 segundos con un pequeño zorro llamado Nilo.', 'Un video animado sobre un faro.', 'Haz una película animada de un gato pescador.', 'Una serie infantil animada sobre dos tortugas.', 'Cuento corto animado: la luna dormida.', 'Animado en 2D: un pez aprende a leer.',
  'Crie um curta-metragem animado sobre uma raposa.', 'Um vídeo infantil animado com um pinguim.', 'Uma história animada sobre o mar.', 'Curta animado em 3D, um robô planta flores.', 'Uma série animada de três episódios.',
  'Un court-métrage animé sur un renard.', 'Crée une vidéo animée pour enfants.', "Un film d'aventure animé avec un hibou.", 'Une histoire animée sur la mer.', 'Un conte animé en 3D.',
  'Un cortometraggio animato su una volpe.', 'Crea un video animato per bambini.', 'Una storia animata sul mare.', 'Un film animato in 3D.',
  'Ein animierter Kurzfilm über einen Fuchs.', 'Erstelle ein animiertes Video für Kinder.', 'Eine animierte Gute-Nacht-Geschichte.', 'Zeichentrickvideo über einen Igel.', 'Im Animationsstil: ein Bär backt Brot.',
  'Een geanimeerde korte film over een vos.', 'Maak een geanimeerd filmpje voor kinderen.', 'Een tekenfilmpje over een egel.',
  'Krótki film animowany o lisie.', 'Zrób animację 3D o jeżu.', 'W stylu nowoczesnego filmu animowanego: miś piecze chleb.', 'Kreskówkę o żółwiu proszę.',
  'Короткий анимационный фильм о лисе.', 'Сделай анимацию про ежа.', 'Анимированный ролик для детей про медведя.', 'Короткий анімаційний фільм про лисицю.', 'Çocuklar için animasyonlu bir tilki hikayesi.',
  'En animerad kortfilm om en räv.', 'En animeret film om en ræv.', 'Animoitu elokuva ketusta.', 'Animovaný film o lišce.', 'Trumpa animacija apie lapę.', 'Rajzfilm egy rókáról.', 'סרט מצויר על שועל.', 'فيلم قصير متحرك عن ثعلب.',
  'Cortometraje animado, dirigido con luz de cine y texturas realistas, sobre una computadora mágica.',
]
const REAL = [
  'Un panadero trabaja de noche con música animada.', 'Una historia con un tono animado sobre un faro.', 'Un video animado y alegre para mi panadería.', 'Un vídeo animado e divertido da nossa loja.', 'Vídeo com legendas animadas sobre um padeiro.', 'Cursores animados e fotos antigas de um porto.', 'A história de uma conversa animada no mercado.',
  'Un video sobre un barrio animado y ruidoso.', 'Una serie sobre un barrio animado y ruidoso.', 'Um vídeo do nosso bairro animado.', 'Una historia de música animada en la plaza.', 'Une vidéo sur un marché animé.', 'Un film su un mercato animato.',
  'Un débat animé dans un vieux café.', "Un film animé par la passion d'un boulanger.", 'Une vidéo avec une musique animée sur un port.', 'Un video con una voce animata su un fornaio.', 'Un film animato da una grande passione.', 'Ein Bäcker arbeitet nachts, mit animierten Untertiteln.', 'Een bakker, met geanimeerde ondertitels.',
  'Piekarz o świcie, animacje tekstu na dole.', 'Пекарь на рассвете, анимированные титры внизу.', 'Реальный пекарь, без анимации.', 'No quiero un video animado, quiero gente real.', 'Não quero vídeo animado: um padeiro de verdade.', 'Un perro animado corre por la playa.', 'Un porto all’alba.', 'Un pescador vuelve al puerto.', 'A lion walks at dawn.', 'Un león adorable camina por el bosque.',
]
const ficha = (nome, quem) => `Photoreal film. A magical forest at night, with ${nome} near the trees. Identity: ${nome}, exactly as the author wrote: "${quem}"; a real person filmed in photorealistic live action. Mouth closed, no speaking.`
const suite = (troca = {}) => {
  const L = createOfflineLoader({ source: (r, t) => troca[r] ?? lf(t) }), N = L(CENA), T = L(TELA), E = L(ESC)
  for (const t of DESENHO) { assert.equal(N.deriveStyleAnchor(t).look, 'animated3d', t); assert.equal(N.looksLikeDrawnRequest(t), true, t); assert.equal(T.suggestedFilmLook(t), 'animated3d', t) }
  for (const t of REAL) { assert.equal(N.deriveStyleAnchor(t).look, 'photoreal', t); assert.equal(N.looksLikeDrawnRequest(t), false, t) }
  assert.equal(N.deriveStyleAnchor(DESENHO[0], undefined, 'photoreal').look, 'photoreal', 'quem escolheu realista na tela manda')
  // o letreiro: a descrição da ficha não é escrita, mesmo quando a narração diz as mesmas palavras
  const fala = 'Había una vez un pequeño zorro llamado Nilo en un bosque.', plano = ficha('Nilo', 'pequeño zorro llamado Nilo')
  assert.equal(E.escritaEmObjetoNoPlano1112(plano, fala).plano, plano, 'plano com a ficha do autor: igual, letra por letra')
  assert.equal(E.escritaEmObjetoNoPlano1112(plano, 'Otra cosa.').plano, plano)
  const placa = plano.replace('near the trees.', 'near a wooden sign that reads "Bosque".'), saiu = E.escritaEmObjetoNoPlano1112(placa, 'El cartel dice Bosque. ' + fala).plano
  assert.ok(saiu.includes('Only "Bosque" is legible') && saiu.includes('exactly as the author wrote: "pequeño zorro llamado Nilo"'), 'o letreiro de verdade continua legível, só ele: ' + saiu)
}
suite()
const muda = (f, de, para) => { const t = ler(f); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 70)); return { [f]: t.replace(de, () => para) } }
const semLinha = (marca) => { const t = ler(EST), l = t.split('\n').filter((x) => x.startsWith('  inteira2612(') && x.endsWith(marca)); assert.equal(l.length, 1, marca); return { [EST]: t.replace(l[0] + '\n', '') } }
const MUTANTES = [
  ...['// es · pt', '// fr', '// it', '// de', '// nl', '// pl', '// ru', '// uk', '// tr', '// sv · da · no · fi', '// cs · sk · hr · sl · sr · lt · lv · hu · ro', '// he · ar · ur · hi'].map(semLinha),
  muda(EST, ' || PEDE_ANIMADO_2612.some((re) => re.test(t))', ''), muda(EST, '${OBRA_M}${ENTRE}animados?${CLIMA}', '${OBRA_M}${ENTRE}animados?'), muda(EST, '(?!(?:sobre|acerca|en|em|no|na|nos|nas|dans|sur|su|über|un|una|', '(?!(?:una|'), muda(EST, 'm[uú]sica|musique|', ''), muda(EST, "(?!\\s+(?:par|d['’]))", ''), muda(EST, '(?!\\s+d[ai])', ''),
  muda(EST, '(?!\\s+(?:tekst|napis|liter|przejś)\\p{L}*)', ''), muda(EST, '(?!\\s+(?:титр|субтитр|текст|надпис|график)\\p{L}*)', ''), muda(CENA, ", ...PEDE_ANIMADO_2612 /* ESTILO-ANIMADO-2612: \"no quiero un video animado\" */", ''),
  muda(ESC, '  let t = guardaFicha2612(plano)\n', '  let t = plano\n'), muda(ESC, '  t = devolveFicha2612(t)\n', ''),
]
let mortos = 0
MUTANTES.forEach((m, i) => { try { suite(m) } catch { mortos++; return } console.error('CONTRAPROVA VIVA', i) })
console.log(`ESTILO-ANIMADO-2612: ${DESENHO.length} pedidos de desenho, ${REAL.length} de gente real, letreiro da ficha · ${mortos}/${MUTANTES.length} contraprovas reprovadas`)
if (mortos !== MUTANTES.length) process.exit(1)
