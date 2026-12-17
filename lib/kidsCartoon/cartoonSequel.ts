import {
  narratedGuests, cartoonCharacters, kidsCharacter, isKidsCartoonDuration, isKidsCartoonLanguage,
  KIDS_IDEA_MAX_CHARS, type KidsCharacterId, type KidsCartoonDuration, type KidsCartoonLanguage,
} from './kidsCartoon'
import type { CartoonReturnDraft } from './cartoonReturnDraft'
import type { EpisodeLine, Scenes, SeriesPlan } from './seriesPlan'

export type CartoonMemory = {
  character: KidsCharacterId
  cast: KidsCharacterId[]
  guests?: Guest[]
  ending: string
  language: KidsCartoonLanguage
  duration: KidsCartoonDuration
  captions: boolean
}

type Input = { character: unknown; script: unknown; duration: unknown; language: unknown; captions: unknown }
type Local = 'en' | 'pt' | 'es'

// A name is not a catalog ID. Keep explicit guest descriptions in the delivered
// language. A guest is text only and can never unlock a selectable character.
type Guest = { name: string; kind: string }
// Use the delivered narration, not the page title or the original example. Kids scripts
// often end with a question for the viewer. Pick the last story beat before it.
export function cartoonMemory(input: Input, coraAllowed = false): CartoonMemory | null {
  const { script, duration, language, captions } = input
  const lead = kidsCharacter(input.character, coraAllowed)
  if (!lead || typeof script !== 'string' || !script.trim() || typeof captions !== 'boolean' ||
      !isKidsCartoonDuration(duration) || !isKidsCartoonLanguage(language)) return null
  const lines = script.trim().split(/(?<=[.!?])\s+|(?<=[。！？])\s*|\n+/u).filter(Boolean)
  const action = lines.filter(line => !/[?？]$/.test(line) && !/^(?:the end|fim|fin)[.!]?$/i.test(line))
  const lesson = /^(?:sometimes,? (?:solutions|answers) come from|kindness|sharing|friendship|together we|always remember|a amizade|a bondade|dividir é|la amistad|la bondad|compartir es)\b|\b(?:learn(?:ed|t)|reali[sz]ed|aprendeu|aprenderam|percebeu|aprendió|aprendieron|se dio cuenta de) (?:that|que)\b/iu
  while (action.length > 1 && (lesson.test(action.at(-1)!) ||
    /\breali[sz]ed (?:trying|sharing|helping|being|working|learning)\b/iu.test(action.at(-1)!))) action.pop()
  // Keep the last concrete action when a generic smile closes the narration.
  const last = action.at(-1)
  if (!last?.trim()) return null
  const prior = action.at(-2)
  const anchor = prior && storyPaths(prior) !== surprise && storyPaths(last) === surprise &&
    /\b(?:smil\w*|giggl\w*|grin\w*|laugh\w*|proud|sorriu|sorriem|orgulhos[oa]|sonri[oó]|orgullos[oa])\b/iu.test(last)
      ? prior + ' ' + last : last
  const cast = [lead.id]
  const descriptions = narratedGuests(script, lead.name)
  const words = new Set(script.match(/[\p{L}\p{M}]+/gu))
  for (const friend of cartoonCharacters(coraAllowed)) {
    if (friend.id === lead.id || !words.has(friend.name)) continue
    // In Portuguese a paper kite is also called “pipa”. It isn't a pumpkin guest.
    if (friend.id === 'pipa' && language === 'pt' && /\bpipa (?:de papel|voa|voou)\b/i.test(script) &&
        !/abóbora|chapéu/i.test(script)) continue
    const kind = descriptions.get(friend.name)
    if (kind && !Object.values(friend.kind).some(label => label.toLowerCase() === kind)) continue
    if (!kind && (friend.id === 'mia' || friend.id === 'leo')) {
      descriptions.set(friend.name, '')
      continue
    }
    descriptions.delete(friend.name)
    cast.push(friend.id)
  }
  const guests = Array.from(descriptions, ([name, kind]) => ({ name, kind }))
  return { character: lead.id, cast, ...(guests.length ? { guests } : {}), ending: anchor.replace(/\s+/g, ' ').trim(), duration, language, captions }
}

