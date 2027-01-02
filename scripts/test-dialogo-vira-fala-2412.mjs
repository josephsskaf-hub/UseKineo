// KINEO-DIALOGO-VIRA-FALA-2412 — quem pede "Characters talk" recebe um filme falado, ou a tela conta antes de gastar. Sem rede, sem banco, sem motor.
//   A. o escritor deixa de recusar ideia boa por número de produção e por emoji, e continua barrando criança, figura conhecida e outra língua;
//   B. de ponta a ponta: ideia → escritor → parser → elenco → admissão do cliente → pedido FALADO do motor, para uma e para duas pessoas;
//   C. o que não pode falar vira um motivo claro; D. as duas rotas perguntam antes do roteiro e antes da cobrança, só para quem sabe perguntar;
//   E. a tela: o aviso, os dois botões e as nove línguas; F. mutantes;
//   G. a fala que falha DEPOIS do débito: o trecho REAL da rota para antes do motor, estorna uma vez só, registra o motivo e pergunta. Sem o campo: igual.
import assert from 'node:assert/strict'
import React from 'react'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { cameraDoEnvio3112 } from './test-support/camera-do-envio-3112.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'
const ler = (f) => readFileSync(f, 'utf8').replaceAll('\r\n', '\n')
const igual = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m)
const VIRA = 'lib/cinematic/dialogoVira2412.ts', ESC = 'lib/cinematic/escritorDeDialogo2511.ts', ROTA = 'app/api/generate-video-cinematic/route.ts', ROT = 'app/api/generate-script/route.ts', TELA = 'app/(dashboard)/generate/GenerateClient.tsx'

// diálogos meus: nenhum texto de cliente
const resposta = (speakers, falas) => JSON.stringify({ speakers, shots: falas.map(([cue, ...l]) => ({ cue, lines: l.map(([speaker, line]) => ({ speaker, line })) })) })
const FAROL = 'A lighthouse keeper and a radio operator guide a lost boat home'
const DOIS = resposta([{ role: 'lighthouse keeper', name: '', age: 62, gender: 'man', look: 'a gray beard and a navy coat' }, { role: 'radio operator', name: '', age: 34, gender: 'woman', look: 'short black hair and a red sweater' }], [
  ['Keeper climbing the tower stairs', ['Keeper', 'The big lamp went dark again tonight.']], ['Operator at the harbor radio desk', ['Operator', 'Hurry, a big ship is near the rocks!']],
  ['Keeper lighting the great lamp', ['Keeper', 'Hold on. I am lighting it right now.']], ['Operator watching the ship turn', ['Operator', 'They saw it. They are all turning away!']]])
const PADEIRO = 'A baker finds a note hidden inside a flour sack'
const UM = resposta([{ role: 'baker', name: '', age: 45, gender: 'woman', look: 'curly brown hair and a white apron' }], [
  ['Baker opening the flour sack', ['Baker', 'Wait, there is a note hidden in here.']], ['Baker reading the note slowly', ['Baker', 'Meet me at the old mill late tonight.']],
  ['Baker looking out of the window', ['Baker', 'Nobody has been there for over ten years.']], ['Baker putting on her coat', ['Baker', 'Well, I am going there anyway. Tonight.']]])

