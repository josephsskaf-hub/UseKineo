// KINEO-UM-ROSTO-POR-PAPEL-1012 [CEO 09/12, conserto nº 1 da nota: "um rosto para dois papéis"] — guardião.
// A regra (lib/cinematic/fichaSoOndeCita3011.ts, atrás de UM_ROSTO_POR_PAPEL_1012): a ficha e o @Image de um personagem só ficam no plano cuja seção do
// AUTOR (marcador + fala) o cita. Saem quando (a) o marcador nomeia outro papel humano e a fala não tem o personagem como sujeito; (b) o mesmo núcleo com
// outro modificador ("man" antes de "young man"); o pronome da outra pessoa não cita o personagem; a ficha sem dono no elenco fica só onde o papel dela é citado.
// Casos (scripts/test-support/um-rosto-por-papel-1012-casos.mjs):
//  P1 · pescador b74f70c6: o plano [man fishing at sea sunrise] perde "Visible: the young man"; os planos do rapaz (3 e 4) ficam byte a byte.
//  P2 · o montador do Kling 4/Omni: sem a presença, o plano 1 ganha "@Image1" (o defeito); com presencaSemUmRosto1012, não; 3 e 4 continuam com ela.
//  P3 · a ficha herdada no plano 2 ("he caught nothing", o pescador) sai pelo pronome da outra pessoa.
//  F1 · faroeste 453a7825: a ficha do prefeito sai dos planos 1-3 e fica no 4 (o prefeito), byte a byte; "mysterious stranger" NÃO é outra pessoa.
//  F2 · faroeste com a ficha do forasteiro: sai do plano 4 (o prefeito), fica nos 1-3.
//  F3 · só a regra (a): o prefeito só no marcador do plano 4 ("His words alone changed everything.").
//  E1 · as cenas do ensaio de 10/12 (faroeste): duas fichas por cena — sai só a de quem a cena não cita (prefeito nas 1-2, forasteiro na 3).
//  E2 · a cena fundida do pescador ("he" antes do marcador "man fishing"): sai o rapaz.
//  N1 · não regressão: detetive, faroleiro, Twinkle, Kyoto e a egípcia de 02/12 — a chave ligada devolve os planos e o relato de antes.
//  K  · a chave: 'internal' = só a casa; 'off' ninguém; a rota passa a chave nos dois passes e tira o @Image pela presença.
//  K2 · [prova paga 10/12] o render REAL da casa só liga o um-rosto com direcao_3011:true no corpo (o ensaio liga sozinho pelo dry_run); 'public' = o cliente
//       entra pelo 'all' do 3011. Para provar o conserto com render pago da casa: mandar direcao_3011:true e conferir o corpo REAL, não só o ensaio.
// Mutantes: sem (a), sem (b), chave 'off', rota: a casa sem exigir a direção, rota: a direção sem o direcao_3011, sem a decisão por trecho, antecedente sem o marcador, sem o pronome da outra pessoa, sem a ficha sem dono, contraste vira qualquer adjetivo, presença sem efeito,
// rota sem a chave, rota sem a presença.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import * as C from './test-support/um-rosto-por-papel-1012-casos.mjs'

const MOD = 'lib/cinematic/fichaSoOndeCita3011.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const carrega = (troca) => {
  const load = createOfflineLoader({ evaluationTimeoutMs: 120000, source: (rel, text) => (troca && rel === MOD ? troca(text) : text) })
  return { L: load('@/' + MOD), K: load('@/lib/kling4Trial.ts') }
}
const passe = (L, caso, um) => L.fichaSoOndeCita({ planos: caso.planos, textos: caso.textos, elenco: caso.elenco, roteiro: caso.roteiro, acrescentarSer: false, umRosto: um })
const semUm = (r) => { const { um_rosto_por_papel: _u, ...resto } = r; return JSON.stringify(resto) }
const REF = { imageUrl: 'https://exemplo.test/rapaz.png', frase: 'Keep the face and outfit of @Image1.', nomes: ['the young man', 'man'], metades: [false, false, false, false] }
const DUR = [4, 4, 4, 3]

