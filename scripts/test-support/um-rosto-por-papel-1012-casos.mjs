// KINEO-UM-ROSTO-POR-PAPEL-1012 — os casos do guardião. Sem e-mail nem id de usuário.
// Os 2 filmes do defeito (docs/semana-3/FILMES-ABAIXO-DE-8-0912.md), copiados de events.cinematic_dispatch_result (planos) e videos.script (seções):
//   pescador (geração b74f70c6, conta pagante): os 4 planos do Omni sem a frase "Keep the face and outfit of @Image1." — o montador
//     (buildKling4ReferenciaUnicaInput) a põe DEPOIS deste passe, como no guardião do 3011;
//   faroeste (geração 453a7825): os 4 planos sem o prefixo "Scene N: …" das imagens-chave. A ficha "the mayor" veio da camada da época
//     (named_cast_era: protagonista sem nome, cenas_inseridas [1,2,3]); o elenco do ajuste era "the skilled stranger" (origem autor).
// Não regressão (byte a byte com a chave ligada): filmes de UM protagonista, planos reais de 08/12 (detetive c82350bb, faroleiro 87fc46db,
// Twinkle 131fdbe8 — o 75ac97ea do diagnóstico é o mesmo roteiro) e o oleiro de Kyoto (8ab45383 não guardou os planos: a cláusula da casa com o
// roteiro real).
const FICHA_RAPAZ = 'Visible: the young man, exactly as the author wrote: "young man"; appearance anchors: 18-25, short dark brown, clean-shaven, light skin, wearing gray hoodie and sweatpants.'
const PROTECAO = 'no readable text, letters, numbers, labels or signage anywhere in the frame'
export const PESCADOR = {
  nome: 'pescador b74f70c6 (Omni 15 s, referência do rapaz)',
  roteiro: 'HOOK: [Pexels: man fishing at sea sunrise] A year of fishing... no fish caught.\n\nMICRO REWARD 1: [Pexels: empty fishing net] Every morning, for an entire year, he caught nothing.\n\nMICRO REWARD 2: [Pexels: young man fishing catches fish] Nearby, a young man catches plenty of fish.\n\nPAYOFF: [Pexels: $100 bill on fishing hook] His secret? He was using... a $100 bill as bait.',
  elenco: [{ nome: 'the young man', nucleo: 'man', tipo: 'humano', origem: 'autor', protagonista: true }],
  textos: [
    { fala: 'A year of fishing... no fish caught.', marcador: 'man fishing at sea sunrise' },
    { fala: 'Every morning, for an entire year, he caught nothing.', marcador: 'empty fishing net' },
    { fala: 'Nearby, a young man catches plenty of fish.', marcador: 'young man fishing catches fish' },
    { fala: 'His secret? He was using... a $100 bill as bait.', marcador: '$100 bill on fishing hook' },
  ],
  planos: [
    `Photoreal film. ${FICHA_RAPAZ} Main subject of this shot: man fishing at sea sunrise, shown in motion. ${PROTECAO} Mouth closed, no speaking.`,
    `Photoreal film. Wide shot. Setting: where this shot names no place, the same place as the next shot. Main subject of this shot: empty fishing net, shown in motion. ${PROTECAO} Mouth closed, no speaking.`,
    `Photoreal film. ${FICHA_RAPAZ} A young man joyfully reels in a large fish from the water, the sun shining brightly on his triumphant smile. ${PROTECAO} Mouth closed, no speaking.`,
    `Photoreal film. A close-up of a $100 bill securely hooked on a fishing line, glistening under the sunlight, ready to attract fish.  ${FICHA_RAPAZ} , same photorealistic look in every scene, no readable text, letters, numbers, labels or signage Mouth closed, no speaking.`,
  ],
}
/** O mesmo pescador com a ficha também no plano 2 (a metade da cena fundida que herda "Visible:" da cena-mãe, kling4QuatroPlanos:180): o "he" do plano 2 é o pescador. */
export const PESCADOR_HERDADO = { ...PESCADOR, nome: 'pescador, ficha herdada no plano 2', planos: PESCADOR.planos.map((p, i) => (i === 1 ? p.replace('Photoreal film. Wide shot.', `Photoreal film. Wide shot. ${FICHA_RAPAZ}`) : p)) }

