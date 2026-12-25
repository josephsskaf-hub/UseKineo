// KINEO-HISTORIA-INTEIRA-2512 — o escritor recusou e o resgate vai mandar "só a história": a história tem de chegar INTEIRA. Offline, textos inventados.
// Executa os módulos reais; cada contraprova troca uma linha e tem de reprovar.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/storyFromDirectives.ts'
const aplica = (troca, r, texto) => {
  const t = texto.replace(/\r\n/g, '\n')
  if (!troca || r !== troca[0]) return t
  assert.equal(t.split(troca[1]).length, 2, 'contraprova sem alvo único: ' + troca[1].slice(0, 70))
  return t.replace(troca[1], () => troca[2])
}
const ORDEM = 'Condense this whole story into a 15-second film of at most 56 spoken words — keep its beginning, its key facts and its ending; never cut it off midway:'
const FAROL_BG = '# ФАРЪТ НА БАБА РАДА Направи филм от 15 секунди, вертикален формат 9:16, качество 4K. СЦЕНА 1: Старият фар стои тъмен над морето. СЦЕНА 2: Баба Рада качва стъпалата с фенер в ръка. СЦЕНА 3: Лампата светва и една лодка намира пристана. РАЗКАЗВАЧ: В бурната нощ фарът угасна, но Рада не заспа, качи се сама и върна светлината.'
const FAROL_EN = 'Vertical 9:16, 4K, cinematic. The lighthouse went dark on the worst night of the year, so old Rada climbed the stairs alone with a lantern and brought the light back, and one small boat found the harbor.'
// [nome, texto, o que TEM de chegar, o que NÃO pode chegar, modo]
const CASOS = [
  ['texto longo numa linha só, dentro da nossa ordem (búlgaro)', `${ORDEM}\n[${FAROL_BG}]`, ['Баба Рада качва стъпалата', 'лодка намира пристана', 'върна светлината'], ['Condense', '9:16', '4K'], 'story_only'],
  ['o mesmo em inglês', `${ORDEM}\n[${FAROL_EN}]`, ['climbed the stairs alone', 'boat found the harbor'], ['Condense', '9:16'], 'story_only'],
  ['assunto na mesma linha do pedido, e uma instrução solta depois', 'Create a 9:16 video about the baker who saves a lost puppy.\nUse soft warm lighting and very slow camera movements throughout.', ['baker who saves a lost puppy'], ['9:16'], 'story_only'],
  ['"film where…", com a instrução maior que a história', 'Create a 9:16 film where a baker saves a lost puppy from the river.\nKeep the light soft and warm, with shallow depth of field and gentle grain in every single shot of the piece.', ['a baker saves a lost puppy from the river'], ['9:16', 'Create'], 'story_only'],
  ['descrição do personagem na linha do pedido', 'Create a 15-second cinematic 3D cartoon in vertical 9:16 format. A tiny black cat with a red scarf watches the river from a window.\nShe smiles and blows him a kiss.', ['tiny black cat with a red scarf', 'blows him a kiss'], ['9:16', 'Create'], 'story_only'],
  ['português: loja depois do pedido', 'Crie um vídeo profissional e moderno para a padaria Flor do Campo, no centro da vila, formato vertical 9:16.\nO pão sai quente às seis da manhã e a fila dobra a esquina.', ['padaria Flor do Campo', 'fila dobra a esquina'], ['9:16', 'Crie'], 'story_only'],
  ['alemão', 'Erstelle ein Video über den alten Uhrmacher, der eine rückwärts laufende Uhr repariert, 9:16.\nMusik: ruhig', ['alten Uhrmacher', 'rückwärts laufende Uhr'], ['9:16', 'Erstelle', 'ruhig'], 'story_only'],
  ['muita câmera com rótulo e uma narração curta explícita: vai a narração', `Style: photoreal, muted palette, heavy grain, soft light on every face. Muted palette in the shop too. Never use bright colors anywhere in it.\nCamera: slow push in. Handheld on the stairs. Wide at the end. Keep it steady when she stops walking.\nNarration: A baker finds a lost puppy by the river.`, ['A baker finds a lost puppy by the river.'], ['Muted palette', 'Handheld'], 'story_only'],
  ['rótulo com a história grudada nele, e uma instrução solta', 'Style: cinematic. A baker saves a lost puppy from the river, carries it home in his coat and gives it the warmest corner of the shop.\nKeep every scene calm and slow please', ['A baker saves a lost puppy', 'Keep every scene calm'], ['Style', 'cinematic'], 'story_only'],
  ['a foto e o assunto na mesma frase', 'Use my uploaded photo as a baker who saves a lost puppy. Keep every shot warm and softly lit.', ['a baker who saves a lost puppy'], ['uploaded photo'], 'story_only'],
  ['assunto curto depois de "about"', 'Create a video about lost puppies. Keep every shot warm and softly lit.', ['about lost puppies'], ['Create'], 'story_only'],
  ['assunto de uma palavra', 'Create a 9:16 video: puppies. Keep every shot warm and softly lit, please.', ['puppies'], ['Create', '9:16'], 'story_only'],
  ['rótulo curto com o assunto, e só instrução depois', 'Style: dark. Lost puppies.\nKeep every shot warm and softly lit in the whole piece.', ['Lost puppies.'], ['Style', 'dark'], 'story_only'],
  ['assunto dentro da frase do rótulo', 'Format: 9:16 video about lost puppies\nKeep every shot warm and softly lit in the whole piece.', ['about lost puppies'], ['9:16', 'Format'], 'story_only'],
  ['história depois da medida, no mesmo rótulo', 'Aspect ratio: 9:16, 1080p, the whole film follows a paper boat down a gutter\nKeep it calm with soft piano under every scene', ['follows a paper boat down a gutter'], ['9:16', '1080p'], 'story_only'],
  ['história dentro do rótulo de estilo, e só instrução depois: vai tudo', 'Style: watercolor, following a small snail that crosses a road\nKeep it calm with soft light in every single scene', ['snail that crosses a road'], [], 'reframe'],
  ['cenas escritas com o rótulo "Shot:"', 'Aspect ratio 9:16\nShot: The baker finds a wet puppy by the river.\nShot: He carries it home inside his coat.', ['The baker finds a wet puppy', 'He carries it home'], ['Shot', '9:16'], 'story_only'],
  ['a ordem vem depois da história', 'A baker saves a lost puppy from the river. Create a 9:16 video for TikTok.', ['A baker saves a lost puppy from the river.'], ['Create', 'TikTok'], 'story_only'],
  ['foto da pessoa e história na mesma linha', 'Use my uploaded photo as the main character. A baker saves a lost puppy from the river and carries it home.', ['A baker saves a lost puppy from the river'], ['uploaded photo'], 'story_only'],
  ['prompt-mestre de sempre', 'Create a cinematic vertical video (9:16), exact duration: 60 seconds.\nStyle: cinematic, moody\nCamera: slow dolly\nAspect ratio 9:16\nSCENE 1 — 00:00–00:03: A lonely lighthouse keeper climbs the stairs during a storm.\nSCENE 2 — 00:03–00:08: He finds a letter from his missing daughter on the lamp.\nVoiceover: "Every night for twenty years, he lit the lamp for her."\nMusic: tense strings\nUse my uploaded photo as the main character.', ['A lonely lighthouse keeper climbs the stairs during a storm.\nHe finds a letter from his missing daughter on the lamp.\n"Every night for twenty years, he lit the lamp for her."'], ['9:16', 'Style', 'Camera', 'SCENE', '00:0', 'uploaded photo', 'Music', 'Create', '60 seconds'], 'story_only'],
  ['só a ordem, curta: sai como antes', 'Create a complete 15-second cinematic 3D animated film for YouTube Shorts, 9:16.\nA tiny orange kitten named Milo sees a duckling stuck in a puddle.\nHe jumps in and pulls it out.', ['kitten named Milo', 'pulls it out'], ['Create', 'YouTube Shorts'], 'story_only'],
  ['frase da história que fala em fazer um filme', 'Aspect ratio 9:16\nShe decides to make a film about her father\'s last fishing trip.\nThe old boat starts on the first try.', ['She decides to make a film about her father\'s last fishing trip.', 'old boat starts'], ['9:16'], 'story_only'],
]
async function prova(troca) {
  const carrega = createOfflineLoader({ source: (r, t) => aplica(troca, r, t) })
  const H = carrega(MOD), R = carrega('lib/growth/motor15s.ts')
  const resgate = (topic) => R.resgateDaRecusa(H.decidirNovaTentativaDoRoteiro(topic), topic)
  for (const [nome, texto, tem, naoTem, modo] of CASOS) {
    const r = resgate(texto)
    assert.equal(r.tentar, true, nome); assert.equal(r.modo, modo, nome + ': ' + r.story)
    for (const x of tem) assert.ok(r.story.includes(x), `${nome}: perdeu "${x}" · ficou: ${r.story}`)
    for (const x of naoTem) assert.ok(!r.story.includes(x), `${nome}: sobrou "${x}" · ficou: ${r.story}`)
  }
  assert.equal(H.historiaSemDiretivas('Cena 1 (0-3s): Uma menina encontra um gato\n[00:03-00:06] O gato fala com ela\nDuração: 60 segundos\nFormato: 9:16').story, 'Uma menina encontra um gato\nO gato fala com ela')
  // o embrulho que o site escreve HOJE, pelas duas funções que o escrevem: se o texto da ordem mudar, este teste cai
  const longa = Array.from({ length: 6 }, (_, i) => FAROL_EN.replace('Rada', ['Rada', 'Mila', 'Ivo', 'Tara', 'Nino', 'Vera'][i])).join(' ')
  const doServidor = carrega('lib/meta95/ideiaNoEscritor.ts').temaParaOEscritor({ ideia: longa, seconds: 15, engine: 'seedance', language: 'en' })
  assert.equal(doServidor.condensada, true, 'a história longa tem de sair embrulhada')
  for (const topic of [doServidor.tema, carrega('lib/escritorCondensa.ts').temaCondensado({ topic: FAROL_EN, seconds: 15, engine: 'seedance', language: 'en' })]) {
    assert.match(topic, /^Condense this whole story/)
    const r = resgate(topic); assert.match(r.story, /lantern[\s\S]*harbor/); assert.doesNotMatch(r.story, /Condense/)
  }
  // sem diretiva o texto inteiro vai reenquadrado; só diretiva ou nada, não há o que contar
  assert.equal(resgate('The story of the lost city of Atlantis and why it vanished').modo, 'reframe')
  assert.equal(H.decidirNovaTentativaDoRoteiro('Style: dark\nCamera: fast').tentar, false)
  assert.equal(resgate('   ').tentar, false)
}
await prova()
const contra = [
  [MOD, "NOSSA_ORDEM_DE_CONDENSAR_2512.exec(String(texto ?? '').trim())?.[1] ?? texto", 'texto'],
  [MOD, '(PEDIDO_DE_PRODUCAO_RE.test(frase) ? assuntoDoPedido(frase) : frase)', "(PEDIDO_DE_PRODUCAO_RE.test(frase) ? '' : frase)"],
  [MOD, "l = frasesDaLinha(l).map((frase) =>", "l = [l].map((frase) =>"],
  [MOD, 'return temAssunto(resto) ? resto : \'\'', 'return resto'],
  [MOD, '[doRotulo, ...resto]', 'resto'],
  [MOD, '[doRotulo, ...resto]', '[doRotulo]'],
  [MOD, 'if (cena) { l = l.slice(cena[0].length); strippedMarkers++ }', ''],
  [MOD, 'medida ? assuntoDoPedido(primeira.slice(medida[0].length)) : SOBRE_RE', 'SOBRE_RE'],
  [MOD, ' || (!h.spoken && h.words < 15 && h.duvida >= 4)', ''],
  [MOD, '(!h.spoken && h.words < 15 && h.duvida >= 4)', '(h.words < 15 && h.duvida >= 4)'],
  [MOD, ".replace(ORDEM_RE, '')", ''],
  [MOD, '!spoken || !sobrasDeRotulo.has(i)', 'true'],
  [MOD, '!spoken || !sobrasDeRotulo.has(i)', '!sobrasDeRotulo.has(i)'],
]
for (const c of contra) { let passou = true; try { await prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[1].slice(0, 80)) }
console.log(`ok: história inteira (${CASOS.length} casos, ${contra.length}/${contra.length} contraprovas reprovadas)`)
