// KINEO-LONGO-JA-1112 — guardião offline do ramo claude/longo-ja-1112 [CEO 11/12 15:40, via rápida]: (1) rubrica da IA não vira
// fala (KINEO-RUBRICA-NAO-VIRA-FALA-1112) e (3) G7 para o cliente no multibloco (KINEO-LONGO-JA-1112 G7). G2 e o fim inteiro
// têm guardiões próprios (test-motores-guias-0812, test-fim-inteiro-1112). Casos reais: c38b31d9/4af81525 (rubrica narrada aos
// ~33 s) e a70e1fd3/f40a5486 + b6513e02 (multibloco de 35 s). Sem texto de cliente: a história abaixo é reconstruída; só a
// rubrica é a frase que a NOSSA IA escreveu. Zero rede, zero banco, zero gasto. Normaliza CRLF.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (nome, cond) => {
  if (cond) { ok++; console.log('  ok  ' + nome) } else { falhas.push(nome); console.log('  FALHA ' + nome) }
}

const MOD_RUB = 'lib/cinematic/rubricaNaoViraFala1112.ts'
const MOD_GUIAS = 'lib/cinematic/motoresGuias0812.ts'
const MOD_MULTI = 'lib/cinematic/omniMultiBloco0612.ts'
const MOD_PARSER = 'lib/scriptParser.ts'
const MOD_ROUTE = 'app/api/generate-video-cinematic/route.ts'

const carrega = (alvo, muts = {}) => createOfflineLoader({
  source: (rel, text) => { const norm = text.replace(/\r\n/g, '\n'); return muts[rel] ? muts[rel](norm) : norm },
})(alvo)
const rotaFonte = (muts = {}) => { const s = fs.readFileSync(MOD_ROUTE, 'utf8').replace(/\r\n/g, '\n'); return muts[MOD_ROUTE] ? muts[MOD_ROUTE](s) : s }

