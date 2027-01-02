// KINEO-FICHA-SO-ONDE-CITA-3011 [CEO semana 3, 30/11: pacote "Direção do filme", item 1] — guardião.
// A regra: a ficha de um personagem só fica no plano cujo texto do AUTOR (fala + marcador) o cita; roteiro sem protagonista não ganha ficha; ser que o
// roteiro diz não humano perde a ficha de gente (comida personificada ganha a ficha da coisa). Casos dos filmes da auditoria 1 do Gemini
// (scripts/test-support/ficha-so-onde-cita-3011-casos.mjs):
//  F1 · 02 North Sentinel: os 4 planos perdem "Identity: the sentinelese warrior…" (sem_protagonista); ação, sujeito, feições e proteção do fim ficam.
//  F2 · 05 homem rico: o plano 1 (cita "A wealthy man") fica byte a byte; os planos 2 (Bugattis) e 3 (relógio) perdem a ficha (nao_citado), e o
//       detector do Kling 4 (planoMostraOPersonagem) passa a dizer que o homem não está neles — a frase "Keep the face and outfit of @Image1" não entra.
//  F3 · 03 Kevin la banane: o aposto francês faz o Kevin banana e o "pineapple boss" abacaxi; a ficha de gente sai dos 3 planos e entra a da coisa
//       com rosto onde ela é citada; o 2º passe (o do plano do Kling 4, acrescentarSer false) não mexe de novo.
//  F4 · 10 T-rex e Alossauro: "made it the top hunter" com o Alossauro na frase anterior = não humano; a jaqueta sai dos 3 planos, sem ficha nova.
//  F5 · 08 jovem: "An 18-year-old", "He", "him", "his" citam o único protagonista: nada muda.
//  F6 · 06 1ª pessoa ("my", "me", "I", "someone"): nada muda.
//  F7 · cego por língua (espanhol, papel em inglês, origem autor): nada muda, e o relato diz "cegos".
//  F8 · interruptor: 'internal' só a casa; 'off' nunca; e a rota chama o passe nos dois pontos (cenas antes do still; planos do Kling 4) atrás dele.
//  F9 · entrada vazia ou de tamanhos diferentes: devolve os planos byte a byte.
//  F11 · os casos do revisor independente (30/11): "the apple farmer", "the lion tamer", "Kevin, a banana seller", o caçador que viu um urso, o detetive
//        e o lobo, o Hulk bicho citado por "He", o roteiro em "you" e "Ela" com Joana e Pedro — nenhum perde a ficha, nenhum vira coisa.
//  F12 · a rota só passa no render real da casa com o pedido explícito (dry_run ou direcao_3011): vídeos do dia e série dos pets ficam como hoje.
//  F10 · v2: a trava e a folha não devolvem a ficha tirada — a rota põe as cenas sem ficha no registro fichaCortada1311 (indices) e os trechos de quem
//        não ganha folha (sem protagonista; bicho tipado como gente) em trechos; a comida personificada vira a ficha do elenco (a folha sai banana).
// Mutantes (cada um precisa derrubar ao menos uma checagem): sem a regra do sem-protagonista, sem o pronome, sem a pessoa sem nome, sem a 1ª pessoa,
// sem o aposto, sem o "it", sem o cego, ficha sempre fica, ficha nunca fica, sem a ficha da coisa, sem o acrescentarSer, rota sem o passe.
import fs from 'node:fs'
import { inicioEnsaioClassico } from './test-support/ensaio-classico-3012.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import * as C from './test-support/ficha-so-onde-cita-3011-casos.mjs'

// KINEO-VIRAR-FICHA-3011 [dono 30/11 "Pode virar"] — a porta da rota avaliada nos casos: a expressão é tirada da própria linha da rota e rodada com
// os interruptores e as contas de mentira. 'all': cliente entra, casa só com o pedido; 'internal': só a casa com o pedido; 'off': ninguém.
function portaDaRota(rota, re, ligada) {
  const m = re.exec(rota)
  if (!m) return null
  const expr = m[1].replace(/ as \{[^}]*\}/g, '')
  return (modo, casa, pedido) => new Function('ligada', 'MODO', 'isDryRunAccount', 'user', 'direcaoPedida3011', 'body', `return (${expr})`)(ligada, modo, () => casa, { email: 'x' }, pedido, { direcao_3011: pedido, dry_run: false })
}
const CASOS_DA_PORTA = [['all', false, false, true], ['all', false, true, true], ['all', true, false, false], ['all', true, true, true], ['internal', false, false, false], ['internal', false, true, false], ['internal', true, false, false], ['internal', true, true, true], ['off', false, true, false], ['off', true, true, false]]