type Beat = readonly [string, string]
type Trio = readonly [Beat, Beat, Beat]
type Paths = Record<Local, Trio>
const moon: Paths = {
  en: [
    ['The fallen moon', 'Moonlight falls on a leaf. A breeze lifts it. The moon gets its missing piece back.'],
    ['A second glow', 'A second moon blinks. It breaks into fireflies. They draw a path home.'],
    ['Shadow show', 'Moonlight turns shadows into giants. One bows. The forest applauds.'],
  ],
  pt: [
    ['Um pedaço de lua', 'O luar cai numa folha. O vento a ergue. A lua recupera o pedaço perdido.'],
    ['O segundo brilho', 'Uma segunda lua pisca. Ela vira vaga-lumes. Eles desenham o caminho de casa.'],
    ['Teatro de sombras', 'O luar cria sombras gigantes. Uma se curva. A floresta aplaude.'],
  ],
  es: [
    ['Un trozo de luna', 'La luz cae en una hoja. El viento la eleva. La luna recupera su pedazo.'],
    ['Otro destello', 'Otra luna parpadea. Se vuelve luciérnagas. Dibujan el camino a casa.'],
    ['Teatro de sombras', 'La luna crea sombras gigantes. Una saluda. El bosque aplaude.'],
  ],
}
const snow: Paths = {
  en: [
    ['The warmest flake', 'A snowflake refuses to melt. It points to a cloud. A gust carries it home.'],
    ['Tiny tracks', 'Tiny tracks lead to a mitten. A mouse peeks out. The other mitten becomes a bed.'],
    ['A snowy surprise', 'A snow town takes shape. A window lights up. A mouse invites them inside.'],
  ],
  pt: [
    ['Um floco teimoso', 'Um floco não derrete. Ele aponta para uma nuvem. O vento o leva de volta.'],
    ['Pegadas na neve', 'Pegadas levam a uma luva. Um rato espia. A outra luva vira uma cama.'],
    ['Uma luz na neve', 'Nasce uma vila de neve. Uma janela se acende. Um rato convida todos a entrar.'],
  ],
  es: [
    ['El copo testarudo', 'Un copo no se derrite. Señala una nube. El viento lo lleva a casa.'],
    ['Huellas diminutas', 'Unas huellas llegan a un guante. Asoma un ratón. El otro guante se vuelve cama.'],
    ['Una luz en la nieve', 'Nace un pueblo de nieve. Una ventana se ilumina. Un ratón los invita a pasar.'],
  ],
}
const water: Paths = {
  en: [
    ['The paper boat', 'A paper boat floats upstream. It unfolds into a map. The trail ends at a picnic.'],
    ['Ripple code', 'Tap a rhythm on the water. A lily pad taps back. A frog starts a duet.'],
    ['The upside-down sky', 'A rainbow shines below the water. A ripple breaks it. Each drop holds a color.'],
  ],
  pt: [
    ['O barquinho', 'Um barco sobe o rio. O papel se abre num mapa. A trilha leva a um piquenique.'],
    ['Recado na água', 'Um toque na água. Uma folha responde. Um sapo começa um dueto.'],
    ['O céu ao contrário', 'Um arco-íris brilha na água. Uma onda o desfaz. Cada gota guarda uma cor.'],
  ],
  es: [
    ['El barquito', 'Un barco remonta el río. El papel se abre en un mapa. El camino lleva a un pícnic.'],
    ['Ritmo en el agua', 'Un toque en el agua. Una hoja responde. Una rana empieza un dueto.'],
    ['El cielo al revés', 'Un arcoíris brilla en el agua. Una ola lo rompe. Cada gota guarda un color.'],
  ],
}
const surprise: Paths = {
  en: [
    ['One little change', 'A golden key appears. It fits a tree trunk. A tiny door opens onto the sea.'],
    ['The missing piece', 'A loose button rolls away. It stops at a bare coat. A leaf becomes its new pocket.'],
    ['A surprise encore', 'Paper puppets replay the adventure. One tears through the stage. It bows to its makers.'],
  ],
  pt: [
    ['O que mudou?', 'Surge uma chave dourada. Ela cabe no tronco. Uma porta se abre para o mar.'],
    ['A peça perdida', 'Um botão rola pela trilha. Ele para junto a um casaco. Uma folha vira bolso.'],
    ['Mais uma vez', 'Bonecos de papel recontam a aventura. Um rasga o palco. Ele agradece aos criadores.'],
  ],
  es: [
    ['Un pequeño cambio', 'Aparece una llave dorada. Encaja en un árbol. Una puerta se abre al mar.'],
    ['La pieza perdida', 'Un botón rueda por el camino. Se detiene junto a un abrigo. Una hoja se vuelve bolsillo.'],
    ['Otra función', 'Los títeres repiten la aventura. Uno atraviesa el escenario. Saluda a sus creadores.'],
  ],
}