// ── Fixtures ──
const RUBRICA_REAL = 'an Instagram logo appears, capturing the bittersweet moment.' // a frase da nossa IA no 4af81525 (~33 s)
const ROTEIRO_4AF = [
  'HOOK: [Pexels: woman reading a letter] Emma opens the envelope with shaking hands.',
  'ESCALATION: [Pexels: airport terminal] Ethan waits at the gate, suitcase in hand.',
  `PAYOFF: [Pexels: polaroid on the floor] A polaroid slips to the floor. A quiet end... ${RUBRICA_REAL}`,
].join('\n')
const HISTORIA_QUE_FICA = [
  'A shadow appears at the window.',
  'The budget was cut to half in one night.',
  'Her phone lights up with a message from him.',
  'A strange light appears over the lake.',
  'She had a flashback to that winter night.',
  // KINEO-RUBRICA-ESTREITA-1112 — as 7 frases de história que a CEO testou (16:01): ficam
  'Cut to the chase, he never loved her.',
  'Her text appears on my phone at midnight.',
  'Transition to adulthood is never easy.',
  'Zoom in on the details and you see the truth.',
  'Music: it was the only thing that kept him alive.',
  'His handle appears in every thread.',
  'The banner appears above the stadium as fans cheer.',
  'The title appears to be fake.', // contraprova da CEO, 30º envio: "appear to" é parecer
  'Her logo appeared to fade over the years.',
  // KINEO-RUBRICA-VOLTA-1112 [VOLTA do kineo 3d, CEO 17:08] — objeto da história e continuação ficam; "into" é história
  'The logo appears on the sealed envelope and reveals her father was there.',
  'A watermark appears on the forged bill when held to the lamp.',
  'The logo appears on the old envelope.',
  'Cut into the wood slowly.',
  'Fade into the crowd.',
  'Dissolve into tears.',
  'Cut to the chase.', // mata rub_m2 (a exceção "the chase" some)
  'A new text appears.', // mata rub_m1 ("text" sozinho volta à lista)
]
// KINEO-RUBRICA-PT-1112 [CEO 11/12 17:29 e 18:05] — as sobras (sem artigo; botão de rede social) e a rubrica em PORTUGUÊS, com as mesmas travas
const RUBRICAS_PT_E_SOBRAS = [
  "On-screen text appears at the top.",
  "A subscribe button pops up.",
  "Captions appear at the bottom of the screen.",
  "Subscribe button slides in.",
  "A like icon pops up over the video.",
  "Um logo do Instagram aparece, capturando o momento agridoce.",
  "O título aparece.",
  "Uma legenda vermelha surge na tela.",
  "O logo aparece no canto superior direito.",
  "Texto na tela: um ano depois.",
  "Na tela, as palavras aparecem uma a uma.",
  "Corta para o aeroporto.",
  "Fade para o preto.",
  "Corte para o corredor do hospital.",
  "Flashback para as folhas de outono...",
  "Close nas mãos dela sobre a carta.",
  "Plano aéreo da cidade.",
  "O botão de inscrever-se aparece.",
  "A marca d'água aparece na tela.",
  "Legenda: ela nunca voltou.",
  "O título entra em fade sobre a cidade.",
  "(música aumenta)",
  "O cartão final desliza sobre a última tomada.",
  "Uma hashtag pisca na tela.",
  // KINEO-RUBRICA-PT-VOLTA-1112 — a oração autônoma com conector de abertura e o "ser exibido" com lugar de TELA continuam saindo
  "O logotipo aparece na tela.",
  "E o título aparece na tela.",
  "Então, o logo aparece.",
  "A legenda é exibida na tela.",
  // KINEO-RUBRICA-EN-1112 [CEO 19:44] — a descrição visual narrada (bb2ea299), o inglês autônomo com conector, e o complemento com TELA ou marca
  "Fachada real da AGROPLANALTO — convidativa e profissional.",
  "Vista aérea de Rio Negrinho — verde, calma e acolhedora.",
  "Then the title appears.",
  "And the logo appears on screen.",
  "Finally, a subscribe button pops up.",
  "A legenda do mapa aparece na tela.",
  "O logo da Nike aparece.",
]
const HISTORIA_PT_E_SOBRAS_QUE_FICA = [
  "A legenda diz que ele aparece.",
  "O título revela quem aparece.",
  "A shadow appears at the window.",
  "The logo appears on the old envelope.",
  "A subscriber appears at the door.",
  "Text me when you arrive.",
  "Captions of the old photos tell the story.",
  "Her like button heart pops up in my dreams and she smiles.",
  "Uma sombra aparece na janela.",
  "O logo aparece no envelope lacrado e revela que o pai esteve lá.",
  "Uma marca d'água aparece na nota falsa quando ela a ergue contra a lâmpada.",
  "O logo aparece no envelope antigo.",
  "O título de campeão aparece no jornal.",
  "O título parece falso.",
  "A legenda diz que o pai aparece.",
  "Corta o pão em fatias finas.",
  "Corta pra cozinha e chora sozinha.",
  "Ela teve um flashback daquela noite de inverno.",
  "O orçamento foi cortado pela metade em uma noite.",
  "A luz da tela do celular aparece no rosto dela.",
  "O gráfico da empresa mostra a queda e todos se calam.",
  "Um cartão aparece na mesa.",
  "A tela do celular se acende.",
  "Ele aparece na tela da TV todas as noites e ninguém sabe por quê.",
  "O título do livro era mentira.",
  "Corta para o fim da fila, ela gritou.",
  // KINEO-RUBRICA-PT-VOLTA-1112 [VOLTA do kineo 3d 19:07] — as 3 frases de história que o 38º cortava
  "No escuro, o sininho aparece.",
  "A legenda do mapa é exibida no museu.",
  "Ela reconhece o São Jorge quando o logotipo aparece.",
  // KINEO-RUBRICA-EN-1112 — inglês subordinado ou com adjunto da história na frente; complemento comum sem tela (VOLTA 19:37); cauda com verbo
  "She smiles when the logo appears.",
  "In the dark, the title appears.",
  "He knew it the moment the logo appeared.",
  "A legenda do mapa aparece.",
  "O título do livro aparece.",
  "Fachada da casa — ela nunca mais voltou.",
  "Fachada do prédio — onde tudo começou.",
  "Fachada do hotel — desabou inteira.", // verbo flexionado na cauda: mata M42
]

const RUBRICAS_QUE_SAEM = [
  'Cut to the airport.',
  'Fade to black.',
  'Smash cut to the hospital hallway.',
  'Text on screen: one year later.',
  'Close-up of her hands on the letter.',
  'The title fades in over the city.',
  'A bold red subtitle pops up.',
  'The TikTok logo is shown.',
  'The title appears.',
  'A logo appears to the left of the frame.',
  'A logo appears in the top right corner.',
  'The watermark appears on screen.',
  'The end card slides in over the final shot.',
  'On screen, the words appear one by one.',
  'Flashback to autumn leaves...', // o mesmo 4af81525, ~5 s
]

