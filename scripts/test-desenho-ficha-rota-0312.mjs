// KINEO-DESENHO-FICHA-ROTA-0312 — guardião OFFLINE (sem rede, sem fal, sem banco, sem chave) da admissão da folha no DESENHO (docs/semana-3/DESENHO-CAUSA-0312.md,
// item 3 (a).1 e (a).2). Executa os módulos REAIS (lib/cinematic/desenhoFichaRota0312.ts e lib/cinematic/referenciaUnica2411.ts) e os trechos REAIS da rota
// (a decisão, o juiz da folha e a admissão), com o modelo e o gerador de folha FALSOS (funções do teste: nada sai da máquina, nenhum centavo):
//   A. a chave e a decisão pura: 'off' / 'internal' (só a casa exata) / 'public'; estilizado × fotorreal; humano × bicho × criatura × objeto; 1 × 2+ protagonistas;
//   B. a admissão com a régua do desenho: bicho, criatura e humano desenhado admitidos com a frase de desenho; figura conhecida e menor continuam barrados;
//      objeto, 2 protagonistas, 2 folhas e 2 humanos continuam barrados; pessoa fotorreal = a main;
//   C. a admissão REAL da rota: 'off' (e 'internal' para cliente) = o trecho da main (afc4bd4d5) com o mesmo resultado; a folha descartada volta para o desenho
//      e a reprovada pelo juiz não;
//   D. o juiz REAL da rota: a folha torta é regerada 1 vez e a nova serve; a válida segue sem regerar; desligado = nenhuma chamada;
//   E. a função da main (admitirReferenciaUnica2411) é a mesma da base;
//   M. mutantes: cada condição invertida derruba o guardião.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const BASE = 'b3bb49596fdd07d614625986aff26168fa027fed' // origin/main de hoje (a obra saiu da afc4bd4d5; a 2ª volta foi rebaseada sobre esta)
const MOD = 'lib/cinematic/desenhoFichaRota0312.ts', REF = 'lib/cinematic/referenciaUnica2411.ts', ROUTE = 'app/api/generate-video-cinematic/route.ts'
const lf = t => String(t).replace(/\r\n/g, '\n')
const local = f => lf(readFileSync(f, 'utf8'))
const naBase = f => lf(execFileSync('git', ['show', `${BASE}:${f}`], { encoding: 'utf8', maxBuffer: 16_000_000 }))
const igual = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m)
const CASA = 'josephsskaf@gmail.com', CLIENTE = 'cliente@example.org'
const URL_FOLHA = 'https://example.org/offline/folha-1.png', URL_FOLHA_2 = 'https://example.org/offline/folha-2.png', URL_NOVA = 'https://example.org/offline/folha-nova.png'
const silencio = { log() {}, warn() {}, error() {} }

// ── os personagens ──
const FLIPPY = { nome: 'Flippy', nucleo: 'Flippy', tipo: 'animal', protagonista: true, canonica: 'Flippy, exactly as the author wrote: "small blue fish with big eyes"' }
const BOLT = { nome: 'Bolt', nucleo: 'Bolt', tipo: 'criatura', protagonista: true, canonica: 'Bolt, exactly as the author wrote: "small round orange robot with big blue eyes"' }
const MARA = { nome: 'Mara', nucleo: 'Mara', tipo: 'humano', protagonista: true, canonica: 'Mara, a 30-year-old radio operator, exactly as the author wrote: "red-haired woman in a yellow raincoat"' }
const LIA = { nome: 'Lia', nucleo: 'Lia', tipo: 'humano', protagonista: true, canonica: 'Lia, a 7-year-old girl, exactly as the author wrote: "girl with pigtails and a red backpack"' }
const TOM = { nome: 'Tom', nucleo: 'Tom', tipo: 'humano', protagonista: true, canonica: 'Tom, a cheerful mailman, exactly as the author wrote: "mailman with a blue cap"' }
const HULK = { nome: 'Hulk', nucleo: 'Hulk', tipo: 'animal', protagonista: true, canonica: 'Hulk, exactly as the author wrote: "big calm bulldog"' }
const BANANA = { nome: 'Banana', nucleo: 'Banana', tipo: 'objeto', protagonista: true, canonica: 'Banana, exactly as the author wrote: "a yellow banana with a smile"' }
const coad = (c, tipo = 'humano') => ({ ...c, protagonista: false, tipo })
const retrato = (characters, refs = characters.filter(c => c.protagonista).map((c, i) => ({ nome: c.nome, url: i ? URL_FOLHA_2 : URL_FOLHA }))) =>
  ({ version: 'film_quality_2910_v1', sourceGenerationId: 'offline', characters, characterReferences: refs, approvedStills: [] })