const seed: Paths = {
  en: [
    ['A ladder of leaves', 'The seed sprouts a ladder. A cloud blocks the way. A window opens in the mist.'],
    ['The midnight garden', 'The seed dims at dawn. A leaf shields it. A garden blooms in its shade.'],
    ['Two heartbeats', 'The seed beats twice. A second pulse answers. Two vines meet underground.'],
  ],
  pt: [
    ['Escada de folhas', 'Da semente brota uma escada. Uma nuvem barra a subida. Uma janela se abre na névoa.'],
    ['Jardim da meia-noite', 'A semente se apaga ao amanhecer. Uma folha a protege. Um jardim floresce à sombra.'],
    ['Dois corações', 'A semente pulsa. Outra responde. Duas raízes se encontram debaixo da terra.'],
  ],
  es: [
    ['Escalera de hojas', 'De la semilla nace una escalera. Una nube corta el paso. Una ventana se abre en la niebla.'],
    ['Jardín de medianoche', 'La semilla se apaga al alba. Una hoja la protege. Un jardín florece a la sombra.'],
    ['Dos latidos', 'La semilla late dos veces. Otra responde. Dos raíces se encuentran bajo tierra.'],
  ],
}

const light: Paths = {
  en: [
    ['The oak door', 'Three lights outline a door. It only opens in the dark. Inside, a seed glows.'],
    ['A sky underwater', 'The light goes out. Its reflection keeps blinking. A tiny star rises from the pond.'],
    ['The answer', 'Three flashes cross the woods. A hill blinks back. A trail of lights leads home.'],
  ],
  pt: [
    ['A porta no carvalho', 'Três luzes desenham uma porta. Ela só abre no escuro. Dentro, uma semente brilha.'],
    ['Um céu no lago', 'A luz se apaga. O reflexo continua piscando. Uma estrelinha sobe do lago.'],
    ['A resposta', 'Três sinais cruzam a mata. O morro responde. Uma trilha de luzes leva de volta para casa.'],
  ],
  es: [
    ['La puerta del roble', 'Tres luces dibujan una puerta. Solo se abre a oscuras. Dentro brilla una semilla.'],
    ['Un cielo en el lago', 'La luz se apaga. El reflejo sigue parpadeando. Una estrella sale del lago.'],
    ['La respuesta', 'Tres destellos cruzan el bosque. La colina responde. Las luces marcan el camino a casa.'],
  ],
}

const shadow: Paths = {
  en: [
    ['One more bow', 'The show ends. A shadow keeps dancing. One last bow brings it back.'],
    ['The tiny giant', 'A shadow grows taller than a tree. A cloud passes. The giant fits in a pocket.'],
    ['Silent applause', 'The shadows clap in silence. The sun dips. The first stars clap back in light.'],
  ],
  pt: [
    ['Mais uma reverência', 'O show acaba. Uma sombra continua dançando. Uma última reverência a traz de volta.'],
    ['O pequeno gigante', 'Uma sombra cresce além da árvore. Passa uma nuvem. O gigante cabe no bolso.'],
    ['Aplauso silencioso', 'As sombras aplaudem em silêncio. O sol se põe. As estrelas respondem piscando.'],
  ],
  es: [
    ['Un saludo más', 'Termina la función. Una sombra sigue bailando. Un último saludo la trae de vuelta.'],
    ['El pequeño gigante', 'Una sombra supera al árbol. Pasa una nube. El gigante cabe en un bolsillo.'],
    ['Aplauso silencioso', 'Las sombras aplauden en silencio. Cae el sol. Las estrellas responden con destellos.'],
  ],
}

