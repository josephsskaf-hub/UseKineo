// KINEO-ELENCO-CANONICO-0112 [dono 01/12 18:49 "B: só construir"] — guardião da TRAVA DE ELENCO CANÔNICO ÚNICO.
// Prova OFFLINE (sem fal, sem OpenAI, sem banco, sem gasto), EXECUTANDO o módulo real transpilado (lib/cinematic/elencoCanonico0112.ts) com
// a FORMA REAL dos 3 filmes do Ciclo 1 do diretor Gemini (doc 13, 01/12), lida no claim e no cinematic_character_sheet de cada um (nada pessoal):
//   F5 · Gemini Omni · generation 625707ac (30/11): o elenco tinha "the millionaire" (autor) + "the young man" (lido só nos visuais) → 2 fichas,
//        "<IMAGE_REF_0> is the millionaire and <IMAGE_REF_1> is the young man" → outro homem nos 3 últimos planos.
//   F4 · H3 Max Turbo · generation 50a39117 (29/11): "Kevin, la banane … clean-shaven" como 'humano'; "the pineapple boss, a man in their early
//        thirties … brown leather jacket and dark jeans" → o homem de jaqueta e jeans aos 10 s.
//   F2 · Kling 4 · generation 21fe3936 (30/11): pedido de diorama low-poly sem gente; elenco vazio; cada plano sorteou uma pessoa.
// Mostra o plano ANTES e DEPOIS (com IMPRIME=1, imprime os planos inteiros) e prova: negativos (não funde 2 pessoas de verdade, "banana seller"
// num filme real é gente, diorama com gente não vira "sem gente"), idempotência, interruptor, a fiação dos 4 ganchos na rota e MUTANTES que
// deixam cada regra vermelha.
import { trechosDaRota } from './test-support/trechos-rota-cinematica.mjs'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const lf = (t) => String(t).replace(/\r\n/g, '\n')
const MOD = 'lib/cinematic/elencoCanonico0112.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts'
const rotaReal = trechosDaRota(lf(fs.readFileSync(ROTA, 'utf8')))
const imprime = process.env.IMPRIME === '1'
const carrega = (mutar = null) => createOfflineLoader({ globals: {}, source: (rel, text) => (mutar && rel.replace(/\\/g, '/').endsWith(MOD) ? mutar(text) : text) })(MOD)
const troca = (src, de, para) => { if (!src.includes(de)) throw new Error('mutante: trecho ausente — ' + de.slice(0, 80)); return src.replace(de, para) }

// ═══ A forma REAL (claim de cada filme) ═══════════════════════════════════════════════════════════════════════════════════
const REAL_PHOTO = 'a real person filmed in photorealistic live action, natural skin texture and real fabric clothing'
const F5 = {
  pedido: 'young millionaire',
  roteiro: "HOOK (0-2s): [Pexels: private jet interior] Meet the world's youngest millionaire... at just twenty-one.",
  narracao: "Meet the world's youngest millionaire... at just twenty-one. He bought his first luxury watch at fifteen. By eighteen, he was trading stocks like a pro. Today, his secret is simple: he invests... in himself.",
  style: { look: 'photoreal', lookPhrase: 'photorealistic, ultra-detailed' },
  elenco: [
    { nome: 'the millionaire', tipo: 'humano', genero: null, nucleo: 'millionaire', origem: 'autor', canonica: `the millionaire, exactly as the author wrote: "world's youngest millionaire"; appearance anchors: 20-30, short black, clean-shaven, light skin, wearing beige suit and white shirt; ${REAL_PHOTO}`, protagonista: true },
    { nome: 'the young man', tipo: 'humano', genero: 'man', nucleo: 'man', origem: 'deterministica', canonica: `the young man, a man in their early twenties with wavy chestnut hair, freckles and a small nose, wearing a dark blue jacket over a grey t-shirt; ${REAL_PHOTO}`, protagonista: false },
  ],
}
const CL = (c) => ` The same main character appears in this scene, consistent design: ${c}.`
F5.visuais = [
  'A luxurious private jet interior, plush leather seats and soft ambient lighting, as a young man admires his gleaming luxury watch.',
  'A confident young man focused on trading stocks, surrounded by multiple stock market trading monitors.',
  'A breathtaking view from a penthouse, the city skyline bathed in golden sunset light, as the young millionaire reflects on his journey.',
]
F5.planos = [
  'Film visual medium: photorealistic, ultra-detailed. Medium shot, subject centered and clearly readable, slow push-in. A luxurious private jet interior, plush leather seats and soft ambient lighting, as a young man admires his gleaming luxury watch. 9:16 vertical framing, same photorealistic look in every scene.' + CL(F5.elenco[1].canonica) + CL(F5.elenco[0].canonica),
  'Film visual medium: photorealistic, ultra-detailed. Close-up on a telling detail of the action. A confident young man focused on trading stocks, surrounded by multiple stock market trading monitors displaying vibrant graphs and numbers. 9:16 vertical framing.' + CL(F5.elenco[1].canonica),
  'Film visual medium: photorealistic, ultra-detailed. A breathtaking view from a penthouse, the city skyline bathed in golden sunset light, as the young millionaire reflects on his journey. 9:16 vertical framing.' + CL(F5.elenco[0].canonica),
]
const LOOK3D = 'stylized 3D animated film look, soft rounded shapes, bright saturated colors, not photorealistic'
const DESENHO = `drawn in the film's own look (${LOOK3D}), the same character design in every scene`
const F4 = {
  pedido: 'Create a 30-second vertical 9:16 animated 3D cartoon story for TikTok. Use consistent anthropomorphic fruit characters throughout all scenes. A yellow banana office worker named Kevin wears a white shirt and blue tie. His boss is an angry pineapple wearing a black suit. His female strawberry colleague wears a pink blouse. A suspicious avocado colleague wears a dark business suit.',
  roteiro: 'Kevin la banane découvre un secret au bureau. Un jour, Kevin trouve un dossier étrange sur son bureau. Le boss ananas entre furieux... Kevin comprend: le dossier est une enquête secrète.',
  style: { look: 'animated3d', lookPhrase: LOOK3D },
  elenco: [
    { nome: 'Kevin', tipo: 'humano', genero: null, nucleo: 'Kevin', origem: 'autor', canonica: `Kevin, la banane, exactly as the author wrote; appearance anchors: green stem, clean-shaven, yellow skin; ${DESENHO}`, protagonista: true },
    { nome: 'the pineapple boss', tipo: 'humano', genero: 'man', nucleo: 'boss', origem: 'deterministica', canonica: `the pineapple boss, a man in their early thirties with messy brown hair, narrow face and sharp eyes, wearing a brown leather jacket and dark jeans; ${DESENHO}`, protagonista: false },
  ],
}
F4.narracao = F4.roteiro
F4.planos = [
  `Film visual medium: ${LOOK3D}. Medium shot, slow push-in. The only person in this shot is the same main character (${F4.elenco[0].canonica}); any other person described below is replaced by this same character. A cluttered office desk is shown up close, with a ripe banana placed next to a stack of disheveled documents, hinting at the secret to be uncovered. 9:16 vertical framing.` + CL(F4.elenco[0].canonica),
  `Film visual medium: ${LOOK3D}. A close-up shows Kevin the banana discovering a strange folder on his desk, surrounded by scattered papers. The lighting is warm.` + CL(F4.elenco[0].canonica),
  `Film visual medium: ${LOOK3D}. A tracking shot captures a large, anthropomorphic pineapple figure angrily striding through a dimly lit office space, while employees look on nervously. Kevin freezes behind his desk. 9:16 vertical framing.` + CL(F4.elenco[0].canonica) + CL(F4.elenco[1].canonica),
]
const F2 = {
  pedido: 'Create a vertical 9:16 short video, about 48 seconds, in Spanish (Spain). Narrator: adult male, calm, warm, close, native Spain Spanish accent. Soft ambient background music at low volume that turns tense at scene 4 and becomes calm again at scene 7.\n\nVISUAL STYLE (all scenes): low-poly 3D diorama of one small city block seen from a high aerial angle, simple geometric buildings with square grid windows, matte pastel materials, soft diffuse lighting, minimal detail, clean render. One mid-rise apartment building in the center, slightly taller than its neighbors, with a single lit window.',
  roteiro: 'HOOK (0-2s): [Pexels: apartment window lit] Ves un piso y te encanta. Negocias el precio.\n\nMICRO REWARD 1: [Pexels: price negotiation] Todo va bien. Firmas arras.\n\nMICRO REWARD 2: [Pexels: document landing] Pero hay discrepancia entre Registro y Catastro.\n\nPAYOFF: [Pexels: building discrepancy] Y una deuda oculta. Imagina si lo hubieras revisado antes.',
  style: { look: 'animated3d', lookPhrase: LOOK3D },
}
const ORIGEM_ES = 'The main person, if one is shown in this shot, is Spanish, with the natural features of Spanish people. '
F2.planos = [
  `Film visual medium: ${LOOK3D}. Medium shot, subject centered and clearly readable, slow push-in. ${ORIGEM_ES}Opening shot: show the described subject and action immediately in the first frame. A person stands in front of a warmly lit apartment window, admiring the cozy interior with a smile. 9:16 vertical framing.`,
  `Film visual medium: ${LOOK3D}. ${ORIGEM_ES}A close-up of a hand confidently signing a sheet of paper turned so its blank reverse faces the camera, with a satisfied smile, and no other documents visible. 9:16 vertical framing.`,
  `Film visual medium: ${LOOK3D}. Clear well-lit shot of the final moment, slow pull-back. ${ORIGEM_ES}A shadowy figure stands in front of a building, looking concerned as they hold a hidden debt notice close to their chest. 9:16 vertical framing.`,
]
const textoDo = (f) => `${f.pedido}\n${f.roteiro}`
const MARCA = 'No people, no human figures and no faces anywhere in this shot.'

