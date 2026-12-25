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
  ['muita câmera com rótulo e uma narração curta explícita: vai tudo, com a narração marcada', `Style: photoreal, muted palette, heavy grain, soft light on every face. Muted palette in the shop too. Never use bright colors anywhere in it.\nCamera: slow push in. Handheld on the stairs. Wide at the end. Keep it steady when she stops walking.\nNarration: A baker finds a lost puppy by the river.`, ['\nNarration: A baker finds a lost puppy by the river.', 'Style: photoreal, muted palette', 'Handheld on the stairs'], [], 'story_only'],
  ['rótulo com a história grudada nele, e uma instrução solta', 'Style: cinematic. A baker saves a lost puppy from the river, carries it home in his coat and gives it the warmest corner of the shop.\nKeep every scene calm and slow please', ['A baker saves a lost puppy', 'Keep every scene calm'], ['Style', 'cinematic'], 'story_only'],
  ['narração que não é a história: a história da linha com rótulo fica', 'Style: dark. A baker saves a lost puppy from the river.\nNarration: Follow for more stories like this.', ['A baker saves a lost puppy from the river.', 'Narration: Follow for more'], ['Style', 'dark'], 'story_only'],
  ['o assunto antes da palavra "film"', 'Create a lost puppy rescue film in 9:16. Keep every shot warm and softly lit.', ['lost puppy rescue'], ['Create', '9:16'], 'story_only'],
  ['o assunto é um número', 'Create a film about 1914 in 9:16. Keep every shot slow, grey and softly lit.', ['about 1914'], ['Create', '9:16'], 'story_only'],
  ['o assunto é só um número', 'Create a 9:16 video: 1914. Keep every shot slow, grey and softly lit.', ['1914'], ['Create', '9:16'], 'story_only'],
  ['o assunto é uma década', 'Create a video about the 90s in 9:16. Keep every shot slow, grey and softly lit.', ['about the 90s'], ['Create', '9:16'], 'story_only'],
  ['o lugar entre parênteses no marcador da cena', 'Aspect ratio 9:16\nScene 1 (the bakery at dawn): The baker opens the door.\nScene 2 (0-3s): A wet puppy waits on the step.', ['the bakery at dawn.\nThe baker opens the door.', 'A wet puppy waits on the step.'], ['Scene', '0-3', '9:16'], 'story_only'],
  ['hora na narração depois do marcador da cena', 'Aspect ratio 9:16\nScene 1: Narration: The train leaves at 9:16 and never comes back.', ['The train leaves at 9:16 and never comes back.'], ['Scene', 'Aspect'], 'story_only'],
  ['a mesma narração sem o marcador', 'Aspect ratio 9:16\nNarration: The train leaves at 9:16 and never comes back.', ['The train leaves at 9:16 and never comes back.'], ['Aspect'], 'story_only'],
  ['medida citada na narração marcada pela cena', 'Aspect ratio 9:16\nScene 1: Voiceover: He shot it all in 4K, 9:16, and nobody ever saw it.', ['He shot it all in 4K, 9:16, and nobody ever saw it.'], ['Scene', 'Aspect'], 'story_only'],
  ['lugar no marcador e narração depois dele: ficam os dois, inteiros', 'Aspect ratio 9:16\nScene 1 (the station at dawn): Narration: He shot it all in 4K, 9:16, and nobody ever saw it.', ['the station at dawn.\nHe shot it all in 4K, 9:16, and nobody ever saw it.'], ['Scene', 'Aspect'], 'story_only'],
  ['lugar, rótulo de câmera que fica e narração marcada', 'Aspect ratio 9:16\nScene 1 (the station at dawn): Voiceover: The last train leaves at 9:16.\nCamera: slow close-up of the empty ticket window', ['the station at dawn.', 'Narration: The last train leaves at 9:16.', 'Camera: slow close-up of the empty ticket window'], ['Scene', 'Aspect'], 'story_only'],
  ['hora fora da narração', 'Create a 4K video. The train leaves at 9:16 and never comes back to town.', ['The train leaves at 9:16 and never comes back to town.'], ['Create', '4K'], 'story_only'],
  ['direção misturada com história: fica tudo', 'Create a 9:16 film.\nCamera: Wide establishing shot with a slow push in.\nA baker finds a wet puppy by the river.', ['Camera: Wide establishing shot with a slow push in.', 'A baker finds a wet puppy by the river.'], ['Create', '9:16'], 'story_only'],
  ['a história só no rótulo: vai o texto inteiro', 'Create a 9:16 film.\nCamera: slow close-up of a baker who saves a lost puppy from the river.', ['Create a 9:16 film.', 'a baker who saves a lost puppy from the river'], [], 'reframe'],
  ['só direção, sem história nenhuma: vai o texto inteiro, nunca só a câmera', 'Create a 9:16 film.\nCamera: Wide establishing shot with a slow push in.', ['Create a 9:16 film.\nCamera: Wide establishing shot with a slow push in.'], [], 'reframe'],
  ['a história depois do rótulo curto, e só rótulos no resto', 'Aspect ratio: 9:16\nStyle: dark. A baker saves a lost puppy from the river.\nCamera: handheld close-up, grainy', ['A baker saves a lost puppy from the river.'], ['Aspect', 'Style', 'dark'], 'story_only'],
  ['o que não se quer nunca vira história', 'Create a 9:16 video about a baker who saves a lost puppy.\nNegative prompt: blurry faces, deformed hands, watermark, extra fingers, bad text', ['a baker who saves a lost puppy'], ['blurry', 'deformed'], 'story_only'],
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
// A grade: cada molde de pedido com cada história. Nenhuma palavra da história pode sumir, venha ela onde vier. As instruções são compridas de propósito: não é o tamanho que diz o que é história.
const LUZ = 'Keep every shot warm, gentle, quiet, soft, golden, peaceful, glowing, misty, calm, dreamy, slow, cozy, bright, clear, crisp and smooth.'
const MOLDES = [
  (s) => `Create a 9:16 story of ${s} in a video. ${LUZ}`, (s) => `Make a 4K tale where ${s} in a short film. ${LUZ}`, (s) => `Create a 9:16 portrait of ${s} for this short film. ${LUZ}`, (s) => `Create a ${s} film in 9:16. ${LUZ}`,
  (s) => `Create a 15-second vertical video, ${s}, 9:16, 4K. ${LUZ}`, (s) => `Please generate a cinematic 3D animated short where ${s}, 9:16.\n${LUZ}`, (s) => `Crie um vídeo vertical 9:16 sobre ${s}. ${LUZ}`, (s) => `Haz un corto en 9:16: ${s}. ${LUZ}`, (s) => `Erstelle ein lustiges Video, ${s}, 9:16. ${LUZ}`,
  (s) => `Aspect ratio: 9:16\nStyle: ${s}\n${LUZ}`, (s) => `Style: warm watercolor, ${s}\n${LUZ}`, (s) => `Aspect ratio: 9:16\nVisual style: watercolor, ${s}\n${LUZ}`, (s) => `Aspect ratio: 9:16\nCamera: slow close-up of ${s}\n${LUZ}`, (s) => `Aspect ratio: 9:16\nLighting: golden, ${s}\n${LUZ}`, (s) => `Duration: 15 seconds\nMood: tender, ${s}\n${LUZ}`,
  (s) => `Format: vertical 9:16, ${s}\n${LUZ}`, (s) => `Duration: 15 seconds, ${s}\n${LUZ}`, (s) => `Resolution: 1080x1920, ${s}\n${LUZ}`, (s) => `Style: dark. ${s}.\n${LUZ}`, (s) => `Shot: ${s}\nAspect ratio 9:16\n${LUZ}`,
  (s) => `Use my uploaded photo as ${s}. ${LUZ}`, (s) => `Use my photo and create a 9:16 video of ${s}. ${LUZ}`, (s) => `${s}. Create a 9:16 video for TikTok. ${LUZ}`, (s) => `SCENE 1 — 00:00–00:03: ${s}\nAspect ratio 9:16\n${LUZ}`, (s) => `Scene 1 (${s}): wide shot\nAspect ratio 9:16\n${LUZ}`,
  (s) => `Style: dark. ${s}.\nNarration: Follow for more stories like this one.`, (s) => `Create a 9:16 video.\nStyle: photoreal, muted palette, heavy grain, ${s}\nNarration: Follow for more stories like this one.`, (s) => `${ORDEM}\n[Create a 9:16 story of ${s} in a video. ${LUZ}]`,
]
const FALAS = ['He shot it all in 4K, 9:16, and nobody ever saw it.', 'The train leaves at 9:16 and never comes back.', 'Create a video, they said, and she did.', 'Style: that was all he had left.']
const CAPAS_DA_FALA = ['Narration: ', 'Voiceover: ', 'Scene 1: Narration: ', 'SCENE 2 — 00:03–00:06: Voiceover: ', 'Scene 3 (the station at dawn): Narration: ', '- **Narrator:** ', '[0:03-0:06] VO: ', 'Shot 4 (0-3s): Narration: ']
const HISTORIAS = ['a baker saves a lost puppy from the river', 'old Rada relights the lighthouse', 'the great flood of 1914', 'lost puppies', 'Баба Рада качва стъпалата с фенер', 'a film director loses his only reel', 'the 1950s diner that never closed', '灯台守は夜の海で娘の手紙を見つける']
const palavras = (t) => new Set(t.toLowerCase().match(/[\p{L}\d]+/gu))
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
  for (const molde of MOLDES) for (const s of HISTORIAS) {
    const texto = molde(s), r = resgate(texto), ficou = palavras(r.story), sumiram = [...palavras(s)].filter((p) => !ficou.has(p))
    assert.deepEqual(sumiram, [], `sumiu "${sumiram.join(' ')}" de: ${texto.slice(0, 140)} · ficou (${r.modo}): ${r.story.slice(0, 160)}`)
  }
  for (const capa of CAPAS_DA_FALA) for (const f of FALAS) for (const resto of ['', '\nStyle: photoreal, muted palette, heavy grain', '\nCamera: slow']) {
    const texto = `Create a 9:16 video for TikTok.\n${capa}${f}${resto}`, r = resgate(texto)
    assert.ok(r.story.includes(f), `a narração perdeu palavra em "${capa}": ${r.story}`); if (capa.includes('station')) assert.ok(r.story.includes('the station at dawn'), 'sumiu o lugar: ' + r.story)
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
  [MOD, "return temAssunto(resto) ? resto : ''\n}", 'return resto\n}'],
  [MOD, '[sobraDoRotulo(primeira), ...resto]', 'resto'],
  [MOD, '[sobraDoRotulo(primeira), ...resto]', '[sobraDoRotulo(primeira)]'],
  [MOD, 'if (cena) { l = l.slice(cena[0].length); strippedMarkers++ }', ''],
  [MOD, ".replace(VERBO_DA_ORDEM_RE, '')", ''],
  [MOD, "cr[ée]e[rz]?|fais|buat(?:kan)?|use", "cr[ée]e[rz]?|fais|buat(?:kan)?)[^.!?]{0,90}?(?:videos?|films?|(?!)|use"],
  [MOD, '|\\d+/gu) ?? []).reduce', '/gu) ?? []).reduce'],
  [MOD, 'SEM_ESPACO_RE.test(p) ? Math.ceil(p.length / 3) : 1', '1'],
  [MOD, "SEM_ASSUNTO = new Set(('a an the for", "SEM_ASSUNTO = new Set(('a an the about for"],
  [MOD, '(ROTULO_DE_SOM_RE.test(frase) ? 3 : 1)', '99'],
  [MOD, "if (ROTULO_SEM_HISTORIA_RE.test(frase)) return ''\n", ''],
  [MOD, "? assuntoDoPedido(valor) : '' }", "? '' : '' }"],
  [MOD, "if (temAssunto(lugar)) { out.push(lugar.trim() + '.'); soRotulo = false }", ''],
  [MOD, "if (temAssunto(lugar)) { out.push(lugar.trim() + '.'); soRotulo = false }\n        l = l.slice(m[0].length)", "l = (temAssunto(lugar) ? lugar.trim() + '. ' : '') + l.slice(m[0].length)"],
  [MOD, "(rotuloFicou && falas.has(i) ? 'Narration: ' + l : l)", 'l'],
  [MOD, 'h.words < HISTORIA_MIN_WORDS || h.soRotulo', 'h.soRotulo'],
  [MOD, 'h.words < HISTORIA_MIN_WORDS || h.soRotulo', 'h.words < HISTORIA_MIN_WORDS'],
  [MOD, 'if (resto.some(temAssunto)) soRotulo = false\n', ''],
  [MOD, '{ l = l.slice(fala2[0].length); fala = true }', 'l = l.slice(fala2[0].length)'],
  [MOD, '(?<!(?<![\\p{L}])(?:at|by|until|before|after|since|às|las|um|à)\\s)', ''],
]
for (const c of contra) { let passou = true; try { await prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[1].slice(0, 80)) }
console.log(`ok: história inteira (${CASOS.length} casos, grade ${MOLDES.length}x${HISTORIAS.length}, ${contra.length}/${contra.length} contraprovas reprovadas)`)
