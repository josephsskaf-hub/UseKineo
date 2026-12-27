// KINEO-FORMATO-DO-PEDIDO-INTEIRO-2612 — guardião offline: o desenho pedido depois da letra 600, ou numa forma fora da lista, decide o estilo; realismo nunca vira desenho.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/cinematic/formatoInteiro2612.ts', TRAVA = 'lib/cinematic/elencoTrava.ts', DO_LOOK = 'lib/cinematic/textoDoLook2712.ts' /* ESTILO-MOSTRADO-2712: textoDoLook mora aqui, e elencoTrava reexporta */, TELA = 'lib/cinematic/filmLook2511.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const lf = t => t.replace(/\r\n/g, '\n')
const NOVO = ' || pedeObraAnimada2612(t, true)', NA_OBRA = 'lib/cinematic/estiloBlocos2412.ts', JOGO = "JOGO_DE_BLOCOS_2712: ModoJogoDeBlocos2712 = 'public'"
const mundo = (troca = null, semNovo = false) => {
  const L = createOfflineLoader({ source: (rel, t) => {
    let s = lf(t)
    if (semNovo && rel === NA_OBRA) { assert.equal(s.split(JOGO).length, 2, 'alvo único: a chave do jogo de blocos'); s = s.replace(JOGO, JOGO.replace("'public'", "'off'")) } // JOGO-DE-BLOCOS-2712 — a camada de cima também acerta o pedido de blocos e encobria a contraprova desta
    if (semNovo && rel === MOD) { assert.equal(s.split(NOVO).length, 2, 'alvo único: o leitor novo'); s = s.replace(NOVO, '') }
    if (!troca || rel !== troca[0]) return s
    assert.equal(s.split(troca[1]).length, 2, 'alvo único: ' + troca[1])
    return s.replace(troca[1], () => troca[2])
  } })
  return { Y: L('lib/cinematic/sceneStyle.ts'), T: L(TRAVA), F: L(TELA), M: L(MOD) }
}
const ENCHE = 'The keeper walks to the lamp room and counts the ships that pass before dawn. '.repeat(9)
const ROTEIRO = 'Mara finds a key. The door opens. She smiles.'
const estilo = (g, inteiro) => { const a = g.Y.deriveStyleAnchor(g.T.textoDoLook(ROTEIRO, inteiro.slice(0, 600), inteiro)); return /blocky/.test(a.lookPhrase) ? 'blocos' : a.look }