// ═══ As checagens (rodam no módulo real e em cada mutante) ═════════════════════════════════════════════════════════════════
function checagens(m, rota) {
  const r = []
  const checa = (n, f) => { let c = false; try { c = !!f() } catch (e) { c = false } r.push([n, c]) }
  // emula a rota: gancho 2 (troca da ficha + apelido, fichas protegidas) e gancho 3 (descritor, fichas protegidas)
  const aplica = (trava, planos, extra = {}) => planos.map((p) => { let o = p; for (const [de, para] of trava.trocas) o = o.split(de).join(para); const fichas = trava.elenco.map((f) => f.canonica); o = m.planoComElencoCanonico(o, { apelidos: trava.apelidos, fichas }); return m.planoComElencoCanonico(o, { apelidos: trava.apelidos, descritores: trava.descritores, fichas, ...extra }) })

  // F5 — uma ficha por personagem
  const t5 = m.travarElencoCanonico(F5.elenco, { textoDoPedido: textoDo(F5), narracao: F5.narracao, visuais: F5.visuais, style: F5.style })
  const p5 = aplica(t5, F5.planos)
  checa('F5.1 o elenco ANTES tem 2 fichas humanas (o defeito)', () => F5.elenco.length === 2)
  checa('F5.2 DEPOIS: uma ficha só, o protagonista "the millionaire"', () => t5.elenco.length === 1 && t5.elenco[0].nome === 'the millionaire' && t5.elenco[0].protagonista === true)
  checa('F5.3 "the young man" vira apelido do protagonista', () => t5.apelidos.length === 1 && t5.apelidos[0].de === 'the young man' && t5.apelidos[0].para === 'the millionaire')
  checa('F5.4 nenhum plano DEPOIS cita "young man" nem a ficha do outro rapaz (cabelo castanho ondulado, sardas)', () => p5.every((p) => !/young man/i.test(p) && !/wavy chestnut|freckles/.test(p)))
  checa('F5.5 os planos 1 e 2 DEPOIS mostram o protagonista ("the millionaire admires", "The millionaire focused")', () => /as the millionaire admires/.test(p5[0]) && /The millionaire focused on trading/.test(p5[1]))
  checa('F5.6 a cláusula da ficha do protagonista segue em cada plano que já a tinha, uma vez', () => [0, 2].every((i) => p5[i].split(F5.elenco[0].canonica).length === 2))
  checa('F5.7 o cabeçalho do Gemini teria UM nome (nunca <IMAGE_REF_1>)', () => t5.elenco.filter((f) => f.tipo === 'humano').length === 1)
  checa('F5.8 relato: fundidos 1', () => t5.relato.fundidos === 1 && t5.relato.versao === 'elenco_canonico_0112_v1')

  // F4 — o descritor fixo e a espécie
  const t4 = m.travarElencoCanonico(F4.elenco, { textoDoPedido: textoDo(F4), narracao: F4.narracao, style: F4.style })
  const p4 = aplica(t4, F4.planos)
  const kevin = t4.elenco.find((f) => f.nome === 'Kevin'), boss = t4.elenco.find((f) => f.nome === 'the pineapple boss')
  const dK = t4.descritores.find((d) => d.nome === 'Kevin')?.descritor ?? '', dB = t4.descritores.find((d) => d.nome === 'the pineapple boss')?.descritor ?? ''
  checa('F4.1 descritor do Kevin = "Kevin, a yellow 3D banana wearing a white shirt and blue tie"', () => dK === 'Kevin, a yellow 3D banana wearing a white shirt and blue tie')
  checa('F4.2 descritor do chefe = "the pineapple boss, a 3D pineapple wearing a black suit"', () => dB === 'the pineapple boss, a 3D pineapple wearing a black suit')
  checa('F4.3 Kevin deixa de ser "humano" e a ficha diz banana, sem "clean-shaven"', () => kevin.tipo === 'criatura' && /^Kevin, a yellow 3D banana/.test(kevin.canonica) && /not a human, no human body or human face/.test(kevin.canonica) && !/clean-shaven/.test(kevin.canonica) && /green stem/.test(kevin.canonica))
  checa('F4.4 o chefe perde "a man in their early thirties … brown leather jacket and dark jeans" e vira abacaxi', () => boss.tipo === 'criatura' && /^the pineapple boss, a 3D pineapple/.test(boss.canonica) && !/early thirties|leather jacket|jeans|brown hair/.test(boss.canonica))
  checa('F4.5 a linha de estilo do filme fica nas duas fichas', () => [kevin, boss].every((f) => f.canonica.includes(DESENHO)))
  checa('F4.6 TODO plano DEPOIS traz o descritor do Kevin (os 3 o citam)', () => p4.every((p) => p.includes(dK)))
  checa('F4.7 "Kevin the banana" do plano 2 vira o descritor inteiro (mesmos traços)', () => p4[1].includes('A close-up shows Kevin, a yellow 3D banana wearing a white shirt and blue tie, discovering a strange folder'))
  checa('F4.8 o plano 3 ("Kevin freezes") ganha o descritor colado ao nome', () => p4[2].includes('Kevin, a yellow 3D banana wearing a white shirt and blue tie, freezes behind his desk'))
  checa('F4.9 nenhum plano DEPOIS descreve gente no lugar do chefe ou do Kevin', () => p4.every((p) => !/early thirties|leather jacket|dark jeans|clean-shaven|la banane/.test(p)))
  checa('F4.10 o chefe aparece no plano 3 com o descritor de abacaxi', () => p4[2].includes(dB))
  // [revisor 01/12, volta 3] a sequência REAL da rota: gancho 1 (sem narração, antes do snapshot) converte; gancho 2 roda sobre o elenco já convertido
  const r1 = m.travarElencoCanonico(F4.elenco, { textoDoPedido: textoDo(F4), narracao: null, style: F4.style })
  const r2 = m.travarElencoCanonico(r1.elenco, { textoDoPedido: textoDo(F4), narracao: F4.narracao, style: F4.style })
  const pH = F4.planos.map((p) => { let o = p; for (const [de, para] of r1.trocas) o = o.split(de).join(para); return m.planoComElencoCanonico(o, { apelidos: r2.apelidos, descritores: r2.descritores, fichas: r2.elenco.map((f) => f.canonica) }) })
  checa('F4.12 rota em 2 passadas: o gancho 2 (elenco já convertido pelo gancho 1) ainda dá o descritor e "Kevin freezes" o recebe', () => r1.trocas.length === 2 && r2.trocas.length === 0 && r2.descritores.some((d) => d.descritor === dK) && pH[2].includes(dK + ', freezes behind his desk'))
  checa('F4.11 ANTES: o plano 3 descrevia o chefe como homem (o defeito reproduzido)', () => /early thirties.*leather jacket/.test(F4.planos[2]))

  // F2 — sem gente
  const sg = m.pedidoSemGente(textoDo(F2), [])
  const p2 = F2.planos.map((p) => m.planoComElencoCanonico(p, { semGente: sg }))
  const p2k4 = F2.planos.map((p) => m.planoComElencoCanonico(p, { semGente: sg, max: 512 }))
  checa('F2.1 o pedido de diorama sem gente (narrador e música não contam; "its neighbors" são prédios) = sem gente', () => sg === true)
  checa('F2.2 TODO plano DEPOIS começa com "No human characters" e termina com a marca da casa', () => p2.every((p) => p.startsWith('No human characters') && p.trim().endsWith(MARCA)))
  checa('F2.3 a frase de origem de pessoa ("The main person … Spanish") sai', () => p2.every((p) => !p.includes('The main person, if one is shown')))
  checa('F2.4 no Kling 4 (teto 512) a frase e a marca ficam e o plano cabe', () => p2k4.every((p) => Array.from(p).length <= 512 && p.startsWith('No human characters') && p.endsWith(MARCA)))
  checa('F2.5 idempotente (2ª passada = a 1ª)', () => p2.every((p) => m.planoComElencoCanonico(p, { semGente: true }) === p))

  // Negativos — nada de falso positivo
  const menina = { nome: 'the girl', tipo: 'humano', genero: 'woman', nucleo: 'girl', origem: 'deterministica', canonica: 'the girl, a young girl with curly hair', protagonista: true }
  const avo = { nome: 'the elderly man', tipo: 'humano', genero: 'man', nucleo: 'man', origem: 'deterministica', canonica: 'the elderly man, an elderly man with a grey beard', protagonista: false }
  checa('N1 duas pessoas na narração ("She gives it to her grandfather") não fundem', () => m.fundirSinonimos([menina, avo], 'A girl finds a blue key. She gives it to her grandfather.').elenco.length === 2)
  checa('N2 narração com "they" não funde', () => m.fundirSinonimos(F5.elenco, 'Meet the youngest millionaire. He bought a jet in the spring. They flew it to the coast.').elenco.length === 2)
  checa('N3 nome próprio nunca é fundido ("Mara")', () => m.fundirSinonimos([F5.elenco[0], { ...F5.elenco[1], nome: 'Mara', nucleo: 'Mara', genero: null }], F5.narracao).elenco.length === 2)
  checa('N4 papel que a narração cita não é fundido', () => m.fundirSinonimos(F5.elenco, 'Meet the millionaire. A young man asked him for advice.').elenco.length === 2)
  checa('N5 ele E ela na narração = duas pessoas', () => m.fundirSinonimos(F5.elenco, 'He bought a watch. She sold it.').elenco.length === 2)
  checa('N6 "the banana seller" num filme real sem personagem-fruta é gente', () => m.especieDoPersonagem({ nome: 'the banana seller', tipo: 'humano', nucleo: 'seller', canonica: 'the banana seller, an old man', origem: 'deterministica', genero: 'man', protagonista: true }, 'A documentary about the banana seller of the market', { look: 'photoreal' }) === null)
  checa('N7 "the fox hunter" é gente', () => m.especieDoPersonagem({ nome: 'the fox hunter', tipo: 'humano', nucleo: 'hunter', canonica: 'the fox hunter, a man', origem: 'deterministica', genero: 'man', protagonista: true }, 'the fox hunter rides at dawn', { look: 'animated3d', lookPhrase: LOOK3D }) === null)
  checa('N8 "Kevin is an office worker" (sem fruta) segue humano e com a ficha intacta', () => { const f = { ...F4.elenco[0], canonica: `Kevin, an office worker with short brown hair; ${DESENHO}` }; return m.fichaComEspecie(f, 'Kevin is an office worker who finds a secret', F4.style) === f })
  checa('N9 diorama COM gente no pedido ("tiny people walking") não é "sem gente"', () => m.pedidoSemGente('low-poly 3D diorama of a city block with tiny people walking', []) === false)
  checa('N10 com alguém no elenco nunca é "sem gente"', () => m.pedidoSemGente(textoDo(F2), [{ tipo: 'humano' }]) === false)
  checa('N11 pedido comum sem maquete não é "sem gente"', () => m.pedidoSemGente('A story about a lighthouse at night. Waves crash.', []) === false)
  checa('N12 "the city and young man" não come "city and" (palavra de ligação)', () => m.trocarApelidosNoPlano('Rain over the city and young man walks', [{ de: 'the young man', para: 'the millionaire' }]) === 'Rain over the city and young man walks')
  checa('N13 o plano que não cita o personagem não muda', () => m.descritorNoPlano('A wide shot of the office at night.', t4.descritores) === 'A wide shot of the office at night.')
  checa('N14 "Juno, a golden retriever" (bicho do pedido) é animal, com espécie', () => { const e = m.especieDoPersonagem({ nome: 'Juno', tipo: 'humano', nucleo: 'Juno', canonica: 'Juno, as written', origem: 'autor', genero: null, protagonista: true }, 'Juno, a golden dog with a red bandana, waits at the door', { look: 'photoreal' }); return e && e.especie === 'dog' })
  // [revisor 01/12] os cenários que passavam no guardião antigo — agora como negativos
  const humano = (nome, nucleo, canonica, extra = {}) => ({ nome, nucleo, tipo: 'humano', canonica, origem: 'deterministica', genero: null, protagonista: false, ...extra })
  const menino = humano('the boy', 'boy', 'the boy, a young boy', { protagonista: true, genero: 'man' })
  const homem = humano('the middle-aged man', 'man', 'the middle-aged man, a man in his forties', { genero: 'man' })
  const homemNeutro = humano('the man', 'man', 'the man, a man in a grey coat') // sem idade e sem gênero: só a guarda da língua decide
  const funde = (el, narr, vis = []) => m.fundirSinonimos(el, narr, vis).elenco.length
  checa('NR1 PT "O menino encontra uma chave… O pai sorri" não funde', () => funde([menino, homemNeutro], 'O menino encontra uma chave no sótão. O pai sorri e conta a história.') === 2)
  checa('NR2 ES "El niño encuentra una llave. Su padre sonríe." não funde', () => funde([menino, homemNeutro], 'El niño encuentra una llave. Su padre sonríe.') === 2)
  checa('NR3 "The boy… His dad smiles" não funde (outra pessoa na narração)', () => funde([menino, homem], 'The boy finds a key in the attic. His dad smiles at him.') === 2)
  checa('NR4 "He married his wife" + "the young woman" não funde (esposa; e gênero do pronome)', () => funde([F5.elenco[0], humano('the young woman', 'woman', 'the young woman, a woman', { genero: 'woman' })], 'Meet the youngest millionaire. He married his wife at twenty.') === 2)
  checa('NR5 "the detective" + "the suspect" (do autor) não funde', () => funde([{ ...humano('the detective', 'detective', 'the detective, a woman', { protagonista: true }), origem: 'autor' }, { ...humano('the suspect', 'suspect', 'the suspect, a man'), origem: 'autor' }], 'Someone is waiting in the corner. The case is cold.') === 2)
  checa('NR6 figurante: o visual mostra o protagonista E o "young man" juntos → não funde', () => funde(F5.elenco, F5.narracao, ['The millionaire watches as a shopkeeper hands a gleaming watch to a young man.']) === 2)
  checa('NR7 profissão nunca é apelido ("the shopkeeper" dos visuais)', () => funde([F5.elenco[0], humano('the shopkeeper', 'shopkeeper', 'the shopkeeper, a man in a grey apron')], F5.narracao) === 2)
  const real = { look: 'photoreal', lookPhrase: 'photorealistic' }, des = { look: 'animated3d', lookPhrase: LOOK3D }
  const esp = (nome, nucleo, canonica, pedido, st = real) => m.especieDoPersonagem(humano(nome, nucleo, canonica, { protagonista: true }), pedido, st)
  checa('NE1 "Bear Grylls" e "Tiger Woods" seguem gente', () => esp('Bear Grylls', 'Bear Grylls', 'Bear Grylls, a British adventurer', 'Bear Grylls climbs the cliff') === null && esp('Tiger Woods', 'Tiger Woods', 'Tiger Woods, a golfer', 'Tiger Woods swings') === null)
  checa('NE2 "the dog walker" é gente', () => esp('the dog walker', 'walker', 'the dog walker, a young woman', 'the dog walker crosses the park') === null)
  checa('NE3 "Sam was a dog trainer", "Sam, a dog trainer", "Lucas, the dog\'s owner", "A horse trainer named Jake" são gente', () => esp('Sam', 'Sam', 'Sam, as written', 'Sam was a dog trainer in Ohio.') === null && esp('Sam', 'Sam', 'Sam, as written', 'Sam, a dog trainer, wakes up.') === null && esp('Lucas', 'Lucas', 'Lucas, as written', "Lucas, the dog's owner, waits.") === null && esp('Jake', 'Jake', 'Jake, as written', 'A horse trainer named Jake rides at dawn.') === null)
  checa('NE4 "Maria is a wolf in sheep\'s clothing" e "Ana is a cat person" são gente', () => esp('Maria', 'Maria', 'Maria, as written', "Maria is a wolf in sheep's clothing.") === null && esp('Ana', 'Ana', 'Ana, as written', 'Ana is a cat person.') === null)
  checa('NE5 "the old witch", "the wizard", "the gentle giant", "Angel", "Dino" e "Tom, the robot engineer" seguem gente', () => [['the old witch', 'witch'], ['the wizard', 'wizard'], ['the gentle giant', 'giant']].every(([n, k]) => esp(n, k, n + ', an old woman', n + ' walks') === null) && esp('Angel', 'Angel', 'Angel, a nurse', 'Angel works nights') === null && esp('Dino', 'Dino', 'Dino, a boy', 'Dino runs home') === null && esp('Tom', 'Tom', 'Tom, the robot engineer, with grey hair', 'Tom builds machines') === null)
  checa('NE6 em DESENHO sem personagem-fruta: "the banana seller", "the Apple CEO", "the pizza chef", "the egg farmer", "Peach", "Cherry" são gente', () => [['the banana seller', 'seller'], ['the Apple CEO', 'ceo'], ['the pizza chef', 'chef'], ['the egg farmer', 'farmer']].every(([n, k]) => esp(n, k, n + ', a man', 'A cartoon about ' + n, des) === null) && esp('Peach', 'Peach', 'Peach, a young princess', 'Peach smiles', des) === null && esp('Cherry', 'Cherry', 'Cherry, a girl', 'Cherry waves', des) === null)
  checa('NE8 em DESENHO, nome próprio de criatura ("Dino") segue gente', () => esp('Dino', 'Dino', 'Dino, a boy', 'Dino runs home', des) === null)
  checa('NE9 em DESENHO, bruxa e gigante seguem gente (corpo de gente)', () => esp('the old witch', 'witch', 'the old witch, an old woman', 'the old witch walks', des) === null && esp('the gentle giant', 'giant', 'the gentle giant, a tall man', 'the gentle giant waves', des) === null)
  checa('NE7 "Kevin is a banana farmer… in his living room" é gente', () => esp('Kevin', 'Kevin', 'Kevin, as written', 'Kevin is a banana farmer who sits in his living room.') === null)
  const sem = (t, el = [], o = {}) => m.pedidoSemGente(t, el, o)
  checa('NS1 "tilt-shift de mercado", "isometric … you wake up", "product shot on a wrist", "miniature: tiny commuters" NÃO são sem gente', () => !sem('Tilt-shift video of a busy market') && !sem('Isometric animation of your morning routine: you wake up and brew coffee') && !sem('Product shot of a luxury watch on a wrist') && !sem('Miniature world: tiny commuters rush to work'))
  checa('NS2 "Diorama da Batalha de Waterloo, com Napoleão comandando as tropas" e "Maquete 3D… onde uma criança brinca" NÃO são sem gente', () => !sem('Diorama da Batalha de Waterloo, com Napoleão comandando as tropas') && !sem('Maquete 3D de um bairro onde uma criança brinca no parque'))
  checa('NS3 "low-poly diorama of a family dinner" e "the Titanic and its passengers" NÃO são sem gente', () => !sem('Low-poly diorama of a family dinner') && !sem('A diorama of the Titanic and its passengers'))
  checa('NS4 com a Estrela (foto do cliente) nunca é sem gente', () => !sem(textoDo(F2), [], { estrela: true }))
  // [revisor 01/12, bloqueio 3] o texto das fichas no plano é intocável
  const mil2 = { ...F5.elenco[0], canonica: 'the millionaire, a young man in a beige suit; ' + REAL_PHOTO }
  const t52 = m.travarElencoCanonico([mil2, F5.elenco[1]], { textoDoPedido: textoDo(F5), narracao: F5.narracao, style: F5.style })
  checa('NF1 a ficha do protagonista que diz "a young man" fica intacta no plano (só a ação troca)', () => { const q = aplica(t52, ['A young man boards the jet.' + CL(mil2.canonica)])[0]; return q.includes(CL(mil2.canonica)) && q.startsWith('The millionaire boards the jet.') })
  checa('NF2 a menção de Kevin dentro da ficha de OUTRO personagem não ganha descritor', () => { const outra = "the strawberry colleague, Kevin's best friend at the office"; const q = m.planoComElencoCanonico('A wide shot of the office.' + CL(outra), { descritores: t4.descritores, fichas: [outra] }); return q === 'A wide shot of the office.' + CL(outra) })
  checa('NF3 gente não ganha descritor ("The woman walks" fica igual)', () => m.travarElencoCanonico([humano('the woman', 'woman', 'the woman, a woman with red hair', { protagonista: true })], { textoDoPedido: 'a woman walks', narracao: 'A woman walks.', style: real }).descritores.length === 0)
  checa('NF4 com teto, o resultado inteiro (inclusive o apelido) nunca passa de 512', () => { const longo = ('a young man waits. ').repeat(26).slice(0, 510); return Array.from(m.planoComElencoCanonico(longo, { apelidos: t5.apelidos, max: 512 })).length <= 512 })
  // [revisor 01/12, volta 2] ficha de gente com bicho/coisa por perto, expressão, metáfora, mentor e bicho já tipado
  const deGente = (nome, nucleo, canonica) => m.fichaComEspecie(humano(nome, nucleo, canonica, { protagonista: true }), 'a short film', real)
  checa('NV1 a ficha de gente com bicho/coisa na cabeça segue gente (cowboy+horse, farmer+chickens, shepherd+dog, boy+dinosaur costume, pilot+robot, vendor+mangoes)', () => [
    ['the cowboy', 'cowboy', 'the cowboy, a rugged man riding a horse'], ['the farmer', 'farmer', 'the farmer, an old man feeding his chickens'], ['the shepherd', 'shepherd', 'the shepherd, an old man and his dog'],
    ['the boy', 'boy', 'the boy, a small boy in a dinosaur costume'], ['the pilot', 'pilot', 'the pilot, a man next to a robot'], ['the vendor', 'vendor', 'the vendor, a woman selling mangoes'],
  ].every(([n, k, c]) => { const f = deGente(n, k, c); return f.tipo === 'humano' && f.canonica === c }))
  checa('NV2 expressões em filme real seguem gente (black sheep, lone wolf, old fox, night owl, ugly duckling, cool cat)', () => [['the black sheep', 'sheep'], ['the lone wolf', 'wolf'], ['the old fox', 'fox'], ['the night owl', 'owl'], ['the ugly duckling', 'duckling'], ['the cool cat', 'cat']].every(([n, k]) => esp(n, k, n + ', a young man', 'A story about ' + n + ' of the family') === null))
  checa('NV3 metáfora com "with" segue gente ("a lion with a heart of gold", "a bear with a huge heart")', () => esp('Leo', 'Leo', 'Leo, as written', 'Leo was a lion with a heart of gold on the football field.') === null && esp('Bruno', 'Bruno', 'Bruno, as written', 'Bruno, a bear with a huge heart, coaches the team.') === null)
  checa('NV4 "His mentor was proud" / "He hired a lawyer" / "His coach never believed in him" não fundem o idoso dos visuais', () => ['Meet the youngest millionaire. His mentor was proud of him in the end.', 'Meet the youngest millionaire. He hired a lawyer in the spring.', 'Meet the youngest millionaire. His coach never believed in him at all.'].every((n) => funde([F5.elenco[0], humano('the elderly man', 'man', 'the elderly man, an elderly man with grey hair', { genero: 'man' })], n) === 2))
  checa('NV5 idade que contradiz não funde (sem palavra de outra pessoa: "An elderly man" × "youngest millionaire")', () => funde([F5.elenco[0], humano('the elderly man', 'man', 'the elderly man, an elderly man with grey hair', { genero: 'man' })], F5.narracao) === 2)
  checa('NV6 bicho já tipado não ganha descritor ("The dog chases" fica igual; "the dog is a small brown dog" fica igual)', () => { const dog = { nome: 'the dog', nucleo: 'dog', tipo: 'animal', canonica: 'the dog, a small brown dog with a red collar', origem: 'deterministica', genero: null, protagonista: true }; const t = m.travarElencoCanonico([dog], { textoDoPedido: 'a small brown dog', narracao: 'The dog runs.', style: real }); const p = 'The dog chases a ball. Recurring characters: the dog is a small brown dog with a red collar.'; return t.descritores.length === 0 && m.planoComElencoCanonico(p, { descritores: t.descritores, fichas: [dog.canonica] }) === p })
  checa('NV7 "Kevin is a …" no plano não ganha descritor colado', () => m.descritorNoPlano('Recurring characters: Kevin is a yellow banana.', t4.descritores) === 'Recurring characters: Kevin is a yellow banana.')
  // Idempotência e interruptor
  checa('I1 a trava inteira é idempotente (2ª passada não muda elenco nem planos)', () => { const t = m.travarElencoCanonico(t4.elenco, { textoDoPedido: textoDo(F4), narracao: F4.narracao, style: F4.style }); return t.trocas.length === 0 && JSON.stringify(t.elenco) === JSON.stringify(t4.elenco) && aplica(t4, p4).every((p, i) => p === p4[i]) })
  checa('I2 interruptor: "off" desliga; o commit nasce "public" (decisão do dono)', () => m.elencoCanonicoLigado('off') === false && m.elencoCanonicoLigado('public') === true && m.ELENCO_CANONICO_0112 === 'public')
  checa('I3 com teto, o descritor que não cabe não entra (o plano nunca passa de 512)', () => Array.from(m.planoComElencoCanonico('x'.repeat(505) + ' Kevin', { descritores: t4.descritores, max: 512 })).length <= 512)

  // Fiação na rota (texto): os 4 ganchos, na ordem, com o elenco certo
  const at = (s) => rota.indexOf(s)
  const h1 = at('KINEO-ELENCO-CANONICO-0112 (1/4)'), snap = at('    qualitySnapshot = { version: FILM_QUALITY_VERSION')
  const h2 = at('KINEO-ELENCO-CANONICO-0112 (2/4)'), ajuste = at('const c0112 = travarElencoCanonico(elencoDoAjuste,'), quem = at('const chamadaQuemAparece2511')
  const epoca = at('if (travaEstiloDaCena && travaEstiloDaCena.trocas.length > 0) { elencoDoAjuste.splice'), h3 = at('KINEO-ELENCO-CANONICO-0112 (3/4)'), romance = at('    // KINEO-DESENHO-LEO-0111 — desenho infantil: o ÚLTIMO toque antes do dry-run')
  const k4 = at('kling4Prompts[i] = promptDaCenaKling4(classicScenePrompts[i], styleAnchor, i, true, { contaDaCasa: contaDaCasaExata2511(user.email) })'), h4 = at('KINEO-ELENCO-CANONICO-0112 (4/4)'), snapshotK4 = at('const klingDeHoje2612 = [...kling4Prompts]')
  checa('R1 gancho 1 (espécie no elenco do pedido) antes do snapshot assinado, e refaz a ficha do protagonista', () => h1 > 0 && h1 < snap && /canonicoDoPedido0112[\s\S]{0,600}classicVisualPolicy\.character = fichaDoProtagonista\(personagemElenco\.elenco\)/.test(rota.slice(h1, snap)))
  checa('R2 gancho 2: a trava lê a narração e os visuais e troca o elenco NO LUGAR (splice), antes da leitura de quem aparece', () => h2 > 0 && ajuste > h2 && quem > ajuste && rota.slice(ajuste, quem).includes("narracao: scenes.map((s) => s.voiceover ?? '').join(' '), visuais: visuaisDoPlano15") && rota.slice(ajuste, quem).includes('elencoDoAjuste.splice(0, elencoDoAjuste.length, ...c0112.elenco)'))
  checa('R3 gancho 2 troca a ficha (trocarFichaNoPrompt + trocasDaFicha) e o apelido, com as fichas protegidas, nos prompts, nos visuais e no aiPrompt', () => rota.includes('planoComElencoCanonico(trocarFichaNoPrompt(t, pares0112), { apelidos: c0112.apelidos, fichas: fichas0112 })') && rota.includes('pares0112 = trocasDaFicha(c0112.trocas, styleAnchor)') && /classicScenePrompts\[i\] = prompts0112\[i\]/.test(rota) && /visuaisDoPlano15\[i\] = visuais0112\[i\]/.test(rota) && /sc\.aiPrompt = ai0112\[i\]/.test(rota))
  checa('R4 gancho 3 depois da última troca de ficha (trava de estilo da cena) e antes do desenho infantil, com descritores, sem gente (sem Estrela) e fichas protegidas', () => h3 > epoca && epoca > 0 && romance > h3 && rota.slice(h3, romance).includes('planoComElencoCanonico(antes0112, { apelidos: canonico0112?.apelidos ?? [], descritores: canonico0112?.descritores ?? [], semGente: semGente0112, fichas: fichasDoPlano0112 })') && rota.slice(h3, romance).includes('{ estrela: estrelaAtiva || !!estrelaFicha }'))
  checa('R5 gancho 4 depois do corte do Kling 4 e antes da cópia dos planos, com o teto KLING4_PROMPT_MAX', () => h4 > k4 && k4 > 0 && snapshotK4 > h4 && rota.slice(h4, snapshotK4).includes('max: KLING4_PROMPT_MAX, fichas: elencoDoAjuste.map((f) => f.canonica)'))
  checa('R6 o evento só leva contagens (nada de nome nem texto do cliente)', () => /name: EVENTO_ELENCO_CANONICO_0112[^\n]*metadata: \{ versao: ELENCO_CANONICO_0112_VERSAO, generation_id: generationId, engine: body\.engine, fundidos: [^\n]*cenas_mudadas: mudadas0112, dry_run: body\.dry_run === true \}/.test(rota))
  checa('R7 toda passada tem try/catch (erro = o de antes)', () => (rota.match(/KINEO-ELENCO-CANONICO-0112 \([1-4]\/4\) falhou|catch \{ classicScenePrompts\[i\] = antes0112 \}|catch \{ \/\* o plano fica como estava \*\/ \}/g) ?? []).length >= 4)
  return r
}