const spark: Paths = {
  en: [
    ['A wish with wings', 'A spark floats away. It lands on a paper wing. A birthday wish takes flight.'],
    ['The last puff', 'A smoke ring slips away. It catches a rain cloud. A tiny rainbow appears.'],
    ['A warm surprise', 'A warm stone wobbles. A crack appears. A flower unfolds from the stone.'],
  ],
  pt: [
    ['Um desejo com asas', 'Uma faísca escapa. Pousa numa asa de papel. Um desejo levanta voo.'],
    ['O último sopro', 'Um anel de fumaça escapa. Pega uma nuvem de chuva. Surge um arco-íris.'],
    ['Pedra quentinha', 'Uma pedra quente balança. Surge uma rachadura. Uma flor brota da pedra.'],
  ],
  es: [
    ['Un deseo con alas', 'Una chispa se escapa. Cae en un ala de papel. Un deseo levanta el vuelo.'],
    ['El último soplo', 'Se escapa un aro de humo. Atrapa una nube. Aparece un arcoíris.'],
    ['Una piedra tibia', 'Una piedra tibia se mueve. Aparece una grieta. Brota una flor.'],
  ],
}

const key: Paths = {
  en: [
    ['The hidden drawer', 'A tiny lock clicks. A secret drawer slides out. Inside is a map of tomorrow.'],
    ['A tune in reverse', 'A tune starts playing backwards. The last note repeats. A hidden door springs open.'],
    ['A golden trail', 'Gold dust swirls in a circle. Tiny footprints appear. They spell a message in the leaves.'],
  ],
  pt: [
    ['A gaveta secreta', 'Uma fechadura estala. Uma gaveta secreta se abre. Dentro está o mapa de amanhã.'],
    ['Melodia ao contrário', 'Uma música toca ao contrário. A última nota se repete. Uma porta secreta se abre.'],
    ['A trilha dourada', 'Uma poeira dourada gira. Surgem pegadas minúsculas. Elas escrevem um recado nas folhas.'],
  ],
  es: [
    ['El cajón secreto', 'Suena una cerradura. Se abre un cajón secreto. Dentro está el mapa de mañana.'],
    ['La melodía al revés', 'Una melodía suena al revés. La última nota se repite. Se abre una puerta secreta.'],
    ['La pista dorada', 'Gira un polvo dorado. Aparecen huellas diminutas. Escriben un mensaje en las hojas.'],
  ],
}

const echo: Paths = {
  en: [
    ['One more note', 'An echo adds a note. A second echo answers. The valley sings in harmony.'],
    ['A song in a shell', 'A shell hums. The tune stops far from home. One soft note wakes it again.'],
    ['Dancing leaves', 'Leaves dance to the melody. The wind stops. A whisper sets them spinning again.'],
  ],
  pt: [
    ['Mais uma nota', 'O eco acrescenta uma nota. Outro eco responde. O vale inteiro canta junto.'],
    ['A concha que canta', 'Uma concha canta. A música para longe de casa. Uma nota suave a desperta.'],
    ['Folhas dançantes', 'Folhas dançam com a melodia. O vento para. Um sussurro as faz girar de novo.'],
  ],
  es: [
    ['Otra nota', 'El eco añade una nota. Otro eco responde. Todo el valle canta a coro.'],
    ['La concha que canta', 'Una concha canta. Se calla lejos de casa. Una nota suave la despierta.'],
    ['Hojas bailarinas', 'Las hojas bailan. El viento se detiene. Un susurro las hace girar de nuevo.'],
  ],
}