// (R) Rubrica
function bateriaRubrica(R, P, rota) {
  const r1 = R.roteiroSemRubrica1112(ROTEIRO_4AF)
  const linhas = r1.script.split('\n')
  const parsed = P.parseUserScript(r1.script)
  const parsedAntes = P.parseUserScript(ROTEIRO_4AF)
  const r2 = R.falaSemRubrica1112(HISTORIA_QUE_FICA.join(' '))
  const cenas = [{ voiceover: 'Ethan walks away. Cut to the airport.', caption: 'x' }, { voiceover: 'Emma smiles.', caption: 'Emma smiles.' }]
  const rc = R.cenasSemRubrica1112(cenas, (f) => `CAP:${f}`)
  const cenasMudas = [{ voiceover: 'Fade to black.', caption: 'Fade to black.' }]
  const rcm = R.cenasSemRubrica1112(cenasMudas, (f) => f)
  return {
    R1: r1.removidas.length === 1 && r1.removidas[0] === RUBRICA_REAL && linhas.length === 3 && linhas[2] === 'PAYOFF: [Pexels: polaroid on the floor] A polaroid slips to the floor. A quiet end...' && linhas[0] === ROTEIRO_4AF.split('\n')[0],
    R2: /logo appears/i.test(parsedAntes.narration) && !/logo appears|Instagram/i.test(parsed.narration) && parsed.hasMarkers && parsed.segments.length === 3 && /A quiet end\.\.\.$/.test(parsed.narration.trim()),
    R3: r2.removidas.length === 0 && r2.texto === HISTORIA_QUE_FICA.join(' '),
    R4: RUBRICAS_QUE_SAEM.every((f) => R.ehRubrica1112(f)) && R.ehRubrica1112('[Pexels: city at night]') && !R.ehRubrica1112(''),
    R5: R.roteiroSemRubrica1112(HISTORIA_QUE_FICA.join('\r\n')).script === HISTORIA_QUE_FICA.join('\r\n') && R.roteiroSemRubrica1112(`Ethan leaves.\r\n${RUBRICAS_QUE_SAEM[0]} Emma cries.`).script === 'Ethan leaves.\r\nEmma cries.',
    R6: rc.cenas.length === 1 && rc.cenas[0] === 0 && cenas[0].voiceover === 'Ethan walks away.' && cenas[0].caption === 'CAP:Ethan walks away.' && cenas[1].voiceover === 'Emma smiles.' && rcm.cenas.length === 0 && cenasMudas[0].voiceover === 'Fade to black.',
    // KINEO-RUBRICA-VOLTA-1112 item 2 — cena só de rubrica perde a fala (como cenasSemMetaTexto); a única cena com fala fica
    R9: (() => { const cs = [{ voiceover: 'An Instagram logo appears.', caption: 'An Instagram logo appears.' }, { voiceover: 'Emma smiles.', caption: 'Emma smiles.' }]; const r = R.cenasSemRubrica1112(cs, (x) => `CAP:${x}`); return r.removidas.length === 1 && r.cenas.join() === '0' && cs[0].voiceover === '' && cs[0].caption === 'CAP:' && cs[1].voiceover === 'Emma smiles.' })(),
    // KINEO-RUBRICA-PT-1112 — R10 saem, R11 ficam (frase inteira, byte a byte), R12 no plano de imagem só o elemento de TELA sai
    R10: RUBRICAS_PT_E_SOBRAS.every((x) => R.ehRubrica1112(x)) && R.falaSemRubrica1112(`Ela fecha a porta. ${RUBRICAS_PT_E_SOBRAS[5]} Ele chora.`).texto === 'Ela fecha a porta. Ele chora.',
    R11: HISTORIA_PT_E_SOBRAS_QUE_FICA.every((x) => !R.ehRubrica1112(x)) && R.falaSemRubrica1112(HISTORIA_PT_E_SOBRAS_QUE_FICA.join(' ')).texto === HISTORIA_PT_E_SOBRAS_QUE_FICA.join(' '),
    R12: ['On-screen text appears at the top.', 'A subscribe button pops up.', 'Uma legenda vermelha surge na tela.', 'O título aparece.', 'Texto na tela: um ano depois.', 'Na tela, as palavras aparecem uma a uma.'].every((x) => R.ehRubricaDeTela1112(x)) &&
      ['Corta para o aeroporto.', 'Close nas mãos dela sobre a carta.', 'Flashback para as folhas de outono...', 'Uma sombra aparece na janela.'].every((x) => !R.ehRubricaDeTela1112(x)),
    // KINEO-RUBRICA-EN-1112 — o parágrafo real da VOLTA 19:37 passa inteiro; a descrição visual sai da VOZ mas fica no plano de imagem
    R13: (() => { const p = 'O navegador desenrola o mapa sobre a mesa. A legenda do mapa aparece. Ele entende onde o navio naufragou.'; return R.falaSemRubrica1112(p).texto === p && R.falaSemRubrica1112(p).removidas.length === 0 })() &&
      R.falaSemRubrica1112('Quem ama o campo... encontra tudo aqui! Fachada real da AGROPLANALTO — convidativa e profissional. Venha conhecer.').texto === 'Quem ama o campo... encontra tudo aqui! Venha conhecer.' &&
      !R.ehRubricaDeTela1112('Fachada real da AGROPLANALTO — convidativa e profissional.') && R.RUBRICA_NAO_VIRA_FALA_VERSAO_1112 === 'rubrica_nao_vira_fala_1112_v4',
    R7: R.RUBRICA_NAO_VIRA_FALA_1112 === 'public' && R.rubricaLigada1112('public', false) && !R.rubricaLigada1112('off', true) && !R.rubricaLigada1112('internal', false) && R.rubricaLigada1112('internal', true),
    // a rota: o roteiro é limpo ANTES do parse (voz, legenda, blocos e pedido ao motor leem dele), para todas as contas, no
    // verbatim e no "use my script"; as cenas escritas pela IA cena a cena também, antes do rótulo de falante
    R8: (() => {
      const iImp = rota.indexOf("from '@/lib/cinematic/rubricaNaoViraFala1112'")
      const iLig = rota.indexOf('const rubricaLigada1112Rota = rubricaLigada1112(RUBRICA_NAO_VIRA_FALA_1112, contaDaCasaExata2511(user.email))')
      const iEsc = rota.indexOf('if (ideiaNoEscritor.usar) prompt = ideiaNoEscritor.prompt')
      const iUso = rota.indexOf('if (rubricaLigada1112Rota && parseUserScript(prompt).hasMarkers) {') // revisão da CEO 11/12 15:58: o filtro não roda no 'Use my script as is'
      const iSoNosso = rota.indexOf("contaDaCasaExata2511(user.email)) && String(body.script_mode ?? '').toLowerCase() !== 'verbatim'")
      const iTroca = rota.indexOf('        prompt = rub1112.script\n')
      const iParse = rota.indexOf('const parsedScript = parseUserScript(prompt)')
      const iCenas = rota.indexOf('if (rubricaLigada1112Rota) { const rc1112 = cenasSemRubrica1112(scenes, shortCaptionFromVoiceover);')
      const iRot = rota.indexOf("if (falaSemRotulo0812) { const r0812 = rotulosDeFalante0812(scenes.map((s) => s.voiceover).join('\\n'));")
      return iImp > 0 && iEsc > 0 && iLig > iEsc && iSoNosso > iLig && iUso > iLig && iTroca > iUso && iParse > iTroca && iCenas > iParse && iRot > iCenas &&
        rota.split('name: RUBRICA_NAO_VIRA_FALA_EVENTO_1112').length === 3
    })(),
  }
}

