// KINEO-ESPECIE-DO-BICHO-0212 — guardião da ESPÉCIE DO BICHO lida da ideia do cliente.
// Prova OFFLINE (sem fal, sem OpenAI, sem banco, sem gasto), EXECUTANDO os módulos reais transpilados (lib/cinematic/especieDoBicho0212.ts e
// lib/cinematic/elencoCanonico0112.ts) com a FORMA REAL do filme de teste T3 (generation d87c98fd, 02/12, filme grátis de 15 s, look animated3d),
// lida no banco (cinematic_character_sheet: elenco [{Flippy, humano, autor}]; cinematic_submission_claim: a ficha
// "Flippy, 's big find, exactly as the author wrote; appearance anchors: young, short orange, clean-shaven, orange skin; drawn in the film's own look …"):
//   ideia  "Flippy, a little adventurous fish, discovers a colorful coral reef with his fish friends."
//   roteiro (o nosso escritor tirou o "fish"): "Flippy's big find — a secret coral reef adventure awaits. …"
//   → o filme mostrou uma raposa laranja nadando. A trava do elenco canônico lia a ideia, mas "fish" não estava nas listas da casa.
// Prova: o defeito ANTES (interruptor 'off'), o conserto DEPOIS (ficha de peixe, sem âncora de gente, descritor nos planos, nas duas passadas da rota),
// as variantes positivas (EN/PT/ES, raça, "named", "the <bicho> <verbo>", dois personagens), os negativos (título, gente real, metáfora, cenário,
// marca, palavra composta, duas espécies), a fiação (o gancho 1 da rota lê a ideia do cliente) e MUTANTES que deixam cada regra vermelha.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const lf = (t) => String(t).replace(/\r\n/g, '\n')
const MOD = 'lib/cinematic/especieDoBicho0212.ts'
const CANON = 'lib/cinematic/elencoCanonico0112.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts'
const rotaReal = lf(fs.readFileSync(ROTA, 'utf8'))
const canonReal = lf(fs.readFileSync(CANON, 'utf8'))
const carrega = (mutarMod = null, mutarCanon = null) => {
  const L = createOfflineLoader({ globals: {}, source: (rel, text) => {
    const r = rel.replace(/\\/g, '/')
    if (mutarMod && r.endsWith(MOD)) return mutarMod(lf(text))
    if (mutarCanon && r.endsWith(CANON)) return mutarCanon(lf(text))
    return text
  } })
  return { eb: L(MOD), ec: L(CANON), es: L('lib/cinematic/elencoSemantico.ts') }
}
const troca = (src, de, para) => { if (!src.includes(de)) throw new Error('mutante: trecho ausente — ' + de.slice(0, 80)); return src.replace(de, para) }

// ═══ A forma REAL do T3 ═══════════════════════════════════════════════════════════════════════════════════════════════════
const LOOK3D = 'stylized 3D animated film look, soft rounded shapes, bright saturated colors, not photorealistic'
const DESENHO = `drawn in the film's own look (${LOOK3D}), the same character design in every scene`
const STYLE = { look: 'animated3d', lookPhrase: LOOK3D }
const IDEIA = 'Flippy, a little adventurous fish, discovers a colorful coral reef with his fish friends.'
const ROTEIRO = "Flippy's big find — a secret coral reef adventure awaits. This reef... bursts with colors never seen before. Fish here... swim in perfect, dazzling harmony. Flippy's discovery? These brilliant colors... guide fish safely through the ocean."
const PEDIDO = `${IDEIA}\n${ROTEIRO}` // o que a rota passa: `${pedidoDoCliente ?? ''}\n${prompt}`
const FICHA_T3 = { nome: 'Flippy', nucleo: 'Flippy', tipo: 'humano', origem: 'autor', protagonista: true, genero: null, canonica: `Flippy, 's big find, exactly as the author wrote; appearance anchors: young, short orange, clean-shaven, orange skin; ${DESENHO}` }
const CL = (c) => ` The same main character appears in this scene, consistent design: ${c}.`
const PLANOS_T3 = [
  `Film visual medium: ${LOOK3D}. Medium shot, slow push-in. A secret coral reef glows in turquoise water as Flippy darts between the corals.` + CL(FICHA_T3.canonica),
  `Film visual medium: ${LOOK3D}. Wide shot. Schools of tiny fish swim in dazzling harmony around the reef.`,
  `Film visual medium: ${LOOK3D}. Close-up. Flippy looks at the brilliant colors guiding the fish safely through the ocean.` + CL(FICHA_T3.canonica),
]
const humano = (nome, extra = '') => ({ nome, nucleo: nome, tipo: 'humano', origem: 'autor', protagonista: true, genero: null, canonica: `${nome}, exactly as the author wrote${extra}; ${DESENHO}` })

