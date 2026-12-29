// node scripts/test-voz-pedida-2912.mjs — só exemplos inventados. O carregador troca uma linha em memória por contraprova.
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const arquivo = 'lib/narration/generoDoNarrador0112.ts'
const carregar = (source) => createOfflineLoader({ source })('@/' + arquivo).generoDoNarradorPedido
const ler = carregar()
const pares = [
  'Use a deep, unhurried # narrator',
  '- Precise, deep # AI narrator.',
  'Use one consistent deep # Hinglish narrator voice',
  '- Deep, expressive # English narration.',
  'Use a confident, deep # British voiceover',
  'Use a deep, mature # voice.',
  'Wide shots, deep natural # English narration, dramatic music',
  'and a deep, assertive, confident # narrator',
  '**Voice:** Deep, cinematic Indian # AI voice',
  'Add a professional # Russian voiceover',
  'Voice-over, deep # voice:',
  '**Deep # narration:**',
  'Narration: Deep, natural, engaging English # voice.',
  'Use a confident deep # Polish voice speaking naturally',
  'Voice: Deep, powerful # cinematic narration',
  '2. **VIBRANT # CANADIAN STORYTELLER**',
  'Use a #, calm and articulate voice-over.',
  'Music fades.\n• # South African narrator\n• Cut to black.',
  'Make a film with a quiet, reassuring # Welsh narrator.',
  'Narrator: deep #',
  'Narrator: a soft, British # narrator',
  'Use a deep, warm # voice, music low',
  '### VOICE OVER: **DEEP, RICH, AND WARM # AMERICAN NARRATOR**',
  'Use a deep, steady # narrator with a Scottish accent.',
]
const casos = [
  ['Narración: Voz masculina profunda, grave y dramática, en español latino.', 'male'], ['Style: calm female narrator', 'female'], ['narrated by a young woman', 'female'],
  ['Narration: Female voiceover artists joined the protest.', null], ['Narration: Male voice actors went on strike.', null], ['VOICEOVER (female, warm):\n"The sea was calm."', 'female'],
  ...pares.flatMap((frase) => ['male', 'female'].map((g) => [frase.replace('#', g), g])),
  ...[
    'Add a deep, relaxed American narrator.', 'Use a deep, precise, engaging documentary voice.',
    'NARRATOR: VOICEOVER (Deep, steady)', 'Vento no mar, voz profunda, serena, piano.',
    'Use a deep, masculine, confident male narrator', 'Narrador masculino, voz grave',
    'Narración: Voz masculina profunda', 'Rui dice con voz masculina: «Adelante».',
    'Usa una voz grave y serena', 'Stimme: tief', 'Voix grave', 'NARRATOR: DEEP, CLEAR',
    'Voice: a deep, quiet narrator', 'Use a deep, rich, and warm American narrator.',
    'Narrator: Male, 40s, deep', 'Voice: Deep, powerful male cinematic narration with a slow pace',
    'Narration: Deep, natural, engaging English male voice.', 'Voz: Masculina, profunda, natural',
    'Narrator: Male, with a measured tone. Narration: Female lions hunt in groups.',
  ].map((t) => [t, 'male']),
  ...[
    'Use a deep, feminine, confident female narrator', '**Narração:** voz feminina profunda',
    'Narración: voz femenina grave', 'Voz profunda, feminina e suave', 'Deep, warm narration. Narrated by a woman.',
    'Use a deep voice.\n- Confident female AI narrator.', 'A soft female narrator. Deep documentary voice.',
    'Narrator: VOICEOVER (deep female)', 'Voz: feminina. Trilha grave.', 'Voix féminine, grave.',
    '**Narradora:** voz grave', 'Voice: deep, calm, female', 'Female narrator and a male host.',
    'Locutora, voz grave', 'Deep voice, female', 'Voice: deep, crisp, female',
    'Narrator: Female, 30s, calm', 'Narrator: Female, warm and friendly American accent',
    'Voice: soft young female voice, calm.', '(Narrator: Female, 30s) Male lions sleep.',
    'Narration: Male lions sleep.\n**Voice:** female, with a soft tone.',
  ].map((t) => [t, 'female']),
  ...[
    null, undefined, {}, '', 'A deep voice says, “It is time.”', "A woman's voice whispers from the stairs.",
    'A robot with a male voice', 'A giant with a deep voice', 'A giant with a gentle, deep voice',
    'The female narrator of the novel is unreliable', 'a male host interviews a female singer',
    'NARRATOR: A woman walks by.', 'NARRATOR: Deep in the forest, a man lit a fire.',
    'A pulse from deep space', 'Deep shadows, cold light', 'Deep shadows, clear voice.',
    'A locutora da rádio desaparece', 'Ouviu-se voz feminina no corredor',
    'Ricardo dice con voz grave: «Bienvenida»', 'Uma voz grave responde no escuro.',
    'Voice: the female pilot enters.', 'A deep, calm narrator who lies to us.',
    'A soft male voice from the kitchen.', 'Narration: Deep space, then silence.',
    'Deep bass, instrumental music, warm narration.', 'A male singer, a soft voice.',
    'No deep voice', 'Avoid a deep narrator.', 'Without a deep, clear voice.',
    'Use a male narrator and a gentle female AI narrator.', 'Deep male or female narration',
    'Voice: deep, female / male', 'Leise männliche Stimme.\n- Ruhige weibliche Stimme.',
    'Use a deep voice. Narrator: female. Narrator: male.', 'NARRATOR: a deep voice whispers.',
    'male narrator and female narrator', 'Deep female narrator, male AI voice.',
    'The cat has a soft and unusually deep voice', 'A robot with a very gentle, deep voice',
    'NARRATOR: Deep voice says hello.', 'A deep, cold voice, coming from the cave, says hi.',
    'Uma voz profunda sussurra', 'Voz grave ecoa pelo vale',
    'Narration: Male lions sleep twenty hours a day.',
    'Voiceover: Female octopuses die after their eggs hatch.',
    'NARRATION: Female warriors guarded the gate for a hundred years.',
    'Narrador: Masculino era o nome do cavalo.',
    'Voice over: Deep, dark water covered the old church.',
    'Narrator: Deep, black smoke rose over the harbor.',
    'Voice: Female, warm and friendly American tourists arrived.',
    'Narrator: Male, 40s, deep in the cave, he waited.',
    'Narration: Female voiceover artists joined the protest.',
    'Narrator: Deep, steady rain fell all morning.',
  ].map((t) => [t, null]),
]
function verificar(fn, exemplos) {
  for (const [texto, esperado] of exemplos) assert.equal(fn(texto), esperado, JSON.stringify(texto))
}
verificar(ler, casos)