const MOD = 'lib/cinematic/fichaSoOndeCita3011.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const carrega = (troca) => {
  const load = createOfflineLoader({ evaluationTimeoutMs: 120000, source: (rel, text) => (troca && rel === MOD ? troca(text) : text) })
  return { L: load('@/' + MOD), K: load('@/lib/kling4Trial.ts') }
}
const FICHA_RE = /Identity: |The same main character appears in this scene, consistent design: |The only person in this shot is the same main character/u
function checagens({ L, K }, rota) {
  const f = []
  const ok = (cond, msg) => { if (!cond) f.push(msg) }
  // F1
  { const r = L.fichaSoOndeCita(C.SENTINELA)
    ok(r.planos.every((p) => !FICHA_RE.test(p)), 'F1 a ficha do guerreiro ficou em algum plano')
    ok(r.relato.sem_ficha.length === 4 && r.relato.sem_ficha.every((x) => x.motivo === 'sem_protagonista'), 'F1 relato: 4 planos sem_protagonista')
    ok(r.planos[0].includes('Main subject of this shot: aerial shot of isolated island, shown in motion.') && r.planos[0].includes('Everyone shown has the natural features of Sentinelese people.') && r.planos[0].endsWith('Mouth closed, no speaking.'), 'F1 a ação, as feições ou a proteção do fim saíram')
    ok(r.planos[2].includes('Close-up of a Sentinelese warrior holding a traditional'), 'F1 a ação do plano 3 saiu') }
  // F2
  { const r = L.fichaSoOndeCita(C.RICO_OMNI)
    ok(r.planos[0] === C.RICO_OMNI.planos[0], 'F2 o plano 1 (cita o homem) mudou')
    ok(!FICHA_RE.test(r.planos[1]) && !FICHA_RE.test(r.planos[2]), 'F2 a ficha ficou nos Bugattis ou no relógio')
    ok(r.relato.sem_ficha.map((x) => `${x.plano}:${x.motivo}`).join(',') === '2:nao_citado,3:nao_citado', `F2 relato ${JSON.stringify(r.relato.sem_ficha)}`)
    ok(r.planos[1].includes('Aerial view of a striking lineup of Bugatti supercars'), 'F2 a ação dos Bugattis saiu')
    const nomes = ['the wealthy man'], q = { descricao: 'wealthy man', metade: false, protagonista: true }
    ok(K.planoMostraOPersonagem(C.RICO_OMNI.planos[1], nomes, q) === true, 'F2 a base deveria pôr o homem nos Bugattis (a ficha estava lá)')
    ok(K.planoMostraOPersonagem(r.planos[1], nomes, q) === false && K.planoMostraOPersonagem(r.planos[2], nomes, q) === false, 'F2 o Kling 4 ainda põe o homem nos Bugattis/relógio')
    ok(K.planoMostraOPersonagem(r.planos[0], nomes, q) === true, 'F2 o Kling 4 tirou o homem do plano 1') }
  // F3
  { const r = L.fichaSoOndeCita(C.BANANA)
    ok(r.planos.every((p) => !/a man in his (?:thirties|fifties)|leather jacket|navy suit/u.test(p)), 'F3 a ficha de gente do Kevin ou do chefe ficou')
    ok(r.planos.every((p) => /Kevin, an anthropomorphic banana character/u.test(p)), 'F3 o Kevin não virou a banana com rosto em todo plano')
    ok(/the pineapple boss, an anthropomorphic pineapple character/u.test(r.planos[2]) && !/pineapple character/u.test(r.planos[0]), 'F3 o chefe abacaxi: só no plano 3')
    ok(JSON.stringify(r.relato.nao_humanos) === JSON.stringify([{ nome: 'Kevin', especie: 'banana', comida: true }, { nome: 'the pineapple boss', especie: 'pineapple', comida: true }]), `F3 nao_humanos ${JSON.stringify(r.relato.nao_humanos)}`)
    const de_novo = L.fichaSoOndeCita({ ...C.BANANA, planos: r.planos, acrescentarSer: false })
    ok(!de_novo.relato.mudou && de_novo.planos.every((p, i) => p === r.planos[i]), 'F3 o 2º passe mexeu na ficha da banana')
    const sem_cena = L.fichaSoOndeCita({ ...C.BANANA, acrescentarSer: false })
    ok(sem_cena.planos.every((p) => !/anthropomorphic/u.test(p) && !/leather jacket/u.test(p)), 'F3 com acrescentarSer false não pode acrescentar a ficha da coisa') }
  // F4
  { const r = L.fichaSoOndeCita(C.DINO)
    ok(r.planos.every((p) => !/green jacket|khaki trousers|a man in his forties/u.test(p)), 'F4 a jaqueta/calça ficou no dinossauro')
    ok(r.relato.nao_humanos.length === 1 && r.relato.nao_humanos[0].especie === 'allosaurus', `F4 espécie ${JSON.stringify(r.relato.nao_humanos)}`)
    ok(r.relato.ser_personificado.length === 0 && r.planos.every((p) => !/anthropomorphic/u.test(p)), 'F4 bicho não ganha ficha de comida')
    ok(r.planos[2] === 'Photoreal film. An Allosaurus stalking through a Jurassic forest.', `F4 plano 3: ${r.planos[2]}`) }
  // F5 · F6 · F7
  for (const [c, tag] of [[C.JOVEM_8, 'F5'], [C.SOSIA, 'F6'], [C.CEGO, 'F7']]) {
    const r = L.fichaSoOndeCita(c)
    ok(!r.relato.mudou && r.planos.every((p, i) => p === c.planos[i]), `${tag} mudou: ${JSON.stringify(r.relato.sem_ficha)}`)
  }
  ok(JSON.stringify(L.fichaSoOndeCita(C.CEGO).relato.cegos) === '["the man"]', 'F7 o relato não diz cego')
  // F8
  ok(L.fichaSoOndeCitaLigada('internal', true) === true && L.fichaSoOndeCitaLigada('internal', false) === false && L.fichaSoOndeCitaLigada('off', true) === false && L.fichaSoOndeCitaLigada('all', false) === true, 'F8 interruptor')
  ok(L.FICHA_SO_ONDE_CITA_3011 === 'all', 'F8 o commit não está em all (KINEO-VIRAR-FICHA-3011, dono 30/11)')
  ok(/const fichaSoOndeCita3011 = fichaSoOndeCitaLigada\(FICHA_SO_ONDE_CITA_3011, isDryRunAccount\(user\.email\)\)/u.test(rota), 'F8 a rota não liga pelo interruptor + conta exata')
  ok(/if \(fichaSoOndeCita3011\) \{ try \{ const r3011 = fichaSoOndeCita\(\{ planos: classicScenePrompts,/u.test(rota), 'F8 a rota não passa nas cenas')
  ok(/if \(typeof fichaSoOndeCita3011 !== 'undefined' && fichaSoOndeCita3011\) \{ try \{ const t3011 = textosDoAutor3011\(q \? q\.grupos\.flat\(\) : null\);[^\n]*acrescentarSer: false/u.test(rota), 'F8 a rota não passa nos planos do Kling 4')
  {
    const cena = rota.indexOf('const r3011 = fichaSoOndeCita({ planos: classicScenePrompts')
    const aplicado = rota.indexOf('classicScenePrompts[i] = r3011.planos[i]')
    const ensaio = inicioEnsaioClassico(rota)
    const fotos = rota.indexOf('const STILL_POOL = ')
    const prompt = rota.indexOf('const scenePrompt = classicScenePrompts[idx]')
    const primeira = rota.indexOf('const primeira0201 = ')
    const inicial = rota.indexOf("const inicial0201 = idx === 0 && typeof primeira0201 !== 'undefined' && primeira0201")
    const still = rota.indexOf('const url = inicial0201 ? await inicial0201 : inheritedUrl ?? await generateCinematicSceneStill({')
    ok(cena > 0 && aplicado > cena && ensaio > aplicado && primeira > ensaio && primeira < fotos && inicial > prompt && inicial < still &&
      fotos > ensaio && prompt > fotos && still > prompt &&
      rota.slice(still, rota.indexOf('})', still)).includes('scenePrompt: visualParaImagemOuReserva(scenePrompt, idx)'),
    'F8 o passe das cenas precisa vir antes do dry-run e do still')
  }
  // F11
  for (const cs of C.REVISOR_GENTE) { const r = L.fichaSoOndeCita(cs), so = cs.nome.startsWith('the detective') || ['frase clivada', 'frase clivada com vírgula', 'posse do papel'].includes(cs.nome) ? '1:nao_citado' : ''; ok(r.relato.sem_ficha.map((x) => `${x.plano}:${x.motivo}`).join(',') === so && r.relato.nao_humanos.length === 0 && r.relato.trechos_sem_folha.length === 0 && !r.relato.sem_protagonista, `F11 ${cs.nome}: ${JSON.stringify({ sem: r.relato.sem_ficha, nh: r.relato.nao_humanos })}`) } // o detetive: só o plano do lobo (que não o cita) sai
  { const p = C.REVISOR_GENTE.find((x) => x.nome.startsWith('Joana')); const sem = L.fichaSoOndeCita({ ...p, elenco: p.elenco.map((f) => ({ ...f, genero: null })) }); ok(!sem.relato.mudou, 'F11 sem gênero, o "Ela" vale para os dois já citados') }
  // F12
  ok(/const direcaoPedida3011 = body\.dry_run === true \|\| \(body as \{ direcao_3011\?: unknown \}\)\.direcao_3011 === true/u.test(rota), 'F12 o pedido explícito mudou')
  { const porta = portaDaRota(rota, /const fichaSoOndeCita3011 = fichaSoOndeCitaLigada\(FICHA_SO_ONDE_CITA_3011, isDryRunAccount\(user\.email\)\) && (\(!isDryRunAccount\(user\.email\) \|\| direcaoPedida3011\)) && !qualidadeHerdada/u)
    ok(!!porta, 'F12 a porta da rota mudou de forma')
    if (porta) for (const [modo, casa, pedido, esperado] of CASOS_DA_PORTA) ok((L.fichaSoOndeCitaLigada(modo, casa) && porta(modo, casa, pedido)) === esperado, `F12 porta: modo ${modo}, casa ${casa}, pedido ${pedido} → esperado ${esperado}`) }
  // F10
  { const s = L.fichaSoOndeCita(C.SENTINELA), d = L.fichaSoOndeCita(C.DINO), r = L.fichaSoOndeCita(C.RICO_OMNI), b = L.fichaSoOndeCita(C.BANANA)
    ok(s.relato.sem_protagonista === true && s.relato.trechos_sem_folha.length === 4 && s.relato.trechos_sem_folha.every((x) => x.startsWith('Identity: the sentinelese warrior')), `F10 sentinela trechos_sem_folha ${s.relato.trechos_sem_folha.length}`)
    ok(d.relato.trechos_sem_folha.length === 3 && d.relato.nao_humanos[0].comida === false, 'F10 o dinossauro precisa sair da folha')
    ok(r.relato.trechos_sem_folha.length === 0 && r.relato.sem_protagonista === false, 'F10 o homem rico não pode perder a folha (ele está no plano 1)')
    ok(b.relato.trechos_sem_folha.length === 0, 'F10 a banana ganha folha (da coisa), não sai')
    const e = L.elencoDepoisDoPasse(C.BANANA.elenco.map((f) => ({ ...f, canonica: 'Kevin, a man in his thirties' })), b.relato)
    ok(e[0].tipo === 'criatura' && /Kevin, an anthropomorphic banana character/u.test(e[0].canonica) && /the pineapple boss, an anthropomorphic pineapple/u.test(e[1].canonica), 'F10 o elenco não virou a coisa personificada')
    const e2 = L.elencoDepoisDoPasse(C.RICO_OMNI.elenco, r.relato); ok(e2[0] === C.RICO_OMNI.elenco[0], 'F10 o elenco do homem rico mudou')
    ok(/for \(const x of r3011\.relato\.sem_ficha\) fichaCortada1311\.indices\.add\(x\.plano - 1\)/u.test(rota), 'F10 a rota não registra as cenas sem ficha (a trava devolveria)')
    ok(/fichaCortada1311\.trechos\.push\(\.\.\.r3011\.relato\.trechos_sem_folha\)/u.test(rota), 'F10 a rota não tira da folha quem não ganha folha')
    ok(/elencoDoAjuste\.splice\(0, elencoDoAjuste\.length, \.\.\.e3011\)/u.test(rota), 'F10 a rota não troca o elenco pela coisa personificada')
    ok(rota.indexOf('const fichaCortada1311 = novaFichaCortada()') < rota.indexOf('const r3011 = fichaSoOndeCita({ planos: classicScenePrompts') && rota.indexOf('const r3011 = fichaSoOndeCita({ planos: classicScenePrompts') < rota.indexOf('const elencoDaFolha1311 = elencoSemFichaCortada(elencoDoAjuste, fichaCortada1311)'), 'F10 a ordem: registro → passe → folha') }
  // F9
  { const r = L.fichaSoOndeCita({ ...C.RICO_OMNI, textos: C.RICO_OMNI.textos.slice(1) }); ok(!r.relato.mudou && r.planos.every((p, i) => p === C.RICO_OMNI.planos[i]), 'F9 tamanhos diferentes mexeram')
    const v = L.fichaSoOndeCita({ ...C.RICO_OMNI, elenco: [] }); ok(!v.relato.mudou, 'F9 elenco vazio mexeu') }
  return f
}

const rota = fs.readFileSync(ROTA, 'utf8')
const base = checagens(carrega(null), rota)
if (base.length) { console.error('FAIL\n' + base.join('\n')); process.exit(1) }
console.log('ok · F1-F9 passam na ponta')

const MUTANTES = [
  ['sem a regra do sem-protagonista', (s) => s.replace("const semProtagonista = a.elenco.every(", 'const semProtagonista = false && a.elenco.every(')],
  ['sem o pronome da 3ª pessoa', (s) => s.replace('if (citaPorPronome(t, TERCEIRA_RE)) {', 'if (false) {')],
  ['sem a pessoa sem nome', (s) => s.replace('if (protCitavel && unicoHumano && PESSOA_SEM_NOME_RE.test(t)) marca(protagonista)', '')],
  ['sem a 1ª pessoa', (s) => s.replace('if (protCitavel && primeiraNoFilme && citaPorPronome(t, PRIMEIRA_RE)) marca(protagonista)', '')],
  ['sem o aposto', (s) => s.replace('for (const m of texto.matchAll(ap)) {', 'for (const m of [].values()) {')],
  ['sem o "it"', (s) => s.replace('if (!nucleo || !predicado.test(fs[i])) continue', 'continue')],
  ['sem o cego', (s) => s.replace("(relato.cegos.includes(p.nome) || (citados.get(p.nome)?.[k] ?? false))", '(citados.get(p.nome)?.[k] ?? false)')],
  ['ficha sempre fica', (s) => s.replace('if (todos.some(fica)) return plano', 'if (true) return plano')],
  ['ficha nunca fica', (s) => s.replace('if (todos.some(fica)) return plano', 'if (false) return plano')],
  ['sem a ficha da coisa', (s) => s.replace('novo = `${novo.replace(/\\s+$/u, \'\')} The same main character appears in this scene, consistent design: ${ficha}.`', 'void ficha')],
  ['sem o acrescentarSer', (s) => s.replace('if (a.acrescentarSer === false || !e', 'if (!e')],
  ['sem a ficha que já é da coisa', (s) => s.replace('(!naoHumano.has(p.nome) || jaEDaCoisa(p))', '!naoHumano.has(p.nome)')],
  ['sem os trechos sem folha', (s) => s.replace('trechos.forEach((t, i) => { if (donos[i].every(semFolha)) relato.trechos_sem_folha.push(t) })', '')],
  ['elenco sem a coisa personificada', (s) => s.replace("return n ? ({ ...f, tipo: 'criatura'", "return false && n ? ({ ...f, tipo: 'criatura'")],
  ['espécie em qualquer palavra do papel', (s) => s.replace('{ const u = pal[pal.length - 1]; const e =', 'for (const u of pal) { const e =')],
  ['aposto sem olhar o agente', (s) => s.replace('if (e && !(m[2] && AGENTE_RE.test(m[2]) && !NAO_AGENTE.has(m[2].toLowerCase()))) return e', 'if (e) return e')],
  ['"it" sem o predicado', (s) => s.replace("(?:made it|it (?:was|is|became|becomes|remains|remained)|it['’]s)\\\\s+(?:the|a|an)\\\\s+(?:[\\\\p{L}-]+\\\\s+){0,2}${escapa(nucleo)}", "(?:it|its)")],
  ['pronome só para o protagonista humano', (s) => s.replace('if (alvos.length) alvos.forEach(marca); else if', 'if (false) alvos.forEach(marca); else if')],
  ['sem a 2ª pessoa', (s) => s.replace('if (protCitavel && segundaNoFilme && SEGUNDA_RE.test(t)) marca(protagonista)', '')],
  ['sem o gênero do pronome', (s) => s.replace("(!p.genero || (masc && p.genero === 'man') || (fem && p.genero === 'woman') || (!masc && !fem))", "(p.genero === 'man')")],
  ['sem o núcleo seguido da espécie (boss ananas)', (s) => s.replace('if (daCoisa.length) for (const m of texto.matchAll(re))', 'if (false) for (const m of texto.matchAll(re))')],
  ['sobrenome de bicho conta', (s) => s.replace('const e = /^\\p{Lu}/u.test(u) && !GENERO_DE_DINO_RE.test(u) ? null : especieDaPalavra(u)', 'const e = especieDaPalavra(u)')],
  ['frase clivada como predicado', (s) => s.replace("(?!,?\\\\s+(?:who|that|which|whom)(?![\\\\p{L}])|['’]s(?![\\\\p{L}]))", '')],
  ['interruptor sempre ligado', (s) => s.replace("modo === 'all' || (modo === 'internal' && contaDoEnsaio)", 'true')],
]
let vivos = 0
for (const [nome, troca] of MUTANTES) {
  const src = fs.readFileSync(MOD, 'utf8')
  if (troca(src) === src) { console.error(`MUTANTE NÃO APLICOU: ${nome}`); vivos++; continue }
  const falhas = checagens(carrega(troca), rota)
  if (!falhas.length) { console.error(`MUTANTE VIVO: ${nome}`); vivos++ } else console.log(`morto · ${nome} (${falhas[0]})`)
}
for (const [nome, de, para] of [['rota sem o pedido explícito da casa', '(!isDryRunAccount(user.email) || direcaoPedida3011)', '(true || direcaoPedida3011)'], ['rota que barra o cliente', '(!isDryRunAccount(user.email) || direcaoPedida3011)', '(direcaoPedida3011)'], ['rota sem registrar as cenas', 'for (const x of r3011.relato.sem_ficha) fichaCortada1311.indices.add(x.plano - 1)', 'void 0'], ['rota sem tirar da folha', 'fichaCortada1311.trechos.push(...r3011.relato.trechos_sem_folha)', 'void 0']]) {
  const m = rota.replace(de, para); if (m === rota) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  if (!checagens(carrega(null), m).length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome) }
{ const semPasso = rota.replace('if (fichaSoOndeCita3011) { try { const r3011 = fichaSoOndeCita({ planos: classicScenePrompts,', 'if (false) { try { const r3011 = fichaSoOndeCita({ planos: classicScenePrompts,')
  if (!checagens(carrega(null), semPasso).length) { console.error('MUTANTE VIVO: rota sem o passe das cenas'); vivos++ } else console.log('morto · rota sem o passe das cenas') }
// Mover o passe para dentro do ensaio ou antecipar o still precisa derrubar F8.
const passe = rota.split('\n').find(l => l.includes('const r3011 = fichaSoOndeCita({ planos: classicScenePrompts'))
const inicio = 'if (body.dry_run === true && (contaDaCasaNoEnsaio2412 || isDryRunAccount(user.email))) {'
const lote = rota.indexOf('for (let start = 0; start < anchorCount &&')
const fimLote = rota.indexOf("if (typeof juizDoPedido2712 !== 'undefined' && juizDoPedido2712)", lote)
if (lote < 0 || fimLote < lote) throw Error('F8 sem lote de imagens para a contraprova')
const fotos = rota.slice(lote, fimLote)
for (const m of [
  rota.replace(passe, '').replace(inicio, () => inicio + '\n' + passe),
  rota.replace(fotos, '').replace(passe, () => fotos + '\n' + passe),
]) {
  if (!checagens(carrega(null), m).some(x => x.startsWith('F8 o passe das cenas'))) vivos++
}
if (vivos) { console.error(`FAIL · ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log(`PASS · ${MUTANTES.length + 7} mutantes mortos`)
process.exit(0)