const FICHA_PREFEITO = 'Visible: the mayor, a man in his thirties with short reddish hair, narrow face and sharp eyes, wearing a brown coat and dark trousers.'
const TEXTOS_FAROESTE = [
  { fala: 'A skilled stranger arrives to save a violent town.', marcador: 'mysterious stranger walking into town' },
  { fala: 'He carries no weapons, just persuasive skills.', marcador: 'dusty saloon doors swinging open' },
  { fala: 'He sways the corrupt council with words.', marcador: 'intense town meeting in progress' },
  { fala: 'The mayor resigns. His words alone changed everything.', marcador: 'corrupt mayor leaving office' },
]
const ELENCO_FAROESTE = [{ nome: 'the skilled stranger', nucleo: 'stranger', tipo: 'humano', origem: 'autor', protagonista: true }]
export const FAROESTE = {
  nome: 'faroeste 453a7825 (a ficha do prefeito, sem dono no elenco, nos 4 planos)',
  roteiro: TEXTOS_FAROESTE.map((t) => `[Pexels: ${t.marcador}] ${t.fala}`).join('\n\n'),
  elenco: ELENCO_FAROESTE,
  textos: TEXTOS_FAROESTE,
  planos: [
    `Photoreal film. Medium shot, subject centered and clearly readable. ${FICHA_PREFEITO} A lone figure in a dusty coat strides confidently into a chaotic town, the sun casting long shadows as townsfolk glare. ${PROTECAO} Mouth closed, no speaking.`,
    `Photoreal film. Setting: where this shot names no place, the same place as the previous shot. ${FICHA_PREFEITO} Main subject of this shot: dusty saloon doors swinging open. The saloon doors swing wide. ${PROTECAO} Mouth closed, no speaking.`,
    `Photoreal film. Wide shot. Setting: where this shot names no place, the same place as the previous shot. ${FICHA_PREFEITO} Main subject of this shot: intense town meeting in progress, shown in motion. ${PROTECAO} Mouth closed, no speaking.`,
    `Photoreal film. ${FICHA_PREFEITO} The corrupt mayor, looking defeated, stands at the office door, his head bowed as he faces the townspeople outside, who watch with expressions of hope and anticipation. ${PROTECAO} Mouth closed, no speaking.`,
  ],
}
const FICHA_FORASTEIRO = 'Visible: the skilled stranger, exactly as the author wrote: "skilled stranger"; appearance anchors: 30-40, dark stubble, light skin, wearing a long dusty coat.'
/** O faroeste com a folha do forasteiro aprovada (a ficha dele nos 4 planos, o caminho de quando a folha não é descartada). */
export const FAROESTE_FORASTEIRO = { ...FAROESTE, nome: 'faroeste com a ficha do forasteiro nos 4 planos', planos: FAROESTE.planos.map((p) => p.replace(FICHA_PREFEITO, FICHA_FORASTEIRO)) }
/** Só a regra (a): a fala do plano 4 sem o prefeito ("His words alone changed everything.") — o "his" aponta para o forasteiro (o plano 3 o mostrou), mas
 *  o MARCADOR nomeia o prefeito e a fala não tem o forasteiro como sujeito. */
export const FAROESTE_SO_MARCADOR = { ...FAROESTE_FORASTEIRO, nome: 'faroeste, o prefeito só no marcador', textos: TEXTOS_FAROESTE.map((t, i) => (i === 3 ? { ...t, fala: 'His words alone changed everything.' } : t)) }