// ═══ Real ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
const real = carrega()
const base = checagens(real, rotaReal)
let ok = 0
const falhas = []
console.log('KINEO-ELENCO-CANONICO-0112 — módulo real + rota real')
for (const [n, c] of base) { if (c) { ok++; console.log('  ok  ' + n) } else { falhas.push(n); console.log('  FALHA ' + n) } }

// ═══ ANTES → DEPOIS (a prova pela leitura dos planos) ═══════════════════════════════════════════════════════════════════════
{
  const t5 = real.travarElencoCanonico(F5.elenco, { textoDoPedido: textoDo(F5), narracao: F5.narracao, style: F5.style })
  const t4 = real.travarElencoCanonico(F4.elenco, { textoDoPedido: textoDo(F4), narracao: F4.narracao, style: F4.style })
  const corta = (s) => (imprime ? s : s.length > 230 ? s.slice(0, 230) + '…' : s)
  const ap = (t, p) => { let o = p; for (const [de, para] of t.trocas) o = o.split(de).join(para); return real.planoComElencoCanonico(o, { apelidos: t.apelidos, descritores: t.descritores }) }
  console.log('\nANTES → DEPOIS')
  console.log(`  F5 elenco: ${F5.elenco.map((f) => f.nome).join(' + ')}  →  ${t5.elenco.map((f) => f.nome).join(' + ')}`)
  console.log(`  F5 plano 2 ANTES : ${corta(F5.planos[1])}\n  F5 plano 2 DEPOIS: ${corta(ap(t5, F5.planos[1]))}`)
  console.log(`  F4 fichas DEPOIS : ${t4.elenco.map((f) => `${f.nome} [${f.tipo}]`).join(' · ')}`)
  console.log(`  F4 plano 3 ANTES : ${corta(F4.planos[2].slice(F4.planos[2].indexOf('A tracking')))}\n  F4 plano 3 DEPOIS: ${corta(ap(t4, F4.planos[2]).slice(ap(t4, F4.planos[2]).indexOf('A tracking')))}`)
  console.log(`  F2 plano 1 ANTES : ${corta(F2.planos[0])}\n  F2 plano 1 DEPOIS: ${corta(real.planoComElencoCanonico(F2.planos[0], { semGente: real.pedidoSemGente(textoDo(F2), []) }))}`)
}