async function suite(change) {
  const pares = change ? (Array.isArray(change[1]) ? change[1] : [[change[1], change[2]]]) : []
  const fonte = (file, src) => change && file === change[0] ? pares.reduce((t, [de, para]) => t.split(de).join(para), lf(src)) : src
  const load = createOfflineLoader({ source: fonte, globals: { AbortSignal } })
  const m = load('@/' + MOD), r = load('@/' + REF)
  const vp = load('@/lib/cinematic/visualPromptPolicy.ts'), fr = load('@/lib/cinematic/folhaDaReferencia2411.ts'), jz = load('@/lib/cinematic/juizDaFolha2411.ts')
  const rBase = createOfflineLoader({ source: (file, src) => file === REF ? naBase(REF) : src, globals: { AbortSignal } })('@/' + REF)
  const route = fonte(ROUTE, local(ROUTE)), routeBase = naBase(ROUTE)

  // ═══ A. a chave e a decisão pura ═══
  assert.equal(m.DESENHO_FICHA_ROTA_0312, 'public', 'aberta para todos desde 01/01: seis desenhos da casa guardaram o personagem nos três planos')
  igual([['off', true], ['off', false], ['internal', true], ['internal', false], ['public', true], ['public', false]].map(([k, c]) => m.desenhoFichaRotaLigada0312(k, c)), [false, false, true, false, true, true], 'A1 as 3 posições × casa/cliente')
  const dec = (modo, casaExata, estilizado, elenco) => m.decidirDesenhoFicha0312({ modo, casaExata, estilizado, elenco })
  const SIM = { admissao: true, juiz: false, folha: true }, NAO = { admissao: false, juiz: false, folha: false }
  igual(dec('internal', true, true, [MARA]), SIM, 'A2 casa, humano desenhado')
  igual(dec('internal', true, false, [FLIPPY]), SIM, 'A3 casa, bicho fotorreal')
  igual(dec('internal', true, false, [BOLT]), SIM, 'A4 casa, criatura fotorreal')
  igual(dec('internal', true, false, [BANANA]), NAO, 'A5 casa, objeto: nada (lista positiva: só humano, animal, criatura)')
  for (const tipo of [undefined, null, '', 'objeto', 'person', 'child', 'Animal', 123]) {
    igual(dec('public', false, false, [{ ...FLIPPY, tipo }]), NAO, `A5b tipo torto (${String(tipo)}) fotorreal: não entra como bicho`)
    igual(dec('public', false, true, [{ ...FLIPPY, tipo }]), NAO, `A5c tipo torto (${String(tipo)}) desenhado: nada (sem juiz nem folha)`)
  }
  igual(dec('internal', true, false, [MARA]), NAO, 'A6 pessoa fotorreal: nada (a main)')
  igual(dec('internal', false, true, [FLIPPY]), NAO, 'A7 internal, cliente: nada (o de hoje)')
  igual(dec('off', true, true, [FLIPPY]), NAO, 'A8 off, casa: nada')
  igual(dec('public', false, true, [FLIPPY]), SIM, 'A9 public, cliente desenho')
  igual(dec('public', false, false, [FLIPPY]), NAO, 'A9b public, cliente: bicho no filme realista espera a folha em foto')
  igual(dec('public', true, false, [FLIPPY]), SIM, 'A9c public, casa: bicho no filme realista segue em prova')
  igual(dec('public', false, true, [FLIPPY, { ...BOLT }]), NAO, 'A10 2 protagonistas: nada')
  igual(dec('public', false, true, [coad(FLIPPY, 'animal')]), NAO, 'A11 0 protagonista: nada')
  igual(dec('public', false, false, [MARA, coad(FLIPPY, 'animal')]), NAO, 'A12 pessoa fotorreal com bicho coadjuvante: nada (o protagonista é que conta)')
  igual(dec('public', false, true, null), NAO, 'A13 elenco torto: nada')
  igual(dec('public', false, 'sim', [MARA]), NAO, 'A14 estilizado só com true')
  igual(dec('public', true, 'sim', [MARA]), NAO, 'A14b estilizado só com true, na casa também')

  // ═══ B. a admissão com a régua do desenho (cliente, REFERENCIA_UNICA_2411 = 'public_humano') ═══
  const ad = (snap, estilizado, texto = '', email = CLIENTE, modo = 'public_humano') => r.admitirReferenciaComDesenho0312(modo, email, snap, { estilizado, textoDoFilme: texto })
  const main = (snap, estilizado, texto = '', email = CLIENTE, modo = 'public_humano') => r.admitirReferenciaUnica2411(modo, email, snap, { estilizado, textoDoFilme: texto })
  igual(main(retrato([FLIPPY]), false), { motivo: 'nao_humano' }, 'B0 a main barra o bicho')
  igual(main(retrato([MARA]), true), { motivo: 'estilizado' }, 'B0 a main barra o desenho')
  const bicho = ad(retrato([FLIPPY]), false)
  assert.ok(bicho && bicho.referencia && bicho.cliente === true && bicho.referencia.tipo === 'animal' && bicho.referencia.imageUrl === URL_FOLHA, 'B1 bicho fotorreal admitido')
  assert.equal(bicho.referencia.frase, r.FRASE_REFERENCIA_DESENHO, 'B1 frase de desenho')
  const bichoDesenho = ad(retrato([FLIPPY]), true)
  assert.ok(bichoDesenho?.referencia?.tipo === 'animal' && bichoDesenho.referencia.frase === r.FRASE_REFERENCIA_DESENHO, 'B2 bicho desenhado admitido')
  const criatura = ad(retrato([BOLT]), true)
  assert.ok(criatura?.referencia?.tipo === 'criatura' && criatura.referencia.frase === r.FRASE_REFERENCIA_DESENHO, 'B3 criatura desenhada admitida')
  const humano = ad(retrato([MARA]), true)
  assert.ok(humano?.referencia?.tipo === 'humano' && humano.referencia.frase === r.FRASE_REFERENCIA_DESENHO && humano.cliente === true, 'B4 humano adulto desenhado admitido, com a frase de DESENHO (não a de pessoa)')
  igual(ad(retrato([LIA]), true), { motivo: 'desenho_menor' }, 'B5 criança desenhada continua barrada')
  igual(ad(retrato([TOM]), true), { motivo: 'desenho_menor' }, 'B6 humano desenhado sem adulto provado continua barrado')
  igual(ad(retrato([MARA]), true, 'Mara walks her little daughter to school'), { motivo: 'desenho_menor' }, 'B7 menor no roteiro barra')
  igual(ad(retrato([HULK]), false), { motivo: 'figura_conhecida' }, 'B8 personagem de marca no nome continua barrado')
  igual(ad(retrato([FLIPPY]), true, 'Flippy meets Barack Obama at the White House'), { motivo: 'figura_conhecida' }, 'B9 pessoa real no roteiro continua barrada')
  igual(ad(retrato([BANANA]), true), { motivo: 'sem_referencia' }, 'B10 objeto (sem tipo de referência) continua barrado')
  igual(ad(retrato([FLIPPY, { ...BOLT }]), true), main(retrato([FLIPPY, { ...BOLT }]), true), 'B11 2 protagonistas = a main')
  igual(ad(retrato([FLIPPY, { ...BOLT }]), true), { motivo: 'mais_de_um' }, 'B11 2 protagonistas barram')
  igual(ad(retrato([FLIPPY, coad(MARA)], [{ nome: 'Flippy', url: URL_FOLHA }, { nome: 'Mara', url: URL_FOLHA_2 }]), true), { motivo: 'nao_humano' }, 'B12 2 folhas (bicho e gente) barram como hoje')
  igual(ad(retrato([MARA, coad(FLIPPY, 'animal')], [{ nome: 'Mara', url: URL_FOLHA }, { nome: 'Flippy', url: URL_FOLHA_2 }]), true), { motivo: 'nao_humano' }, 'B13 humano com bicho de folha barra como hoje')
  igual(ad(retrato([FLIPPY, coad(MARA), coad({ ...TOM, nome: 'Rui', nucleo: 'Rui' })]), true), { motivo: 'mais_de_um_humano' }, 'B14 dois humanos no elenco barram')
  igual(ad(retrato([FLIPPY], []), true), { motivo: 'sem_referencia' }, 'B15 sem folha: sem referência')
  for (const [snap, est, nome] of [[retrato([MARA]), false, 'pessoa fotorreal'], [retrato([LIA]), false, 'criança fotorreal'], [retrato([MARA, coad({ ...TOM, nome: 'Rui', nucleo: 'Rui' })], [{ nome: 'Mara', url: URL_FOLHA }, { nome: 'Rui', url: URL_FOLHA_2 }]), false, 'duas pessoas']])
    igual(ad(snap, est), main(snap, est), `B16 ${nome}: = a main`)
  igual(ad(retrato([FLIPPY]), true, '', CLIENTE, 'internal'), main(retrato([FLIPPY]), true, '', CLIENTE, 'internal'), 'B17 REFERENCIA internal, cliente: = a main (nada)')
  igual(ad(retrato([FLIPPY]), true, '', CASA, 'public'), main(retrato([FLIPPY]), true, '', CASA, 'public'), 'B18 REFERENCIA public: = a main')
  igual(ad(retrato([FLIPPY]), true, '', CASA, 'off'), null, 'B19 REFERENCIA off: nada')
  igual(ad(retrato([LIA]), true, '', CASA), { motivo: 'desenho_menor' }, 'B20 a casa ensaia a régua do cliente no desenho')
  // [revisor Gemini, Pedido AH] as 3 brechas da trava de menor fora do humano
  const FADA = { nome: 'Lia', nucleo: 'Lia', tipo: 'criatura', protagonista: true, canonica: 'Lia, a 7-year-old fairy girl with pigtails' }
  igual(ad(retrato([FADA]), true), { motivo: 'desenho_menor' }, 'B21 criança chamada de criatura barra')
  igual(ad(retrato([FLIPPY]), true, 'Flippy swims with a 7-year-old boy'), { motivo: 'desenho_menor' }, 'B22 bicho com criança no roteiro barra')
  igual(ad(retrato([FLIPPY, coad({ nome: 'Leo', nucleo: 'Leo', canonica: 'Leo, a 7-year-old boy' })]), true), { motivo: 'desenho_menor' }, 'B23 bicho com criança coadjuvante sem folha barra')
  igual(ad(retrato([{ ...FLIPPY, canonica: 'a golden puppy held by a 7-year-old boy' }]), true), { motivo: 'desenho_menor' }, 'B24 criança na ficha do bicho barra')
  igual(ad(retrato([FLIPPY]), true, '一只可爱的小鱼在海里游泳'), { motivo: 'desenho_menor' }, 'B25 bicho com texto fora do latim barra')
  igual(ad(retrato([BOLT]), true, 'روبوت صغير'), { motivo: 'desenho_menor' }, 'B26 criatura com texto fora do latim barra')
  assert.ok(ad(retrato([FLIPPY]), true, 'Flippy explores a coral reef at dawn')?.referencia, 'B27 bicho com roteiro limpo segue admitido')
  igual(ad(retrato([MARA]), false, '', CASA), main(retrato([MARA]), false, '', CASA), 'B21 casa, pessoa fotorreal = a main (sem guarda)')

  // ═══ C. a decisão e a admissão REAIS da rota ═══
  const iDec = route.indexOf('    const desenhoFicha0312 = decidirDesenhoFicha0312(')
  const iFolha = route.indexOf('    if (qualidadeFilme.gerarFolha && anchorActive && !estrelaAtiva && elencoDaFolha1311.length > 0) {')
  assert.ok(iDec > route.indexOf('    const elencoDaFolha1311 = elencoSemFichaCortada(') && iDec < iFolha, 'C0 a decisão vem antes da folha e do juiz')
  const decRota = (s) => Function('decidirDesenhoFicha0312', 'DESENHO_FICHA_ROTA_0312', 'casaExata0212', 'isStylizedLook', 'styleAnchor', 'desenhoInfantil', 'elencoDaFolha1311',
    ts.transpile(route.slice(iDec, route.indexOf('\n', iDec))) + '\nreturn desenhoFicha0312')(m.decidirDesenhoFicha0312, s.modo, s.casa, vp.isStylizedLook, { look: s.look }, { ativo: s.infantil === true }, s.elenco)
  igual(decRota({ modo: 'internal', casa: false, look: 'animated3d', elenco: [FLIPPY] }), NAO, 'C1 a rota: cliente em internal')
  igual(decRota({ modo: 'internal', casa: true, look: 'animated3d', elenco: [MARA] }), SIM, 'C1 a rota: casa, desenho')
  igual(decRota({ modo: 'public', casa: false, look: 'photoreal', infantil: true, elenco: [MARA] }), NAO, 'C1 a rota: Cartoon infantil mantém a admissão anterior')
  igual(decRota({ modo: 'public', casa: false, look: 'photoreal', elenco: [MARA] }), NAO, 'C1 a rota: pessoa fotorreal')

  // C0b o inicializador de ru2411 é o da main, sozinho (docs/filme-nota-9/epoca-2411/captura.mjs o executa isolado)
  {
    const ln = route.split('\n').find(l => l.trimStart().startsWith('let ru2411 = '))
    const lnBase = naBase(ROUTE).split('\n').find(l => l.trimStart().startsWith('const ru2411 = '))
    assert.ok(ln && ln.includes('admitirReferenciaUnica2411(') && !/desenho0312|ruDaMain|admitirReferenciaComDesenho0312/.test(ln), 'C0b ru2411 = a chamada da main, sem o desenho')
    assert.equal(ln.replace('let ru2411 = ', 'const ru2411 = ').replace('(filme2411 = { ', '{ ').replace(/ \}\)\)\s*$/, ' })'), lnBase.replace(/\s*$/, ''), 'C0b ru2411 = a linha da main (só a captura do filme)')
  }
  const trecho = (rt) => {
    const ini = rt.indexOf("if (!kling4Timing.fixedCharacter && kling4TrialCandidate && REFERENCIA_UNICA_2411 !== 'off') {")
    const fim = rt.indexOf('// KINEO-K4-SUJEITO-0111 — revisor 01/11', ini)
    assert.ok(ini > 0 && fim > ini, 'admissão não achada na rota')
    return ts.transpile(rt.slice(ini, fim))
  }
  const NOMES = ['kling4Timing', 'kling4TrialCandidate', 'REFERENCIA_UNICA_2411', 'user', 'admitirReferenciaUnica2411', 'qualitySnapshot', 'isStylizedLook', 'styleAnchor', 'desenhoInfantil',
    'retratoDaReferencia2411', 'folhasDaReferencia2411', 'folhaDaReferenciaLigada', 'FOLHA_DA_REFERENCIA_2411', 'retratoSemFolhaReprovada2411', 'folhasReprovadas2411', 'prompt', 'pedidoDoCliente', 'console', 'generationId']
  const admitirNaRota = (rt, mods, { email, snapshot, look = 'photoreal', infantil = false, folhas = [], reprovadas = [], texto = '', desenho }) => {
    const kling4Timing = { voiceovers: [], wordsPerSecond: 2 }
    const vals = [kling4Timing, true, mods.r.REFERENCIA_UNICA_2411, { email }, mods.r.admitirReferenciaUnica2411, structuredClone(snapshot), vp.isStylizedLook, { look }, { ativo: infantil },
      fr.retratoDaReferencia2411, folhas, fr.folhaDaReferenciaLigada, fr.FOLHA_DA_REFERENCIA_2411, jz.retratoSemFolhaReprovada2411, new Set(reprovadas), texto, '', silencio, 'offline']
    const extra = desenho === undefined ? [] : [['desenhoFicha0312', desenho], ['admitirReferenciaComDesenho0312', mods.r.admitirReferenciaComDesenho0312], ['DESENHO_FICHA_ROTA_0312_VERSAO', 'v']]
    Function(...NOMES, ...extra.map(([n]) => n), trecho(rt))(...vals, ...extra.map(([, v]) => v))
    return kling4Timing
  }
  const FIXTURES = [
    ['bicho fotorreal', { snapshot: retrato([FLIPPY]) }], ['bicho desenhado', { snapshot: retrato([FLIPPY]), look: 'animated3d' }], ['criatura anime', { snapshot: retrato([BOLT]), look: 'anime' }],
    ['humano desenhado', { snapshot: retrato([MARA]), look: 'animated3d' }], ['criança desenhada', { snapshot: retrato([LIA]), look: 'animated3d' }], ['desenho infantil', { snapshot: retrato([MARA]), infantil: true }],
    ['pessoa fotorreal', { snapshot: retrato([MARA]) }], ['objeto', { snapshot: retrato([BANANA]), look: 'animated3d' }], ['2 protagonistas', { snapshot: retrato([FLIPPY, { ...BOLT }]), look: 'animated3d' }],
    ['folha descartada', { snapshot: retrato([FLIPPY], []), folhas: [{ nome: 'Flippy', url: URL_FOLHA }], look: 'animated3d' }],
    ['folha reprovada pelo juiz', { snapshot: retrato([FLIPPY]), reprovadas: ['Flippy'], look: 'animated3d' }],
    ['figura conhecida', { snapshot: retrato([HULK]), look: 'animated3d' }],
  ]
  const atual = { r }, base = { r: rBase }
  const desenhoDe = (modo, email, f) => m.decidirDesenhoFicha0312({ modo, casaExata: email === CASA, estilizado: vp.isStylizedLook({ look: f.look ?? 'photoreal' }) || f.infantil === true, infantil: f.infantil, elenco: f.snapshot.characters })
  for (const [nome, f] of FIXTURES) for (const email of [CASA, CLIENTE]) {
    const daMain = admitirNaRota(routeBase, base, { ...f, email })
    igual(admitirNaRota(route, atual, { ...f, email, desenho: desenhoDe('off', email, f) }), daMain, `C2 off = a main (${nome}, ${email === CASA ? 'casa' : 'cliente'})`)
    igual(admitirNaRota(route, atual, { ...f, email }), daMain, `C3 fatia sem a decisão no escopo = a main (${nome})`)
    if (email === CLIENTE) igual(admitirNaRota(route, atual, { ...f, email, desenho: desenhoDe('internal', email, f) }), daMain, `C4 internal, cliente = a main (${nome})`)
  }
  const pub = (f) => admitirNaRota(route, atual, { ...f, email: CLIENTE, desenho: desenhoDe('public', CLIENTE, f) })
  const fx = Object.fromEntries(FIXTURES)
  assert.equal(pub(fx['bicho fotorreal']).referenciaUnica, undefined, 'C5 public, cliente: bicho fotorreal segue sem referência')
  assert.ok(pub(fx['bicho desenhado']).referenciaUnica?.tipo === 'animal', 'C5 public, cliente: bicho desenhado com referência')
  assert.ok(pub(fx['criatura anime']).referenciaUnicaDoCliente === true, 'C5 public: criatura anime admitida como cliente')
  assert.equal(pub(fx['humano desenhado']).referenciaUnica?.frase, r.FRASE_REFERENCIA_DESENHO, 'C5 public: humano desenhado com a frase de desenho')
  igual(pub(fx['criança desenhada']).referenciaUnicaRecusa, 'desenho_menor', 'C6 menor barrado na rota')
  igual(pub(fx['figura conhecida']).referenciaUnicaRecusa, 'figura_conhecida', 'C6 figura conhecida barrada na rota')
  igual(pub(fx['2 protagonistas']).referenciaUnicaRecusa, 'mais_de_um', 'C6 2 protagonistas: nada a decidir (a main)')
  const mantida = pub(fx['folha descartada'])
  assert.ok(mantida.referenciaUnica?.origem === 'folha_mantida' && mantida.referenciaUnica.imageUrl === URL_FOLHA, 'C7 a folha descartada volta à admissão do desenho (folha_mantida)')
  assert.equal(admitirNaRota(route, atual, { ...fx['folha descartada'], email: CLIENTE, desenho: desenhoDe('off', CLIENTE, fx['folha descartada']) }).referenciaUnica, undefined, 'C7 off: a folha descartada não volta')
  assert.equal(pub(fx['folha reprovada pelo juiz']).referenciaUnica, undefined, 'C8 a folha que o juiz reprovou não é lida')
  igual(pub(fx['folha reprovada pelo juiz']).referenciaUnicaRecusa, 'sem_referencia', 'C8 a folha reprovada: sem referência')
  const casaInt = admitirNaRota(route, atual, { ...fx['criança desenhada'], email: CASA, desenho: desenhoDe('internal', CASA, fx['criança desenhada']) })
  igual(casaInt.referenciaUnicaRecusa, 'desenho_menor', 'C9 internal, casa: ensaia a régua do cliente (a main daria a referência sem guarda)')
  assert.ok(admitirNaRota(routeBase, base, { ...fx['criança desenhada'], email: CASA }).referenciaUnica, 'C9 a main dá à casa a referência sem guarda')

  // ═══ D. o juiz REAL da rota ═══
  const iJ = route.indexOf('      if (juizDaFolhaLigado(JUIZ_DA_FOLHA_2411, user.email) && kling4TrialCandidate && !qualidadeHerdada')
  assert.ok(iJ > route.indexOf('const folhaDe = new Map<string, string>(') && iJ < route.indexOf('if (qualitySnapshot) qualitySnapshot.characterReferences = Array.from(folhaDe'), 'D0 o juiz antes do retrato')
  const fimJ = route.indexOf('\n      }\n', iJ) + 9
  const LEITURA = (visivel) => ({ meio: 'cartoon_3d', personagens: 1, tracos: [{ traco: 'small blue fish', categoria: 'species', visivel, aparencia: 'yes' }] })
  const julgarNaRota = async ({ email, chave = jz.JUIZ_DA_FOLHA_2411, juizDaCasa0101 = false, desenho, leituras, elencoP = [FLIPPY], look = 'animated3d', qualidadeHerdada = null, ensaioPersonagemFixo = false, kling4TrialCandidate = true }) => {
    const chamadas = { ler: 0, gerar: 0 }
    const folhaDe = new Map(elencoP.map((f, i) => [f.nome, i ? URL_FOLHA_2 : URL_FOLHA]))
    const escopo = { juizDaCasa0101, visualParaImagemOuReserva: t => t, epocaVisual: null, aplicarEpocaVisual: (t) => t, juizDaFolhaLigado: jz.juizDaFolhaLigado, JUIZ_DA_FOLHA_2411: chave, user: { email },
      kling4TrialCandidate, qualidadeHerdada, ensaioPersonagemFixo, folhaDe, elencoP, julgarAFolha: jz.julgarAFolha, isStylizedLook: vp.isStylizedLook, styleAnchor: { look, lookPhrase: 'stylized 3D animated film look' },
      desenhoInfantil: { ativo: false }, lerAFolha: async () => { const l = leituras[chamadas.ler++]; return { leitura: l ?? null, custoUsd: 0, erro: l ? null : 'sem' } },
      generateCinematicSceneStill: async () => { chamadas.gerar++; return URL_NOVA }, promptDaFolha: f => 'Character reference sheet: ' + f.canonica, generationSeed: 7, aspectRequested: '9:16',
      folhasReprovadas2411: new Set(), folhaSemNome2511: false, formaNoFilme: jz.formaNoFilme, FORMA_DA_FOLHA_2511: jz.FORMA_DA_FOLHA_2511, ...(desenho === undefined ? {} : { desenhoFicha0312: desenho }) }
    const corpo = ts.transpile('return (async () => {\n' + route.slice(iJ, fimJ) + '\nreturn { folhasReprovadas2411, juizDaFolhaRelato2411 } })()', { target: ts.ScriptTarget.ES2022 })
    const out = await Function(...Object.keys(escopo), 'let juizDaFolhaRelato2411 = null\n' + corpo)(...Object.values(escopo))
    return { ...out, chamadas, folha: folhaDe.get(elencoP[0].nome) }
  }
  const dPub = m.decidirDesenhoFicha0312({ modo: 'public', casaExata: false, estilizado: true, elenco: [FLIPPY] })
  assert.equal(jz.JUIZ_DA_FOLHA_2411, 'off')
  for (const email of [CLIENTE, CASA]) for (const desenho of [dPub, {...dPub, juiz:true}]) {
    const x = await julgarNaRota({ email, desenho, leituras: [LEITURA('no'), LEITURA('yes')] })
    igual([x.chamadas,x.folha,x.juizDaFolhaRelato2411],[{ler:0,gerar:0},URL_FOLHA,null],'O desenho não liga a segunda leitura')
  }
  const anterior = await julgarNaRota({ email: CASA, juizDaCasa0101: true, desenho: dPub, leituras: [LEITURA('yes')] })
  igual(anterior.chamadas, { ler: 1, gerar: 0 }, 'A casa mantém a leitura anterior fora do caminho paralelo')
  const torta = await julgarNaRota({ email: CLIENTE, chave: 'public', desenho: dPub, leituras: [LEITURA('no'), LEITURA('yes')] })
  igual([torta.chamadas, torta.folha, [...torta.folhasReprovadas2411]], [{ ler: 2, gerar: 1 }, URL_NOVA, []], 'D1 public, cliente: folha torta regerada 1 vez e a nova serve')
  assert.equal(torta.juizDaFolhaRelato2411?.[0]?.regerou, true, 'D1 o relato diz que regerou')
  const torta2 = await julgarNaRota({ email: CLIENTE, chave: 'public', desenho: dPub, leituras: [LEITURA('no'), LEITURA('no')] })
  igual([torta2.chamadas, [...torta2.folhasReprovadas2411]], [{ ler: 2, gerar: 1 }, ['Flippy']], 'D2 torta de novo: só 1 regeração e a folha sai da admissão')
  const valida = await julgarNaRota({ email: CLIENTE, chave: 'public', desenho: dPub, leituras: [LEITURA('yes')] })
  igual([valida.chamadas, valida.folha, [...valida.folhasReprovadas2411]], [{ ler: 1, gerar: 0 }, URL_FOLHA, []], 'D3 folha válida preservada, sem regerar')
  for (const [modo, nome] of [['off', 'off'], ['internal', 'internal']]) {
    const d = m.decidirDesenhoFicha0312({ modo, casaExata: false, estilizado: true, elenco: [FLIPPY] })
    const x = await julgarNaRota({ email: CLIENTE, desenho: d, leituras: [LEITURA('no'), LEITURA('yes')] })
    igual([x.chamadas, x.juizDaFolhaRelato2411], [{ ler: 0, gerar: 0 }, null], `D4 ${nome}, cliente: nenhuma chamada (a main)`)
  }
  const semEscopo = await julgarNaRota({ email: CLIENTE, leituras: [LEITURA('no')] })
  igual(semEscopo.chamadas, { ler: 0, gerar: 0 }, 'D5 fatia sem a decisão no escopo: cliente sem juiz (a main)')
  const pessoa = await julgarNaRota({ email: CLIENTE, desenho: m.decidirDesenhoFicha0312({ modo: 'public', casaExata: false, estilizado: false, elenco: [MARA] }), elencoP: [MARA], look: 'photoreal', leituras: [LEITURA('no')] })
  igual(pessoa.chamadas, { ler: 0, gerar: 0 }, 'D6 public, pessoa fotorreal: sem juiz (a main)')
  const casa = await julgarNaRota({ email: CASA, chave: 'internal', desenho: m.decidirDesenhoFicha0312({ modo: 'off', casaExata: true, estilizado: true, elenco: [FLIPPY] }), leituras: [LEITURA('yes')] })
  igual(casa.chamadas, { ler: 1, gerar: 0 }, 'D7 a casa já tinha o juiz (a main), com a chave off')
  // [revisor Gemini, Pedido AH, mutante vivo 2] a cláusula do desenho respeita as mesmas travas da casa: qualidade herdada, ensaio do personagem fixo, fora do grátis do Kling 4
  for (const [nome, trava] of [['qualidade herdada', { qualidadeHerdada: { folha: URL_FOLHA } }], ['ensaio do personagem fixo', { ensaioPersonagemFixo: true }], ['fora do grátis do Kling 4', { kling4TrialCandidate: false }]]) {
    const x = await julgarNaRota({ email: CLIENTE, chave: 'public', desenho: dPub, leituras: [LEITURA('no'), LEITURA('yes')], ...trava })
    igual([x.chamadas, x.folha, x.juizDaFolhaRelato2411], [{ ler: 0, gerar: 0 }, URL_FOLHA, null], `D8 public, ${nome}: sem juiz (a main)`)
  }

  // ═══ E. a função da main é a mesma da base ═══
  for (const [nome, f] of FIXTURES) for (const email of [CASA, CLIENTE]) for (const modo of ['off', 'internal', 'public_humano', 'public']) {
    const est = vp.isStylizedLook({ look: f.look ?? 'photoreal' }) || f.infantil === true
    igual(r.admitirReferenciaUnica2411(modo, email, f.snapshot, { estilizado: est }), rBase.admitirReferenciaUnica2411(modo, email, f.snapshot, { estilizado: est }), `E1 admitirReferenciaUnica2411 = a base (${nome}, ${modo})`)
  }
}