const hat: Paths = {
  en: [
    ['A pocket garden', 'A seed falls from the hat. A vine climbs into the clouds. A tiny garden floats down.'],
    ['The runaway brim', 'A gust lifts the hat. It spins like a wheel. It returns full of wildflowers.'],
    ['A sky inside', 'The hat tips over. Stars spill out. A new constellation lights the path.'],
  ],
  pt: [
    ['Jardim de bolso', 'Uma semente cai do chapéu. Um ramo sobe até as nuvens. Um jardinzinho desce flutuando.'],
    ['A aba fujona', 'Uma rajada leva o chapéu. Ele gira como uma roda. Volta cheio de flores.'],
    ['Um céu por dentro', 'O chapéu vira. Caem estrelas. Uma constelação ilumina a trilha.'],
  ],
  es: [
    ['Jardín de bolsillo', 'Una semilla cae del sombrero. Una rama llega a las nubes. Baja un jardín flotante.'],
    ['El ala fugitiva', 'El viento levanta el sombrero. Gira como una rueda. Vuelve lleno de flores.'],
    ['Un cielo dentro', 'El sombrero se vuelca. Caen estrellas. Una constelación ilumina el sendero.'],
  ],
}

const butterfly: Paths = {
  en: [
    ['A tiny passenger','The butterfly folds one wing. A drop weighs it down. A gentle breath sets it free.'],
    ['A secret signal','The butterfly flaps twice. Two tiny lights answer. More butterflies appear.'],
    ['A pattern in the air','The butterfly traces a loop. A second loop crosses it. The loops form a heart.'],
  ],
  pt: [
    ['Passageira de asas','A borboleta dobra uma asa. Uma gota pesa nela. Um sopro leve a liberta.'],
    ['Um sinal secreto','A borboleta bate as asas duas vezes. Duas luzes respondem. Outras borboletas aparecem.'],
    ['Desenho no ar','A borboleta desenha um arco. Outro arco cruza o primeiro. Juntos formam um coração.'],
  ],
  es: [
    ['Pasajera con alas','La mariposa dobla un ala. Una gota le pesa. Un soplo suave la libera.'],
    ['Una señal secreta','La mariposa aletea dos veces. Dos luces responden. Aparecen más mariposas.'],
    ['Dibujo en el aire','La mariposa traza un arco. Otro arco cruza el primero. Juntos forman un corazón.'],
  ],
}

const puppies: Paths = {
  en: [
    ['A familiar scent','A familiar scent drifts past. Three noses turn. A friend waves from nearby.'],
    ['One small squeak','A squeak stops the trio. A ball rolls out. Three tails wag together.'],
    ['The secret whistle','Someone whistles twice. Their ears perk up. The trio finds a familiar face.'],
  ],
  pt: [
    ['Um cheiro conhecido','Chega um cheiro conhecido. Três focinhos se viram. Alguém acena ali perto.'],
    ['Um barulhinho','Um chiado faz as três pararem. Uma bolinha rola. Três rabinhos abanam juntos.'],
    ['O assobio secreto','Alguém assobia duas vezes. As orelhas se erguem. As três veem um rosto conhecido.'],
  ],
  es: [
    ['Un olor conocido','Llega un olor familiar. Tres hocicos se giran. Alguien las saluda desde cerca.'],
    ['Un ruidito','Un chirrido detiene al trío. Rueda una pelota. Las tres mueven la cola.'],
    ['El silbido secreto','Alguien silba dos veces. Se levantan las orejas. Las tres ven una cara conocida.'],
  ],
}

function storyPaths(ending: string) {
  if (/\b(?:butterfl(?:y|ies)|borboletas?|mariposas?)\b/iu.test(ending)) return butterfly
  if (/(?:^|[^\p{L}])(?:lantern|firefl(?:y|ies)|lanterna|vaga-lumes?|farol|luciérnagas?)(?!\p{L})/iu.test(ending)) return light
  if (/(?:^|[^\p{L}])(?:shadows?|stage|umbrella|sombras?|palco|guarda-chuva|escenario|paraguas)(?!\p{L})/iu.test(ending)) return shadow
  if (/(?:^|[^\p{L}])(?:candles?|smoke|sparks?|flame|fire|velas?|fumaça|faísca|fogo|humo|chispa|fuego)(?!\p{L})/iu.test(ending)) return spark
  if (/(?:^|[^\p{L}])(?:key|box|chest|top|chave|caixa|baú|pião|llave|caja|cofre|peonza)(?!\p{L})/iu.test(ending)) return key
  if (/(?:^|[^\p{L}])(?:howl|echo|song|music|uivo|eco|canção|música|aullido|canción)(?!\p{L})/iu.test(ending)) return echo
  if (/(?:^|[^\p{L}])(?:hat|pumpkin|chapéu|abóbora|sombrero|calabaza)(?!\p{L})/iu.test(ending)) return hat
  if (/\b(?:moon(?:light)?|lua[r]?|luna)\b/i.test(ending)) return moon
  if (/\b(?:snow\w*|ice|neve|gelo|nieve|hielo)\b/i.test(ending)) return snow
  if (/(?:^|\s)(?:sea|river|lake|pond|water|boat|mar|rio|río|lago|água|agua|barco|barquinho)\b/i.test(ending)) return water
  if (/\b(?:seeds?|sementes?|semillas?)\b/i.test(ending)) return seed
  return surprise
}