// ═══ MUTANTES — cada regra fica vermelha quando quebrada ═════════════════════════════════════════════════════════════════════
const MUTANTES = [
  ['M1 sem fusão de sinônimos', (s) => troca(s, "    apelidos.push({ de: limpa(f.nome), para: limpa(prot.nome), canonica: String(f.canonica ?? '') })\n    return false", '    return true'), null, /^F5\.[2-7]/],
  ['M2 sem espécie (quem não é gente segue humano)', (s) => troca(s, 'export function especieDoPersonagem(f: Ficha, textoDoPedido: string, style?: Estilo | null): EspecieDoPersonagem | null {', 'export function especieDoPersonagem(f: Ficha, textoDoPedido: string, style?: Estilo | null): EspecieDoPersonagem | null {\n  return null'), null, /^F4\.(1|2|3|4) /],
  ['M3 descritor não entra no plano', (s) => troca(s, '    for (const d of descritores) {\n      const resto', '    for (const d of descritores.slice(0, 0)) {\n      const resto'), null, /^F4\.(6|7|8) /],
  ['M4 pedido sem gente nunca reconhecido', (s) => troca(s, '  if (elenco.length > 0 || opts.estrela) return false', '  if (true) return false'), null, /^F2\.(1|2|3|4) /],
  ['M5 sem a guarda do plural ("they" funde)', (s) => troca(s, 'if (PLURAL_DE_GENTE_RE.test(narr) || (ele && ela))', 'if (ele && ela)'), null, /^N2 /],
  ['M5b fusão em qualquer língua', (s) => troca(s, "|| !narracaoEmIngles(narr)) return nada", ') return nada'), null, /^NR[12] /],
  ['M5c fusão de qualquer papel (profissão, do autor)', (s) => troca(s, " || (f.origem as string) !== 'deterministica' || !NUCLEO_GENERICO_RE.test(String(f.nucleo ?? ''))) return true", ') return true'), null, /^NR[57] /],
  ['M5d fusão mesmo com os dois no mesmo visual', (s) => troca(s, ' || visuais.some((v) => citaNoVisual(f, String(v ?? \'\')) && citaNoVisual(prot, String(v ?? \'\')))', ''), null, /^NR6 /],
  ['M5e espécie que não fecha a frase ("a dog trainer")', (s) => troca(s, 'const FECHO = "', 'const FECHO = "" && "'), null, /^NE[34] /],
  ['M5f nome próprio vira espécie ("Bear Grylls", "Dino")', (s) => troca(s, '  if (!nomeProprio(f)) {\n    const palavras', '  if (true) {\n    const palavras'), null, /^NE[158] /],
  ['M5g criaturas de corpo de gente voltam', (s) => troca(s, "ESPECIES_DA_FOLHA.criaturas.split('|').filter((c) => !CORPO_DE_GENTE.has(c)).join('|')", 'ESPECIES_DA_FOLHA.criaturas'), null, /^NE[59] /],
  ['M5h ficha no plano deixa de ser protegida', (s) => troca(s, "    if (!t.includes(c)) continue\n", '    continue\n'), null, /^NF[12] /],
  ['M5i sem gente aceita tilt-shift/miniature/product shot', (s) => troca(s, 'const MAQUETE_RE = /\\b(?:dioramas?|', 'const MAQUETE_RE = /\\b(?:tilt[- ]shift|miniatures?|isometric|product shot|dioramas?|'), null, /^NS1 /],
  ['M5j sem gente com Estrela', (s) => troca(s, '  if (elenco.length > 0 || opts.estrela) return false', '  if (elenco.length > 0) return false'), null, /^NS4 /],
  ['M5k cabeça de gente com bicho/coisa vira bicho', (s) => troca(troca(s, "const fichaM = cabeca.length >= 1 && cabeca.length <= 5 && !PESSOA_RE.test(cabeca.join(' ')) && ", 'const fichaM = cabeca.length >= 1 && (true || '), 'TRACO_RE.test(w))\n    ? new RegExp', 'TRACO_RE.test(w)))\n    ? new RegExp'), null, /^NV1 /],
  ['M5l idade que contradiz deixa de barrar a fusão', (s) => troca(s, '    if (idadeProt && idadeApelido && idadeProt !== idadeApelido) return true', ''), null, /^NV5 /],
  ['M5m metáfora com "with" volta a fechar a espécie', (s) => troca(s, 'heart|soul|mind|spirit|attitude', 'zzzz|zzzy|zzzx|zzzw|zzzv'), null, /^NV3 /],
  ['M5n bicho já tipado volta a ganhar descritor', (s) => troca(s, "|| !convertidos.has(f.nome)) return []", ') return []'), null, /^NV6 /],
  ['M5o expressão de bicho em filme real vira bicho', (s) => troca(s, '(filmeDesenhado(style) || !!doPedidoDe(k))', 'true'), null, /^NV2 /],
  ['M5p o gancho 2 esquece quem o gancho 1 converteu', (s) => troca(s, "else if (g.tipo !== 'humano') {", 'else if (false) {'), null, /^F4.12 /],
  ['M6 "its neighbors" conta como gente', (s) => troca(s, ".some((m) => !(/^neighbou?rs?$/iu.test(m[0]) &&", '.some((m) => !(false &&'), null, /^F2\.1 /],
  ['M6b "its passengers" deixa de ser gente', (s) => troca(s, ".some((m) => !(/^neighbou?rs?$/iu.test(m[0]) &&", '.some((m) => !(true &&'), null, /^NS3 /],
  ['M7 fruta vale sem personificação explícita', (s) => troca(s, 'const personificadoDoTipo = (texto: string, k: string) => PERSONIFICADO_RE.test(texto) ||', 'const personificadoDoTipo = (texto: string, k: string) => true ||'), null, /^(N6|NE6|NE7) /],
  ['M8 apelido come palavra de ligação', (s) => troca(s, "'(?:(?!(?:and|or|of|with|in|on|at|to|from|by|for|as|is|was|his|her|their|its)\\\\s)\\\\p{Ll}[\\\\p{Ll}-]*\\\\s+){0,2}?'", "'(?:\\\\p{Ll}[\\\\p{Ll}-]*\\\\s+){0,2}?'"), null, /^N12 /],
  ['M9 cláusula da ficha fundida fica no plano', (s) => troca(s, '    if (a.canonica) out = out.split(', '    if (false && a.canonica) out = out.split('), null, /^F5\.4 /],
  ['M10 o teto do Kling 4 é ignorado', (s) => troca(s, '  return cabe(out) ? out : antes\n', '  return out\n').replace('let out = cabe(comDescritor) ? comDescritor : cabe(comApelido) ? comApelido : antes', 'let out = comDescritor'), null, /^(I3|NF4) /],
  ['M11 rota sem o gancho 3 (planos da estrada clássica)', null, (r) => troca(r, 'try { classicScenePrompts[i] = planoComElencoCanonico(antes0112,', 'try { classicScenePrompts[i] = (antes0112,'), /^R4 /],
  ['M12 rota sem o teto no gancho 4', null, (r) => troca(r, 'semGente: semGente0112, max: KLING4_PROMPT_MAX, fichas', 'semGente: semGente0112, fichas'), /^R5 /],
  ['M13 rota: elencoDoAjuste sem a trava', null, (r) => troca(r, 'elencoDoAjuste.splice(0, elencoDoAjuste.length, ...c0112.elenco)', 'void 0'), /^R2 /],
  ['M14 rota: gancho 1 depois do snapshot', null, (r) => { const i = r.indexOf('    // KINEO-ELENCO-CANONICO-0112 (1/4)'); const j = r.indexOf('    // The founder may already have a subscription'); const bloco = r.slice(i, j); const sem = r.slice(0, i) + r.slice(j); const k = sem.indexOf('    const registrarStillAprovado'); return sem.slice(0, k) + bloco + sem.slice(k) }, /^R1 /],
]
console.log('\nMUTANTES')
let mordidos = 0
for (const [nome, mutarMod, mutarRota, esperado] of MUTANTES) {
  let res
  try { res = checagens(mutarMod ? carrega(mutarMod) : real, mutarRota ? mutarRota(rotaReal) : rotaReal) } catch (e) { console.log(`  FALHA ${nome}: o mutante não montou (${e.message})`); falhas.push(nome); continue }
  const caiu = res.filter(([n, c]) => !c).map(([n]) => n)
  const morde = caiu.some((n) => esperado.test(n))
  if (morde) { mordidos++; console.log(`  ok  ${nome} → vermelho em ${caiu.filter((n) => esperado.test(n)).map((n) => n.split(' ')[0]).join(', ')}`) }
  else { falhas.push(nome); console.log(`  FALHA ${nome}: o guardião não mordeu (caíram: ${caiu.map((n) => n.split(' ')[0]).join(', ') || 'nenhum'})`) }
}
console.log(`\n${ok}/${base.length} checagens · ${mordidos}/${MUTANTES.length} mutantes mordidos`)
if (falhas.length) { console.log('VERMELHO:\n  ' + falhas.join('\n  ')); process.exit(1) }
console.log('VERDE')