function checagens({ L, K }, rota) {
  const falhas = []
  const ok = (c, msg) => { if (!c) falhas.push(msg) }
  ok(L.UM_ROSTO_POR_PAPEL_1012 === 'public', 'K a chave não está public (dono 10/12 ~01:00, prova 33fc57ec)')
  ok(L.umRostoPorPapelLigado(L.UM_ROSTO_POR_PAPEL_1012, true) === true && L.umRostoPorPapelLigado(L.UM_ROSTO_POR_PAPEL_1012, false) === true && L.umRostoPorPapelLigado('internal', false) === false && L.umRostoPorPapelLigado('off', true) === false, 'K public liga casa e cliente; internal só a casa; off ninguém')
  ok(L.umRostoPorPapelLigado('off', true) === false && L.umRostoPorPapelLigado('public', false) === true, 'K a tabela da chave')
  // P1
  { const off = passe(L, C.PESCADOR, false), on = passe(L, C.PESCADOR, true)
    ok(off.planos.every((p, i) => p === C.PESCADOR.planos[i]), 'P1 desligada, o pescador mudou (devia ficar como a main)')
    ok(!/Visible: the young man/.test(on.planos[0]) && /man fishing at sea sunrise, shown in motion/.test(on.planos[0]), 'P1 o plano do pescador ainda leva a ficha do rapaz (ou perdeu a ação)')
    ok(on.planos[1] === C.PESCADOR.planos[1] && on.planos[2] === C.PESCADOR.planos[2] && on.planos[3] === C.PESCADOR.planos[3], 'P1 os planos 2-4 mudaram')
    ok(JSON.stringify(on.relato.um_rosto_por_papel?.sem_ficha) === JSON.stringify([{ plano: 1, nome: 'the young man', regra: 'b' }]), 'P1 o relato não diz plano 1, regra b')
    ok(on.relato.um_rosto_por_papel?.outros.some((o) => o.plano === 1 && o.papel === 'man' && o.regra === 'b'), 'P1 o relato não lê o pescador como outra pessoa')
    // P2 — o montador
    const monta = (planos, ref) => K.buildKling4ReferenciaUnicaInput(planos.map((prompt, i) => ({ prompt, duration: DUR[i] })), ref)
    const antes = monta(off.planos, REF), depois = monta(on.planos, L.presencaSemUmRosto1012(REF, on.relato.um_rosto_por_papel, 4))
    ok(!!antes && /@Image1/.test(antes.input.multi_prompt[0].prompt), 'P2 o defeito não se reproduz (o plano 1 sem a chave devia levar @Image1)')
    ok(!!depois && !/@Image1/.test(depois.input.multi_prompt[0].prompt), 'P2 o plano do pescador ainda leva @Image1')
    ok(!!depois && /@Image1/.test(depois.input.multi_prompt[2].prompt) && /@Image1/.test(depois.input.multi_prompt[3].prompt), 'P2 os planos do rapaz perderam @Image1')
    ok(L.presencaSemUmRosto1012(REF, off.relato.um_rosto_por_papel, 4) === REF && L.presencaSemUmRosto1012(REF, { versao: 'x', outros: [], sem_ficha: [] }, 4) === REF, 'P2 sem plano da regra a referência mudou')
    const seg = L.presencaSemUmRosto1012({ ...REF, presenca: [true, true, null, true], segundo: { nomes: ['the old man'], presenca: [true, false, true, true] } }, on.relato.um_rosto_por_papel, 4)
    ok(JSON.stringify(seg.presenca) === JSON.stringify([false, true, null, true]) && JSON.stringify(seg.segundo.presenca) === JSON.stringify([true, false, true, true]), 'P2 a presença dada antes não foi mantida (ou o 2º personagem perdeu a sua)') }
  // P3
  { const on = passe(L, C.PESCADOR_HERDADO, true)
    ok(!/Visible: the young man/.test(on.planos[1]), 'P3 o "he" do pescador ainda dá a ficha do rapaz ao plano 2')
    ok(on.relato.um_rosto_por_papel?.sem_ficha.some((x) => x.plano === 2 && x.regra === 'pronome'), 'P3 o relato não diz plano 2, pronome')
    ok(on.planos[2] === C.PESCADOR_HERDADO.planos[2] && on.planos[3] === C.PESCADOR_HERDADO.planos[3], 'P3 os planos do rapaz mudaram') }
  // F1
  { const off = passe(L, C.FAROESTE, false), on = passe(L, C.FAROESTE, true)
    ok(off.planos.every((p, i) => p === C.FAROESTE.planos[i]), 'F1 desligada, o faroeste mudou')
    ok([0, 1, 2].every((i) => !/the mayor/.test(on.planos[i])), 'F1 a ficha do prefeito ainda está num dos planos 1-3 (o forasteiro com o rosto dele)')
    ok(/A lone figure in a dusty coat strides confidently/.test(on.planos[0]) && /dusty saloon doors swinging open/.test(on.planos[1]), 'F1 a ação do autor sumiu')
    ok(on.planos[3] === C.FAROESTE.planos[3], 'F1 o plano do prefeito mudou')
    ok(JSON.stringify(on.relato.um_rosto_por_papel?.sem_ficha.map((x) => [x.plano, x.regra])) === JSON.stringify([[1, 'sem_dono'], [2, 'sem_dono'], [3, 'sem_dono']]), 'F1 o relato não diz 1-3 sem_dono')
    ok(!on.relato.um_rosto_por_papel?.outros.some((o) => o.regra === 'b'), 'F1 "mysterious stranger" virou outra pessoa (só o contraste separa)')
    ok(on.relato.trechos_sem_folha.length === 0, 'F1 a ficha sem dono foi ao registro de quem fica sem folha') }
  // F2
  { const on = passe(L, C.FAROESTE_FORASTEIRO, true)
    ok(!/skilled stranger/.test(on.planos[3]), 'F2 o plano do prefeito ainda leva a ficha do forasteiro')
    ok([0, 1, 2].every((i) => on.planos[i] === C.FAROESTE_FORASTEIRO.planos[i]), 'F2 os planos do forasteiro mudaram') }
  // F3
  { const on = passe(L, C.FAROESTE_SO_MARCADOR, true), off = passe(L, C.FAROESTE_SO_MARCADOR, false)
    ok(/skilled stranger/.test(off.planos[3]), 'F3 sem a chave o caso não reproduz (o "his" devia citar o forasteiro)')
    ok(!/skilled stranger/.test(on.planos[3]) && on.relato.um_rosto_por_papel?.sem_ficha.some((x) => x.plano === 4 && x.regra === 'a'), 'F3 o marcador com o prefeito não tirou a ficha do forasteiro (regra a)')
    ok([0, 1, 2].every((i) => on.planos[i] === C.FAROESTE_SO_MARCADOR.planos[i]), 'F3 os planos do forasteiro mudaram') }
  // E1/E2 — as cenas do ensaio grátis de 10/12 (main): 3 cenas, duas fichas em cada cena do faroeste
  { const off = passe(L, C.FAROESTE_CENAS, false), on = passe(L, C.FAROESTE_CENAS, true)
    ok(off.planos.every((p, i) => p === C.FAROESTE_CENAS.planos[i]), 'E1 desligada, as cenas do faroeste mudaram')
    ok([0, 1].every((i) => !/the mayor/.test(on.planos[i]) && /skilled stranger/.test(on.planos[i])), 'E1 cenas 1-2: devia sair só o prefeito e ficar o forasteiro')
    ok(/the mayor/.test(on.planos[2]) && !/skilled stranger/.test(on.planos[2]) && /The corrupt mayor, looking defeated/.test(on.planos[2]), 'E1 cena 3: devia ficar só o prefeito (e a ação)')
    ok(on.relato.sem_ficha.length === 1 && on.relato.sem_ficha[0].plano === 3, 'E1 o registro da trava devia ter só a cena 3 (o forasteiro tirado)') }
  { const on = passe(L, C.PESCADOR_CENAS, true)
    ok(!/the young man/.test(on.planos[0]) && /A man stands alone in a small boat at sunrise/.test(on.planos[0]), 'E2 a cena fundida do pescador (he antes do marcador) ainda leva o rapaz')
    ok(on.planos[1] === C.PESCADOR_CENAS.planos[1] && on.planos[2] === C.PESCADOR_CENAS.planos[2], 'E2 as cenas do rapaz mudaram') }
  // N1
  for (const caso of [...C.UM_PROTAGONISTA, C.EGIPCIA_0212]) {
    const off = passe(L, caso, false), on = passe(L, caso, true)
    ok(on.planos.every((p, i) => p === off.planos[i]) && semUm(on.relato) === semUm(off.relato) && (on.relato.um_rosto_por_papel?.sem_ficha.length ?? 0) === 0, `N1 ${caso.nome}: a chave mudou o filme`)
  }
  // a rota
  ok(/const umRosto1012 = umRostoPorPapelLigado\(UM_ROSTO_POR_PAPEL_1012, isDryRunAccount\(user\.email\) \|\| isInternalEmail\(user\.email\)\)/.test(rota), 'K a rota não decide a chave pela casa')
  ok(/fichaSoOndeCita\(\{ planos: classicScenePrompts, textos: textosDoAutor3011\(null\), elenco: elencoDoAjuste, roteiro: prompt, umRosto: umRosto1012 \}\)/.test(rota), 'K a rota não passa a chave nas cenas')
  ok(/fichaSoOndeCita\(\{ planos: r\.prompts, textos: t3011, elenco: elencoDoAjuste, roteiro: prompt, acrescentarSer: false, umRosto: typeof umRosto1012 !== 'undefined' && umRosto1012 \}\)/.test(rota), 'K a rota não passa a chave nos planos')
  ok(/relato3011\.planos = null \/\/ KINEO-UM-ROSTO-POR-PAPEL-1012/.test(rota), 'K o relato dos planos não é zerado a cada montagem')
  ok(/referenciaUnica: presencaSemUmRosto1012\(ru1012, relato3011\.planos\.um_rosto_por_papel, r\.prompts\.length\)/.test(rota), 'K a rota não tira o @Image pela presença')
  { const iPasse = rota.indexOf("acrescentarSer: false, umRosto: typeof umRosto1012"), iRef = rota.indexOf('referenciaUnica: { ...a.timing.referenciaUnica, metades:'), iPres = rota.indexOf('referenciaUnica: presencaSemUmRosto1012(')
    ok(iPasse > 0 && iRef > iPasse && iPres > iRef, 'K a ordem: passe → referência por seção → presença') }
  // K2 [prova paga 10/12, lição da CEO] o um-rosto só age DENTRO do passe 3011. No render REAL da casa o passe só roda com direcao_3011:true (o ensaio liga
  // sozinho pelo dry_run): sem a chave no corpo, o render da casa sai pelo caminho antigo (37a83b57 e daba7f77 saíram assim). O cliente entra pelo 'all'.
  ok(/const direcaoPedida3011 = body\.dry_run === true \|\| \(body as \{ direcao_3011\?: unknown \}\)\.direcao_3011 === true/.test(rota), 'K2 a direção da casa não é dry_run OU direcao_3011:true')
  ok(/const fichaSoOndeCita3011 = fichaSoOndeCitaLigada\(FICHA_SO_ONDE_CITA_3011, isDryRunAccount\(user\.email\)\) && \(!isDryRunAccount\(user\.email\) \|\| direcaoPedida3011\) && /.test(rota), 'K2 o passe 3011 da casa não exige a direção (o render real da casa ligaria sem direcao_3011)')
  ok(/if \(fichaSoOndeCita3011\) \{ try \{ const r3011 = fichaSoOndeCita\(\{ planos: classicScenePrompts,[^\n]*umRosto: umRosto1012/.test(rota) && /fichaSoOndeCita3011 !== 'undefined' && fichaSoOndeCita3011\) \{ try \{ const t3011[^\n]*umRosto: typeof umRosto1012/.test(rota), 'K2 o um-rosto roda fora do portão do passe 3011')
  ok(L.FICHA_SO_ONDE_CITA_3011 === 'all' && L.fichaSoOndeCitaLigada(L.FICHA_SO_ONDE_CITA_3011, false) === true && L.umRostoPorPapelLigado('public', false) === true, "K2 com o um-rosto em 'public' o cliente não entraria pelo 'all' do 3011")
  return falhas
}

const rota = fs.readFileSync(ROTA, 'utf8')
const base = checagens(carrega(null), rota)
if (base.length) { console.log('FAIL na ponta:\n  ' + base.join('\n  ')); process.exit(1) }
console.log('ok · P1-P3, F1-F3, N1 e K passam na ponta')

const MUTANTES = [
  ['sem (a)', (s) => s.replace('if (tira.some(Boolean) && c.some((x, k) => x && !tira[k]))', 'if (false)')],
  ['sem (b)', (s) => s.replace("  if (temNomeProprio(p) || (p.tipo ?? 'humano') !== 'humano') return null\r\n  const pal", '  return null\r\n  const pal').replace("  if (temNomeProprio(p) || (p.tipo ?? 'humano') !== 'humano') return null\n  const pal", '  return null\n  const pal')],
  ["chave 'off'", (s) => s.replace("export const UM_ROSTO_POR_PAPEL_1012: ModoUmRostoPorPapel1012 = 'public'", "export const UM_ROSTO_POR_PAPEL_1012: ModoUmRostoPorPapel1012 = 'off'")],
  ['chave ignorada (passe sempre como antes)', (s) => s.replace('const um = a.umRosto === true', 'const um = false')],
  ['sem o pronome da outra pessoa', (s) => s.replace('const outro1012 = um ? alvoDoPronome1012(k) : null', 'const outro1012 = null')],
  ['sem a ficha sem dono', (s) => s.replace('(donos[i].length === 0 ? donoDePapel1012(t) : null)', '(null)')],
  ['contraste vira qualquer adjetivo', (s) => s.replace('(contraste.has(o.prev) || (neutro && k < primeiraEu))', '(!neutro || contraste.has(o.prev) || (neutro && k < primeiraEu))')],
  ['sem a decisão por trecho', (s) => s.replace('if (dePapel.length && (todos.some(fica) || papelFica.some(Boolean))) {', 'if (false) {')],
  ['antecedente sem o marcador', (s) => s.replace('return noMarcador.length ? noMarcador[0].outro : null', 'return null')],
  ['presença sem efeito', (s) => s.replace('if (!relato || !relato.sem_ficha.length || nPlanos < 1) return ref', 'return ref')],
  ['a ficha sem dono vai ao registro sem folha', (s) => s.replace('    if (dePapel.length) relato.trechos_sem_folha', '    if (false) relato.trechos_sem_folha')],
]
const MUTANTES_DA_ROTA = [
  ['rota sem a chave nos planos', (r) => r.replace(", umRosto: typeof umRosto1012 !== 'undefined' && umRosto1012 })", ' })')],
  ['rota: a casa sem exigir a direção', (r) => r.replace('isDryRunAccount(user.email)) && (!isDryRunAccount(user.email) || direcaoPedida3011) && ', 'isDryRunAccount(user.email)) && ')],
  ['rota: a direção sem o direcao_3011', (r) => r.replace('const direcaoPedida3011 = body.dry_run === true || (body as { direcao_3011?: unknown }).direcao_3011 === true', 'const direcaoPedida3011 = body.dry_run === true')],
  ['rota sem a presença', (r) => r.replace('referenciaUnica: presencaSemUmRosto1012(ru1012, relato3011.planos.um_rosto_por_papel, r.prompts.length)', 'referenciaUnica: ru1012')],
]
const fonte = fs.readFileSync(MOD, 'utf8')
let vivos = 0
for (const [nome, troca] of MUTANTES) {
  if (troca(fonte) === fonte) { console.log('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  let f
  try { f = checagens(carrega(troca), rota) } catch (e) { f = ['lançou: ' + (e instanceof Error ? e.message : String(e))] }
  if (f.length) console.log('morto · ' + nome)
  else { console.log('VIVO · ' + nome); vivos++ }
}
const L0 = carrega(null)
for (const [nome, troca] of MUTANTES_DA_ROTA) {
  const r2 = troca(rota)
  if (r2 === rota) { console.log('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  if (checagens(L0, r2).length) console.log('morto · ' + nome)
  else { console.log('VIVO · ' + nome); vivos++ }
}
if (vivos) { console.log(`FAIL · ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log(`PASS · ${MUTANTES.length + MUTANTES_DA_ROTA.length} mutantes mortos`)
