// KINEO-FICHA-SO-ONDE-CITA-3011 — os casos do guardião, tirados dos filmes da auditoria 1 do diretor Gemini (30/11). Sem e-mail nem id de usuário.
// Os planos são o texto que foi ao motor naquele dia (02: multi_prompt do Kling 4; 05: os blocos do Gemini Omni, sem a frase da referência, que o
// buildKling4TrialInput só põe depois deste passe). 03, 08 e 10: a cláusula da ficha que a rota põe na cena, com a ação do plano encurtada.
const STYLE3D = "drawn in the film's own look (stylized 3D animated"
const GUERREIRO = `the sentinelese warrior, a person in their early thirties with messy brown hair, round face and big expressive eyes, wearing a dark blue jacket over a grey t-shirt; ${STYLE3D}`
export const SENTINELA = {
  nome: '02 North Sentinel (Kling 4, documentário sem protagonista)',
  roteiro: 'HOOK: [Pexels: aerial shot of isolated island] An island nobody can visit.\n\nMICRO REWARD 1: [Pexels: dense jungle canopy] North Sentinel Island, hidden in the Bay of Bengal.\n\nMICRO REWARD 2: [Pexels: traditional wooden weapons] Home to the Sentinelese tribe, untouched by civilization.\n\nPAYOFF: [Pexels: ocean waves crashing on shore] The island remains forbidden, protected fiercely by its inhabitants.',
  elenco: [{ nome: 'the sentinelese warrior', nucleo: 'warrior', tipo: 'humano', origem: 'deterministica', protagonista: true }],
  textos: [
    { fala: 'An island nobody can visit.', marcador: 'aerial shot of isolated island' },
    { fala: 'North Sentinel Island, hidden in the Bay of Bengal.', marcador: 'dense jungle canopy' },
    { fala: 'Home to the Sentinelese tribe, untouched by civilization.', marcador: 'traditional wooden weapons' },
    { fala: 'The island remains forbidden, protected fiercely by its inhabitants.', marcador: 'ocean waves crashing on shore' },
  ],
  planos: [
    `Scene 1: use the start image. 3D animated film. Everyone shown has the natural features of Sentinelese people. Identity: ${GUERREIRO}. Main subject of this shot: aerial shot of isolated island, shown in motion. no readable text, letters, numbers, labels or signage Mouth closed, no speaking.`,
    `Scene 2: text-directed shot, no new keyframe for this scene. 3D animated film. Medium shot. Everyone shown has the natural features of Sentinelese people. Identity: ${GUERREIRO}. Main subject of this shot: dense jungle canopy, shown in motion. Mouth closed, no speaking.`,
    `Scene 3: text-directed shot, no new keyframe for this scene. 3D animated film. Everyone shown has the natural features of Sentinelese people. Identity: ${GUERREIRO}. Close-up of a Sentinelese warrior holding a traditional, no readable text, letters, numbers, labels or signage Mouth closed, no speaking.`,
    `Scene 4: use middle keyframe 1. 3D animated film. Everyone shown has the natural features of Sentinelese people. Identity: ${GUERREIRO}. Wide shot of crashing ocean waves against the rocky shore, no readable text, letters, numbers, labels or signage Mouth closed, no speaking.`,
  ],
}
const RICO = 'the wealthy man, exactly as the author wrote: "wealthy man"; appearance anchors: 40-60, short gray, clean-shaven, medium skin, wearing dark suit and tie; a real person filmed in photorealistic live action'
export const RICO_OMNI = {
  nome: '05 homem rico (Gemini Omni)',
  roteiro: 'HOOK (0-2s): [Pexels: bank account screen] A wealthy man wakes up to an impossible number.\n\nMICRO REWARD 1: [Pexels: bugatti showroom] Rows of Bugattis line up, each more extravagant than the last.\n\nPAYOFF: [Pexels: private jet interior] Spend one trillion in a day? Impossible. Over eleven million every second.',
  elenco: [{ nome: 'the wealthy man', nucleo: 'man', tipo: 'humano', origem: 'autor', protagonista: true }],
  textos: [
    { fala: 'A wealthy man wakes up to an impossible number.', marcador: 'bank account screen' },
    { fala: 'Rows of Bugattis line up, each more extravagant than the last.', marcador: 'bugatti showroom' },
    { fala: 'Spend one trillion in a day? Impossible. Over eleven million every second.', marcador: 'private jet interior' },
  ],
  planos: [
    `Photoreal film. Identity: ${RICO}. A wealthy man waking up in a luxurious bedroom, looking shocked at a digital, no readable text, letters, numbers, labels or signage. Every screen glows with soft abstract light and colour. Mouth closed, no speaking.`,
    `Photoreal film. Identity: ${RICO}. Aerial view of a striking lineup of Bugatti supercars, each parked in a sleek, modern garage. The shiny cars reflect the sunlight, no readable text, letters, numbers, labels or signage Mouth closed, no speaking.`,
    `Photoreal film. Identity: ${RICO}. A close-up of a luxurious watch being placed on a velvet cushion, surrounded by sparkling gemstones, emphasizing its extravagant value., no readable text, letters, numbers, labels or signage Mouth closed, no speaking.`,
  ],
}
const FICHA = (x) => ` The same main character appears in this scene, consistent design: ${x}.`
const KEVIN = 'Kevin, a man in his thirties with short brown hair and a friendly face, wearing a brown leather jacket over a white shirt'
const BOSS = 'the pineapple boss, a man in his fifties with grey hair and a stern face, wearing a navy suit'
export const BANANA = {
  nome: '03 Kevin la banane (H3 Max Turbo, francês)',
  roteiro: 'HOOK (0-2s): [Pexels: animated office] "Kevin la banane découvre un secret au bureau."\n\nMICRO REWARD 1: [Pexels: banana typing] "Un jour, Kevin trouve un dossier étrange sur son bureau."\n\nPAYOFF: [Pexels: pineapple angry] "Le boss ananas entre furieux... Kevin comprend: le dossier est une enquête secrète."',
  elenco: [{ nome: 'Kevin', nucleo: 'Kevin', tipo: 'humano', origem: 'autor', protagonista: true }, { nome: 'the pineapple boss', nucleo: 'boss', tipo: 'humano', origem: 'deterministica', protagonista: false }],
  textos: [
    { fala: 'Kevin la banane découvre un secret au bureau.', marcador: 'animated office' },
    { fala: 'Un jour, Kevin trouve un dossier étrange sur son bureau.', marcador: 'banana typing' },
    { fala: 'Le boss ananas entre furieux... Kevin comprend: le dossier est une enquête secrète.', marcador: 'pineapple angry' },
  ],
  planos: [
    `Film visual medium: stylized 3D animated film look. A cheerful office with desks and computers, Kevin discovering a secret file.${FICHA(KEVIN)}`,
    `Film visual medium: stylized 3D animated film look. Kevin typing at his desk, a strange folder beside the keyboard.${FICHA(KEVIN)}`,
    `Film visual medium: stylized 3D animated film look. The pineapple boss storms into the office as Kevin reads the folder.${FICHA(KEVIN)}${FICHA(BOSS)}`,
  ],
}
const CACADOR = 'the top hunter, a man in his forties with a rugged face and short dark hair, wearing a green jacket and khaki trousers'
export const DINO = {
  nome: '10 T-rex e Alossauro (Seedance 1.5)',
  roteiro: 'HOOK (0-2s): [Pexels: dinosaur fossils in museum] Dinosaurs fought epic battles.\n\nMICRO REWARD 1: [Pexels: fossilized T-rex skull] Meet Tyrannosaurus Rex: its bite could crush bones with 12,800 pounds of force.\n\nPAYOFF: [Pexels: allosaurus skeleton in exhibit] But the ultimate predator... was the Allosaurus. Its agility and razor-sharp teeth made it the top hunter of the Jurassic era.',
  elenco: [{ nome: 'the top hunter', nucleo: 'hunter', tipo: 'humano', origem: 'autor', protagonista: true }],
  textos: [
    { fala: 'Dinosaurs fought epic battles.', marcador: 'dinosaur fossils in museum' },
    { fala: 'Meet Tyrannosaurus Rex: its bite could crush bones with 12,800 pounds of force.', marcador: 'fossilized T-rex skull' },
    { fala: 'But the ultimate predator... was the Allosaurus. Its agility and razor-sharp teeth made it the top hunter of the Jurassic era.', marcador: 'allosaurus skeleton in exhibit' },
  ],
  planos: [
    `Photoreal film. A grand museum hall with towering dinosaur fossils.${FICHA(CACADOR)}`,
    `Photoreal film. A Tyrannosaurus Rex roaring, its massive jaws open.${FICHA(CACADOR)}`,
    `Photoreal film. An Allosaurus stalking through a Jurassic forest.${FICHA(CACADOR)}`,
  ],
}
const JOVEM = 'the young man, an 18-year-old man with short black hair, wearing a grey hoodie and jeans'
export const JOVEM_8 = {
  nome: '08 jovem na faculdade (Gemini Omni, pronome)',
  roteiro: '[HOOK] [Pexels: college campus wide shot] An 18-year-old leaves home for college, tasting freedom for the first time.\n\n[MICRO REWARD 1] [Pexels: students socializing] He meets new friends and explores life without family supervision.\n\n[MICRO REWARD 2] [Pexels: urban night scene] Curiosity pulls him toward a dangerous gang-like environment.\n\n[PAYOFF] [Pexels: church interior cross] But through it all, his faith in Jesus brings him back.',
  elenco: [{ nome: 'the young man', nucleo: 'man', tipo: 'humano', origem: 'deterministica', protagonista: true }],
  textos: [
    { fala: 'An 18-year-old leaves home for college, tasting freedom for the first time.', marcador: 'college campus wide shot' },
    { fala: 'He meets new friends and explores life without family supervision.', marcador: 'students socializing' },
    { fala: 'Curiosity pulls him toward a dangerous gang-like environment.', marcador: 'urban night scene' },
    { fala: 'But through it all, his faith in Jesus brings him back.', marcador: 'church interior cross' },
  ],
  planos: ['A wide shot of a college campus at sunrise.', 'Students laughing on the lawn.', 'A dark alley in the city at night.', 'Inside a quiet church with a cross.'].map((x) => `Photoreal film. Identity: ${JOVEM}. ${x} Mouth closed, no speaking.`),
}
const ELA = 'the woman, a woman in her thirties with long dark hair, wearing a beige sweater'
export const SOSIA = {
  nome: '06 câmera de segurança (1ª pessoa)',
  roteiro: 'HOOK: [Pexels: woman alone apartment] At midnight, my security camera sent me an alert.\n\nMICRO REWARD 1: [Pexels: phone alert closeup] Someone was standing outside my apartment door.\n\nMICRO REWARD 2: [Pexels: live camera feed] I opened the live feed. It was me, identical.\n\nPAYOFF: [Pexels: door from inside] Then someone knocked loudly on the door.',
  elenco: [{ nome: 'the woman', nucleo: 'woman', tipo: 'humano', origem: 'deterministica', protagonista: true }],
  textos: [
    { fala: 'At midnight, my security camera sent me an alert.', marcador: 'woman alone apartment' },
    { fala: 'Someone was standing outside my apartment door.', marcador: 'phone alert closeup' },
    { fala: 'I opened the live feed. It was me, identical.', marcador: 'live camera feed' },
    { fala: 'Then someone knocked loudly on the door.', marcador: 'door from inside' },
  ],
  planos: ['A dark apartment at midnight.', 'A phone screen lighting up.', 'A security monitor in a hallway.', 'An apartment door seen from inside.'].map((x) => `Photoreal film. Identity: ${ELA}. ${x} Mouth closed, no speaking.`),
}
const HOMBRE = 'the man, a man in his forties with a short beard, wearing a white shirt'
export const CEGO = {
  nome: 'cego por língua (espanhol, papel em inglês, autor)',
  roteiro: 'HOOK: [Pexels: ciudad de noche] La ciudad nunca duerme.\n\nPAYOFF: [Pexels: calle vacía] Nadie sabe lo que pasó.',
  elenco: [{ nome: 'the man', nucleo: 'man', tipo: 'humano', origem: 'autor', protagonista: true }],
  textos: [{ fala: 'La ciudad nunca duerme.', marcador: 'ciudad de noche' }, { fala: 'Nadie sabe lo que pasó.', marcador: 'calle vacía' }],
  planos: ['Una ciudad de noche.', 'Una calle vacía.'].map((x) => `Photoreal film. Identity: ${HOMBRE}. ${x} Mouth closed, no speaking.`),
}
// ── os casos do revisor independente (30/11): gente que NÃO pode perder a ficha ──
const caso = (nome, elenco, falas) => ({ nome, roteiro: falas.join(' '), elenco, textos: falas.map((fala) => ({ fala, marcador: '' })), planos: falas.map((_f, k) => `Photoreal film. Identity: ${elenco[0].nome}, a person in their forties with short hair, wearing a blue shirt. Shot ${k + 1} of the story. Mouth closed, no speaking.`) })
export const REVISOR_GENTE = [
  caso('the apple farmer', [{ nome: 'the apple farmer', nucleo: 'farmer', tipo: 'humano', origem: 'autor', protagonista: true }], ['The apple farmer wakes before dawn.', 'The apple farmer walks the rows of trees.']),
  caso('the lion tamer', [{ nome: 'the lion tamer', nucleo: 'tamer', tipo: 'humano', origem: 'autor', protagonista: true }], ['The lion tamer enters the ring.', 'The lion tamer cracks the whip.']),
  caso('Kevin, a banana seller', [{ nome: 'Kevin', nucleo: 'Kevin', tipo: 'humano', origem: 'autor', protagonista: true }], ['Kevin, a banana seller, opens his shop.', 'He smiles at the first customer.']),
  caso('the hunter e o urso', [{ nome: 'the hunter', nucleo: 'hunter', tipo: 'humano', origem: 'autor', protagonista: true }], ['The hunter saw a bear.', 'It was huge, and the hunter froze.', 'He ran.']),
  caso('the detective e o lobo', [{ nome: 'the detective', nucleo: 'detective', tipo: 'humano', origem: 'autor', protagonista: true }], ['A wolf howled at night.', 'The detective heard it and made it the case of the year.']),
  caso('Hulk, bicho protagonista por pronome', [{ nome: 'Hulk', nucleo: 'Hulk', tipo: 'animal', origem: 'autor', protagonista: true }, { nome: 'Tom', nucleo: 'Tom', tipo: 'animal', origem: 'autor', protagonista: false }], ['Hulk the bulldog hates Mondays.', 'He refuses to get off the sofa.', 'Tom tries to pull him.']),
  caso('2ª pessoa', [{ nome: 'the young man', nucleo: 'man', tipo: 'humano', origem: 'deterministica', protagonista: true }], ['You wake up at 3am.', 'Your phone buzzes on the nightstand.', 'You open the message.', 'You freeze.']),
  caso('Megan Fox', [{ nome: 'Megan Fox', nucleo: 'Megan Fox', tipo: 'humano', origem: 'autor', protagonista: true }], ['Megan Fox walks into the newsroom.', 'Megan Fox reads the leaked file.']),
  caso('Daniel Wolf', [{ nome: 'Daniel Wolf', nucleo: 'Daniel Wolf', tipo: 'humano', origem: 'autor', protagonista: true }], ['Daniel Wolf opens the door.', 'Daniel Wolf runs to the car.']),
  caso('frase clivada', [{ nome: 'the detective', nucleo: 'detective', tipo: 'humano', origem: 'autor', protagonista: true }], ['A wolf howled at night.', 'It was the detective who heard it first.']),
  caso('frase clivada com vírgula', [{ nome: 'the detective', nucleo: 'detective', tipo: 'humano', origem: 'autor', protagonista: true }], ['A wolf howled at night.', 'It was the detective, who had heard it first.']),
  caso('posse do papel', [{ nome: 'the detective', nucleo: 'detective', tipo: 'humano', origem: 'autor', protagonista: true }], ['A wolf howled at night.', "It was the detective's case now."]),
  caso('Kevin, the banana guy', [{ nome: 'Kevin', nucleo: 'Kevin', tipo: 'humano', origem: 'autor', protagonista: true }], ['Kevin, the banana guy, opens his stall.', 'Kevin counts the coins.']),
  caso('Joana e Pedro, "Ela" com gênero', [{ nome: 'Joana', nucleo: 'Joana', tipo: 'humano', origem: 'autor', protagonista: true, genero: 'woman' }, { nome: 'Pedro', nucleo: 'Pedro', tipo: 'humano', origem: 'autor', protagonista: false, genero: 'man' }], ['Joana e Pedro moram juntos.', 'Ela prepara o café na cozinha.']),
]
export const TODOS = [SENTINELA, RICO_OMNI, BANANA, DINO, JOVEM_8, SOSIA, CEGO]