// (G) G7 para o cliente
const REFS_2 = [
  { url: 'https://v3b.fal.media/files/b/emma.jpg', tipo: 'humano', descricao: 'Emma, a woman in her thirties with long straight black hair in a ponytail' },
  { url: 'https://v3b.fal.media/files/b/ethan.jpg', tipo: 'humano', descricao: 'Ethan, a man in his thirties with short brown hair and a grey coat' },
]
const CENAS_35 = [
  { prompt: '@Image1 opens an envelope at a kitchen table.', voiceover: 'Emma opened the envelope with shaking hands and read the first line twice.', seconds: 7 },
  { prompt: '@Image2 waits at the airport gate.', voiceover: 'Across the city Ethan waited at the gate with his suitcase.', seconds: 7 },
  { prompt: '@Image1 runs through the terminal.', voiceover: 'She ran through the terminal, past every closing door.', seconds: 7 },
  { prompt: '@Image2 turns around at the gate.', voiceover: 'He turned around when he heard her voice.', seconds: 7 },
  { prompt: '@Image1 and @Image2 hold each other.', voiceover: 'And for a moment, nobody else in the terminal existed.', seconds: 7 },
]
const cfg = (extra = {}) => ({ modo: 'public', casaExata: false, segundosAlvo: 35, aspecto: '9:16', narracaoCompleta: CENAS_35.map((c) => c.voiceover).join(' '), referencias: REFS_2, cenas: CENAS_35, ...extra })
const tiraG7 = (t) => String(t).replace(/ ?CHARACTER CONTINUITY: [^\n]*?face swap\./g, '')
function bateriaG7(G, M, rota) {
  const cli = M.montarBlocosOmni0612(cfg({ guias0812: true }))
  const cliSemG1 = M.montarBlocosOmni0612(cfg({ guias0812: true, modosGuias0812: { g1: 'off' } }))
  const antes = M.montarBlocosOmni0612(cfg({ guias0812: false }))
  const semRef = M.montarBlocosOmni0612(cfg({ guias0812: true, referencias: [] }))
  const semRefAntes = M.montarBlocosOmni0612(cfg({ guias0812: false, referencias: [] }))
  const pr = (p) => p.blocos.map((b) => String(b.input.prompt))
  return {
    G1: G.OMNI_HERANCA_SEGUNDO_0812 === 'public' && G.OMNI_MULTIBLOCO_REF_NATURAL_0812 === 'public' && G.OMNI_CONTINUO_E_SINCRONIA_0812 === 'internal',
    G2: !!cli && cli.blocos.length >= 2 && pr(cli).every((p) => p.includes('CHARACTER CONTINUITY:') && p.includes('first reference (Emma') && p.includes('second reference (Ethan')),
    // G1 e G3 fora para o cliente: tirando a cláusula do G7, o pedido é o de antes, byte a byte (sem tradução natural das
    // referências, sem "single continuous shot", mesma divisão de blocos e mesmos tempos)
    G3: !!antes && !!cliSemG1 && JSON.stringify(cliSemG1.blocos.map((b) => ({ ...b, input: { ...b.input, prompt: tiraG7(b.input.prompt) } }))) === JSON.stringify(antes.blocos) &&
      pr(cli).every((p) => !/<IMAGE_REF_\d>|@Image\d/.test(p.split('\n').slice(1).join(' ')) && /\(shot 1, hard cut\): /.test(p) && !/single continuous shot/i.test(p)) &&
      JSON.stringify(cli.blocos.map((b) => b.input.image_urls)) === JSON.stringify(antes.blocos.map((b) => b.input.image_urls)) && pr(cliSemG1).every((p) => /\(shot 1, hard cut\): <IMAGE_REF_\d>/.test(p)), // G1: referência natural, mesmas imagens; G3 nunca
    G4: JSON.stringify(semRef) === JSON.stringify(semRefAntes), // sem referência o G7 não diz nada (o caso f40a5486/b6513e02, ver recibo)
    G5: (() => {
      const iConst = rota.indexOf("const guiasOmniMultiBloco1112 = casaExata0212 || OMNI_HERANCA_SEGUNDO_0812 === 'public'")
      const iDespFala = rota.indexOf('despachoFalaLongaAssinante0712 = await despacharOmniMultiBloco0612({')
      // Bound each search to the argument object, even when new fields precede the guides.
      const trechoFala = rota.slice(iDespFala).split(/\n\s*\}\)/, 1)[0]
      const iVia = rota.indexOf('modo: viaMultiBloco0612.modoDespacho,')
      const trechoVia = rota.slice(iVia).split(/\n\s*\}\)/, 1)[0]
      return iConst > 0 && iDespFala > iConst && trechoFala.includes('guias0812: guiasOmniMultiBloco1112,') && iVia > iConst && trechoVia.includes('guias0812: guiasOmniMultiBloco1112,') &&
        !trechoVia.includes('guias0812: casaExata0212') && rota.includes("import { aplicarG2NaPrimeiraLinhaOmni0812, OMNI_HERANCA_SEGUNDO_0812 } from '@/lib/cinematic/motoresGuias0812'")
    })(),
  }
}