// ═══ As checagens (rodam nos módulos reais e em cada mutante) ════════════════════════════════════════════════════════════
function checagens({ eb, ec, es }, rota, canon) {
  const r = []
  const checa = (n, f) => { let c = false; try { c = !!f() } catch { c = false } r.push([n, c]) }
  const esp = (nome, texto) => eb.especieDoBichoNaIdeia(nome, texto)?.especie ?? null
  const trava = (fichas, texto) => ec.travarElencoCanonico(fichas, { textoDoPedido: texto, narracao: null, style: STYLE })
  // emula a rota: gancho 1 (sem narração) troca a ficha no prompt; gancho 2 (com a narração) dá o descritor; gancho 3 põe o descritor em todo plano
  const rota2 = (fichas, texto, planos) => {
    const g1 = trava(fichas, texto)
    const g2 = ec.travarElencoCanonico(g1.elenco, { textoDoPedido: texto, narracao: ROTEIRO, style: STYLE })
    const out = planos.map((p) => { let o = p; for (const [de, para] of g1.trocas) o = o.split(de).join(para); return ec.planoComElencoCanonico(o, { apelidos: g2.apelidos, descritores: g2.descritores, fichas: g2.elenco.map((f) => f.canonica) }) })
    return { g1, g2, out }
  }

  // T3 — o caso real
  checa('T0 o trecho do leitor do elenco é o lixo do possessivo ("\'s big find") — a ficha do banco se explica', () => es.trechoDaPessoa({ name: 'Flippy', role_text: "Flippy's big find", age_text: null }, ROTEIRO) === "'s big find")
  checa('T0b com a camada DESLIGADA a ideia não diz espécie (o defeito: "fish" fora das listas)', () => eb.especieDoBichoNaIdeia('Flippy', PEDIDO, 'off') === null)
  checa('T1 a ideia diz: Flippy é um peixe (adjetivos "little", "adventurous")', () => { const x = eb.especieDoBichoNaIdeia('Flippy', PEDIDO); return x && x.especie === 'fish' && x.forma === 'en_aposto' && x.adjetivos.includes('little') })
  const { g1, g2, out } = rota2([FICHA_T3], PEDIDO, PLANOS_T3)
  const flippy = g1.elenco[0]
  checa('T2 DEPOIS: a ficha do Flippy é de BICHO (tipo animal), sem gênero de gente', () => flippy.tipo === 'animal' && flippy.genero === null)
  checa('T3 a ficha começa "Flippy, a little 3D fish, with true fish anatomy"', () => flippy.canonica.startsWith('Flippy, a little 3D fish, with true fish anatomy'))
  checa('T4 sai o lixo e saem as âncoras de gente ("\'s big find", clean-shaven, pele)', () => !/'s big find|clean-shaven|skin|exactly as the author wrote/.test(flippy.canonica))
  checa('T5 a linha de estilo do filme fica', () => flippy.canonica.includes(DESENHO))
  checa('T6 o relato da trava diz a espécie "fish"', () => g1.trocas.length === 1 && g1.relato.especies.includes('fish'))
  checa('T7 o gancho 2 (elenco já convertido) ainda dá o descritor "Flippy, a little 3D fish"', () => g2.trocas.length === 0 && g2.descritores.some((d) => d.descritor === 'Flippy, a little 3D fish'))
  checa('T8 os planos 1 e 3 (que citam Flippy) dizem o peixe; nenhum plano tem a ficha de gente', () => [0, 2].every((i) => out[i].includes('Flippy, a little 3D fish')) && out.every((p) => !/'s big find|clean-shaven|orange skin/.test(p)))
  checa('T9 o plano sem Flippy (cardume) não ganha descritor', () => !out[1].includes('Flippy'))
  checa('T10 ANTES (a ficha do banco) a ficha era de gente (o defeito reproduzido)', () => FICHA_T3.tipo === 'humano' && /clean-shaven/.test(PLANOS_T3[0]))
  checa('T11 idempotente: a ficha convertida passada de novo fica igual', () => ec.fichaComEspecie(flippy, PEDIDO, STYLE).canonica === flippy.canonica)

  // Positivos
  checa('P1 "Max, a golden retriever," → retriever dog, com "golden"', () => { const f = trava([humano('Max')], 'Max, a golden retriever, finds a bone.').elenco[0]; return f.tipo === 'animal' && /^Max, a golden 3D retriever dog, with true retriever dog anatomy/.test(f.canonica) })
  checa('P2 "Luna the owl watches the forest" → owl (verbo de conto fecha)', () => esp('Luna', 'Luna the owl watches the forest.') === 'owl')
  checa('P3 "A shark named Bruce guards the reef" → shark', () => esp('Bruce', 'A shark named Bruce guards the reef.') === 'shark')
  checa('P4 PT "Flippy, um peixinho aventureiro, descobre" → fish', () => esp('Flippy', 'Flippy, um peixinho aventureiro, descobre um recife colorido.') === 'fish')
  checa('P5 PT "um peixe chamado Flippy" → fish', () => esp('Flippy', 'Um peixe chamado Flippy descobre um recife.') === 'fish')
  checa('P6 ES "un pez llamado Flippy" e "Flippy, un pececito aventurero," → fish', () => esp('Flippy', 'Un pez llamado Flippy descubre un arrecife.') === 'fish' && esp('Flippy', 'Flippy, un pececito aventurero, nada.') === 'fish')
  checa('P7 PT "Bolota, o cachorrinho, corre" → dog', () => esp('Bolota', 'Bolota, o cachorrinho, corre no parque.') === 'dog')
  checa('P8 dois personagens, cada um com a sua espécie (peixe e tubarão)', () => { const t = trava([humano('Flippy'), { ...humano('Bruce'), protagonista: false }], 'Flippy, a little fish, and Bruce, a friendly shark, explore the reef.'); return t.elenco[0].tipo === 'animal' && /^Flippy, a little 3D fish/.test(t.elenco[0].canonica) && t.elenco[1].tipo === 'animal' && /^Bruce, a 3D shark/.test(t.elenco[1].canonica) })
  checa('P9 ficha de bicho SEM espécie (o leitor leu só "animal") ganha a espécie da ideia', () => { const f = { nome: 'Flippy', nucleo: 'Flippy', tipo: 'animal', origem: 'deterministica', protagonista: true, genero: null, canonica: 'Flippy, a small sky blue animal with big round eyes' }; return /^Flippy, a little 3D fish, with true fish anatomy/.test(trava([f], IDEIA).elenco[0].canonica) })
  checa('P10 o PT da ideia com o roteiro em inglês (a rota junta os dois) também vale', () => trava([FICHA_T3], `Flippy, um peixinho aventureiro, descobre um recife.\n${ROTEIRO}`).elenco[0].tipo === 'animal')
  checa('P11 "a story about Flippy, a little fish," continua valendo (about fica fora da guarda da preposição)', () => esp('Flippy', 'A story about Flippy, a little fish, and his reef.') === 'fish')

  // Negativos — na dúvida, nada (a ficha de hoje, byte a byte)
  const igual = (f, texto) => { const t = trava([f], texto); return t.trocas.length === 0 && t.elenco[0].canonica === f.canonica && t.elenco[0].tipo === f.tipo }
  checa('N1 título: "The Lion King facts" com Leo segue gente', () => igual(humano('Leo'), 'The Lion King facts: Leo watches the savanna.') && esp('Leo', 'The Lion King facts: Leo watches.') === null)
  checa('N2 "Finding Nemo, the fish movie" (título) não vira peixe', () => esp('Nemo', 'Finding Nemo, the fish movie everyone loves.') === null && igual(humano('Nemo'), 'Finding Nemo, the fish movie everyone loves.'))
  checa('N3 gente real: "Phelps, the human fish," não vira peixe', () => esp('Phelps', 'Phelps, the human fish, wins gold.') === null && igual(humano('Phelps'), 'Phelps, the human fish, wins gold.'))
  checa('N4 gente real de nome completo ("Michael Phelps, a fish") nunca', () => esp('Michael Phelps', 'Michael Phelps, a fish, wins gold.') === null)
  checa('N5 metáfora: "Tony the shark negotiates the deal" (verbo fora da lista) segue gente', () => esp('Tony', 'Tony the shark negotiates the deal.') === null)
  checa('N6 idioma: "Carl, a loan shark," / "Ana, a big fish," / "Bea, an early bird," seguem gente', () => esp('Carl', 'Carl, a loan shark, knocks.') === null && esp('Ana', 'Ana, a big fish, runs the firm.') === null && esp('Bea', 'Bea, an early bird, jogs.') === null)
  checa('N7 cenário: "Tom watches the fish swim" (fish sem nome) não muda o Tom', () => esp('Tom', 'Tom watches the fish swim in the reef.') === null && igual(humano('Tom'), 'Tom watches the fish swim in the reef.'))
  checa('N8 marca, título ou apelido com maiúscula ("Kevin, the Fish King," e "Kevin, the Shark,") segue gente', () => esp('Kevin', 'Kevin, the Fish King, rules the market.') === null && esp('Kevin', 'Kevin, the Shark, rules the gym.') === null)
  checa('N9 palavra composta: "Pedro, um cachorro-quente" nunca vira cachorro', () => esp('Pedro', 'Pedro, um cachorro-quente famoso, vende.') === null)
  checa('N10 duas espécies para o mesmo nome = dúvida = nada', () => esp('Flippy', 'Flippy, a little fish, swims. Later Flippy, a shark, bites.') === null)
  checa('N11 "Sam, a shark trainer," (a espécie não fecha) segue gente', () => esp('Sam', 'Sam, a shark trainer, feeds the tank.') === null)
  checa('N12 "Joao, a fish in water," (metáfora sem fecho) segue gente', () => esp('Joao', 'Joao, a fish in water, swims fast.') === null)
  checa('N13 gíria PT "Maria, uma gata," nunca vira gato', () => esp('Maria', 'Maria, uma gata, chega na festa.') === null)
  checa('N14 papel sem nome próprio ("the boss") não é lido aqui', () => esp('the boss', 'the boss, a shark, yells.') === null)
  checa('N15 ficha de bicho que já diz a espécie fica ("a young dog")', () => { const f = { nome: 'Flippy', nucleo: 'Flippy', tipo: 'animal', origem: 'deterministica', protagonista: true, genero: null, canonica: 'Flippy, a young dog with realistic dog anatomy' }; return igual(f, IDEIA) })
  checa('N16 ficha de bicho do AUTOR fica', () => { const f = { nome: 'Flippy', nucleo: 'Flippy', tipo: 'animal', origem: 'autor', protagonista: true, genero: null, canonica: 'Flippy, exactly as the author wrote: "my little buddy"' }; return igual(f, IDEIA) })
  checa('N17 a ideia sem espécie ("Flippy discovers a reef") deixa a ficha do T3 como está', () => igual(FICHA_T3, `Flippy discovers a colorful coral reef.\n${ROTEIRO}`))
  checa('N18 nunca põe gente: nenhuma ficha convertida é humano', () => [g1.elenco, g2.elenco].flat().every((f) => f.tipo !== 'humano'))
  checa('N19 interruptor: \'off\' devolve null', () => eb.especieDoBichoNaIdeia('Flippy', IDEIA, 'off') === null && eb.especieDoBichoLigada('off') === false && eb.ESPECIE_DO_BICHO_0212 === 'public')
  // volta 1 [revisão Gemini 02/12] — os 2 BLOQUEIA reproduzidos
  checa('N20 adjetivo com maiúscula: "Tony, a Wall Street shark," segue gente', () => esp('Tony', 'Tony, a Wall Street shark, closes the deal.') === null && igual(humano('Tony'), 'Tony, a Wall Street shark, closes the deal.'))
  checa('N21 "Mark, a Detroit lion," segue gente', () => esp('Mark', 'Mark, a Detroit lion, scores again.') === null)
  checa('N22 nome depois de preposição: "Beside Anna, a stray dog… barked" não faz da Anna um cão', () => esp('Anna', 'Beside Anna, a stray dog wearing a red collar barked.') === null && esp('Anna', 'Ao lado de Anna, um cachorro de rua latiu.') === null)
  checa('N23 ficha que já diz gente ("a 28-year-old woman") nunca vira bicho', () => igual({ nome: 'Anna', nucleo: 'Anna', tipo: 'humano', origem: 'deterministica', protagonista: true, genero: 'female', canonica: 'Anna, a 28-year-old woman with short brown hair' }, 'Anna, a little fish, swims at the door.'))
  checa('N24 o caso do revisor na trava inteira: "Beside Anna, a stray dog…" deixa a ficha da Anna como está', () => igual({ nome: 'Anna', nucleo: 'Anna', tipo: 'humano', origem: 'deterministica', protagonista: true, genero: 'female', canonica: 'Anna, a 28-year-old woman with short brown hair' }, 'Beside Anna, a stray dog wearing a red collar barked.'))

  // As listas: as espécies novas são disjuntas das listas da casa (as fichas de antes não mudam de tipo)
  const lista = (nome) => { const m = new RegExp(`const ${nome} = '([^']+)'`).exec(canon); return m ? m[1].split('|') : null }
  checa('L1 as espécies novas não estão nas listas da casa (bichos, criaturas, coisas)', () => { const coisas = lista('COISAS'); const folha = lf(fs.readFileSync('lib/cinematic/folhaDePersonagem.ts', 'utf8')); const casa = new Set([...(coisas ?? []), ...(/const ANIMAIS = '([^']+)'/.exec(folha)?.[1] ?? '').split('|'), ...(/const CRIATURAS = '([^']+)'/.exec(folha)?.[1] ?? '').split('|')]); return coisas && casa.size > 100 && eb.ESPECIES_NOVAS_0212.every((k) => !casa.has(k)) })
  checa('L2 bichoNovo0212 só diz sim às novas ("fish" sim; "dog" e "dragon" seguem as listas da casa)', () => eb.bichoNovo0212('fish') && !eb.bichoNovo0212('dog') && !eb.bichoNovo0212('dragon'))

  // Fiação
  checa('R1 a trava importa a camada nova e a usa como última fonte (d)', () => canon.includes("from '@/lib/cinematic/especieDoBicho0212'") && /\/\/ d\) KINEO-ESPECIE-DO-BICHO-0212[\s\S]{0,900}especieDoBichoNaIdeia\(semArtigo\(f\.nome\), texto\)/.test(canon))
  checa('R2 a rota: pedidoDoCliente é a ideia da tela (original_idea) ou o pedido escrito (modo IA)', () => rota.includes("const pedidoDoCliente = typeof body.original_idea === 'string' && body.original_idea.trim() ? body.original_idea : isSeriesContinuationPrompt(intake.text) ? null : intake.text"))
  checa('R3 a rota: o gancho 1 da trava lê a ideia + o roteiro', () => /travarElencoCanonico\(personagemElenco\.elenco, \{ textoDoPedido: `\$\{pedidoDoCliente \?\? ''\}\n\$\{prompt\}`, narracao: null/.test(rota))
  checa('R4 a rota: o gancho 2 da trava lê a ideia + o roteiro e põe o descritor nos planos', () => /travarElencoCanonico\(elencoDoAjuste, \{ textoDoPedido: `\$\{pedidoDoCliente \?\? ''\}\n\$\{prompt\}`/.test(rota) && rota.includes('descritores: canonico0112?.descritores ?? []'))
  return r
}

// ═══ Execução ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
const real = carrega()
const base = checagens(real, rotaReal, canonReal)
let ok = 0
const falhas = []
for (const [n, c] of base) { if (c) ok++; else falhas.push(n); console.log(`  ${c ? 'ok ' : 'FALHA'} ${n}`) }

const MUTANTES = [
  ['M1 a trava sem a fonte (d)', null, (s) => troca(s, '  if (nomeProprio(f) && !fichaDizGente0212) {\n    const x = especieDoBichoNaIdeia(semArtigo(f.nome), texto)', '  if (false) {\n    const x = especieDoBichoNaIdeia(semArtigo(f.nome), texto)'), /^(T2|T3|P1) /],
  ['M2 "fish" vira criatura (tipoDoSer sem as espécies novas)', null, (s) => troca(s, ' || bichoNovo0212(k) /*', ' || false /*'), /^(T2|T3) /],
  ['M3 a camada desligada por padrão', (s) => troca(s, "export const ESPECIE_DO_BICHO_0212: ModoEspecieDoBicho0212 = 'public'", "export const ESPECIE_DO_BICHO_0212: ModoEspecieDoBicho0212 = 'off'"), null, /^(T1|P3|N19) /],
  ['M4 sem o fecho da frase ("a shark trainer" vira tubarão)', (s) => troca(s, 'const FECHO_EN = "(?=', 'const FECHO_EN = "(?:)" || "(?='), null, /^N11 /],
  ['M5 sem as expressões idiomáticas', (s) => troca(s, 'const idiomatica = (adjs: string, kind: string) => {', 'const idiomatica = (adjs: string, kind: string) => { return false;'), null, /^N6 /],
  ['M6 sem o adjetivo de gente ("the human fish")', (s) => troca(s, '      if (lista.some((a) => ADJ_DE_GENTE_RE.test(a))) return null\n', ''), null, /^N3 /],
  ['M7 espécie com maiúscula vale (título/marca)', (s) => troca(s, "      if (!palavra || palavra !== palavra.toLowerCase()) return null", '      if (!palavra) return null'), null, /^N8 /],
  ['M8 duas espécies: vale a primeira', (s) => troca(s, '  if (new Set(achados.map((a) => a.especie)).size > 1) return null', ''), null, /^N10 /],
  ['M9 nome completo de gente real vale', (s) => troca(s, "  if (!/^\\p{Lu}[\\p{L}'’-]{1,30}$/u.test(n)) return null", "  if (!n) return null"), null, /^N4 /],
  ['M10 "the <bicho>" com qualquer verbo', (s) => troca(s, "|\\\\s+(?:${VERBO_DE_CONTO})(?![\\\\p{L}]))", "|\\\\s+\\\\p{Ll}+)"), null, /^N5 /],
  ['M11 "the <bicho>" sem verbo nenhum', (s) => troca(s, "|\\\\s+(?:${VERBO_DE_CONTO})(?![\\\\p{L}]))", ")"), null, /^P2 /],
  ['M13 ficha de bicho que já diz a espécie é trocada', null, (s) => troca(s, " || TIPO_RE.test(cabeca0212) || temEspecieNaFrase0212(cabeca0212)) return f", ') return f'), /^N15 /],
  ['M14 ficha de bicho do autor é trocada', null, (s) => troca(s, "    if (f.origem === 'autor' || !nomeProprio(f) ||", '    if (!nomeProprio(f) ||'), /^N16 /],
  ['M15 bicho sem espécie fica sem a espécie (gate antigo)', null, (s) => troca(s, "  if ((f.origem as string) === 'mitica') return f\n", "  if (f.tipo !== 'humano' || (f.origem as string) === 'mitica') return f\n"), /^P9 /],
  ['M16 sem o PT/ES', (s) => troca(s, "    { re: new RegExp(`${SEM_PREPOSICAO}${ANTES}${N}\\\\s*,\\\\s+(?:um|uma|o|a|un|una|el|la)", "    { re: new RegExp(`(?!)${ANTES}${N}\\\\s*,\\\\s+(?:um|uma|o|a|un|una|el|la)"), null, /^(P4|P6|P7) /],
  ['M17 gíria "gata" entra', (s) => troca(s, "  gatito: 'kitten',", "  gatito: 'kitten', gata: 'cat',"), null, /^N13 /],
  ['M18 adjetivo com maiúscula entra', (s) => troca(s, '      if (lista.some((a) => a !== a.toLowerCase())) return null\n', ''), null, /^(N20|N21) /],
  ['M19 sem a guarda da preposição', (s) => s.split('`${SEM_PREPOSICAO}${ANTES}').join('`${ANTES}'), null, /^N22 /],
  ['M20 sem a guarda da ficha que diz gente', null, (s) => troca(s, '  if (nomeProprio(f) && !fichaDizGente0212) {', '  if (nomeProprio(f)) {'), /^N23 /],
  ['M21 a fonte (c) da casa sem a guarda da preposição', null, (s) => s.split('new RegExp(`${SEM_PREPOSICAO_0212}${SEM_LETRA_ANTES}').join('new RegExp(`${SEM_LETRA_ANTES}'), /^N24 /],
  ['M22 "about" entra na lista de preposições', (s) => troca(s, '(?:beside|besides|', '(?:about|beside|besides|'), null, /^P11 /],
]
console.log('\nMUTANTES')
let mordidos = 0
for (const [nome, mutarMod, mutarCanon, esperado] of MUTANTES) {
  let res
  try {
    const mods = carrega(mutarMod, mutarCanon)
    res = checagens(mods, rotaReal, mutarCanon ? mutarCanon(canonReal) : canonReal)
  } catch (e) { console.log(`  FALHA ${nome}: o mutante não montou (${e.message})`); falhas.push(nome); continue }
  const caiu = res.filter(([, c]) => !c).map(([n]) => n)
  const morde = caiu.some((n) => esperado.test(n))
  if (morde) { mordidos++; console.log(`  ok  ${nome} → vermelho em ${caiu.filter((n) => esperado.test(n)).map((n) => n.split(' ')[0]).join(', ')}`) }
  else { falhas.push(nome); console.log(`  FALHA ${nome}: o guardião não mordeu (caíram: ${caiu.map((n) => n.split(' ')[0]).join(', ') || 'nenhum'})`) }
}
console.log(`\n${ok}/${base.length} checagens · ${mordidos}/${MUTANTES.length} mutantes mordidos`)
if (falhas.length) { console.log('VERMELHO:\n  ' + falhas.join('\n  ')); process.exit(1) }
console.log('VERDE')