const PEDE = [
  [ENCHE + 'Make it a 3D animated movie.', 'animated3d'], [ENCHE + 'Use high-quality 3D animation, exciting sound.', 'animated3d'],
  [ENCHE + 'A fully animated, warm tale.', 'animated3d'], [ENCHE + 'VISUAL STYLE: 3D anime cinematic animation.', 'anime'],
  [ENCHE + 'ESTILO VISUAL: Animación 3D cinematográfica.', 'animated3d'], [ENCHE + 'Use a fully LEGO-animated world.', 'blocos'],
  ['Vertical, estilo película animada 3D. Una pera descubre el mar.', 'animated3d'], ['Quero um vídeo animado sobre um farol.', 'animated3d'],
  ['Stwórz animację 3D o latarni.', 'animated3d'], ['Sukurkite animacinį filmuką vaikams.', 'animated3d'],
  ['Ein Leuchtturm im gezeichneten 2D-Comic-Animationsstil.', 'animated3d'], ['Style: blocky Roblox-like figures by a lighthouse.', 'blocos'],
  ['Los niños miran el mar. Quiero un vídeo animado.', 'animated3d'], ['Anna ogląda morze. Styl: film animowany.', 'animated3d'],
 
]
// igual a antes, sempre
const FICA = [
  ENCHE + 'Large animated captions highlight the key words.', ENCHE + 'Subtitles: bold, animated, synchronized.', ENCHE + 'Use 3D animated captions and a 3D animated map.', ENCHE + 'Visuals: animated world map and charts.',
  ENCHE + 'Shot by hand, rather than in the style of a fully animated movie.', ENCHE + 'Style: real life, generic stock montages and 3D cartoon aliens never appear, rather than generic stock 3D cartoon graphics.', ENCHE + 'Avoid generic stock footage, 3D cartoon graphics and logos.', ENCHE + 'No 3D animation, no text.', 'Sem animação 3D, só pessoas.', ENCHE + 'Generic stock montages, 3D cartoon aliens and fake glow are out.', 'Bez animacji 3D, prawdziwi ludzie.', 'Ohne 3D-Animation, echte Menschen.',
  ENCHE + 'A realistic 3D animation of the heart.', ENCHE + 'Use realistic 3D animation of the heart.', ENCHE + 'Use high-quality 3D animation of a medical procedure.', 'Ultra-realistic 3D medical animation of a knee.', ENCHE + 'Scientific 3D animation of a cell.',
  'Photorealistic, not a 3D animated film.', 'Nora logs out of Roblox and puts her phone down.', 'A 15-second Roblox mystery about a phone.', 'A 15-second Roblox mystery about a door.', 'A 15-second Roblox mystery.', 'A lighthouse keeper on a cold night.',
  // o desenho é o que a pessoa vê na cena, ou o assunto; ou o realismo foi pedido em outra frase
  'Estilo fotorrealista. Dos hermanos ven una película animada en la televisión.', 'Dos hermanos ven una película animada.', 'Anna ogląda film animowany w telewizji.', 'Live action. A mother turns off a screen showing Minecraft gameplay.', 'A mother turns off a screen showing Minecraft gameplay.',
  'Dois irmãos assistem a um filme animado.', 'Kinder schauen einen animierten Film.', 'Una película animada cambió su vida.', 'Create a story about a boy who loves animated movies.',
  'Crea la historia de un niño que ve una película animada.',
  'Two animals cross the river.', 'Música animada y alegre junto al faro.',
]
// em inglês a régua antiga já decide sozinha estes; aqui se prova que ESTA leitura não os toma por pedido
const NAO_E_PEDIDO = [
  'An animated film plays on the TV.', 'The animated movie was over and Ana cried.', 'Create a video of Leo making a 3D animated film.', 'Make Anna turn on a fully animated movie.',
  'Make Anna finish her fully animated movie.', 'Use a tablet playing Minecraft gameplay.', 'Style: quiet. Use Minecraft gameplay on her phone.', 'A poster of a 3D animated movie hangs on the wall.', 'Her job is 3D animation.', 'Live action, real people. Style of the toys: 3D animation.', 'Real footage of a kitchen. Use 3D animation.',
]
// pares por língua: quem a cena mostra lendo, jogando, vendo ou desligando × o pedido de verdade; e "estilo realista" escrito em outra frase vence
const CENA_OU_REAL = [
  "Um filme animado sobre baleias que vivem no mar gelado é projetado na parede da sala.",
  "Un film animé sur une fille qui cherche son chat perdu est projeté au mur.",
  "Krótki film animowany o dziewczynce, która szuka swojego kota, jest wyświetlany na ścianie.",
  "Una película animada sobre una niña que busca a su gato fue vista por todos.",
  "Um filme animado sobre baleias passa na TV.",
  "Uma história animada sobre baleias termina e a turma aplaude.",
  "Estilo visual: realista. Um filme animado sobre baleias é projetado na parede da sala de aula. A professora pausa a projeção.",
  "Um filme animado sobre baleias é projetado na parede da sala de aula.",
  "Estilo visual: realista. Crie um filme animado sobre baleias.",
  "Visual: realista. Quero um vídeo animado.",
  "Visual style – realistic. Crea un vídeo animado.",
  "Styl wizualny: realistyczny. Stwórz film animowany o wielorybach.",
  "Visueller Stil: sehr realistisch. Animierter Film über Wale.",
  "Style visuel : réaliste. Crée une Roblox story.",
  "Una película animada sobre ballenas se proyecta en la pared.",
  "Krótki film animowany o wielorybach jest wyświetlany na ścianie.",
  "Ein animierter Film über Wale wird an die Wand projiziert.",
  "Animazione 3D di balene viene proiettata sul muro.",
  "Um filme animado sobre baleias foi pausado pela professora.",
  "Um filme animado sobre baleias foi feito pela turma.",
  "A Roblox adventure story is loading in the classroom.",
  "Create a girl reading a Roblox horror story.",
  "Create a boy playing a Minecraft gameplay level.",
  "A girl reads a Roblox adventure story.",
  "Crea una niña leyendo una historia animada.",
  "Crea un niño jugando gameplay de Minecraft.",
  "Una niña lee una historia animada.",
  "El padre apaga una película animada.",
  "Crie uma menina lendo uma história animada.",
  "Crie um menino jogando gameplay de Minecraft.",
  "O pai desliga o filme animado.",
  "Um menino lê uma história animada.",
  "Crea una bambina che legge. Il padre spegne una animazione 3D.",
  "Crea un bambino guardando una animazione 3D.",
  "Fais un garçon jouant à un Minecraft gameplay.",
  "Le père éteint un film. Une fille lit une Roblox story.",
  "Stwórz dziewczynkę czytającą film animowany.",
  "Tata wyłącza film animowany.",
  "Dziewczynka czyta. Chłopiec gra w Minecraft gameplay.",
  "Sukurk berniuką žiūrintį animacinį filmuką.",
  "Tėtis išjungia animacinį filmuką.",
  "Erstelle ein Mädchen, das eine animierte Geschichte liest.",
  "Der Vater schaltet den animierten Film aus.",
  "Erstelle einen Jungen beim Spielen von Minecraft gameplay.",
  "Estilo realista. Quiero un vídeo animado para niños.",
  "Realistic style. Crea un vídeo animado.",
  "Estilo realista, cinematográfico. Dois irmãos. Um filme animado.",
  "Stil: realistisch. Animierter Film über Bären.",
  "Styl realistyczny. Krótki film animowany o latarni.",
  "Style réaliste. Crée une Roblox story.",
  "Stile realistico. Animazione 3D di un orso.",
  "Estilo: uma menina lendo uma história animada.",
  "Style: a boy reading a Roblox story."
]
// sem ordem nem rótulo e com assunto depois, não dá para saber se é pedido ou cena: fica como hoje, dos dois lados
const NA_DUVIDA_COMO_HOJE = [
  "Animazione 3D di un orso.",
  "A Roblox survival horror story in a lighthouse.",
  "Funny Minecraft gameplay near a lighthouse.",
  "Um filme animado sobre baleias que cantam é projetado na parede.",
  "Um filme animado sobre baleias que cantam passa na TV.",
  "Um filme animado sobre baleias brilha na parede."
]
// ESTILO-ANIMADO-2612 — o pedido que abre com a obra e diz do que ela trata é pedido, mesmo sem "crie" nem "estilo"
const ABRE_COM_A_OBRA = [
  "Um filme animado sobre uma menina que está perdida na floresta.",
  "Una película animada sobre una niña que está perdida en el bosque.",
  "Um filme animado sobre uma menina que não está sozinha e é salva por um lobo.",
  "Krótki film animowany o dziewczynce, która jest zagubiona w lesie.",
  "Ein kurzer animierter Film über ein Mädchen, das im Wald verloren ist.",
  "Um filme animado sobre um menino que assiste TV com o avô.",
  "Una película animada sobre un niño que encuentra un teléfono mágico.",
  "Um filme animado sobre um menino com uma TV mágica.",
  "Um filme animado sobre uma menina que está assistindo a chuva.",
  "Um filme animado sobre baleias.",
  "Una película animada sobre ballenas.",
  "Krótki film animowany o niedźwiedziu.",
  "Animierter Film über Bären.",
  "Krótki film animowany o latarni.",
  "Um filme animado, a professora chora.",
  "Cortometraje infantil animado en 3D con un pequeño zorro.",
  "Un film animé sur une fille qui est vue par tous."
]
// o 3D está recusado: na própria oração, ou na lista do que evitar
const RECUSADO = [
  'Dos hermanos caminan por la plaza. Evita personajes en 3D.', "Two brothers cross the street. Don't use 3D characters.", 'Two brothers cross the street. Do not use cute 3D characters.', 'Dos hermanos caminan. Evita usar personajes animados en 3D.',
  'A baker opens the shop. Avoid: text on screen, 3D characters, logos.', 'Dois irmãos na praça. Não use personagens em 3D.', 'Dois irmãos na praça, sem personagens em 3D.', 'Deux frères sur la place. Évitez les personnages en 3D.', "Deux frères sur la place. N'utilise pas de personnages en 3D.",
  'Zwei Brüder auf dem Platz. Vermeide 3D-Figuren.', 'Zwei Brüder auf dem Platz, keine 3D Figuren.', 'Dwaj bracia na placu. Unikaj postaci 3D.', 'Due fratelli in piazza. Evita personaggi in 3D.', "A woman walks home. It shouldn't look like 3D characters.",
]
// "3D characters" solto na ideia não decide nada: fica como estava (a frase pode ser recusa, produto ou aula)
const BONECO_SOLTO = [
  'Skip the 3D characters, keep it natural.', "I didn't like the 3D look of my last video.", 'Personajes en 3D no, por favor.', 'Quita los personajes en 3D.', '3D-Figuren möchte ich nicht.', 'Aucun personnage 3D.', 'Niente personaggi 3D.', 'Żadnych postaci 3D.', 'Никаких 3D персонажей.', '3D-personages wil ik niet.',
  'Math lesson: 3D figures like cubes, spheres and cones.', 'Nail salon ad: flowers with a 3D look.', 'uñas estilo 3D con flores', 'Handgeschnitzte 3D-Figuren aus Holz für den Garten.',
]
// o verbo é do personagem: sinopse comum, nos dois caminhos
const SINOPSE = [
  'Un cuento animado sobre un zorro que se pierde y termina encontrando una familia.', 'Un cuento animado sobre un zorro que se pierde y al final termina solo.', 'Um conto animado sobre uma raposa que se perde e acaba encontrando uma família.', 'Una fiaba animata su una volpe che si perde e finisce per trovare una famiglia.',
  'Un cuento animado sobre una niña que cruza el bosque y es vista por un lobo.', 'Un conte animé sur un renard qui traverse la forêt et est vu par un loup.', 'Ein animierter Kurzfilm über einen Fuchs, der sich verirrt und gesehen wird.', 'Una película animada sobre un niño que construye un robot, y es premiado por su escuela.',
]
// a obra animada é uma coisa da história
const A_OBRA_NA_HISTORIA = [
  "Una película animada cambió la vida de Mara.", "Una película animada fue el regalo de Mara.", "Um filme animado sobre um menino que joga bola foi exibido na praça.",
  "Un corto animado sobre un zorro ha sido premiado en la escuela.", "Un film d'animation animé sur un ours est diffusé dans la salle.", "Un cortometraggio animato su un orso viene proiettato in piazza.",
  "Ein animierter Kurzfilm über einen Bären wurde gestern in der Schule gezeigt."
]
const PEDIDO_DE_VERDADE = [
  "Filme animado.",
  "Vídeo animado vertical, 15 segundos.",
  "Crie um filme animado sobre uma menina que está perdida na floresta.",
  "Quero uma história animada sobre um menino que assiste TV com o avô.",
  "Estilo: filme animado. Uma menina está perdida na floresta.",
  "Stwórz film animowany o dziewczynce, która jest zagubiona w lesie.",
  "Crie um filme animado sobre baleias.",
  "Estilo: não realista. Crie um filme animado sobre baleias.",
  "Quiero un vídeo animado sobre un faro.",
  "Crie um filme animado sobre um farol.",
  "Crea una animazione 3D di un orso.",
  "Stwórz film animowany o chłopcu, który ogląda telewizję.",
  "Sukurk animacinį filmuką apie meškiuką.",
  "Erstelle einen animierten Film über einen Bären.",
  "Crie um filme animado sobre um menino que joga Minecraft.",
  "Quiero una película animada sobre una niña que lee.",
  "Crée une Roblox story sur un ours.",
]
function prova(g, comNovo = true) {
  for (const t of CENA_OU_REAL) assert.equal(g.M.formatoDoPedidoInteiro2612(t), '', 'cena ou realismo: ' + t)
  for (const t of NA_DUVIDA_COMO_HOJE) assert.equal(g.M.formatoDoPedidoInteiro2612(t), '', 'na dúvida como hoje: ' + t)
  for (const t of comNovo ? ABRE_COM_A_OBRA : []) assert.equal(g.M.formatoDoPedidoInteiro2612(t), '3D animated film', 'abre com a obra: ' + t)
  for (const t of comNovo ? SINOPSE : []) { assert.equal(estilo(g, t), 'animated3d', 'sinopse, pela ideia: ' + t); assert.equal(g.Y.deriveStyleAnchor(t).look, 'animated3d', 'sinopse, no roteiro: ' + t) }
  for (const t of [...A_OBRA_NA_HISTORIA.filter((x) => /^(?:Una película|Um filme|Un corto)/.test(x)), 'Uma história animada sobre baleias termina e a turma aplaude.']) assert.equal(g.Y.deriveStyleAnchor(t).look, 'animated3d', 'no roteiro a leitura é a de sempre: ' + t)
  for (const t of A_OBRA_NA_HISTORIA) assert.equal(g.M.formatoDoPedidoInteiro2612(t), '', 'a obra está na história: ' + t)
  for (const t of RECUSADO) { assert.equal(g.M.formatoDoPedidoInteiro2612(t), '', '3D recusado: ' + t); assert.equal(estilo(g, t), 'photoreal', '3D recusado, pela ideia: ' + t) }
  for (const t of BONECO_SOLTO) assert.equal(estilo(g, t), 'photoreal', 'boneco solto na ideia: ' + t)
  assert.equal(g.Y.deriveStyleAnchor('Quero uma aventura no fundo do mar com personagens em 3D.').look, 'animated3d', 'no roteiro, o 3D pedido continua como estava')
  for (const t of PEDIDO_DE_VERDADE) assert.notEqual(g.M.formatoDoPedidoInteiro2612(t), '', 'pedido de verdade: ' + t)
  for (const t of NAO_E_PEDIDO) assert.equal(g.M.formatoDoPedidoInteiro2612(t), '', 'não é pedido: ' + t)
  for (const t of ['Create a 3D animated film where Leo watches TV.', 'Not photorealistic. Make a short animated film about a pear.']) assert.equal(g.M.formatoDoPedidoInteiro2612(t), '3D animated film', 'é pedido: ' + t)
  for (const [t, quer] of PEDE) assert.equal(estilo(g, t), quer, 'pede: ' + t.slice(-70))
  for (const t of FICA) { assert.equal(estilo(g, t), 'photoreal', 'fica: ' + t.slice(-70)); assert.equal(g.T.textoDoLook(ROTEIRO, t.slice(0, 600), t), ROTEIRO, 'roteiro byte a byte: ' + t.slice(-70)) }
  // a tela marca o que o servidor faz
  assert.equal(g.F.suggestedFilmLook('Vertical, estilo película animada 3D.'), 'animated3d')
  assert.equal(g.F.suggestedFilmLook('Style: blocky Roblox-like figures.'), 'animated3d')
  assert.equal(g.F.suggestedFilmLook('Ultra-realistic 3D medical animation of a knee.'), 'photoreal', 'ESTILO-MOSTRADO-2712: a tela acende o que o servidor faz com a ideia, e ele não lê isto como desenho')
  assert.equal(g.F.suggestedFilmLook('A lighthouse keeper on a cold night.'), 'photoreal')
  // sem o pedido inteiro, lê a ideia que chegou; com os 600 da tela só, o que vem depois não existe
  assert.equal(g.T.textoDoLook(ROTEIRO, 'Krótki film animowany.'), ROTEIRO + '\n3D animated film')
  assert.equal(g.T.textoDoLook(ROTEIRO, PEDE[0][0].slice(0, 600), null), ROTEIRO)
  assert.equal(g.T.textoDoLook(ROTEIRO, null, undefined), ROTEIRO)
  // o que já era reconhecido segue pelo caminho antigo
  assert.equal(g.T.textoDoLook(ROTEIRO, 'A Pixar tale', 'A Pixar tale'), ROTEIRO + '\nPixar')
  // quem escolheu na tela manda
  assert.equal(g.Y.deriveStyleAnchor(g.T.textoDoLook(ROTEIRO, PEDE[0][0].slice(0, 600), PEDE[0][0]), undefined, 'photoreal').look, 'photoreal')
}
prova(mundo())
prova(mundo(null, true), false)
// desligado = o texto de antes
const off = mundo([MOD, "FORMATO_INTEIRO_2612: ModoFormatoInteiro2612 = 'public'", "FORMATO_INTEIRO_2612: ModoFormatoInteiro2612 = 'off'"])
for (const [t] of PEDE) assert.equal(off.T.textoDoLook(ROTEIRO, t.slice(0, 600), t), ROTEIRO, 'desligado: ' + t.slice(-60))
// a rota entrega o pedido inteiro nos quatro pontos que decidem o estilo
const CHAMADA = "textoDoLook(prompt, body.original_idea, typeof pedidoTodo2512 === 'undefined' ? null : pedidoTodo2512)"
const rota = lf(fs.readFileSync(ROTA, 'utf8'))
assert.equal(rota.split(CHAMADA).length - 1, 4); assert.equal(rota.split('textoDoLook(').length - 1, 4)
assert.ok(rota.indexOf('const pedidoTodo2512 =') < rota.indexOf(CHAMADA))