function roda(muts = {}) {
  const R = carrega(MOD_RUB, muts)
  const P = carrega(MOD_PARSER, muts)
  const G = carrega(MOD_GUIAS, muts)
  const M = carrega(MOD_MULTI, muts)
  const rota = rotaFonte(muts)
  return { ...bateriaRubrica(R, P, rota), ...bateriaG7(G, M, rota) }
}

console.log('KINEO-LONGO-JA-1112 — base')
const base = roda()
for (const [k, v] of Object.entries(base)) checa(k, v === true)

const troca = (rel, de, para) => ({ [rel]: (s) => { if (s.split(de).length !== 2) throw new Error(`âncora do mutante ausente: ${de.slice(0, 70)}`); return s.replace(de, para) } })
// reancorado KINEO-RUBRICA-PT-1112: a regra sem artigo repete as travas da regra com artigo; M19 e M20 mutam as DUAS cópias (mais estrito)
const todas = (rel, de, para) => ({ [rel]: (s) => { const n = s.split(de).length - 1; if (n < 1) throw new Error(`âncora do mutante ausente: ${de.slice(0, 70)}`); return s.split(de).join(para) } })
const MUTANTES = {
  M1_rubrica_off: troca(MOD_RUB, "export const RUBRICA_NAO_VIRA_FALA_1112: ModoRubrica1112 = 'public'", "export const RUBRICA_NAO_VIRA_FALA_1112: ModoRubrica1112 = 'off'"),
  M2_sem_logo_na_lista: troca(MOD_RUB, 'String.raw`(?:logo|logotype|', 'String.raw`(?:logotype|'),
  M3_frase_sai_por_palavra: troca(MOD_RUB, 'return { texto: frases.filter((f) => !ehRubrica1112(f)).join(\' \'), removidas }', 'return { texto: frases.map((f) => f.replace(/logo appears/i, \'\')).join(\' \'), removidas }'),
  M4_pista_some_junto: troca(MOD_RUB, '    saida.push(prefixo + r.texto)\n', '    saida.push(r.texto)\n'),
  M5_appears_generico: troca(MOD_RUB, 'String.raw`(?:logo|logotype|', 'String.raw`(?:[\\p{L}]+|logo|logotype|'),
  M6_rota_sem_limpeza_do_roteiro: troca(MOD_ROUTE, '        prompt = rub1112.script\n', '        void rub1112.script\n'),
  M7_rota_limpa_depois_do_parse: { [MOD_ROUTE]: (s) => { const p = '    const parsedScript = parseUserScript(prompt)\n'; const e = '    if (ideiaNoEscritor.usar) prompt = ideiaNoEscritor.prompt // KINEO-META95-IDEIA-1910\n'; if (s.split(p).length !== 2 || s.split(e).length !== 2) throw new Error('âncora do mutante ausente: M7'); return s.replace(p, '').replace(e, e + p) } },
  M8_rota_sem_cenas: troca(MOD_ROUTE, 'if (rubricaLigada1112Rota) { const rc1112 = cenasSemRubrica1112(scenes, shortCaptionFromVoiceover);', 'if (false) { const rc1112 = cenasSemRubrica1112(scenes, shortCaptionFromVoiceover);'),
  M9_rota_so_casa: troca(MOD_ROUTE, 'const rubricaLigada1112Rota = rubricaLigada1112(RUBRICA_NAO_VIRA_FALA_1112, contaDaCasaExata2511(user.email))', "const rubricaLigada1112Rota = rubricaLigada1112('internal', contaDaCasaExata2511(user.email))"),
  M10_g7_volta_internal: troca(MOD_GUIAS, "export const OMNI_HERANCA_SEGUNDO_0812: ModoMotorGuia0812 = 'public'", "export const OMNI_HERANCA_SEGUNDO_0812: ModoMotorGuia0812 = 'internal'"),
  M11_g1_volta_internal: troca(MOD_GUIAS, "export const OMNI_MULTIBLOCO_REF_NATURAL_0812: ModoMotorGuia0812 = 'public'", "export const OMNI_MULTIBLOCO_REF_NATURAL_0812: ModoMotorGuia0812 = 'internal'"),
  M12_g3_vaza_para_cliente: troca(MOD_GUIAS, "export const OMNI_CONTINUO_E_SINCRONIA_0812: ModoMotorGuia0812 = 'internal'", "export const OMNI_CONTINUO_E_SINCRONIA_0812: ModoMotorGuia0812 = 'public'"),
  M13_rota_via_volta_casa: troca(MOD_ROUTE, 'guias0812: guiasOmniMultiBloco1112, // KINEO-MOTORES-GUIAS-0812 · KINEO-LONGO-JA-1112 G7 (era casaExata0212)', 'guias0812: casaExata0212, // KINEO-MOTORES-GUIAS-0812'),
  M14_rota_fala_longa_sem_campo: troca(MOD_ROUTE, '          guias0812: guiasOmniMultiBloco1112, // KINEO-LONGO-JA-1112 G7 — este despacho não passava o campo\n', ''),
  M15_g7_sem_segundo: troca(MOD_GUIAS, '  if (refs.length >= 2) {\n    const desc1', '  if (refs.length >= 99) {\n    const desc1'),
  M16_rub_m1_text_sozinho_volta: troca(MOD_RUB, 'String.raw`(?:logo|logotype|', 'String.raw`(?:text|logo|logotype|'),
  M17_rub_m2_sem_the_chase: troca(MOD_RUB, '(?!\\s+the\\s+chase)', ''),
  M18_into_volta: troca(MOD_RUB, '\\s+(?:to|in|out|back)\\b', '\\s+(?:to|in|out|into|back)\\b'),
  M19_aceita_continuacao: todas(MOD_RUB, '${FECHO_DO_FILME}\\s*[.!…]*\\s*$`', '${FECHO_DO_FILME}`'),
  M20_ambiguo_com_qualquer_lugar: todas(MOD_RUB, '(?:${VERBO_AMBIGUO}(?:\\s+${LUGAR_DE_TELA})?|', '(?:${VERBO_AMBIGUO}(?:\\s+${LUGAR_CURTO})?|'),
  M21_cena_so_rubrica_fica: troca(MOD_RUB, '    if (!r.texto.trim() && comFala <= 1) return\n', '    if (!r.texto.trim()) return\n'),
  M22_sem_fecho_do_filme: troca(MOD_RUB, '(?:capturing|marking|closing|ending|sealing|framing)', '(?:zzzz)'),
  M23_sem_botao_de_rede: troca(MOD_RUB, "|(?:subscribe|like|follow|share)\\s+(?:button|icon)|notification\\s+bell)s?`", ")s?`"),
  M24_sem_frase_sem_artigo: troca(MOD_RUB, "  RUBRICA_SEM_ARTIGO_1112,\n", ""),
  M25_sem_portugues: troca(MOD_RUB, "  RUBRICA_PT_1112,\n", ""),
  M26_pt_aceita_continuacao: troca(MOD_RUB, "${FECHO_DO_FILME_PT}\\s*[.!…]*\\s*$`", "${FECHO_DO_FILME_PT}`"),
  M27_pt_ambiguo_com_qualquer_lugar: troca(MOD_RUB, "(?:${VERBO_AMBIGUO_PT}(?:\\s+${LUGAR_DE_TELA_PT})?|", "(?:${VERBO_AMBIGUO_PT}(?:\\s+${LUGAR_CURTO_PT})?|"),
  M28_pt_depois_do_elemento_sem_trava: troca(MOD_RUB, "(?!(?:que|e|ou|mas|quando|onde|como|se|diz|dizia|revela|revelava|mostra|mostrava)(?=\\s|[.!…,]|$))", ""),
  M29_pt_montagem_sem_trava_de_conjuncao: troca(MOD_RUB, "/^(?!.*\\s(?:e|que|mas|enquanto)\\s)\\s*(?:corta|", "/^\\s*(?:corta|"),
  M30_pt_sem_fecho_do_filme: troca(MOD_RUB, "(?:capturando|marcando|fechando|encerrando|selando|emoldurando)", "(?:zzzz)"),
  M31_plano_sem_portugues: troca(MOD_RUB, " || RUBRICA_PT_1112.test(t) ||", " ||"),
  M33_pt_no_meio_da_frase: troca(MOD_RUB, "^\\s*(?:(?:e|ent[ãa]o|depois|agora|por\\s+fim|no\\s+final|em\\s+seguida)\\s*,?\\s+)?(?:(?:um|uma|o|a|os|as|uns|umas)\\s+(?:[\\p{L}\\p{N}'’&-]+\\s+){0,2}?)?", "(?:^\\s*|(?:^|[\\s,;:—–])(?:um|uma|o|a|os|as|uns|umas)\\s+(?:[\\p{L}\\p{N}'’&-]+\\s+){0,2}?)"), // KINEO-RUBRICA-PT-VOLTA-1112
  M34_pt_exibida_volta_a_montagem: { [MOD_RUB]: (s) => { const a = '|piscam?|[ée]\\s+exibid[oa]|s[ãa]o\\s+exibid[oa]s)`', b = '|surgem?\\s+em\\s+fade|se\\s+acendem'; if (s.split(a).length !== 2 || s.split(b).length !== 2) throw new Error('âncora do mutante ausente: M34'); return s.replace(a, '|piscam?)`').replace(b, '|surgem?\\s+em\\s+fade|[ée]\\s+exibid[oa]|s[ãa]o\\s+exibid[oa]s|se\\s+acendem') } }, // KINEO-RUBRICA-PT-VOLTA-1112: o 38º (exibido com qualquer lugar curto)
  // KINEO-RUBRICA-EN-1112
  M35_en_no_meio_da_frase: troca(MOD_RUB, "String.raw`^\\s*(?:(?:and|then|now|finally|at\\s+the\\s+end|in\\s+the\\s+end|and\\s+then)\\s*,?\\s+)?(?:an?|the|one|big|bold|final)", "String.raw`\\b(?:an?|the|one|big|bold|final)"),
  M36_en_sem_conector: troca(MOD_RUB, "(?:(?:and|then|now|finally|at\\s+the\\s+end|in\\s+the\\s+end|and\\s+then)\\s*,?\\s+)?(?:an?|the|one|big|bold|final)", "(?:an?|the|one|big|bold|final)"),
  M37_pt_complemento_sem_trava: troca(MOD_RUB, "RUBRICA_PT_CRUA_1112.test(t) && !complementoDaHistoriaPt1112(t)", "RUBRICA_PT_CRUA_1112.test(t)"),
  M38_pt_complemento_marca_vira_historia: troca(MOD_RUB, "const comum = p.charAt(0) !== p.charAt(0).toUpperCase()", "const comum = true"),
  M39_pt_complemento_ignora_tela: troca(MOD_RUB, "return comum && !TELA_OU_MONTAGEM_PT_1112.test(t)", "return comum"),
  M40_sem_descricao_visual: troca(MOD_RUB, "  { test: descricaoVisualPt1112 },", ""),
  M41_descricao_sem_filtro: troca(MOD_RUB, "palavras.every((w) => !NAO_E_ADJETIVO_PT_1112.has(w) && !VERBO_FLEXIONADO_PT_1112.test(w))", "true"),
  M42_descricao_sem_verbo: troca(MOD_RUB, " && !VERBO_FLEXIONADO_PT_1112.test(w))", ")"),
  M43_descricao_no_plano_de_imagem: troca(MOD_RUB, "RUBRICA_SEM_ARTIGO_1112.test(t) || RUBRICA_PT_1112.test(t) ||", "RUBRICA_SEM_ARTIGO_1112.test(t) || RUBRICA_PT_1112.test(t) || descricaoVisualPt1112(t) ||"),
  M32_pt_montagem_sem_para: troca(MOD_RUB, "(?:corta|corte|cortamos|dissolve|fade|funde)\\s+(?:para|pra|in|out|de\\s+volta)", "(?:corta|corte|cortamos|dissolve|fade|funde)\\s+(?:\\S+)"),
}
let mortos = 0
for (const [nome, muts] of Object.entries(MUTANTES)) {
  let morreu
  try { const r = roda(muts); morreu = Object.values(r).some((v) => v !== true) } catch (e) { morreu = !/âncora do mutante ausente/.test(String(e?.message)); if (!morreu) console.log('  ' + e.message) }
  if (morreu) mortos++
  checa(`${nome} morre`, morreu)
}
console.log(`\nResumo test-longo-ja-1112: ${ok} ok, ${falhas.length} falha(s) · mutantes mortos ${mortos}/${Object.keys(MUTANTES).length}`)
if (falhas.length) { console.log('FALHAS: ' + falhas.join(' | ')); process.exit(1) }