async function suite(change) {
  const muda = (file, src) => (change && file.replaceAll('\\', '/') === change[0] ? src.split(change[1]).join(change[2]) : src)
  const load = createOfflineLoader({ source: muda })
  const V = load('@/' + VIRA), E = load('@/' + ESC), P = load('@/lib/scriptParser.ts'), F = load('@/lib/cinematic/falaDosPersonagens2511.ts'), RU = load('@/lib/cinematic/referenciaUnica2411.ts'), D = load('@/lib/create/dialogoIndisponivel.ts')
  const escreve = async (ideia, raw) => { let n = 0, pedido = null; const r = await E.escreverDialogo2511({ ideia, segundos: 15, regua: 'cliente', chamar: async (c) => { n++; pedido = c; return raw } }); return { script: r.script, motivo: r.relato.motivo, chamou: n, pedido } }

  // ── A. a ideia boa passa; a trava fica ──
  for (const enfeite of ['3D look. ', 'A 15-second film. ', 'Scene 1: ', '0-3 sec: ', 'Make it 9:16 and 4K. ', '🔥 ', '• ', '15 second vertical video. ', 'Episode 3 today: ', 'A 3-part story in 4 scenes. ', 'Café mood. '.toLowerCase()])
    igual([(await escreve(enfeite + PADEIRO, UM)).motivo], [null], 'a ideia boa com enfeite de produção fala: ' + enfeite)
  for (const [ideia, motivo] of [['Ana, 16, argues with a baker', 'menor'], ['A 5-year-old and a baker talk', 'menor'], ['A baker and a boy of 9 bake bread', 'menor'], ['3D film: a girl and a baker', 'menor'], ['15-second film: Tom is 9 and a baker helps', 'menor'],
    ['Elon Musk argues with a baker', 'figura'], ['Um padeiro acha um bilhete no saco de farinha 🔥', 'lingua'], ['Пекарь находит записку', 'lingua'], ['Ein Bäcker findet eine Nachricht im Mehlsack', 'lingua'], ['A baker 面包师', 'lingua']]) {
    const r = await escreve(ideia, UM); igual([r.script, r.motivo, r.chamou], [null, motivo, 0], 'continua barrado antes de chamar o modelo: ' + ideia) }
  // revisão de 24/12: nada disto pode falar (idade escondida em verbo, em emoji, em letra especial; pessoa com acento; papel que pode ser de menor)
  const papel = (r) => UM.split('"role":"baker"').join(`"role":"${r}"`).split('Baker').join(r.split(' ').pop().replace(/^./, (c) => c.toUpperCase()))
  for (const [ideia, r] of [['A cashier of 16 steps outside and argues with the bus driver', 'cashier'], ['A cashier aged 17 steps in to stop a robbery at the store', 'cashier'], ['A pilot at 17 clips the wing of a plane and hides it', 'pilot'], ['The new cashier is 16 acts tough in the shop', 'cashier'],
    ['A baker who acts 12 finds a note in the shop', 'baker'], ['Mia is 12 part time baker and finds a note in the shop', 'baker'], ['Version 12 y.o. baker finds a note in the shop', 'baker'], ['A baker of 16 seconds the motion in the shop', 'baker'], ['A cashier, 16 second shift this week, finds a note in the shop', 'cashier'], ['A cashier aged 16 second video store in the city finds a note', 'cashier'], ['A cashier ⑯ in the shop finds a note', 'cashier'], ['A cashier １６ in the shop finds a note', 'cashier'],
    ['A cashier 1️⃣6️⃣ in the shop finds a note', 'cashier'], ['A cashier 👧 in the shop finds a note', 'cashier'], ['A baker and a gi\u200brl talk in the shop', 'baker'], ['A baker and a gi🌟rl talk in the shop', 'baker'], ['A baker and a ch\u00edld talk in the shop', 'baker'], ['A manager finds a note from Beyoncé in the shop', 'manager'], ['A coach and Mbappé talk in the locker room', 'coach'],
    ['A coach and Pelé talk in the locker room', 'coach'], ['The billionaire who owns Tesla finds a note in the shop', 'billionaire'], ['Dora the explorer finds a note in the jungle', 'explorer'], ['Zorro is a nobleman with a mask in the night', 'nobleman'], ['The gladiator Maximus finds a note in the arena', 'gladiator'], ['A schoolyard trader in the playground finds a note', 'trader'],
    ['A student baker finds a note in the shop', 'baker'], ['A freshman cashier finds a note in the shop', 'cashier'],
    ['A cashier in her 10s finds a wallet and argues with the driver', 'cashier'], ['A cashier who is a student finds a note in the shop', 'cashier'], ['A baker, a college freshman, finds a note in the shop', 'baker'], ['A cashier on her sixteenth birthday finds a note in the shop', 'cashier'], [`A cashier born in ${new Date().getUTCFullYear() - 14} finds a note in the shop`, 'cashier']]) assert.equal((await escreve(ideia, papel(r))).script, null, 'não pode falar: ' + ideia)
  for (const [ideia, r] of [['A cashier finds a note in the shop', 'cashier'], ["A student's teacher finds a note in the shop", 'teacher'], ['Make a 15s vertical video of a cashier who finds a note in the shop', 'cashier']])
    { const x = await escreve(ideia, papel(r)); assert.ok(x.script, 'adulto comum fala: ' + ideia + ' → ' + x.motivo) }
  igual([V.idadePorOutroCaminho2412('born in 1980'), V.idadePorOutroCaminho2412('in her 30s'), V.podeSerMenor2412('45-year-old cashier', 'A 45-year-old cashier, a student at night', 'cashier'), V.podeSerMenor2412('cashier', 'A cashier and a student talk', 'cashier')], [false, false, false, false], 'adulto escrito e o outro da cena não barram')
  // a régua da CASA é a de antes
  { const casa = JSON.stringify({ speakers: ['Ana'], shots: ['a', 'b', 'c', 'd'].map(() => ({ cue: 'Ana at the window', lines: [{ speaker: 'Ana', line: 'We have to go now, right away.' }], words: 7 })) })
    for (const [i, m] of [['Ana runs, 0-3 sec: she opens a door', 'menor'], ['A cashier of 16 steps outside', 'menor'], ['Ana finds a note in the shop', null]]) igual((await E.escreverDialogo2511({ ideia: i, segundos: 15, regua: 'casa', chamar: async () => casa })).relato.motivo, m, 'casa: ' + i) }
  for (const t of ['Ana, 16, sings', 'a 5-year-old', 'a man of 17', 'he is 9', 'twelve', 'aged 7']) assert.equal(V.semNumerosDeProducao2412(t), t, 'idade nunca é apagada: ' + t)
  { const r = await escreve(PADEIRO, UM), s = r.pedido.messages[0].content
    assert.ok(s.includes('Only an adult human') && s.includes('"age"') && s.includes('"look"'), 'o pedido quer só adulto, com idade e aparência')
    assert.ok(/Baker, a 45-year-old female baker with curly brown hair and a white apron, Baker opening the flour sack/.test(r.script), 'a 1ª marca leva idade e aparência: ' + r.script.slice(0, 200))
    assert.equal(r.script.match(/45-year-old/g).length, 1, 'e só a 1ª') }
  igual([(await escreve('A dragon finds a note', resposta([{ role: 'dragon', name: '', age: 40, gender: 'unknown', look: 'green scales' }], [['Dragon', ['Dragon', 'x']]]))).motivo, (await escreve('A dragon finds a note', resposta([], []))).motivo], ['nao_humano', 'nao_humano'], 'bicho e criatura: o motivo certo, nunca um filme que cairia depois')
  igual([V.semEnfeite2412('A café 🔥 opens'), V.semEnfeite2412('São João já não está'), V.semEnfeite2412('A 面包 shop'), V.semEnfeite2412('A baker ⑯'), V.semEnfeite2412('A bak\u200ber')], ['A cafe   opens', null, null, null, null], 'enfeite sai; texto acentuado ou de outra escrita não vira inglês')
  // aparência ruim nunca derruba: sai sem o detalhe, com a idade do código
  igual([V.lerAparencia2412({ age: 12, gender: 'x', look: 'a teen in a hoodie' }, 'a baker'), V.lerAparencia2412({}, 'an old baker'), V.lerAparencia2412({ age: 30 }, 'a 52-year-old baker'), V.lerAparencia2412({ age: 30, gender: 'man', look: 'a young face, short hair' }, 'a baker')],
    [{ idade: 38, genero: null, traje: '' }, { idade: 68, genero: null, traje: '' }, { idade: 52, genero: null, traje: '' }, { idade: 30, genero: 'man', traje: '' }], 'a régua da aparência')

  // ── B. de ponta a ponta ──
  const filme = async (ideia, raw) => {
    const { script } = await escreve(ideia, raw); assert.ok(script, 'o escritor aceitou: ' + JSON.stringify((await escreve(ideia, raw)).motivo))
    const segs = P.parseUserScript(script).segments, texto = [script, ideia].join('\n'), e = V.elencoDoDialogo2412(segs, texto)
    assert.ok('elenco' in e, 'elenco: ' + JSON.stringify(e))
    const snap = { version: 1, characters: e.elenco.map((c) => ({ ...c })), characterReferences: e.elenco.map((c, k) => ({ nome: c.nome, url: `https://x.example/${k}.png` })), approvedStills: [], characterSheet: null, environmentSheet: null }
    const adm = RU.admitirReferenciaUnica2411('public_humano', 'cliente@example.org', snap, { estilizado: false, textoDoFilme: texto })
    return { segs, e, adm, snap }
  }
  for (const [ideia, raw, n] of [[PADEIRO, UM, 1], [FAROL, DOIS, 2]]) {
    const { segs, e, adm } = await filme(ideia, raw)
    igual([e.elenco.length, e.elenco.filter((c) => c.protagonista).length, e.elenco.every((c) => RU.adultoProvado2511(c) && c.tipo === 'humano')], [n, 1, true], 'só quem fala, um protagonista, adulto provado pela idade')
    assert.ok(adm && 'referencia' in adm && adm.cliente === true && !!adm.referencia.segundo === (n === 2), 'a admissão do CLIENTE aceita: ' + JSON.stringify(adm))
    const r = adm.referencia, refs = [r, r.segundo].filter(Boolean), vozes = segs.map((s) => s.voiceover)
    const lidas = F.lerFalas2511(vozes, F.nomesDaFala2511(refs.map((x) => x.nomes), e.elenco), vozes.length); assert.ok('falas' in lidas, 'as falas são lidas: ' + JSON.stringify(lidas))
    assert.equal(F.admitirFalantes2511(lidas.falas, e.elenco, e.elenco.map((c) => [c.nome, c.nucleo]), false), null, 'os falantes são admitidos')
    const presenca = refs.map((x) => V.falaNoPlano2412(vozes, x.nomes))
    const planos = vozes.map((_, i) => ({ duration: [4, 4, 4, 3][i], prompt: `Wide shot.${refs.map((_, k) => presenca[k][i] ? ` @Image${k + 1} acts.` : '').join('')} Mouth closed, no speaking.` }))
    const g = F.geminiFaladoDoKling4({ duration: 15, resolution: '720p', aspect_ratio: '9:16', image_urls: refs.map((_, k) => `https://x.example/${k}.png`), multi_prompt: planos }, refs.map((x) => x.nomes[0]), lidas.falas, e.elenco.map((c) => F.vozDaFicha2511(c, false)))
    assert.ok('entrada' in g, 'o pedido sai FALADO: ' + JSON.stringify(g))
    assert.ok(/ says: /.test(g.entrada.prompt) && /no narrator/.test(g.entrada.prompt) && /(?:woman|man)'s voice/.test(g.entrada.prompt), 'com a fala, sem narrador, com a voz da ficha')
  }
  { const { e } = await filme(FAROL, DOIS); igual(e.elenco.map((c) => c.canonica), ['Keeper, a 62-year-old male lighthouse keeper with a gray beard and a navy coat', 'Operator, a 34-year-old female radio operator with short black hair and a red sweater'], 'a ficha para no aposto, sem a ação do plano') }

  // série: quem volta traz a ficha do episódio anterior; um protagonista só; ficha sem idade de adulto não entra
  { const { e } = await filme(FAROL, DOIS), antes = { ...e.elenco[1], canonica: 'Operator, a 50-year-old female radio operator with silver hair', protagonista: true }
    igual(V.elencoDoEpisodio2412(e.elenco, [antes]).map((c) => [c.nome, /silver hair/.test(c.canonica), c.protagonista]), [['Keeper', false, true], ['Operator', true, false]], 'o rosto do episódio anterior')
    igual(V.elencoDoEpisodio2412(e.elenco, [{ ...antes, canonica: 'Operator, silver hair' }]), e.elenco, 'ficha que não prova o adulto não vale') }

  // ── C. o que não pode falar ──
  const s = (voiceover, pexelsQuery = '') => ({ voiceover, pexelsQuery }), anna = 'Anna, a 40-year-old woman with red hair', caso = (secs, texto = '') => V.elencoDoDialogo2412(secs, texto || secs.map((x) => x.pexelsQuery + ' ' + x.voiceover).join('\n')).motivo ?? 'fala'
  igual([caso([s('The lamp went dark.')]), caso([s('Anna: Hi there.', anna)]), caso([s('Anna: Hi there.')]), caso([s('Anna: Hi. Bob: Hey. Carl: Yo.', anna)]), caso([s('Anna: ' + 'word '.repeat(60) + '.', anna)]), caso([s('Lily: Hi there.', 'Lily, a 9-year-old girl with red hair')]), caso([s('Anna: Hi there.', anna)], 'Anna: Hi there. Anna is a 12-year-old girl who looks older'), caso([s('Anna: Hi there.', anna)], '👧 Anna: Hi there.'), caso([s('Anna: I saw Batman last night.', anna)])],
    ['sem_falas', 'fala', 'sem_descricao', 'muitos', 'longo', 'menor', 'menor', 'menor', 'conhecida'], 'cada recusa com o motivo dela')
  igual(['lingua', 'estilo', 'menor', 'figura', 'conhecida', 'sem_adulto', 'nao_humano', 'muitos', 'sem_falas', 'sem_descricao', 'longo', 'tempo', null].map(D.razaoDaTela2412), ['language', 'style', 'minor', 'known', 'known', 'adult', 'animal', 'crowd', 'lines', 'describe', 'long', 'retry', 'retry'], 'o motivo que a tela diz')
  assert.equal(D.lerRazaoDaTela2412('<b>'), 'retry', 'só código conhecido chega à tela')

  // ── D. as rotas ──
  const rota = muda(ROTA, ler(ROTA)), rot = muda(ROT, ler(ROT)), tela = muda(TELA, ler(TELA))
  const pergunta = rota.indexOf("(body as { dialogue_or_ask?: unknown }).dialogue_or_ask === true && (body as { voice_mode?: unknown }).voice_mode === 'characters'"), solta = rota.indexOf("releaseBirthClaim('dialogue_not_possible_no_charge')")
  assert.ok(pergunta > 0 && solta > pergunta && solta < rota.indexOf('const STILL_POOL = 3'), 'a rota do filme pergunta antes da 1ª imagem, soltando a reserva')
  assert.ok(solta < rota.indexOf("releaseBirthClaim('upfront_debit_rejected')") && rota.split('await debitVideoCredits(').length === 2, 'e antes do débito do filme')
  assert.ok(rota.includes('personagemElenco.elenco = falantes2412.map(') && rota.includes('if (typeof falantes2412 !== \'undefined\' && falantes2412 && elencoFilme15) elencoFilme15.elenco = personagemElenco.elenco'), 'o elenco do filme é quem fala, até o fim')
  const antes = rot.indexOf('if (dupla || body.dialogue_or_ask === true) return NextResponse.json({ dialogueUnavailable: razaoDaTela2412(dialogo2511.relato.motivo) })')
  assert.ok(antes > 0 && antes < rot.indexOf('} else if (body.dialogue_or_ask === true && lerVoiceMode(body.voice_mode) === \'characters\') {'), 'a rota do escritor responde o motivo no lugar do narrado, só para quem pediu')

  const motor = rota.indexOf("releaseBirthClaim('dialogue_no_engine_no_charge')"); assert.ok(motor > solta && motor < rota.indexOf('const upfrontDebit = await ensureCinematicDebit(cost)'), 'sem o motor que fala, pergunta antes do débito')

  // ── G. a fala falhou depois do débito ──
  const K = load('@/lib/kling4Trial.ts'), GE = load('@/lib/cinematic/geminiNaEsteira2511.ts'), PA = load('@/lib/cinematic/paradaDaFala2412.ts')
  const corta = (de, ate) => { const i = rota.indexOf(de), j = rota.indexOf(ate, i); assert.ok(i > 0 && j > i, 'trecho da rota: ' + de); return rota.slice(i, j) }
  const ajudantes = corta('    const confirmCinematicRefund = async', '    const audioNoClique =') + corta('    const releaseBirthClaim = async', '    releaseActiveBirthClaim = releaseBirthClaim') + corta('    const pararSemFalaAgora2412 = async', '    // KINEO-RECUSA-IA-2011 VOLTA 3')
  const camera = cameraDoEnvio3112(rota, load)
  const gratis = corta('    const gratis3012 = ', '    const fotosNoTeto0201 = ')
  const semImagem = corta("    // KINEO-DIALOGO-VIRA-FALA-2412 — sem a imagem de quem fala", '    const kling4PedidoSujeito = '), envio = corta('    const gemini2511: {', '    // KINEO-ASSINANTE-SEM-H3-0712 [ASSINANTE-SEM-H3-TERCEIRO-DEGRAU-0712]')
  const folha = corta('      // KINEO-DIALOGO-VIRA-FALA-2412 — quem fala ficou sem imagem', '      const folhaDe = new Map<string, string>(elencoP.flatMap(')
  const executa = async (corpo, extra) => {
    const m = { estornos: 0, gemini: [], kling: 0, eventos: [], soltas: [], liberou: 0, creditos: 0 }, claim = { debitConfirmed: true, billingReference: 'ref' }
    const debito = { refunded_at: null }, leitura = { select: () => leitura, eq: () => leitura, maybeSingle: async () => ({ data: { ...debito }, error: null }) }
    const escopo = { activeBirthClaim: claim, cost: 12, segundo0201: false, paidKling4Promo: null, billingReference: 'ref', cinematicAdmin: { from: () => leitura }, generationId: 'gen', user: { id: 'u', email: 'cliente@example.org' },
      refundRenderCredits: async () => { m.estornos++; if (extra.estornoFora || debito.refunded_at) return 0; debito.refunded_at = 'agora'; m.creditos += 12; return 12 }, releaseCinematicClaim: async (a) => { m.soltas.push(a.reason); return { ok: true } },
      reservarEnvio0201: async () => true, pararSemFala2412: PA.pararSemFala2412, enviarSoFalado2412: (exigida, a) => PA.enviarSoFalado2412(exigida, { ...a, tentar: async () => {
        try { return await a.tentar() } catch (erro) { if (erro instanceof ReferenceError) m.erroDoRecorte = erro; throw erro }
      } }), DIALOGO_VIRA_2412_VERSAO: 'v', writeServerEvent: async (e) => { m.eventos.push(e); return true }, ctxDespacho: () => m.ctx ??= { totalPosts: 0 }, NextResponse: { json: (corpo, o) => ({ corpo, status: o?.status ?? 200 }) }, console: { error() {}, log() {}, warn() {} }, ...extra.escopo?.(m) }
    const fonte = ts.transpile('let kling4Posts = 0, kling4Trial = null\nreturn (async () => {\n' + ajudantes + (corpo === envio ? gratis + camera.codigo : '') + corpo + '\nreturn "seguiu" })()', { target: ts.ScriptTarget.ES2022 })
    m.saida = await Function(...Object.keys(escopo), fonte)(...Object.values(escopo))
    if (m.erroDoRecorte) throw m.erroDoRecorte
    return m
  }
  const pedido = (b, casa = false) => PA.falaExigidaNoPedido2412(b, casa), FALA = { dialogue_or_ask: true, voice_mode: 'characters' }
  igual([pedido(FALA), pedido({ voice_mode: 'characters' }), pedido({ dialogue_or_ask: true, voice_mode: 'narrator' }), pedido({ dialogue_or_ask: 'true', voice_mode: 'characters' }), pedido(FALA, true), pedido(null)], [{ motivo: null, parada: null }, null, null, null, null, null], 'só quem pediu fala e sabe escolher; a casa e o narrador, não')
  const R = { requestId: 'r', submittedAt: 'x' }, cenas = [{ clipSeconds: 6 }, { clipSeconds: 7 }, { clipSeconds: 8 }]
  const { segs: segsG, e: eG } = await filme(PADEIRO, UM), vozesG = segsG.map((x) => x.voiceover)
  const doEnvio = (o = {}) => ({ escopo: (m) => { const vozes = o.vozes ?? vozesG, body = o.body ?? FALA, refs = [{ nomes: [eG.elenco[0].nome, eG.elenco[0].nucleo] }]
    return { ...camera.escopo,
      isPaidUser: false, grupoCheio: async () => false, falaExigida2412: pedido(body), body, scenes: cenas, kling4TrialCandidate: true, kling4Fala: o.fala ?? { cabe: true }, porta0212: o.porta ?? null, retomadaSemH3_1012: false, casaExata0212: false, narrationLanguage: { language: 'en' }, process: { env: {} }, req: { headers: {} }, paisDoRequest: () => 'US',
      falaDosPersonagensLigada: F.falaDosPersonagensLigada, FALA_DOS_PERSONAGENS_2511: 'public', FALA_DOS_PERSONAGENS_2511_VERSAO: 'f', vozPedida2511: F.vozPedida2511, lerFalas2511: F.lerFalas2511, vozDaFicha2511: F.vozDaFicha2511, admitirFalantes2511: F.admitirFalantes2511, nomesDaFala2511: F.nomesDaFala2511, geminiFaladoDoKling4: F.geminiFaladoDoKling4,
      motorDoFilmeGratis2511: async () => o.chave ?? null, geminiNaEsteiraLigado: () => true, GEMINI_NA_ESTEIRA_2511: 'public', kling4PorSecao: (x) => x, kling4Prompts: [], kling4ApprovedStills: [], kling4Timing: { voiceovers: vozes, referenciaUnica: refs[0] }, KLING4_REFERENCE_MODEL: 'k4r', geminiDoKling4: GE.geminiDoKling4,
      geminiDoGratis0212: () => ({ model: 'g-i2v', entrada: { prompt: 'narrado' } }), TRIAL_OMNI_0212: 'public',
      buildKling4TrialInput: () => ({ model: o.modelo ?? 'k4r', input: { duration: 15, resolution: '720p', aspect_ratio: '9:16', image_urls: ['https://x.example/0.png'], multi_prompt: [4, 4, 4, 3].map((duration) => ({ duration, prompt: 'Wide shot. @Image1 acts. Mouth closed, no speaking.' })) } }),
      submitGeminiTrialVideo: async (x) => { m.gemini.push(x); if (o.gemini) throw o.gemini(); return { ...R, model: 'g' } }, submitKling4TrialVideo: async () => { m.kling++; return { ...R, model: 'k4r' } }, GeminiRecusadoNoEnvio: GE.GeminiRecusadoNoEnvio, GEMINI_ENVIO_EVENTO: 'envio',
      mentionsRealPerson: () => false, isStylizedLook: () => false, styleAnchor: { look: 'photoreal' }, desenhoInfantil: { ativo: false }, qualitySnapshot: { characters: eG.elenco }, orchestrateKling4Trial: K.orchestrateKling4Trial, Kling4TrialRefusedError: K.Kling4TrialRefusedError,
      reserveKling4Trial: async () => (o.semReserva ? { allowed: false, reason: o.semReserva === 'cap' ? 'cap' : 'unavailable' } : { allowed: true, release: async () => { m.liberou++ } }), reservarKling4DaPorta0212: async () => ({ ok: true }), aplicarSujeitoNoKling4: async () => {} } } })
  // A mesma padeira pela rota inteira, sem recortar o envio nem substituir a decisão de câmera.
  if (!change) {
    const { script } = await escreve(PADEIRO, UM)
    const r = await pedirFilme({ email: 'cliente@example.org', script, idea: PADEIRO, corpo: { ...FALA, look: 'photoreal' },
      iaAntes: t => {
        if (t.includes('You check ONE still image')) return JSON.stringify({ verdict: 'PASS', issues: [], reason: '', score: 98 })
      } })
    const envios = r.pedidos.filter(p => /gemini-omni/.test(p.url) && p.corpo?.prompt)
    assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 280))
    igual([r.fala, envios.length, r.credito], ['falado', 1, [-10]], 'rota inteira: um pedido falado e um débito sem estorno')
    for (const { lines } of JSON.parse(UM).shots) assert.ok(envios[0].corpo.prompt.includes('Baker says: ' + lines[0].line))
    console.log('PASS padeira na rota inteira, quatro falas, um envio e nenhum estorno')
  }
  const recusa = () => new GE.GeminiRecusadoNoEnvio(422), NARRADOR = { voice_mode: 'narrator' }, SEM_CAMPO = { voice_mode: 'characters' }
  { const m = await executa(envio, doEnvio()); igual([m.saida, m.gemini.length, m.kling, m.estornos], ['seguiu', 1, 0, 0], 'a fala que dá certo segue, sem estorno'); assert.ok(/ says: /.test(m.gemini[0].prompt), 'e vai falada') }
  for (const [nome, o, motivo, razao, posts] of [['o motor recusou a referência', { gemini: recusa }, 'gemini_recusou_no_envio', 'engine', 1], ['o plano perdeu a referência', { modelo: 'k4-i2v' }, 'sem_referencia', 'engine', 0], ['as falas se perderam', { vozes: ['The lamp went dark.', 'Baker: Hi there.', '', ''] }, 'fala_fora_do_formato', 'engine', 0],
    ['a chave mandou o Kling 4', { chave: 'kling4' }, 'sem_gemini', 'engine', 0], ['sem reserva', { semReserva: true }, 'unavailable', 'engine', 0], ['a fala não cabe', { fala: { cabe: false, reason: 'narration_over_kling4_15s' }, porta: 'pago' }, 'fala_longa', 'long', 0]]) {
    const m = await executa(envio, doEnvio(o)), ev = m.eventos.filter((x) => x.name === 'dialogue_not_possible')
    igual([m.gemini.length, m.kling], [posts, 0], nome + ': nenhum filme narrado vai ao motor')
    igual([m.estornos, m.creditos, m.soltas], [1, 12, ['dialogue_not_possible_refunded']], nome + ': um estorno, e o pedido é solto')
    igual([m.saida.status, m.saida.corpo.reason, m.saida.corpo.dialogueUnavailable, m.saida.corpo.refunded], [422, 'dialogue_not_possible', razao, true], nome + ': a tela pergunta')
    igual(ev.map((x) => [x.metadata.motivo, x.metadata.refunded, x.metadata.generation_id]), [[motivo, true, 'gen']], nome + ': o evento com o motivo')
    if (nome !== 'sem reserva' && motivo !== 'fala_longa') assert.equal(m.liberou, 1, nome + ': a reserva do motor volta')
    igual([m.ctx.claimAction, m.ctx.refundConfirmed], ['released', true], nome + ': o desfecho do despacho')
  }
  { const m = await executa(envio, doEnvio({ gemini: () => new Error('504') })); igual([m.kling, m.estornos, m.soltas, m.saida.status, m.liberou], [0, 1, ['provider_rejected_refunded'], 422, 0], 'sem resposta do motor: para, estorna e conta no resfriamento de sempre') }
  // O teto diário tem a mesma saída com e sem fala, antes da pergunta sobre o narrador.
  for (const body of [FALA, NARRADOR, SEM_CAMPO]) {
    const m = await executa(envio, doEnvio({ body, semReserva: 'cap' }))
    igual([m.gemini.length, m.kling, m.estornos, m.soltas], [0, 0, 1, ['free_films_full_today_refunded']], 'cap: nenhum envio e um estorno')
    igual(m.saida.corpo, { reason: 'free_films_full_today', refunded: true, saved: true }, 'cap: roteiro guardado')
    igual(m.eventos.map(e => e.name), ['free_film_cap_reached'], 'cap: sem convite para trocar de voz')
  }
  // quem pediu narrador, ou não manda o campo, segue igual
  for (const [nome, body] of [['narrador', NARRADOR], ['sem o campo', SEM_CAMPO], ['narrador com o campo', { ...NARRADOR, dialogue_or_ask: true }]]) {
    const a = await executa(envio, doEnvio({ body, gemini: recusa })), b = await executa(envio, doEnvio({ body, modelo: 'k4-i2v' })), c = await executa(envio, doEnvio({ body, semReserva: true }))
    igual([a.saida, a.gemini.length, a.kling, a.estornos, b.saida, b.gemini.length, b.estornos, c.saida, c.estornos, a.eventos.concat(b.eventos, c.eventos).filter((x) => x.name === 'dialogue_not_possible').length], ['seguiu', 1, 1, 0, 'seguiu', 1, 0, 'seguiu', 0, 0], nome + ': o caminho de antes')
  }
  // a imagem que faltou, antes de qualquer envio
  const semRef = (body, extra) => executa(semImagem, { ...extra, escopo: () => ({ falaExigida2412: pedido(body), kling4Timing: { referenciaUnicaRecusa: extra?.recusa } }) })
  { const m = await semRef(FALA); igual([m.saida.status, m.estornos, m.eventos[0].metadata.motivo, m.eventos[0].metadata.razao], [422, 1, 'sem_referencia', 'engine'], 'sem a imagem de quem fala: para') }
  { const m = await semRef(FALA, { recusa: 'figura_conhecida' }); igual([m.eventos[0].metadata.motivo, m.eventos[0].metadata.detalhe, m.saida.corpo.dialogueUnavailable], ['sem_referencia', 'figura_conhecida', 'known'], 'e diz o que a pessoa pode mudar') }
  { const m = await semRef(FALA, { estornoFora: true }); igual([m.saida.status, m.saida.corpo.refunded, m.soltas, /still being confirmed/.test(m.saida.corpo.error)], [503, false, [], true], 'estorno sem confirmação: não promete e não solta o pedido') }
  igual([(await semRef(NARRADOR)).saida, (await semRef(SEM_CAMPO)).saida], ['seguiu', 'seguiu'], 'narrador e sem o campo: seguem')
  { const m = await executa(semImagem.replace('return await', 'await') + semImagem, { escopo: () => ({ falaExigida2412: pedido(FALA), kling4Timing: {} }) }); igual([m.estornos, m.eventos.length, m.saida.status], [1, 1, 422], 'parar duas vezes: um estorno e um evento') }
  assert.ok(rota.indexOf(semImagem) < rota.indexOf(envio), 'a parada vem antes do envio')
  // a segunda imagem: só de quem ficou sem, e só uma vez
  const comFolha = (body, primeiras, segunda) => executa('const folhasP = primeiras.slice()\n' + folha + 'm.folhas = folhasP\n', { escopo: (m) => ({ m, primeiras, falaExigida2412: pedido(body), falantes2412: eG.elenco, qualidadeHerdada: null, elencoP: primeiras.map((_, i) => ({ nome: 'n' + i })), gerarStillDaCasa3011: async () => { m.novas = (m.novas ?? 0) + 1; return segunda }, pedidoDaFolha3011: () => ({ scenePrompt: 'folha' }), folhaSemNome2511: false, generationSeed: 1 }) })
  { const a = await comFolha(FALA, ['a', null], 'b'), b = await comFolha(FALA, ['a', null], null), c = await comFolha(FALA, ['a', 'c'], 'b'), d = await comFolha(NARRADOR, ['a', null], 'b')
    igual([a.saida, a.novas, a.folhas, a.estornos], ['seguiu', 1, ['a', 'b'], 0], 'a 2ª imagem salva o filme'); igual([b.saida.status, b.novas, b.estornos, b.eventos[0].metadata.detalhe], [422, 1, 1, 'folha_nao_saiu'], 'falhou de novo: para e estorna')
    igual([c.saida, c.novas, d.saida, d.novas], ['seguiu', undefined, 'seguiu', undefined], 'nenhuma imagem a mais quando não faltou, nem no narrado') }
  assert.ok(folha.includes('gerarStillDaCasa3011({ ...pedidoDaFolha3011(f, i, folhaSemNome2511), seed:') && /const pedidoDaFolha3011 = [^\n]*scenePrompt: visualParaImagemOuReserva\(/.test(rota), 'a 2ª imagem usa o mesmo pedido da 1ª, já limpo de marca')
  // repetir sem fim não; o narrador nunca é barrado por isto
  { const p = (resolution_reason, status = 'released') => ({ metadata: { status, authority: 'a'.repeat(64), resolution_reason } }), x = p('dialogue_not_possible_refunded')
    igual([PA.paradasDaFala2412([x, x, x, x]), PA.paradasDaFala2412([x, p('dialogue_not_possible_no_charge'), p('narration_over_short_clip_refunded'), p('dialogue_not_possible_refunded', 'done')]), PA.paradasDaFala2412(null)], [4, 1, 0], 'só a parada que devolveu crédito conta')
    assert.ok(rota.includes('if (falaExigida2412 && paradasDaFala2412(recentClaims) >= PARADAS_LIMITE_2412) {'), 'o limite só vale para quem pede fala') }
  const eventsRoute = muda('app/api/events/route.ts', ler('app/api/events/route.ts'))
  const reserved = eventsRoute.match(/const SERVER_ONLY_EVENTS = new Set\(\[([^]*?)\]\)/)?.[1]
  assert.ok(reserved && /^\s*'dialogue_not_possible',/m.test(reserved) && eventsRoute.includes('if (SERVER_ONLY_EVENTS.has(name))'), 'o navegador não grava este evento')

  // ── E. a tela ──
  assert.ok(tela.includes("const devolvido = data.refunded === true") && tela.includes('if (generationAttemptRef.current !== cinematicGenerationId) return\n          }\n          const nosso'), 'o saldo volta à tela, e a resposta atrasada não mexe na tentativa nova')
  assert.ok(tela.includes("const direto = etapa === 'film' && modo === 'verbatim'") && tela.includes('void handleAnalyze(p.texto, { fromTopic: true, structureFirst: true, scriptModeOverride: p.modo, targetSeconds: p.segundos })'), 'roteiro novo do narrador passa pela tela do plano antes do crédito')
  { const PE = load('@/lib/create/publicEditor.ts'); assert.ok(tela.includes("dialogue: falado ? salvo?.dialogue ?? { engine, duration, aspect, language: base.language, look }"), 'mudar a ideia mantém a fala')
    assert.ok(PE.validEditorFilmDraft({ text: 'x', engine: 'seedance', verbatim: false, duration: 15, aspect: '9:16', language: 'en', dialogue: { engine: 'seedance', duration: 15, aspect: '9:16', language: 'en' } }), 'e o rascunho falado é aceito pela caixa') }
  assert.equal(tela.split('dialogue_or_ask: true').length, 3, 'o escritor e o filme sabem perguntar')
  assert.equal(tela.split('writerVoiceFields(').length, 4, 'as duas chamadas usam o mesmo contrato do escritor')
  assert.ok(tela.includes('!semDialogo && !roteiroLongo && !falaGratis && !(caixaDoRoteiro'), 'a cortina não cobre o aviso')
  assert.ok(/if \(!p \|\| voiceMode !== 'narrator'\) return/.test(tela), 'o filme narrado só sai depois que a troca valeu')
}
await suite(null)

