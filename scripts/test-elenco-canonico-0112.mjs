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
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const lf = (t) => String(t).replace(/\r\n/g, '\n')
const MOD = 'lib/cinematic/elencoCanonico0112.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts'
const rotaReal = lf(fs.readFileSync(ROTA, 'utf8'))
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
  const aplica = (trava, planos, extra = {}) => planos.map((p) => { let o = p; for (const [de, para] of trava.trocas) o = o.split(de).join(para); return m.planoComElencoCanonico(o, { apelidos: trava.apelidos, descritores: trava.descritores, ...extra }) })

  // F5 — uma ficha por personagem
  const t5 = m.travarElencoCanonico(F5.elenco, { textoDoPedido: textoDo(F5), narracao: F5.narracao, style: F5.style })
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
  checa('N2 narração com "they" não funde', () => m.fundirSinonimos(F5.elenco, 'Meet the youngest millionaire. They bought a jet together.').elenco.length === 2)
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
  // Idempotência e interruptor
  checa('I1 a trava inteira é idempotente (2ª passada não muda elenco nem planos)', () => { const t = m.travarElencoCanonico(t4.elenco, { textoDoPedido: textoDo(F4), narracao: F4.narracao, style: F4.style }); return t.trocas.length === 0 && JSON.stringify(t.elenco) === JSON.stringify(t4.elenco) && aplica(t4, p4).every((p, i) => p === p4[i]) })
  checa('I2 interruptor: "off" desliga; o commit nasce "public" (decisão do dono)', () => m.elencoCanonicoLigado('off') === false && m.elencoCanonicoLigado('public') === true && m.ELENCO_CANONICO_0112 === 'public')
  checa('I3 com teto, o descritor que não cabe não entra (o plano nunca passa de 512)', () => Array.from(m.planoComElencoCanonico('x'.repeat(505) + ' Kevin', { descritores: t4.descritores, max: 512 })).length <= 512)

  // Fiação na rota (texto): os 4 ganchos, na ordem, com o elenco certo
  const at = (s) => rota.indexOf(s)
  const h1 = at('KINEO-ELENCO-CANONICO-0112 (1/4)'), snap = at('    qualitySnapshot = { version: FILM_QUALITY_VERSION')
  const h2 = at('KINEO-ELENCO-CANONICO-0112 (2/4)'), ajuste = at('const elencoDoAjuste = canonico0112 ? canonico0112.elenco : elencoDoAjusteBase0112'), quem = at('const chamadaQuemAparece2511')
  const epoca = at("} catch (e) { console.warn('[cinematic] KINEO-ELENCO-EPOCA falhou"), h3 = at('KINEO-ELENCO-CANONICO-0112 (3/4)'), romance = at('if (romanceAdulto.ativo) { // KINEO-ROMANCE-ADULTO-2026-10-13')
  const k4 = at('kling4Prompts[i] = promptDaCenaKling4(classicScenePrompts[i], styleAnchor, i, true)'), h4 = at('KINEO-ELENCO-CANONICO-0112 (4/4)'), timing = at('const kling4Timing: {')
  checa('R1 gancho 1 (espécie no elenco do pedido) antes do snapshot assinado, e refaz a ficha do protagonista', () => h1 > 0 && h1 < snap && /canonicoDoPedido0112[\s\S]{0,600}classicVisualPolicy\.character = fichaDoProtagonista\(personagemElenco\.elenco\)/.test(rota.slice(h1, snap)))
  checa('R2 gancho 2: elencoDoAjuste sai da trava (com a narração das cenas) antes da leitura de quem aparece', () => h2 > 0 && ajuste > h2 && quem > ajuste && rota.slice(h2, ajuste).includes("narracao: scenes.map((s) => s.voiceover ?? '').join(' ')"))
  checa('R3 gancho 2 troca a ficha antiga e o apelido nos prompts já escritos, nos visuais e no aiPrompt', () => /for \(let i = 0; i < classicScenePrompts\.length; i\+\+\) classicScenePrompts\[i\] = troca0112/.test(rota) && /visuaisDoPlano15\[i\] = troca0112\(v\)/.test(rota) && /sc\.aiPrompt = troca0112\(sc\.aiPrompt\)/.test(rota))
  checa('R4 gancho 3 depois da época e antes da moderação do romance, com descritores e sem gente', () => h3 > epoca && epoca > 0 && romance > h3 && /planoComElencoCanonico\(antes0112, \{ apelidos: canonico0112\?\.apelidos \?\? \[\], descritores: canonico0112\?\.descritores \?\? \[\], semGente: semGente0112 \}\)/.test(rota))
  checa('R5 gancho 4 depois do corte do Kling 4 e antes do timing, com o teto KLING4_PROMPT_MAX', () => h4 > k4 && k4 > 0 && timing > h4 && rota.slice(h4, timing).includes('max: KLING4_PROMPT_MAX'))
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
  ['M1 sem fusão de sinônimos', (s) => troca(s, '    apelidos.push({ de: limpa(f.nome), para: limpa(prot.nome), canonica: String(f.canonica ?? \'\') })\n    return false', '    return true'), null, /^F5\.[2-7]/],
  ['M2 sem espécie (quem não é gente segue humano)', (s) => troca(s, 'export function especieDoPersonagem(f: Ficha, textoDoPedido: string, style?: Estilo | null): EspecieDoPersonagem | null {', 'export function especieDoPersonagem(f: Ficha, textoDoPedido: string, style?: Estilo | null): EspecieDoPersonagem | null {\n  return null'), null, /^F4\.(1|2|3|4) /],
  ['M3 descritor não entra no plano', (s) => troca(s, '  let out = String(plano ?? \'\')\n  for (const d of descritores) {', '  let out = String(plano ?? \'\')\n  for (const d of descritores.slice(0, 0)) {'), null, /^F4\.(6|7|8) /],
  ['M4 pedido sem gente nunca reconhecido', (s) => troca(s, '  if (elenco.length > 0) return false\n', '  if (elenco.length >= 0) return false\n'), null, /^F2\.(1|2|3|4) /],
  ['M5 sem a guarda do plural ("they" funde)', (s) => troca(s, 'if (PLURAL_DE_GENTE_RE.test(narr) || (ELE_RE.test(narr) && ELA_RE.test(narr)))', 'if (ELE_RE.test(narr) && ELA_RE.test(narr))'), null, /^N2 /],
  ['M6 "its neighbors" conta como gente', (s) => troca(s, '.some((m) => !/(?<![\\p{L}])its\\s+$/iu.test(', '.some((m) => !/(?!)/iu.test('), null, /^F2\.1 /],
  ['M7 fruta vale mesmo em filme real sem personagem-fruta', (s) => troca(s, 'const coisaPode = PERSONIFICADO_RE.test(texto) || filmeDesenhado(style)', 'const coisaPode = true'), null, /^N6 /],
  ['M8 apelido come palavra de ligação', (s) => troca(s, "'(?:(?!(?:and|or|of|with|in|on|at|to|from|by|for|as|is|was|his|her|their|its)\\\\s)\\\\p{Ll}[\\\\p{Ll}-]*\\\\s+){0,2}?'", "'(?:\\\\p{Ll}[\\\\p{Ll}-]*\\\\s+){0,2}?'"), null, /^N12 /],
  ['M9 cláusula da ficha fundida fica no plano', (s) => troca(s, '    if (a.canonica) out = out.split(', '    if (false && a.canonica) out = out.split('), null, /^F5\.4 /],
  ['M10 o teto do Kling 4 é ignorado', (s) => troca(s, "  if (typeof args.max !== 'number' || Array.from(comDescritor).length <= args.max) out = comDescritor", '  out = comDescritor'), null, /^I3 /],
  ['M11 rota sem o gancho 3 (planos da estrada clássica)', null, (r) => troca(r, 'try { classicScenePrompts[i] = planoComElencoCanonico(antes0112,', 'try { classicScenePrompts[i] = (antes0112,'), /^R4 /],
  ['M12 rota sem o teto no gancho 4', null, (r) => troca(r, 'semGente: semGente0112, max: KLING4_PROMPT_MAX })', 'semGente: semGente0112 })'), /^R5 /],
  ['M13 rota: elencoDoAjuste sem a trava', null, (r) => troca(r, 'const elencoDoAjuste = canonico0112 ? canonico0112.elenco : elencoDoAjusteBase0112', 'const elencoDoAjuste = elencoDoAjusteBase0112'), /^R2 /],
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