// ── não regressão: um protagonista só ──
const DETETIVE_ID = 'Identity: the lone detective, exactly as the author wrote: "lone detective"; appearance anchors: 30-40, short dark, clean-shaven, light skin, wearing suit and tie; a real person filmed in photorealistic live action.'
export const DETETIVE = {
  nome: 'detetive c82350bb (Omni)',
  roteiro: "A lone detective stands, rain-soaked, on a neon-lit rooftop. Below, the city hums with hidden stories. Thunder echoes, whispering the city's secrets. Some cities never sleep. This one... never forgets.",
  elenco: [{ nome: 'the lone detective', nucleo: 'detective', tipo: 'humano', origem: 'autor', protagonista: true }],
  textos: [{ fala: 'A lone detective stands, rain-soaked, on a neon-lit rooftop.' }, { fala: 'Below, the city hums with hidden stories.' }, { fala: "Thunder echoes, whispering the city's secrets." }, { fala: 'Some cities never sleep. This one... never forgets.' }],
  planos: [
    `Photoreal film. ${DETETIVE_ID} A rain-soaked detective in a trench coat stands on a neon-lit rooftop, no readable text, letters, numbers, labels or signage. Every sign is a plain block of colour. Mouth closed, no speaking.`,
    `Photoreal film. ${DETETIVE_ID} Setting: where this shot names no place, the same place as the previous shot. Place: a rain-soaked rooftop. Main subject of this shot: neon city streets, shown in motion. ${PROTECAO}. Every sign is a plain block of colour. Mouth closed, no speaking.`,
    `Photoreal film. Wide shot. Setting: where this shot names no place, the same place as the previous shot. Place: a rain-soaked rooftop. Main subject of this shot: thunderstorm distant city, shown in motion. ${PROTECAO} Mouth closed, no speaking.`,
    `Photoreal film. Place: a rain-soaked rooftop. A close-up of raindrops trickling down a camera lens, blurring the vibrant city lights in the background, evoking a sense of timelessness and memory. ${PROTECAO} Mouth closed, no speaking.`,
  ],
}
const FAROLEIRO_ID = 'Identity: the lighthouse keeper, lighthouse keeper, exactly as the author wrote; appearance anchors: 60-70, gray, short, facial hair: short full beard, light skin.'
export const FAROLEIRO = {
  nome: 'faroleiro 87fc46db (Omni)',
  roteiro: 'The lighthouse keeper found a brass chest on the rocks at dusk. BODY: Inside, a radio tapped Morse code from a ship lost forty years ago. He wrote every letter by lamplight. The message was his own name, and the coordinates of the beach he stood on.',
  elenco: [{ nome: 'the lighthouse keeper', nucleo: 'keeper', tipo: 'humano', origem: 'autor', protagonista: true }],
  textos: [{ fala: 'The lighthouse keeper found a brass chest on the rocks at dusk.' }, { fala: 'Inside, a radio tapped Morse code from a ship lost forty years ago. He wrote every letter by lamplight.' }, { fala: 'The message was his own name, and the coordinates of the beach he stood on.' }],
  planos: [
    `Photoreal film. ${FAROLEIRO_ID} The lighthouse keeper kneels beside a weathered brass chest, waves crashing against the rocky shore as the dim light of dusk envelops the scene. ${PROTECAO} Mouth closed, no speaking.`,
    `Photoreal film. ${FAROLEIRO_ID} Close-up of the brass chest, revealing an old radio inside, with a soft glow illuminating the keeper's focused face as he writes letters under lamplight. ${PROTECAO} Mouth closed, no speaking.`,
    `Photoreal film. ${FAROLEIRO_ID} The lighthouse keeper holds a piece of paper, illuminated by the warm glow of the lamp, revealing his name and coordinates as he stands, no readable text, letters, numbers, labels or signage. Every page is clean blank paper. Mouth closed, no speaking.`,
  ],
}
const LOOK3D = "drawn in the film's own look (stylized 3D animated film look, soft rounded shapes, bright saturated colors, not photorealistic), the same character design in every scene"
export const TWINKLE = {
  nome: 'Twinkle 131fdbe8 / 75ac97ea (desenho, estrela e coelho)',
  roteiro: "Meet Twinkle, the little star who couldn't shine. Twinkle falls into a magical forest, feeling lost and sad. He meets Pip, a fluffy blue bunny who promises to help. With Pip's help and glowing fireflies, Twinkle discovers his sparkle.",
  elenco: [{ nome: 'Twinkle', nucleo: 'Twinkle', tipo: 'criatura', origem: 'autor', protagonista: true }, { nome: 'Pip', nucleo: 'Pip', tipo: 'animal', origem: 'autor', protagonista: false }],
  textos: [{ fala: "Meet Twinkle, the little star who couldn't shine. Twinkle falls into a magical forest, feeling lost and sad." }, { fala: 'He meets Pip, a fluffy blue bunny who promises to help.' }, { fala: "With Pip's help and glowing fireflies, Twinkle discovers his sparkle." }],
  planos: [
    `Stylized 3D animated film. A soft, glowing Twinkle, the star, tumbles down through a starry night sky, heading towards a vibrant magical forest below. The same main character appears in this scene, consistent design: Twinkle, exactly as the author wrote: "tiny golden star"; ${LOOK3D}. Mouth closed, no speaking.`,
    `Stylized 3D animated film. Pip, a fluffy blue bunny with bright blue fur, hops eagerly towards Twinkle, offering a reassuring smile amidst the enchanting forest. The same main character appears in this scene, consistent design: Twinkle, exactly as the author wrote: "tiny golden star"; ${LOOK3D}. Mouth closed, no speaking.`,
    `Stylized 3D animated film. Named character in this shot: Pip, a fluffy blue bunny with soft fur and large ears; ${LOOK3D} — clearly visible in frame. Twinkle glows brighter among the fireflies. Mouth closed, no speaking.`,
  ],
}
const KENJI = 'Identity: Kenji, exactly as the author wrote: "old potter Kenji"; appearance anchors: 70-80, short gray, clean-shaven, light skin, wearing an indigo work apron.'
const AIKO = 'Named character in this shot: Aiko, a girl of about eight with a black bob haircut, wearing a yellow cardigan — clearly visible in frame.'
export const KYOTO = {
  nome: 'oleiro de Kyoto 8ab45383 (o avô e a neta, com nome)',
  roteiro: 'At dawn in Kyoto, old potter Kenji opened the wooden doors of his tiny workshop. He wet the clay, set it spinning, and pressed his thumbs into the center. A teacup slowly rose between his fingers. His granddaughter Aiko watched from the doorway, holding her breath. Kenji smiled and handed her the wet clay. She pressed too hard, and the cup collapsed. Together they laughed, started again, and by sunset a small crooked cup stood drying on the window. Aiko carried it home in both hands, as if it were made of gold.',
  elenco: [{ nome: 'Kenji', nucleo: 'Kenji', tipo: 'humano', origem: 'autor', protagonista: true, genero: 'man' }, { nome: 'Aiko', nucleo: 'Aiko', tipo: 'humano', origem: 'autor', protagonista: false, genero: 'woman' }],
  textos: [
    { fala: 'At dawn in Kyoto, old potter Kenji opened the wooden doors of his tiny workshop.' },
    { fala: 'He wet the clay, set it spinning, and pressed his thumbs into the center. A teacup slowly rose between his fingers.' },
    { fala: 'His granddaughter Aiko watched from the doorway, holding her breath. Kenji smiled and handed her the wet clay.' },
    { fala: 'She pressed too hard, and the cup collapsed. Together they laughed, started again, and by sunset a small crooked cup stood drying on the window. Aiko carried it home in both hands, as if it were made of gold.' },
  ],
  planos: [
    `Photoreal film. ${KENJI} An old potter slides open the wooden doors of a tiny Kyoto workshop at dawn. ${PROTECAO} Mouth closed, no speaking.`,
    `Photoreal film. ${KENJI} Wet clay spins on a wheel as thumbs press into its center and a teacup rises. ${PROTECAO} Mouth closed, no speaking.`,
    `Photoreal film. ${KENJI} ${AIKO} A girl watches from the doorway as the old potter hands her the wet clay. ${PROTECAO} Mouth closed, no speaking.`,
    `Photoreal film. ${AIKO} A small crooked cup dries on the window at sunset as a girl carries it home in both hands. ${PROTECAO} Mouth closed, no speaking.`,
  ],
}
/** A egípcia de 02/12 (test-nota8-n1-0312, C2 nº 2): a regra KINEO-FICHA-FORA-DO-OUTRO-0312 já tira a ficha do plano dos cientistas; com a chave, o MESMO resultado. */
const EGIPCIA = 'the egyptian woman, a woman in her twenties with long black hair, wearing a white linen dress; a real person filmed in photorealistic live action'
const PROT = `${PROTECAO} Mouth closed, no speaking.`
export const EGIPCIA_0212 = {
  nome: 'egípcia dac0342b 02/12 (o plano dos cientistas)',
  roteiro: 'An Egyptian woman was buried with a secret. She guarded the tomb of a pharaoh. She meets the king at dawn. Three thousand years later, her tomb was opened.',
  elenco: [{ nome: 'the egyptian woman', nucleo: 'woman', tipo: 'humano', origem: 'deterministica', protagonista: true }],
  textos: [
    { fala: 'An Egyptian woman was buried with a secret.', marcador: 'ancient egyptian tomb' },
    { fala: 'She guarded the tomb of a pharaoh.', marcador: 'pharaoh tomb entrance' },
    { fala: 'She meets the king at dawn.', marcador: 'egyptian throne room' },
    { fala: 'Three thousand years later, her tomb was opened.', marcador: 'scientists examine mummy' },
  ],
  planos: [
    `Photoreal film. Identity: ${EGIPCIA}. A young woman is laid to rest in a painted stone tomb. ${PROT}`,
    `Photoreal film. Identity: ${EGIPCIA}. The woman stands guard at the entrance of a pharaoh's tomb. ${PROT}`,
    `Photoreal film. Identity: ${EGIPCIA}. She bows before the king in a torch-lit throne room. ${PROT}`,
    `Photoreal film. Identity: ${EGIPCIA}. A group of scientists examines a mummy in a bright laboratory. ${PROT}`,
  ],
}
export const UM_PROTAGONISTA = [DETETIVE, FAROLEIRO, TWINKLE, KYOTO]