// E (viva): dois botões, um clique só, o motivo em cada língua
for (const [i, esperado] of [[0, 'narrar'], [1, 'editar']]) {
  const t = abrir(), feito = []
  await t.montar(React.createElement(t.m('components/create/DialogoNaoDeu').default, { razao: 'animal', etapa: 'script', aoNarrar: () => feito.push('narrar'), aoEditar: () => feito.push('editar') }))
  const b = () => t.achar((p, tipo) => tipo === 'button'), folha = t.texto(t.um((p) => p.role === 'dialog', 'aviso'))
  igual(b().map((x) => t.texto(x)), ['Use a narrator', 'Change my idea'], 'os dois botões'); assert.ok(folha.includes('Animals, creatures and objects can talk only in animated films') && folha.includes('Nothing was charged'), 'o motivo e a cobrança')
  assert.equal(feito.length, 0, 'nada acontece sem clique'); b()[i].props.onClick(); b()[1 - i].props.onClick(); igual(feito, [esperado], 'um clique só vale')
  igual(t.log.events.map(([n, m]) => [n, m.reason, m.stage]), [['dialogue_unavailable_shown', 'animal', 'script'], ['dialogue_unavailable_clicked', 'animal', 'script']], 'a tela conta que avisou')
}
for (const i of [0,1,2,3]) {
  const t = abrir()
  await t.montar(React.createElement(t.m('components/create/DialogoNaoDeu').default, { razao: 'long', linha: i + 1, etapa: 'film', aoNarrar() {}, aoEditar() {} }))
  const aviso = t.texto(t.um(p => p.role === 'dialog', 'aviso'))
  assert.ok(aviso.includes('Line ' + (i+1) + ' is too long.') && aviso.includes('Nothing was charged'), aviso)
}
assert.ok(ler('app/(dashboard)/generate/GenerateClient.tsx').includes("avisarSemDialogo('long', 'film', trimmed, duration, 'verbatim', false, undefined, data.line)"))
// depois do débito a frase é a do crédito que voltou
{ const t = abrir(); await t.montar(React.createElement(t.m('components/create/DialogoNaoDeu').default, { razao: 'engine', etapa: 'film', devolvido: true, aoNarrar() {}, aoEditar() {} }))
  const f = t.texto(t.um((p) => p.role === 'dialog', 'aviso')); assert.ok(f.includes('could not talk this time') && f.includes('Your credits are back') && !f.includes('Nothing was charged'), 'o aviso depois do estorno') }