await suite(null)
console.log('ok: guardião verde')

// ═══ M. mutantes ═══
const MUTANTES = [
  [MOD, "return modo === 'public' || (modo === 'internal' && casaExata === true)", "return modo !== 'off' || (modo === 'internal' && casaExata === true)"],
  [MOD, "(modo === 'internal' && casaExata === true)", "(modo === 'internal')"],
  [MOD, "export const DESENHO_FICHA_ROTA_0312: ModoDesenhoFichaRota0312 = 'public'", "export const DESENHO_FICHA_ROTA_0312: ModoDesenhoFichaRota0312 = 'internal'"],
  [MOD, 'if (leads.length !== 1) return DESENHO_FICHA_NADA_0312', 'if (leads.length < 1) return DESENHO_FICHA_NADA_0312'],
  [MOD, 'if (s.estilizado !== true && !naoHumano) return DESENHO_FICHA_NADA_0312', 'if (s.estilizado !== true) return DESENHO_FICHA_NADA_0312'],
  [MOD, 'if (s.estilizado !== true && !naoHumano) return DESENHO_FICHA_NADA_0312', 'if (!naoHumano) return DESENHO_FICHA_NADA_0312'],
  [MOD, 'if (s.estilizado !== true && !naoHumano) return DESENHO_FICHA_NADA_0312', 'if (s.estilizado === false && !naoHumano) return DESENHO_FICHA_NADA_0312'],
  [MOD, "const naoHumano = tipo === 'animal' || tipo === 'criatura'", 'const naoHumano = true'],
  [MOD, 'if (s.estilizado !== true && s.casaExata !== true && !(s.fotoBicho && tipo === \'animal\')) return DESENHO_FICHA_NADA_0312', 'if (false) return DESENHO_FICHA_NADA_0312'],
  [MOD, "if (tipo !== 'humano' && tipo !== 'animal' && tipo !== 'criatura') return DESENHO_FICHA_NADA_0312", 'if (false) return DESENHO_FICHA_NADA_0312'],
  [MOD, "if (tipo !== 'humano' && tipo !== 'animal' && tipo !== 'criatura') return DESENHO_FICHA_NADA_0312", "if (tipo === undefined) return DESENHO_FICHA_NADA_0312"],
  [MOD, 'return { admissao: true, juiz: false, folha: true }', 'return { admissao: true, juiz: true, folha: true }'],
  [MOD, 'return { admissao: true, juiz: false, folha: true }', 'return { admissao: true, juiz: false, folha: false }'],
  [REF, "if (modo !== 'public_humano' && !(modo === 'internal' && contaDaCasaExata(email))) return daMain()", 'if (false) return daMain()'],
  [REF, "if (motivoDaMain !== 'estilizado' && motivoDaMain !== 'nao_humano') return daMain()", 'if (false) return daMain()'],
  [REF, "if (motivoDaMain !== 'estilizado' && motivoDaMain !== 'nao_humano') return daMain()", "if (motivoDaMain !== 'estilizado') return daMain()"],
  [REF, 'if (comFolha.length !== 1) return motivoDaMain', 'if (false) return motivoDaMain'],
  [REF, "if (snapshot.characters.filter((c) => c.tipo === 'humano').length > 1) return referenciaUnicaDoFilme(snapshot) ? 'mais_de_um_humano'", "if (false) return referenciaUnicaDoFilme(snapshot) ? 'mais_de_um_humano'"],
  [REF, "if (mentionsRealPerson(textoDoFilme) || figuraNaReferencia2511(lead, textoDoFilme)) return 'figura_conhecida'", "if (false) return 'figura_conhecida'"],
  [REF, "if (lead.tipo === 'humano' && !adultoProvado2511(lead)) return 'desenho_menor'", 'if (false) return \'desenho_menor\''],
  [REF, "if (textoDizMenor2511(textoDoFilme) || escritaNaoLatina2511(textoDoFilme) || snapshot.characters.some((c) => !!c && pareceMenor2511(semMedidaDeEstilo2412(c)))) return 'desenho_menor'", 'if (false) return \'desenho_menor\''],
  [REF, "if (textoDizMenor2511(textoDoFilme) || escritaNaoLatina2511(textoDoFilme) ||", 'if (escritaNaoLatina2511(textoDoFilme) ||'],
  [REF, "|| escritaNaoLatina2511(textoDoFilme) || snapshot.characters", '|| snapshot.characters'],
  [REF, "snapshot.characters.some((c) => !!c && pareceMenor2511(semMedidaDeEstilo2412(c)))", "snapshot.characters.some((c) => !!c && c.protagonista === true && c.tipo === 'humano' && pareceMenor2511(c))"],
  [REF, "snapshot.characters.some((c) => !!c && pareceMenor2511(semMedidaDeEstilo2412(c)))", "snapshot.characters.some((c) => !!c && c.protagonista === true && pareceMenor2511(semMedidaDeEstilo2412(c)))"],
  [REF, '{ referencia: { ...r, frase: FRASE_REFERENCIA_DESENHO }, cliente: true }', '{ referencia: r, cliente: true }'],
  [REF, '{ referencia: { ...r, frase: FRASE_REFERENCIA_DESENHO }, cliente: true }', '{ referencia: { ...r, frase: FRASE_REFERENCIA_DESENHO } }'],
  [ROUTE, 'casaExata: casaExata0212, estilizado: isStylizedLook(styleAnchor) || desenhoInfantil.ativo, elenco: elencoDaFolha1311 })', 'casaExata: true, estilizado: isStylizedLook(styleAnchor) || desenhoInfantil.ativo, elenco: elencoDaFolha1311 })'],
  [ROUTE, 'infantil: desenhoInfantil.ativo && !casaExata0212, fotoBicho:', 'infantil: false, fotoBicho:'],
  [MOD, 'if (s.infantil || !desenhoFichaRotaLigada0312', 'if (!desenhoFichaRotaLigada0312'],
  [ROUTE, '&& folhaDe.size > 0) {', '&& folhaDe.size > 0 || desenhoFicha0312?.admissao) {'],
  [ROUTE, '&& folhaDe.size > 0) {', '&& folhaDe.size > 0 || desenhoFicha0312?.juiz) {'],
  [ROUTE, '&& folhaDe.size > 0) {', '&& folhaDe.size > 0 && false) {'],
  [ROUTE, '&& folhaDe.size > 0) {', '&& folhaDe.size > 0 || qualidadeHerdada) {'],
  [ROUTE, '&& folhaDe.size > 0) {', '&& folhaDe.size > 0 || ensaioPersonagemFixo || !kling4TrialCandidate) {'],
  [ROUTE, 'folhasDaReferencia2411, desenho0312.folha || folhaDaReferenciaLigada(FOLHA_DA_REFERENCIA_2411, user.email)), folhasReprovadas2411), typeof textoDaFala2512', 'folhasDaReferencia2411, folhaDaReferenciaLigada(FOLHA_DA_REFERENCIA_2411, user.email)), folhasReprovadas2411), typeof textoDaFala2512'],
  [ROUTE, 'folhasDaReferencia2411, desenho0312.folha || folhaDaReferenciaLigada(FOLHA_DA_REFERENCIA_2411, user.email)), folhasReprovadas2411), typeof textoDaFala2512', 'folhasDaReferencia2411, desenho0312.folha || folhaDaReferenciaLigada(FOLHA_DA_REFERENCIA_2411, user.email)), new Set()), typeof textoDaFala2512'],
  [ROUTE, 'if (desenho0312?.admissao && filme2411) ru2411 = //', 'if (false && filme2411) ru2411 = //'],
  [ROUTE, 'if (desenho0312?.admissao && filme2411) ru2411 = //', 'if (true && filme2411) ru2411 = //'],
  [ROUTE, 'if (desenho0312?.admissao && filme2411) ru2411 = //', 'if (desenho0312?.admissao && filme2411) void //'],
  [ROUTE, 'let ru2411 = admitirReferenciaUnica2411(', "let ru2411 = typeof desenhoFicha0312 !== 'undefined' && desenhoFicha0312.admissao ? null : admitirReferenciaUnica2411("],
  [ROUTE, "const desenho0312 = typeof desenhoFicha0312 !== 'undefined' ? desenhoFicha0312 : null", 'const desenho0312 = { admissao: true, juiz: true, folha: true }'],
]
// o controle: a troca que não muda nada (nos 3 arquivos) NÃO derruba o guardião (prova que os mutantes morrem pela asserção, não pela troca)
for (const f of [MOD, REF, ROUTE]) await suite([f, "KINEO-DESENHO-FICHA-ROTA-0312", "KINEO-DESENHO-FICHA-ROTA-0312"])
let mortos = 0
for (const mu of MUTANTES) {
  assert.ok(local(mu[0]).includes(mu[1]), 'mutante não aplica: ' + mu[1])
  let morreu = false
  try { await suite(mu) } catch { morreu = true }
  assert.ok(morreu, 'mutante SOBREVIVEU: ' + mu[0] + ' :: ' + mu[2])
  mortos++
}
console.log(`ok: ${mortos}/${MUTANTES.length} mutantes mortos`)