// ── as CENAS do ensaio grátis de 10/12 00:00 (conta do fundador, dry_run, main 32961de1c): events.ficha_so_onde_cita_3011.depois ──
// O filme saiu com 3 cenas para 4 seções (seções 2+3 do faroeste e 1+2 do pescador fundidas). Cada cena do faroeste leva DUAS fichas: a do prefeito
// (sem dono, da camada da época) e a do forasteiro (o elenco do ajuste). Na main, nenhuma cena perdeu ficha.
const ABRE = 'Film visual medium: photorealistic, ultra-detailed.'
const ABERTURA = 'Opening shot: show the described subject and action immediately in the first frame, clearly readable; no unrelated establishing landscape or slow fade-in.'
const CAUDA = '9:16 vertical framing, subject framed in the upper two-thirds with the lower third clear for captions, smooth camera motion, no watermark, no logo, no readable text, letters, numbers, labels or signage anywhere in the frame, same photorealistic look in every scene, one consistent color grade and lighting, same lens and film grain, characters act naturally within the scene without addressing the viewer, 9:16 vertical framing'
const PREFEITO_CENA = 'Named character in this shot: the mayor, a man in his thirties with short reddish hair, narrow face and sharp eyes, wearing a brown coat and dark trousers — clearly visible in frame.'
const FORASTEIRO_CENA = 'The same main character appears in this scene, consistent design: the skilled stranger, exactly as the author wrote: "skilled stranger"; a real person filmed in photorealistic live action, natural skin texture and real fabric clothing.'
export const FAROESTE_CENAS = {
  nome: 'faroeste, cenas do ensaio aa6fbd2d (prefeito + forasteiro em cada cena)',
  roteiro: FAROESTE.roteiro,
  elenco: ELENCO_FAROESTE,
  textos: [
    { fala: TEXTOS_FAROESTE[0].fala, marcador: TEXTOS_FAROESTE[0].marcador },
    { fala: `${TEXTOS_FAROESTE[1].fala} ${TEXTOS_FAROESTE[2].fala}`, marcador: TEXTOS_FAROESTE[1].marcador },
    { fala: TEXTOS_FAROESTE[3].fala, marcador: TEXTOS_FAROESTE[3].marcador },
  ],
  planos: [
    `${ABRE} ${PREFEITO_CENA} ${ABERTURA} photorealistic, ultra-detailed. A solitary figure in a weathered coat strides confidently down a dusty street, the sun casting long shadows on a tense town. ${CAUDA} ${FORASTEIRO_CENA}`,
    `${ABRE} ${PREFEITO_CENA} photorealistic, ultra-detailed. The stranger stands confidently in the saloon, addressing the council members, who are engaged in a heated discussion around a table. ${FORASTEIRO_CENA} ${CAUDA}`,
    `${ABRE} ${PREFEITO_CENA} photorealistic, ultra-detailed. The corrupt mayor, looking defeated, stands at the office door, his face a mix of shame and relief, as the townspeople celebrate outside. ${CAUDA} ${FORASTEIRO_CENA}`,
  ],
}
const RAPAZ_CENA = 'Named character in this shot: the young man, exactly as the author wrote: "young man"; a real person filmed in photorealistic live action, natural skin texture and real fabric clothing — clearly visible in frame.'
const RAPAZ_CLAUSULA = 'The same main character appears in this scene, consistent design: the young man, exactly as the author wrote: "young man"; a real person filmed in photorealistic live action, natural skin texture and real fabric clothing.'
export const PESCADOR_CENAS = {
  nome: 'pescador, cenas do ensaio b97b9570 (seções 1+2 numa cena)',
  roteiro: PESCADOR.roteiro,
  elenco: PESCADOR.elenco,
  textos: [
    { fala: `${PESCADOR.textos[0].fala} ${PESCADOR.textos[1].fala}`, marcador: PESCADOR.textos[0].marcador },
    { fala: PESCADOR.textos[2].fala, marcador: PESCADOR.textos[2].marcador },
    { fala: PESCADOR.textos[3].fala, marcador: PESCADOR.textos[3].marcador },
  ],
  planos: [
    `${ABRE} ${RAPAZ_CENA} ${ABERTURA} photorealistic, ultra-detailed. A man stands alone in a small boat at sunrise, casting his empty net into the calm sea, surrounded by golden light. ${RAPAZ_CLAUSULA} ${CAUDA}`,
    `${ABRE} ${RAPAZ_CENA} photorealistic, ultra-detailed. A young man joyfully reels in a large fish from the water, with splashes around him as the sun shines brightly above. ${RAPAZ_CLAUSULA} ${CAUDA}`,
    `${ABRE} ${RAPAZ_CENA} photorealistic, ultra-detailed. A close-up of a fishing hook with a $100 bill attached, glistening in the sunlight, ready to attract fish. ${CAUDA} ${RAPAZ_CLAUSULA}`,
  ],
}