// o estorno ainda sem confirmação: a tela nem diz que voltou nem que nada foi cobrado
{ const t = abrir(); await t.montar(React.createElement(t.m('components/create/DialogoNaoDeu').default, { razao: 'engine', etapa: 'film', devolvido: 'confirmando', aoNarrar() {}, aoEditar() {} }))
  const f = t.texto(t.um((p) => p.role === 'dialog', 'aviso')); assert.ok(f.includes('still on their way back') && !f.includes('Your credits are back') && !f.includes('Nothing was charged'), 'o aviso sem estorno confirmado') }
// o seletor conta quem viu e quem escolheu; o que não se clica não conta
{ const t = abrir(), feito = [], P = t.m('components/studio/FilmVoicePicker').default
  await t.montar(React.createElement(P, { value: 'narrator', available: true, onSelect: (m) => feito.push(m) }))
  t.achar((p, tipo) => tipo === 'button')[1].props.onClick(); igual([feito, t.log.events.map(([n, m]) => [n, m.voice_mode])], [['characters'], [['film_voice_shown', 'narrator'], ['film_voice_selected', 'characters']]], 'a medida do seletor')
  const parado = abrir(); await parado.montar(React.createElement(parado.m('components/studio/FilmVoicePicker').default, {})); igual(parado.log.events, [], 'o seletor parado não conta') }
{ const copy = JSON.parse(ler('lib/ui/roteiroLongoCopy.json')), k = Object.keys(copy.en).filter((x) => /^fala[A-Z]/.test(x)); assert.equal(k.length, 22)
  assert.ok(Object.values(copy).every((d) => k.every((x) => typeof d[x] === 'string' && d[x].trim())), 'as nove línguas'); assert.ok(!k.some((x) => copy.pl[x] === copy.en[x]), 'traduzidas') }

