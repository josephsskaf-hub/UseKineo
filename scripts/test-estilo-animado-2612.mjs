// ESTILO-ANIMADO-2612 e LETREIRO-DA-FICHA-2612 — guardião offline: "cortometraje animado en 3D" nasce desenho em todas as línguas, clima "animado" não, e a descrição entre aspas da ficha não vira letreiro.
// Módulos reais, zero rede. Frases e histórias inventadas.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const EST = 'lib/cinematic/estiloBlocos2412.ts', CENA = 'lib/cinematic/sceneStyle.ts', ESC = 'lib/cinematic/escritaEmObjeto1112.ts', TELA = 'lib/cinematic/filmLook2511.ts', TRAVA = 'lib/cinematic/elencoTrava.ts', INTEIRO = 'lib/cinematic/formatoInteiro2612.ts'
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
  'Crea un video animado y divertido para niños sobre un pulpo.', 'Un corto en 3D de un gato astronauta.', 'Película 3D infantil sobre un dragón tímido.', 'Animaciones en 3D para niños sobre los planetas.', 'Muñequitos animados que enseñan a contar.', 'Como una película de Disney: una sirena canta.',
  'Quero um desenho em 3D de um cachorrinho bombeiro.', 'Filme infantil 3D sobre um dragão.', 'Un film 3D pour enfants avec des lapins.', "Une vidéo animée d'une minute sur la mer.", 'Crea un cortometraggio animato di 60 secondi.', 'Film 3D per bambini su un drago timido.', 'Ein Kurzfilm in 3D über einen kleinen Fuchs.', '3D-Kinderfilm über einen Igel.', 'Im Disney-Stil: eine Meerjungfrau singt.',
  'Film 3D dla dzieci o smoku.', 'Bajka 3D o żółwiu.', 'Детский фильм в 3D про лисёнка.', '3D animations for kids about planets.', 'A 3D kids movie about a dragon.', '3 boyutlu çocuk filmi, bir tavşan.', 'סרט תלת ממד לילדים על דרקון.', 'No quiero gente real, quiero un cortometraje animado.',
  'Faça um filme animado de dois irmãos assistindo à TV.', 'Quero postar no TikTok um curta animado de um tatu.', 'Crea un video vertical 9:16 estilo película animada 3D: una pera viaja.', 'Quiero una peli animada de dos llamas en globo.', 'Un clip animé pour apprendre les couleurs aux petits.', 'Un video en estilo Disney: dos hermanas y un río.', 'Crea un corto animado sobre dos ranas.', 'Un corto animado de un pato bombero.', 'Haz un corto infantil animado de una nube.', 'Cortometraje animado basado en una historia real.', 'Can you make a 3D kids film about a brave snail', 'Cuento animado: ¿quién apagó la luna?',
]
const REAL = [
  'Un panadero trabaja de noche con música animada.', 'Una historia con un tono animado sobre un faro.', 'Un video animado y alegre para mi panadería.', 'Un vídeo animado e divertido da nossa loja.', 'Vídeo com legendas animadas sobre um padeiro.', 'Cursores animados e fotos antigas de um porto.', 'A história de uma conversa animada no mercado.',
  'Un video sobre un barrio animado y ruidoso.', 'Una serie sobre un barrio animado y ruidoso.', 'Um vídeo do nosso bairro animado.', 'Una historia de música animada en la plaza.', 'Une vidéo sur un marché animé.', 'Un film su un mercato animato.',
  'Un débat animé dans un vieux café.', "Un film animé par la passion d'un boulanger.", 'Une vidéo avec une musique animée sur un port.', 'Un video con una voce animata su un fornaio.', 'Un film animato da una grande passione.', 'Ein Bäcker arbeitet nachts, mit animierten Untertiteln.', 'Een bakker, met geanimeerde ondertitels.',
  'Piekarz o świcie, animacje tekstu na dole.', 'Пекарь на рассвете, анимированные титры внизу.', 'Реальный пекарь, без анимации.', 'No quiero un video animado, quiero gente real.', 'Não quero vídeo animado: um padeiro de verdade.', 'Un perro animado corre por la playa.', 'Un porto all’alba.', 'Un pescador vuelve al puerto.', 'A lion walks at dawn.', 'Un león adorable camina por el bosque.',
  // o ataque do revisor: clima, gente e lugar "animados", e o não que vem longe
  'Quiero un video bien animado de mi restaurante.', 'Quero um vídeo bem animado da minha loja de roupas.', 'Video de niños animados jugando al fútbol en la calle.', 'Vídeo de clientes animados na inauguração da loja.', 'Una mujer camina por un centro comercial animado.', 'Una serie de calles animadas al atardecer.', 'Una historia de noches animadas en un bar.', "Une vidéo d'une rue animée à Paris.", 'Un video di tifosi animati allo stadio.', 'Film z animowanymi napisami o piekarzu.', 'قصة رجل على كرسي متحرك.', 'Un video animado para la fiesta infantil de mi hija.',
  'No quiero que sea un cortometraje animado, quiero personas reales.', 'Em vez de curta animado, quero pessoas reais.', 'Pas un court-métrage animé, de vrais gens.', 'Kein animierter Film, echte Menschen.', 'Geen geanimeerde film, echte mensen.', 'Nie chcę filmu animowanego.', 'Не хочу анимационный фильм.', 'Un documental en 3D para niños sobre volcanes.', 'La impresora 3D de la escuela, video para niños.', 'Un video 3D sobre una impresora de la escuela, para niños.', 'Un logo animado en 3D gira sobre la mesa del taller.',
  // o segundo ataque: a obra animada é assunto, não o pedido; festa, hotel, loja e clínica
  'Faça um vídeo realista de dois irmãos assistindo a um filme animado na TV.', 'Hotel en la costa con piscina, buffet y animaciones para niños.', 'Hotel con piscina, película 3D infantil y buffet libre.', 'Festa de aniversário estilo Disney da minha filha.', 'Una boda estilo Disney en el campo.', 'Fazemos o desenho em 3D da sua cozinha planejada.', "L'architetto mostra il disegno 3D della casa.", 'Unhas curtas com flores 3D.', 'Corte de pelo corto con efecto 3D.',
  'A atriz que fez filmes da Disney e hoje vende bolo.', 'Meu avô conta histórias animadas na varanda.', 'Notícia: a série animada japonesa bate recorde.', 'Já tenho um filme animado, agora quero pessoas.', 'Corto animado no, prefiero actores.', 'Tout sauf un film animé.', 'Lieber echte Menschen als ein animierter Film.', 'No es un cuento animado, es una historia real de mi abuelo.', 'Анимационный фильм не подойдёт, нужны люди.', 'Evitar: cortometraje animado.',
  'Un video animado de mi tienda de ropa infantil, con mamás comprando.', 'Um filme animado pela trilha de um violonista cego.', 'Protagonista: personaje animado y carismático, taxista de 45 años.', 'Una historia animada por el deseo de volver al mar.', 'Un video 3D de una boda en la playa.', 'Un logo animado en 3D para la panadería.',
  // gente real dita no pedido, e o desenho como objeto da cena
  'Faça um vídeo com desenhos infantis em papel, mostrando mãos reais colorindo a lápis.', 'Desenhos infantis na parede da escola, a professora sorri.', 'Un cortometraje animado con personas reales bailando en la calle.', 'Um filme animado da formatura com pessoas reais.', 'Un film animé avec de vrais acteurs dans un bar.', 'Ein animierter Film mit echten Menschen im Park.', 'Haz un video con una película animada de fondo y mi abuela cocinando.',
  // o terceiro ataque: TV e parede, comparação, pergunta de gancho e o não que vem depois
  'Película animada en la tele, un niño se duerme en el sillón.', 'Desenho em 3D na geladeira, a mãe olha e chora.', 'Zeichentrickserie im Fernsehen, der Opa lacht.', 'Un film animé à la télé, et la grand-mère dort.', 'Quero um vídeo estilo Disney com pessoas reais.', 'Make a 3D video for kids with a real teacher.', 'O pedido de casamento foi lindo, como um filme da Disney.', '¿Una película de Disney? No, es la vida de mi abuela.', '¿Un cuento animado? Mi abuela lo vivió en el puerto.',
  'Film animato, no grazie.', 'Desenho em 3D: não. Um padeiro de verdade: sim.', 'Анимационный фильм мне не нужен.', 'Cortometraje animado no quiero, prefiero actores.', 'Um curta animado já tenho, agora quero um padeiro.',
]
const ficha = (nome, quem) => `Photoreal film. A magical forest at night, with ${nome} near the trees. Identity: ${nome}, exactly as the author wrote: "${quem}"; a real person filmed in photorealistic live action. Mouth closed, no speaking.`
const suite = (troca = {}) => {
  const L = createOfflineLoader({ source: (r, t) => troca[r] ?? lf(t) }), N = L(CENA), T = L(TELA), E = L(ESC)
  for (const t of DESENHO) { assert.equal(N.deriveStyleAnchor(t).look, 'animated3d', t); assert.equal(N.looksLikeDrawnRequest(t), true, t); assert.equal(T.suggestedFilmLook(t, { comoEsta: true }) /* ESTILO-MOSTRADO-2712: a tela lê o roteiro colado como o servidor */, 'animated3d', t) }
  for (const t of REAL) { assert.equal(N.deriveStyleAnchor(t).look, 'photoreal', t); assert.equal(N.looksLikeDrawnRequest(t), false, t) }
  assert.equal(N.deriveStyleAnchor(DESENHO[0], undefined, 'photoreal').look, 'photoreal', 'quem escolheu realista na tela manda')
  // o caminho da rota: o roteiro não diz estilo nenhum, e o pedido vive só na ideia da pessoa
  const { textoDoLook } = L(TRAVA), guiao = 'HOOK (0-2s): [Pexels: lago de noche] Nilo camina junto al lago.\n\nPAYOFF: [Pexels: luna] La luna vuelve a brillar.', pelaIdeia = (t) => N.deriveStyleAnchor(textoDoLook(guiao, t, null)).look
  // "3D kids film" depois de "can you" só vale no roteiro: na ideia fica como estava
  for (const t of DESENHO) assert.equal(pelaIdeia(t), /^Can you make a 3D kids film/.test(t) ? 'photoreal' : 'animated3d', 'pela ideia: ' + t)
  for (const t of REAL) assert.equal(pelaIdeia(t), 'photoreal', 'pela ideia: ' + t)
  assert.equal(pelaIdeia('Crea un cortometraje infantil animado en 3D de 60 segundos, con un pequeño zorro llamado Nilo. Estilo película infantil 3D, colores vibrantes. Incluye una moraleja.'), 'animated3d', 'a ideia inteira, como a pessoa escreveu')
  // o letreiro: a descrição da ficha não é escrita, mesmo quando a narração diz as mesmas palavras
  const fala = 'Había una vez un pequeño zorro llamado Nilo en un bosque.', plano = ficha('Nilo', 'pequeño zorro llamado Nilo')
  assert.equal(E.escritaEmObjetoNoPlano1112(plano, fala).plano, plano, 'plano com a ficha do autor: igual, letra por letra')
  assert.equal(E.escritaEmObjetoNoPlano1112(plano, 'Otra cosa.').plano, plano)
  const placa = plano.replace('near the trees.', 'near a wooden sign that reads "Bosque".'), saiu = E.escritaEmObjetoNoPlano1112(placa, 'El cartel dice Bosque. ' + fala).plano
  assert.ok(saiu.includes('Only "Bosque" is legible') && saiu.includes('exactly as the author wrote: "pequeño zorro llamado Nilo"'), 'o letreiro de verdade continua legível, só ele: ' + saiu)
}
suite()
const muda = (f, de, para) => { const t = ler(f); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 70)); return { [f]: t.replace(de, () => para) } }
const semLinha = (marca) => { const t = ler(EST), l = t.split('\n').filter((x) => x.startsWith('  { re: inteira2612(') && x.endsWith(marca)); assert.equal(l.length, 1, marca); return { [EST]: t.replace(l[0] + '\n', '') } }
const MUTANTES = [
  ...['// es · pt', '// es · pt, vídeo', '// fr', '// it', '// de', '// nl', '// pl', '// ru', '// uk', '// tr', '// sv · da · no · fi', '// cs · sk · hr · sl · sr · lt · hu · ro', '// he · ar · ur · hi', '// estúdio de animação e bonecos'].map(semLinha),
  muda(EST, ' || pedeObraAnimada2612(t) || (', ' || ('), muda(EST, 'if (sinal && (!SINAL_DE_DESENHO_2612.test(t) || GENTE_REAL_2612.test(t))) return false', ''), muda(EST, ' || GENTE_REAL_2612.test(t)', ''), muda(EST, '(crianca && !PARA_CRIANCA_2612.test(t)) || ', ''), muda(EST, ' || (assunto && ASSUNTO_2612.test(t))', ''),
  // a cabeça do pedido
  muda(EST, "cabeca !== 'nao' && ", ''), muda(EST, "  if (k >= 0 && /[,;()،]/u.test(t[k]) && !verbo && !COM_ESTILO_2612.test(oracao)) return 'nao'\n", ''), muda(EST, '  return NEGA_2612.test(', '  return false && NEGA_2612.test('), muda(EST, ' && !NEGA_DEPOIS_2612.test(', ' && !/^#$/.test('), muda(EST, "  if (!verbo && /(?:^|\\s)a\\s*$/iu.test(oracao) && ", '  if (false && '),
  muda(EST, "$" + "{LIGA}){0,3}\\s+animad[oa]s?$" + "{DE_QUEM_PEDE}", "$" + "{LIGA}){0,3}\\s+animad[oa]s?"), muda(EST, '(?!\\s+(?:por|pel[oa]s?)\\s)', ''),
  muda(EST, ' || comGenteReal2612(t)) return false', ') return false'), muda(EST, '(?:(?:en|em|in|im|w|в|no|au|dans\\s+le)\\s+)?', '(?:(?:en|em|in|im|w|в|no|au|con|com|dans\\s+le)\\s+(?:una\\s+)?)?'),
  muda(EST, '(!pergunta && ', '('), muda(EST, ' && !EM_CENA_2612.test(resto)', ''), muda(EST, "cabeca === 'com verbo' || ", ''), muda(EST, '!RECUSA_2612.test(depois) && ', ''), muda(EST, '|cort(?:it)?os?|', '|cortit?os?|'), muda(EST, 'COM_ESTILO_2612 = inteira2612(String.raw' + String.fromCharCode(96) + 'estilo|', 'COM_ESTILO_2612 = inteira2612(String.raw' + String.fromCharCode(96) + 'como|estilo|'),
  muda(INTEIRO, ' || pedeObraAnimada2612(t, true) ? ', ' ? '),
  muda(ESC, '  let t = guardaFicha2612(plano)\n', '  let t = plano\n'), muda(ESC, '  t = devolveFicha2612(t)\n', ''),
]
let mortos = 0
MUTANTES.forEach((m, i) => { try { suite(m) } catch { mortos++; return } console.error('CONTRAPROVA VIVA', i) })
console.log(`ESTILO-ANIMADO-2612: ${DESENHO.length} pedidos de desenho, ${REAL.length} de gente real, letreiro da ficha · ${mortos}/${MUTANTES.length} contraprovas reprovadas`)
if (mortos !== MUTANTES.length) process.exit(1)