const MUTANTES_DO_NOVO = [
  [MOD, NOVO, ''], [NA_OBRA, ' && !(naIdeia && obraNaHistoria2612(t.slice(fim, fim + 260)))', ''], [NA_OBRA, '!(naIdeia && obraNaHistoria2612(', '!(obraNaHistoria2612('], [NA_OBRA, ' && !(EMENDA_2612.test(antes) && RELATIVO_2612.test(antes))', ''],
  [MOD, "import { pedeObraAnimada2612 } from", "import { pedeBoneco3d2612 as pedeObraAnimada2612 } from"],
  [NA_OBRA, '  if (LOGO_DEPOIS_2612.test(depois)) return true\n', ''], [NA_OBRA, '!DE_QUE_FALA_2612.test(antes) && ', ''],
]
const MUTANTES = [
  [DO_LOOK, "typeof pedidoInteiro === 'string' && pedidoInteiro.trim() ? pedidoInteiro : ideiaOriginal", 'ideiaOriginal'],
  [DO_LOOK, 'return inteiro ? `${prompt}\\n${inteiro}` : prompt', 'return prompt'],
  [TELA, "textoDoLook('', text, text)", "''"],
  [MOD, ' || !pedido2612(f.antes, m[0], f.depois)', ''], [MOD, "  if (realismoForte(t)) return ''\n", ''], [MOD, 'if (CENA.test(antes) || PASSA_EM.test(depois)) return false', ''], [MOD, String.raw` && MEIO.test(depois.replace(/[:;]\s*$/, ''))`, ''], [MOD, 'return ABRE.test(antes) && ', 'return '], [MOD, '!EVITA.test(m[0]) && ', ''], [MOD, 'if (o) return MEIO.test(antes.slice(o.index + o[0].length))', 'if (o) return true'], [MOD, String.raw`|(?<!\p{L})r[eé]alis\p{L}*[\s,]+(?:[\p{L}-]+[\s,]+)?(?:styles?|look|estilo|stil|styl)(?!\p{L})`, ''], [MOD, String.raw`(?:[\s:,;–—-]+[\p{L}]+){0,3}?[\s:,;–—-]+r[eé]alis\p{L}*`, 'nunca'], [MOD, ' && !EVITA.test(frase(t, m.index ?? 0, (m.index ?? 0) + m[0].length).antes)', ''],
  [MOD, 'REALISMO.test(f.toda) || ', ''], [MOD, 'EVITA.test(f.antes) || ', ''], [MOD, ' || DE_OUTRA_COISA.test(t.slice(fim))', ''],
  [MOD, "if (acha(t, BLOCOS)) return 'Roblox-style 3D animated film'", ''], [MOD, "if (acha(t, ANIME)) return 'anime style'", ''],
  [MOD, 'semEstiloNegado(pedido.slice(0, TETO_2612))', 'pedido.slice(0, 600)'], [MOD, String.raw`  /\bfully\s+animated\b/iu,`, ''],
  [MOD, String.raw`/(?<!\p{L})animacj\p{L}{1,3}\s+3d(?!\p{L})|`, '/'], [MOD, String.raw`(?<!\p{L})film\p{L}{0,3}\s+animowan\p{L}{1,4}(?!\p{L})|`, ''],
  [MOD, String.raw`/(?<!\p{L})animacin\p{L}{1,4}\s+film\p{L}{1,6}(?!\p{L})|`, '/'], [MOD, String.raw`/(?<!\p{L})(?:\p{L}+-)*animationsstil(?!\p{L})|`, '/'],
  [MOD, String.raw`(?:horror|adventure|story`, String.raw`(?:horror|mystery|adventure|story`],
]
let caiu = 0
for (const m of MUTANTES) { let passou = true; try { prova(mundo(m, true), false) } catch (e) { if (/alvo único/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova passou: ' + m[1].slice(0, 70)); caiu++ }
for (const m of MUTANTES_DO_NOVO) { let passou = true; try { prova(mundo(m)) } catch (e) { if (/alvo único/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova passou: ' + m[1].slice(0, 70)); caiu++ }
console.log(`ok: formato do pedido inteiro (${PEDE.length + PEDIDO_DE_VERDADE.length + ABRE_COM_A_OBRA.length} pedidos, ${FICA.length + NAO_E_PEDIDO.length + CENA_OU_REAL.length + NA_DUVIDA_COMO_HOJE.length + A_OBRA_NA_HISTORIA.length} que ficam, ${caiu}/${MUTANTES.length + MUTANTES_DO_NOVO.length} contraprovas reprovadas)`)