const mutantes = [
  [ROTA, "wire.model !== KLING4_REFERENCE_MODEL)) { falaExigida2412.motivo", "false)) { falaExigida2412.motivo"],
  [ROTA, "falaExigida2412 && !falado2511) {", "falaExigida2412 && false) {"],
  ['lib/cinematic/paradaDaFala2412.ts', "a.recusouNoEnvio() ? 'gemini_recusou_no_envio' : 'sem_gemini'", "'sem_gemini'"],
  [ROTA, "enviarSoFalado2412(falaExigida2412, {", "((e, a) => a.antes().then(a.tentar).then((j) => j ?? submitKling4TrialVideo()))(falaExigida2412, {"],
  [ROTA, "falaExigida2412 && !kling4Trial?.job) return", "falaExigida2412 && false) return"],
  [ROTA, "falaExigida2412 && !kling4Timing.referenciaUnica) return", "falaExigida2412 && false) return"],
  [ROTA, "if (folhasP.some((url) => !url)) return await", "if (false) return await"],
  [ROTA, "kling4Trial?.reason === 'provider_submit_failed')\n", "false)\n"],
  ['lib/cinematic/paradaDaFala2412.ts', 'exigida.parada ??= (async', 'exigida.parada = (async'],
  ['lib/cinematic/paradaDaFala2412.ts', "b.dialogue_or_ask === true && b.voice_mode", "b.voice_mode"],
  ['lib/cinematic/paradaDaFala2412.ts', "&& b.voice_mode === 'characters'", ""],
  ['lib/cinematic/paradaDaFala2412.ts', "refunded = a.cobrado && soltou", "refunded = a.cobrado"],
  ['app/api/events/route.ts', "  'dialogue_not_possible', // KINEO-DIALOGO-VIRA-FALA-2412\n", ''],
  [VIRA, "/(?<![\\p{L}\\p{N}])[2-8]-?[dk](?![\\p{L}\\p{N}])/giu, // 2D", '// 2D'],
  [VIRA, "' + DEPOIS_DE_PESSOA + '\\\\d{1,3}\\\\s+(?:seconds?", "\\\\d{1,3}\\\\s+(?:seconds?"],
  [VIRA, "+ NAO_IDADE + FILME, 'giu')", "+ NAO_IDADE, 'giu')"],
  [VIRA, 'if (/(?![0-9])\\p{N}|', 'if (/'],
  [VIRA, "if (emojiDeCrianca2412(textoDoFilme) || formas.some(", 'if (false && formas.some('],
  [ESC, '  emojiDeCrianca2412(ideia) || formasDaIdeia2412(ideia).some((f)', '  [ideia].some((f)'],
  [ESC, "if (quem !== 'nao_humano' && podeSerMenor2412(", "if (false && podeSerMenor2412("],
  [VIRA, 'if (!papel) return false', 'if (papel) return false'],
  [ESC, ' || idadeDeMenorNaIdeia2511(f) || idadePorOutroCaminho2412(f))', ' || idadeDeMenorNaIdeia2511(f))'],
  [VIRA, 'if (elenco.some((f) => figuraNaReferencia2511(f, textoDoFilme)))', 'if (false)'],
  [TELA, "const direto = etapa === 'film' && modo === 'verbatim'", 'const direto = true'],
  [ROTA, "await releaseBirthClaim('dialogue_no_engine_no_charge')", 'void 0'],
  [VIRA, 'const naoHumanoFala2412 = doisComBicho2412', 'const naoHumanoFala2412 = (): boolean => true'],
  [VIRA, '.some((p) => !EMPRESTADAS.has(p))) return null', '.length > 99) return null'],
  [VIRA, 'if (rotulos.length > 2)', 'if (rotulos.length > 3)'],
  [VIRA, "?.[0] ?? inteira", "?.[9] ?? inteira"],
  [VIRA, "tipo: 'humano'", "tipo: 'animal'"],
  [VIRA, 'return { idade, genero', 'return { idade: 12, genero'],
  [ESC, 'c.dialogo.secoes.forEach((s, i) => { s.cue = cues[i] })', 'void cues'],
  [ESC, "if (quem === 'nao_humano' && !naoHumano && !bicho) return { motivo: quem }", ''],
  [ESC, 'IDADE_DE_MENOR_SOLTA.test(semNumerosDeProducao2412(ideia))', 'false'],
  [ROTA, "releaseBirthClaim('dialogue_not_possible_no_charge')", 'void 0'],
  [ROT, 'if (dupla || body.dialogue_or_ask === true) return', 'if (false) return'],
  [TELA, '!semDialogo && !roteiroLongo', '!roteiroLongo'],
  [TELA, "if (!p || voiceMode !== 'narrator') return", 'if (!p) return'],
]
let mortos = 0
for (const m of mutantes) {
  assert.equal(ler(m[0]).split(m[1]).length, 2, 'mutante não aplica: ' + m[1])
  await assert.rejects(suite(m), undefined, 'SOBREVIVEU: ' + m[1]); mortos++
}
console.log(`PASS KINEO-DIALOGO-VIRA-FALA-2412 · ${mortos}/${mutantes.length} mutantes mortos`)