// Sorteio reproduzível por idioma com flexões independentes do vocabulário do detector.
let estado = 29122026
function escolher(opcoes) {
  estado = (Math.imul(1664525, estado) + 1013904223) >>> 0
  return opcoes[Math.floor(estado / 2 ** 32 * opcoes.length)]
}
const idiomas = [
  ['voice', 'male', 'female', 'velvety calm clear dramatic warm deep', 'English Hinglish AI Polish Scottish Brazilian'],
  ['voz', 'masculina', 'feminina', 'pausada calma clara natural suave grave', 'brasileira portuguesa'],
  ['voz', 'masculina', 'femenina', 'madura suave clara natural cálida profunda', 'mexicana española'],
  ['Stimme', 'männliche', 'weibliche', 'sanfte klare warme ruhige tiefe', 'deutsche englische'],
  ['voix', 'masculine', 'féminine', 'posée calme douce naturelle grave', 'française canadienne'],
  ['voce', 'maschile', 'femminile', 'calda chiara serena naturale profonda', 'italiana inglese'],
  ['голос', 'мужской', 'женский', 'ровный мягкий ясный спокойный низкий', 'русский английский'],
  ['קול', 'גברי', 'נשי', 'ברור חם טבעי רגוע עמוק', 'ישראלי אנגלי'],
  ['stem', 'mannelijke', 'vrouwelijke', 'warme zachte kalme rustige diepe', 'Nederlandse Vlaamse'],
  ['głos', 'męski', 'żeński', 'ciepły wyraźny naturalny spokojny niski', 'polski angielski'],
]
const palavras = (s) => escolher(s.split(' '))
const formatar = (s) => escolher([s.toUpperCase(), s.toLowerCase(), s])
const pedidos = new Map(), historias = new Map()
for (const [termo, masc, fem, adjs, regioes] of idiomas) {
  const lote = new Map()
  while (lote.size < 60) {
    const genero = escolher(['male', 'female'])
    const g = genero === 'male' ? masc : fem
    const a = palavras(adjs), b = palavras(adjs), idioma = palavras(regioes)
    const sep = escolher([', ', ' ', '  ', ',  '])
    const nome = termo === 'voice' ? escolher(['narrator', 'storyteller', 'narration', 'voice-over', 'voice']) : termo
    const descricao = ['voz', 'voix', 'voce', 'קול'].includes(termo)
      ? `${nome} ${g} ${idioma}${sep}${a}, ${b}`
      : `${a}${sep}${b} ${g} ${idioma} ${nome}`
    const abre = escolher(['', '- ', '• ', '1. ', '**', 'Intro.\n- **', `**${termo}:** `])
    const fecha = escolher(['.', ':', '!', ', 🎧', '\n'])
    lote.set(formatar(abre + descricao + (abre.endsWith('**') ? '**' : '') + fecha), genero)
  }
  for (const [t, g] of lote) pedidos.set(t, g)
}
while (pedidos.size < 800) {
  const adj = palavras('hushed tender wistful crisp energetic authoritative velvety neutral')
  const idioma = palavras('British Australian Japanese English Canadian Belgian Welsh Scottish')
  pedidos.set(formatar(escolher(['Use a ', 'Add a ', '• ', '**Voice:** ']) + 'deep, ' + adj + ' ' + idioma + ' ' +
    palavras('narrator voice narration voice-over storyteller') + escolher(['.', '!', ':'])), 'male')
}
while (historias.size < 400) {
  const adj = palavras('gentle hoarse deep rumbling soft quiet tremulous cold powerful')
  const g = palavras('male female deep')
  const local = palavras('station harbor gallery tower cave library attic forest palace')
  const personagem = palavras('golem sailor ghost mechanic spy giant android musician')
  const frase = escolher([
    `A ${adj}, ${g} voice ${palavras('whispers speaks sings echoes')} in the ${local}.`,
    `At the ${local}, a ${personagem} with a ${adj}, ${g} voice.`,
    `The ${adj} ${g} narrator of the book lives near the ${local}.`,
    `NARRATOR: Deep in the ${local}, a ${personagem} wakes up.`,
    `The ${personagem} heard a ${adj} ${g} voice.`,
    `Deep inside the ${local}, the ${g} singer lost her voice.`,
    `A ${g} ${personagem} calls from the ${local} in a ${adj} voice.`,
    `The ${personagem} tells his story: a ${adj} ${g} voice calls his name.`,
  ])
  historias.set(formatar(frase), null)
}
// Os mesmos termos na fala ou na lembrança de um personagem não são instruções de produção.
const cenas = [
  ['heard a # voice', 'noticed a # voice in the dark'],
  ['ouviu uma voz #', 'reconheceu uma voz # na rua'],
  ['oyó una voz #', 'reconoció una voz # en la radio'],
  ['hörte eine # Stimme', 'erkannte eine # Stimme im Zug'],
  ['a entendu une voix #', 'a reconnu une voix # dans le couloir'],
  ['sentì una voce #', 'riconobbe una voce # al telefono'],
  ['услышал # голос', 'узнал # голос за стеной'],
  ['שמע קול #', 'זיהה קול # בחדר'],
  ['hoorde een # stem', 'herkende een # stem op straat'],
  ['usłyszał # głos', 'rozpoznał # głos w radiu'],
]
for (const [i, [, masc, fem]] of idiomas.entries()) {
  for (const nome of ['Amir', 'Leo', 'Dan', 'Gil', 'Max', 'Ben', 'Tom', 'David', 'Adam', 'Sam']) {
    historias.set(formatar(nome + ' ' + escolher(cenas[i]).replace('#', escolher([masc, fem])) + '.'), null)
  }
}
// Sorteie duas aberturas por cena (bicho, pessoa, lugar, tempo), o rótulo, a grafia e a pontuação.
const falas = [
  ['Narration|Voice over', 'Male wolves|Female bears|Male deer:followed the river', 'Female guards|Male scouts|Female archers:left the tower',
    'Deep, narrow caves|Deep, quiet valleys|Deep ravines:hid the village', 'Deep, heavy snow|Deep, thick fog|Deep snow:stopped traffic'],
  ['Narrador|Narração', 'Grave, o rugido|Profundo, o uivo|Grave, o latido:assustou a matilha', 'Masculino|Feminino|Grave:era o apelido do cantor',
    'Profunda, a gruta|Profunda, a mina|Profunda, a caverna:escondia um lago', 'Grave, a tempestade|Grave, a seca|Grave, a enchente:atingiu o sul'],
  ['Narración|Voz', 'Grave, el rugido|Profundo, el aullido|Grave, el maullido:despertó al perro', 'Masculino|Femenino|Grave:era el apodo del cantante',
    'Profunda, la cueva|Profunda, la mina|Profunda, la gruta:ocultaba un lago', 'Grave, la sequía|Grave, la tormenta|Grave, la inundación:afectó a todos'],
  ['Sprecher|Stimme', 'Männliche Löwen|Weibliche Wölfe|Weibliche Tiger:jagen nachts', 'Weibliche Gäste|Männliche Gäste|Weibliche Fans:kamen zuerst',
    'Tiefe, dunkle Seen|Tiefe, enge Täler|Tiefe Schluchten:prägen die Landschaft', 'Tiefe, graue Wolken|Tiefe, dunkle Wolken|Tiefe Wolken:brachten Regen'],
  ['Narrateur|Voix', 'Grave, le cri|Profond, le rugissement|Grave, le grondement:du lion résonne', 'Masculin|Féminin|Grave:était le titre du portrait',
    'Profonde, la grotte|Profonde, la mine|Profonde, la caverne:abritait un lac', 'Grave, la sécheresse|Grave, la tempête|Grave, la crue:menaçait la région'],
  ['Narratore|Voce', 'Grave, il ruggito|Profondo, il verso|Grave, il ringhio:del leone risuonò', 'Maschile|Femminile|Grave:era il titolo del ritratto',
    'Profonda, la grotta|Profonda, la miniera|Profonda, la caverna:nascondeva un lago', 'Grave, la siccità|Grave, la tempesta|Grave, la piena:colpì la regione'],
  ['Диктор|Голос', 'Низкий рык|Глубокий рёв|Низкий вой:напугал зверей', 'Мужской хор|Женский хор|Мужской ансамбль:вышел на сцену',
    'Глубокий, узкий овраг|Глубокий, тёмный лес|Глубокий снег:скрывал тропу', 'Низкий, густой туман|Глубокий снег|Низкий туман:закрыл дорогу'],
  ['קריינות|קול', 'עמוק ביער|עמוק במערה|עמוק ביער החשוך:ישן דוב', 'נשי|גברי|עמוק:היה שם המופע',
    'עמוק, מתחת לעיר|עמוק, מתחת להר|עמוק באדמה:נמצא אגם', 'עמוק בלילה|עמוק בחורף|עמוק בהרים:ירד שלג'],
  ['Stem|Verteller', 'Mannelijke wolven|Vrouwelijke beren|Mannelijke leeuwen:zoeken voedsel', 'Vrouwelijke gasten|Mannelijke gasten|Vrouwelijke fans:kwamen vroeg',
    'Diepe, donkere meren|Diepe, smalle dalen|Diepe kloven:liggen hier', 'Diepe sneeuw|Diepe, dichte mist|Diepe, zware sneeuw:blokkeerde de weg'],
  ['Lektor|Głos', 'Niski pomruk|Głęboki ryk|Niski warkot:spłoszył stado', 'Męski chór|Żeński chór|Męski zespół:zaczął śpiewać',
    'Głęboki, ciemny las|Głęboki wąwóz|Głęboki śnieg:skrywał ścieżkę', 'Niski pułap chmur|Głęboki śnieg|Niski front burzowy:utrudniał podróż'],
]
const rotuladas = new Map()
for (const [rotulos, ...frases] of falas) {
  for (const frase of frases) {
    const [opcoes, fim] = frase.split(':')
    const inicios = opcoes.split('|')
    const excluir = escolher(inicios)
    for (const inicio of inicios) {
      if (inicio === excluir) continue
      const rotulo = escolher(rotulos.split('|'))
      const abre = escolher([rotulo + ': ', '**' + rotulo + ':** ', '- ' + rotulo + ': '])
      rotuladas.set(formatar(abre + inicio + ' ' + fim + escolher(['.', '!', '\n'])), null)
    }
  }
}
assert.equal(rotuladas.size, 80)
verificar(ler, rotuladas)
console.log(`OK · 0/${rotuladas.size} falas com rótulo marcadas`)
verificar(ler, pedidos)
verificar(ler, historias)
console.log(`OK · ${casos.length} fixos · ${pedidos.size}/${pedidos.size} pedidos · 0/${historias.size} histórias marcadas`)

