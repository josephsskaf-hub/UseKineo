// KINEO-DIALOGO-VIRA-FALA-2412 — quem pede "Characters talk" recebe um filme falado, ou a tela conta antes de gastar. Sem rede, sem banco, sem motor.
//   A. o escritor deixa de recusar ideia boa por número de produção e por emoji, e continua barrando criança, figura conhecida e outra língua;
//   B. de ponta a ponta: ideia → escritor → parser → elenco → admissão do cliente → pedido FALADO do motor, para uma e para duas pessoas;
//   C. o que não pode falar vira um motivo claro; D. as duas rotas perguntam antes do roteiro e antes da cobrança, só para quem sabe perguntar;
//   E. a tela: o aviso, os dois botões e as nove línguas; F. mutantes.
import assert from 'node:assert/strict'
import React from 'react'
import { readFileSync } from 'node:fs'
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
  const antes = rot.indexOf('if (body.dialogue_or_ask === true) return NextResponse.json({ dialogueUnavailable: razaoDaTela2412(dialogo2511.relato.motivo) })')
  assert.ok(antes > 0 && antes < rot.indexOf('} else if (body.dialogue_or_ask === true && lerVoiceMode(body.voice_mode) === \'characters\' && !hasViralMarkers(topic)) {'), 'a rota do escritor responde o motivo no lugar do narrado, só para quem pediu')

  const motor = rota.indexOf("releaseBirthClaim('dialogue_no_engine_no_charge')"); assert.ok(motor > solta && motor < rota.indexOf('const upfrontDebit = await ensureCinematicDebit(cost)'), 'sem o motor que fala, pergunta antes do débito')

  // ── E. a tela ──
  assert.ok(tela.includes("const direto = etapa === 'film' && modo === 'verbatim'") && tela.includes('void handleAnalyze(p.texto, { fromTopic: true, structureFirst: true, scriptModeOverride: p.modo, targetSeconds: p.segundos })'), 'roteiro novo do narrador passa pela tela do plano antes do crédito')
  { const PE = load('@/lib/create/publicEditor.ts'); assert.ok(tela.includes("dialogue: { engine: aiEngine, duration: 15, aspect: '9:16', language: 'en' }"), 'mudar a ideia mantém a fala')
    assert.ok(PE.validEditorFilmDraft({ text: 'x', engine: 'seedance', verbatim: false, duration: 15, aspect: '9:16', language: 'en', dialogue: { engine: 'seedance', duration: 15, aspect: '9:16', language: 'en' } }), 'e o rascunho falado é aceito pela caixa') }
  assert.equal(tela.split('{ dialogue_or_ask: true }').length, 3, 'os dois pedidos da tela sabem perguntar')
  assert.ok(tela.includes('!semDialogo && !roteiroLongo && !falaGratis && !(caixaDoRoteiro'), 'a cortina não cobre o aviso')
  assert.ok(/if \(!p \|\| voiceMode !== 'narrator'\) return/.test(tela), 'o filme narrado só sai depois que a troca valeu')
}
await suite(null)

// E (viva): dois botões, um clique só, o motivo em cada língua
for (const [i, esperado] of [[0, 'narrar'], [1, 'editar']]) {
  const t = abrir(), feito = []
  await t.montar(React.createElement(t.m('components/create/DialogoNaoDeu').default, { razao: 'animal', etapa: 'script', aoNarrar: () => feito.push('narrar'), aoEditar: () => feito.push('editar') }))
  const b = () => t.achar((p, tipo) => tipo === 'button'), folha = t.texto(t.um((p) => p.role === 'dialog', 'aviso'))
  igual(b().map((x) => t.texto(x)), ['Use a narrator', 'Change my idea'], 'os dois botões'); assert.ok(folha.includes('Only people can talk for now') && folha.includes('Nothing was charged'), 'o motivo e a cobrança')
  assert.equal(feito.length, 0, 'nada acontece sem clique'); b()[i].props.onClick(); b()[1 - i].props.onClick(); igual(feito, [esperado], 'um clique só vale')
  igual(t.log.events.map(([n, m]) => [n, m.reason, m.stage]), [['dialogue_unavailable_shown', 'animal', 'script'], ['dialogue_unavailable_clicked', 'animal', 'script']], 'a tela conta que avisou')
}
// o seletor conta quem viu e quem escolheu; o que não se clica não conta
{ const t = abrir(), feito = [], P = t.m('components/studio/FilmVoicePicker').default
  await t.montar(React.createElement(P, { value: 'narrator', available: true, onSelect: (m) => feito.push(m) }))
  t.achar((p, tipo) => tipo === 'button')[1].props.onClick(); igual([feito, t.log.events.map(([n, m]) => [n, m.voice_mode])], [['characters'], [['film_voice_shown', 'narrator'], ['film_voice_selected', 'characters']]], 'a medida do seletor')
  const parado = abrir(); await parado.montar(React.createElement(parado.m('components/studio/FilmVoicePicker').default, {})); igual(parado.log.events, [], 'o seletor parado não conta') }
{ const copy = JSON.parse(ler('lib/ui/roteiroLongoCopy.json')), k = Object.keys(copy.en).filter((x) => /^fala[A-Z]/.test(x)); assert.equal(k.length, 14)
  assert.ok(Object.values(copy).every((d) => k.every((x) => typeof d[x] === 'string' && d[x].trim())), 'as nove línguas'); assert.ok(!k.some((x) => copy.pl[x] === copy.en[x]), 'traduzidas') }

const mutantes = [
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
  [VIRA, "(modo: string = DESENHO_FICHA_ROTA_0312): boolean => modo === 'public'", '(): boolean => true'],
  [VIRA, '.some((p) => !EMPRESTADAS.has(p))) return null', '.length > 99) return null'],
  [VIRA, 'if (rotulos.length > 2)', 'if (rotulos.length > 3)'],
  [VIRA, "?.[0] ?? inteira", "?.[9] ?? inteira"],
  [VIRA, "tipo: 'humano'", "tipo: 'animal'"],
  [VIRA, 'return { idade, genero', 'return { idade: 12, genero'],
  [ESC, 'c.dialogo.secoes.forEach((s, i) => { s.cue = cues[i] })', 'void cues'],
  [ESC, "if (quem === 'nao_humano' && !naoHumano) return { motivo: quem }", ''],
  [ESC, 'IDADE_DE_MENOR_SOLTA.test(semNumerosDeProducao2412(ideia))', 'false'],
  [ROTA, "releaseBirthClaim('dialogue_not_possible_no_charge')", 'void 0'],
  [ROT, 'if (body.dialogue_or_ask === true) return', 'if (false) return'],
  [TELA, '!semDialogo && !roteiroLongo', '!roteiroLongo'],
  [TELA, "if (!p || voiceMode !== 'narrator') return", 'if (!p) return'],
]
let mortos = 0
for (const m of mutantes) {
  assert.equal(ler(m[0]).split(m[1]).length, 2, 'mutante não aplica: ' + m[1])
  await assert.rejects(suite(m), undefined, 'SOBREVIVEU: ' + m[1]); mortos++
}
console.log(`PASS KINEO-DIALOGO-VIRA-FALA-2412 · ${mortos}/${mutantes.length} mutantes mortos`)