const themes = {moon, snow, water, surprise, seed, light, shadow, spark, key, echo, hat}
export function chapterTheme(ending: string) {
  const chosen = storyPaths(ending)
  return (Object.keys(themes) as Array<keyof typeof themes>).find(id => themes[id] === chosen) ?? 'surprise'
}

export function nextCartoonIdeas(memory: CartoonMemory, ui: Local) {
  const paths = ['preta','guilhermina','amora'].every(id => memory.cast.some(c => c === id))
    ? puppies : storyPaths(memory.ending)
  const lang = memory.language === 'pt' || memory.language === 'es' ? memory.language : 'en'
  const cast = memory.cast.map((id, i) => {
    const friend = kidsCharacter(id, true)!
    return i > 0 && memory.cast.length <= 3 ? friend.name + ' (' + friend.kind[lang].toLowerCase() + ')' : friend.name
  })
  // Leave room for the previous scene even with a large cast.
  const names = cast.slice(0, 1)
  const participants = [
    ...(memory.guests ?? []).map(({ name, kind }) => kind ? name + ' (' + kind + ')' : name),
    ...cast.slice(1),
  ]
  for (const participant of participants) {
    if ([...names, participant].join(' & ').length <= 120) names.push(participant)
  }
  const stem = { en: 'Continue with', pt: 'Continue com', es: 'Continúa con' }[lang] + ' ' + names.join(' & ') + '. '
  return paths[ui].map(([title, hint], index) => {
    const [first, turn = '', ...rest] = paths[lang][index][1].split(/(?<=[.!?])\s+/u)
    // Keep the final location and props without pushing the previous beat out of the editor.
    const anchor = { en:'Same place and props. ', pt:'Mesmo lugar e objetos. ', es:'Mismo lugar y objetos. ' }[lang]
    const room = KIDS_IDEA_MAX_CHARS - stem.length - paths[lang][index][1].length - 1
    const keep = room >= anchor.length + Math.min(52, memory.ending.length) ? anchor : ''
    const scenes: Scenes = [stem + keep + first, turn, rest.join(' ')]
    const beat = scenes.filter(Boolean).join('\n')
    // Spend the character budget on cast and plot first. Preserve the tail even in CJK.
    const cap = KIDS_IDEA_MAX_CHARS - beat.length - 1
    const tail = memory.ending.length > cap ? '…' + memory.ending.slice(1 - cap).replace(/^[\uDC00-\uDFFF]/, '').trimStart() : memory.ending
    return { title, plot: paths[lang][index][1], hint: hint.split(/(?<=[.!?])\s+/u).slice(0, 2).join(' '), scenes, idea: tail + '\n' + beat, beat, tail }
  })
}

export type NextCartoon = ReturnType<typeof nextCartoonIdeas>[number]
export function nextCartoonDraft(memory: CartoonMemory, choice: NextCartoon, id: string, line?: EpisodeLine): CartoonReturnDraft {
  const plan: SeriesPlan = {
    id, ...(line && { line }), setup: { duration: memory.duration, language: memory.language, captions: memory.captions }, name: choice.title, character: memory.character, previousEnding: choice.tail,
    episodes: [['', '', choice.tail], choice.scenes],
  }
  return { character: memory.character, language: memory.language, duration: memory.duration,
    captions: memory.captions, idea: choice.idea, ideaId: null, stage: 'idle', script: '', caption: '', series: JSON.stringify(plan) }
}