const mutacoes = [
  ['palavras.every(atributoDoRotulo)', 'palavras.some(atributoDoRotulo)'],
  ['const inicio = inicioDaDescricao(p, i)', 'const inicio = i'],
  ['const fim = fimDaDescricao(p, i, p.slice(inicio, i).some(sinal))', 'const fim = i + 1'],
  ['return VOZ_SIMPLES.test(p[termo]) ? -1', 'return false ? -1'],
  ['|| !VOZ_SIMPLES.test(p[termo]) /*', '|| false /*'],
  ['return seguePedido(k + 1)', 'return true'],
  ['m ||= generoColado(palavras, MASCULINO)', 'm ||= false'],
  ['if (m || f)', 'if (!grave && (m || f))'],
  ["return grave ? 'male' : null", 'return null'],
  ['return m === f ? null', "return m === f ? 'male'"],
]
for (const [de, para] of mutacoes) {
  const mutante = carregar((nome, fonte) => {
    assert.equal(nome, arquivo)
    assert.equal(fonte.split(de).length, 2, 'alvo único: ' + de)
    return fonte.replace(de, para)
  })
  assert.throws(() => verificar(mutante, casos), { code: 'ERR_ASSERTION' }, 'mutante sobreviveu: ' + de)
}
console.log(`OK · ${mutacoes.length} mutantes reprovados`)

let pior = 0
for (const trecho of ['a', 'é', 'deep, ', 'voice ', 'voice-over: ', 'deep, deep, voice says ', 'a ', 'narrator: deep in ', '• **']) {
  const texto = trecho.repeat(Math.ceil(8000 / trecho.length)).slice(0, 8000)
  ler(texto)
  for (let i = 0; i < 8; i++) {
    const inicio = performance.now()
    ler(texto)
    pior = Math.max(pior, performance.now() - inicio)
  }
}
console.log(`8.000 caracteres · pior chamada ${pior.toFixed(2)} ms`)
assert(pior < 30, 'chamada de 30 ms ou mais')
