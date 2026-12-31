// Guardião offline + mutantes · KINEO-FALA-X-IMAGEM-BLOCOS-0912
// [CEO 09/12 · defeito FALA_X_IMAGEM no filme longo do Gemini em blocos · rodada da casa ~10:45: 45 s 72a7e9f2, 60 s f764a4c7, 30 s 8ab45383]
// Prova, nos 3 roteiros literais reais (texto e cenas tirados do claim assinado, SELECT de 09/12):
//   1. O defeito existe no planejador de antes: no 45 s o bloco 1 leva 54 palavras (> 14,84 s de fala a 3,1 pal/s) e, na linha do
//      tempo da montagem, a frase "One windy morning ... cough to life" NÃO está na tela no meio da própria fala.
//   2. Chave ligada (casa + régua): cada bloco leva só as palavras ditas na SUA janela da montagem (15 − 0,16 s), a narração dos
//      blocos soma a narração inteira palavra por palavra, e no meio da fala de TODA frase de 2,5 s ou mais o plano na tela é
//      o daquela frase (ou a continuação dela) — nos 3 filmes. Cada plano começa a até 1 s do instante em que a frase começa.
//   3. Nenhum plano < 2 s, no máximo 5 por bloco, prompt de cada bloco com o relógio dos planos e dentro de 20.000 caracteres.
//   4. Desligada ('off'), cliente (casaExata false) ou sem régua = o planejador da origin/main, byte a byte (JSON idêntico).
//   5. O despacho repassa a régua e devolve a versão; a rota passa narrationRate.wordsPerSecond e assina fala_x_imagem_0912.
//   6. Mutantes mortos.
import fs from 'node:fs'
import { execSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/cinematic/omniMultiBloco0612.ts'
const PLAN = 'lib/cinematic/falaXImagemBlocos0912.ts'
const DESP = 'lib/cinematic/omniMultiBlocoDespacho0612.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts'
const carrega = (alvo, mutMod = null, mutPlan = null, mainMod = null) =>
  createOfflineLoader({
    source: (rel, text) => {
      const r = rel.replace(/\\/g, '/')
      if (r === MOD && mainMod) return mainMod
      if (r === MOD && mutMod) return mutMod(text)
      if (r === PLAN && mutPlan) return mutPlan(text)
      return text
    },
  })(alvo)

const PPS = 2.79 // a régua que a rota passa para a voz clássica de hoje: 3,1 × alloy 0,90 (reguaDoMultiBloco0912); bate com as legendas do 60 s (nota_auto: 'LIT A SMALL FIRE' ~57 s = palavra 156)
const TRIM = 0.1
const UTIL = 15 - 0.1 - 0.06
const REF_RUTH = [{ url: 'https://v3b.fal.media/files/b/ruth.jpg', tipo: 'humano', descricao: 'Ruth Miller' }]
const REF_ELENA = [
  { url: 'https://v3b.fal.media/files/b/elena.jpg', tipo: 'humano', descricao: 'Elena Cruz' },
  { url: 'https://v3b.fal.media/files/b/tomas.jpg', tipo: 'humano', descricao: 'Tomas' },
]
const REF_KENJI = [
  { url: 'https://v3b.fal.media/files/b/kenji.jpg', tipo: 'humano', descricao: 'Kenji' },
  { url: 'https://v3b.fal.media/files/b/aiko.jpg', tipo: 'humano', descricao: 'Aiko' },
]
const cena = (prompt, ...falas) => ({ prompt, voiceover: falas.join(' '), seconds: 7 })

const F45 = {
  nome: '45s_72a7e9f2', segundosAlvo: 45, aspecto: '9:16', estiloVisual: 'photorealistic, ultra-detailed', referencias: REF_RUTH,
  cenas: [
    cena('Photoreal film. period piece set strictly in the year 1936. A dusty barn in Kansas, sunlight through wooden slats, revealing a broken biplane, with Ruth Miller examining it in awe.', "In the summer of 1936, a farm girl named Ruth Miller found a broken biplane in her father's barn in Kansas."),
    cena('Photoreal film. Ruth on the wing with a lantern; Ruth at the town store.', 'Every evening after chores, she climbed onto the wing with a lantern and studied the rusted engine.', 'She traded eggs for spare parts at the town store and read old manuals by candlelight.'),
    cena('Photoreal film. Neighbors laugh; Ruth cranks the propeller.', 'Neighbors laughed and called her the dreamer.', 'One windy morning, Ruth pulled on leather goggles, cranked the propeller, and felt the engine cough to life.'),
    cena('Period setting: 1936 (1930s). Photoreal film. The plane lifts off; the town stares.', 'The plane bounced across the wheat field and lifted into the golden sky.', 'Below her, the whole town stopped and stared.'),
    cena('Photoreal film. period piece set strictly in the year 1936. Ruth pilots the biplane above her father, who stands in the field, waving his hat high.', 'Ruth circled over her father, who took off his hat and waved it high above his head.'),
    cena('Photoreal film. Final shot: That night, Ruth hung her goggles on a nail in the barn and began sketching a second plane.', 'That night, Ruth hung her goggles on a nail in the barn and began sketching a second plane, with longer wings and a brighter coat of red paint.'),
  ],
}
const F60 = {
  nome: '60s_f764a4c7', segundosAlvo: 60, aspecto: '9:16', estiloVisual: 'photorealistic, ultra-detailed', referencias: REF_ELENA,
  cenas: [
    cena('Photoreal film. period piece set strictly in the year 1925. Close-up of Elena Cruz pushing through thick green vines with a gleaming machete.', 'Deep in the Amazon in 1925, explorer Elena Cruz pushed through thick green vines with a machete in her hand.'),
    cena('Photoreal film. Tomas paddles the canoe; the storm floods the river.', 'Her guide, an old river man named Tomas, paddled their canoe through brown water while monkeys screamed in the trees above.', 'On the third day, a storm flooded the river and swept away their supplies.'),
    cena('Photoreal film. Elena with notebook and compass; the climb under lightning.', 'Elena kept only her notebook and a brass compass.', 'They climbed a muddy hill as lightning cracked across the sky.'),
    cena('Photoreal film. period piece set strictly in the year 1925. At the hilltop, mist swirls around stone steps covered in vibrant green moss, leading up to a shadowy ancient temple.', 'At the top, the rain stopped, and through the mist they saw stone steps covered in moss, rising toward a hidden temple.'),
    cena('Photoreal film. Carved jaguars; sunlight on the golden statue.', 'Elena ran her fingers over carved jaguars on the ancient walls.', 'Inside, sunlight fell through a hole in the roof onto a golden statue.'),
    cena('Photoreal film. Tomas whispers; Elena draws.', 'Tomas whispered that no outsider had seen this place in five hundred years.', 'Elena opened her notebook, smiled, and began to draw every detail before the jungle could hide it again.'),
    cena('Photoreal film. period piece set strictly in the year 1925. As night envelops the jungle, a small fire flickers on the temple steps.', 'As darkness fell, they lit a small fire on the temple steps and listened to the rain return.'),
    cena('Period setting: 1925 (1920s). Photoreal film. Sunrise, the canoe, the notebook.', 'At sunrise, Tomas packed the canoe, and Elena tucked the notebook inside her shirt.', 'She knew the world would never believe her without these pages.'),
  ],
}
const F30 = {
  nome: '30s_8ab45383', segundosAlvo: 30, aspecto: '9:16', estiloVisual: 'photorealistic, ultra-detailed', referencias: REF_KENJI,
  cenas: [
    cena('Photoreal film. Kenji opens the workshop; the wheel spins.', 'At dawn in Kyoto, old potter Kenji opened the wooden doors of his tiny workshop.', 'He wet the clay, set it spinning, and pressed his thumbs into the center.'),
    cena('Photoreal film. The teacup rises; Aiko watches.', 'A teacup slowly rose between his fingers.', 'His granddaughter Aiko watched from the doorway, holding her breath.'),
    cena('Photoreal film. Kenji hands the clay; the cup collapses.', 'Kenji smiled and handed her the wet clay.', 'She pressed too hard, and the cup collapsed.'),
    cena('Photoreal film. Laughing; the crooked cup; Aiko carries it home.', 'Together they laughed, started again, and by sunset a small crooked cup stood drying on the window.', 'Aiko carried it home in both hands, as if it were made of gold.'),
  ],
}
for (const f of [F45, F60, F30]) f.narracaoCompleta = f.cenas.map((c) => c.voiceover).join(' ')

const pal = (s) => String(s ?? '').trim().split(/\s+/).filter(Boolean)
const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim()

/** Régua independente do módulo: fala uniforme a PPS desde 0 s, frases do roteiro (por cena, separadas por ". "). */
function frasesDoFilme(f, M) {
  const out = []
  let w = 0
  f.cenas.forEach((c, ci) => {
    const fs = M.frasesDeAcaoDaCena0612(c.voiceover)
    for (const fr of fs) {
      const n = pal(fr).length
      out.push({ cena: ci, texto: fr, total: fs.length, ini: w / PPS, fim: (w + n) / PPS })
      w += n
    }
  })
  return out
}

/** Na linha do tempo da montagem (janelas fixas de 14,84 s, trim 0,1), qual frase o plano na tela mostra no instante t. */
function fraseNaTela(plano, frases, t) {
  const b = Math.min(plano.blocos.length - 1, Math.floor(t / UTIL))
  const bloco = plano.blocos[b]
  const local = t - b * UTIL + TRIM
  const shot = bloco.planosCurtos.find((p) => local >= p.start && local < p.end) ?? bloco.planosCurtos[bloco.planosCurtos.length - 1]
  const daCena = frases.filter((fr) => fr.cena === shot.cenaIndice)
  if (daCena.length === 1) return daCena[0]
  const alvo = norm(shot.prompt)
  return daCena.find((fr) => alvo.includes(norm(fr.texto).slice(0, 40))) ?? null
}

function imagemForaDaFala(plano, frases) {
  const fora = []
  for (const fr of frases) {
    if (fr.fim - fr.ini < 2.5 || (fr.ini + fr.fim) / 2 >= plano.blocos.length * UTIL) continue // frase que só soaria depois do fim da imagem: a montagem corta a voz ali
    const meio = (fr.ini + fr.fim) / 2
    const naTela = fraseNaTela(plano, frases, meio)
    if (naTela !== fr) fora.push(`"${fr.texto.slice(0, 40)}" @${meio.toFixed(1)}s mostra "${naTela?.texto.slice(0, 40) ?? '?'}"`)
  }
  return fora
}

function runSuite(mutMod = null, mutPlan = null) {
  const M = carrega(MOD, mutMod, mutPlan)
  const P = carrega(PLAN, null, mutPlan)
  const checks = []
  const assert = (nome, cond, det = '') => {
    if (!cond) throw new Error(`FALHA [${nome}]${det ? ': ' + det : ''}`)
    checks.push(nome)
  }
  assert('chave_nasce_internal', P.FALA_X_IMAGEM_BLOCOS_0912 === 'internal')
  assert('so_casa', P.falaXImagemLigada0912('internal', true) && !P.falaXImagemLigada0912('internal', false) && !P.falaXImagemLigada0912('off', true))

  // 1. O defeito no planejador de antes (sem régua = caminho de antes): 45 s, bloco 1 com fala demais e a frase da hélice fora da tela.
  const antes45 = M.montarBlocosOmni0612({ ...F45, modo: 'internal', casaExata: true, guias0812: true })
  const fr45 = frasesDoFilme(F45, M)
  assert('antes_45s_bloco1_54_palavras', pal(antes45.blocos[0].narracaoDoBloco).length === 54, String(pal(antes45.blocos[0].narracaoDoBloco).length))
  const foraAntes = imagemForaDaFala(antes45, fr45)
  assert('antes_45s_reproduz_o_defeito', foraAntes.some((x) => x.startsWith('"One windy morning')), JSON.stringify(foraAntes))

  for (const f of [F45, F60, F30]) {
    const fr = frasesDoFilme(f, M)
    const p = M.montarBlocosOmni0612({ ...f, modo: 'internal', casaExata: true, guias0812: true, palavrasPorSegundo: PPS })
    assert(`${f.nome}_monta`, p && p.blocos.length === Math.ceil(f.segundosAlvo / 15))
    assert(`${f.nome}_marca_versao`, p.falaXImagem0912?.versao === 'fala_x_imagem_blocos_0912_v1' && p.falaXImagem0912.palavrasPorSegundo === PPS)
    assert(`${f.nome}_duracoes_e_custo_iguais`, JSON.stringify(p.blocos.map((b) => b.duration)) === JSON.stringify(M.duracoesDosBlocosOmni0612(f.segundosAlvo)))
    // 2a. a narração dos blocos é a narração inteira, na ordem, palavra por palavra
    assert(`${f.nome}_narracao_inteira`, p.blocos.map((b) => b.narracaoDoBloco).join(' ') === pal(f.narracaoCompleta).join(' '))
    // 2b. cada bloco (menos o último) leva só o que cabe na sua janela: <= 14,84 s × régua (+1 palavra de folga)
    const cabe = p.blocos.slice(0, -1).map((b) => pal(b.narracaoDoBloco).length)
    assert(`${f.nome}_bloco_cabe_na_janela`, cabe.every((n) => n <= Math.ceil(UTIL * PPS) + 1), JSON.stringify(cabe))
    // 2c. imagem na fala: no meio de toda frase de 2,5 s ou mais, o plano na tela é o dela
    const fora = imagemForaDaFala(p, fr)
    assert(`${f.nome}_imagem_na_fala`, fora.length === 0, JSON.stringify(fora))
    // 2d. o plano começa a até 1 s do instante em que a frase começa a ser dita (planos que não são continuação)
    let desvioMax = 0
    p.blocos.forEach((b, bi) => b.planosCurtos.forEach((pl, k) => {
      if (k === 0 || /^Continuation of the same moment/.test(pl.prompt)) return
      const daCena = fr.filter((x) => x.cena === pl.cenaIndice)
      const frase = daCena.length === 1 ? daCena[0] : daCena.find((x) => norm(pl.prompt).includes(norm(x.texto).slice(0, 40)))
      const inicioNaTela = bi * UTIL + pl.start - TRIM
      desvioMax = Math.max(desvioMax, Math.abs(inicioNaTela - frase.ini))
    }))
    assert(`${f.nome}_plano_no_segundo_da_frase`, desvioMax <= 1.0, desvioMax.toFixed(2))
    // 3. limites do motor
    assert(`${f.nome}_planos_2s_e_max_5`, p.blocos.every((b) => b.planosCurtos.length <= 5 && b.planosCurtos.every((x) => x.end - x.start >= 2) && b.planosCurtos[0].start === 0 && b.planosCurtos.at(-1).end === b.duration))
    assert(`${f.nome}_relogio_no_prompt`, p.blocos.every((b) => b.planosCurtos.length < 2 || String(b.input.prompt).includes(M.OMNI_CLAUSULA_TEMPO_DOS_PLANOS_0912)))
    assert(`${f.nome}_prompt_no_teto`, p.blocos.every((b) => String(b.input.prompt).length <= 20000))
  }

  // 2e. frase longa que atravessa o corte de bloco continua no bloco seguinte, marcada como continuação
  const LONGA = {
    nome: 'longa', segundosAlvo: 30, aspecto: '9:16', referencias: [],
    cenas: [
      cena('Photoreal film. A fisherman walks to the pier at dawn.', 'At dawn the old fisherman walked down to the wooden pier with his nets.', 'He checked the knots one by one while the gulls circled above.'),
      cena('Photoreal film. The long voyage across the bay.', 'Then he rowed his small blue boat far across the quiet silver bay, past the lighthouse, past the rocks where his father once fished, past the last buoy, all the way to the deep water where the big tuna swim.'),
      cena('Photoreal film. The catch.', 'By noon the net was heavy and silver with fish.', 'He laughed and turned the boat toward home.'),
    ],
  }
  LONGA.narracaoCompleta = LONGA.cenas.map((c) => c.voiceover).join(' ')
  const pl = M.montarBlocosOmni0612({ ...LONGA, modo: 'internal', casaExata: true, palavrasPorSegundo: PPS })
  assert('continuacao_no_bloco_seguinte', pl && /^Continuation of the same moment/.test(pl.blocos[1].planosCurtos[0].prompt) && pl.blocos[1].planosCurtos[0].cenaIndice === 1,
    JSON.stringify(pl?.blocos.map((b) => b.planosCurtos.map((x) => `${x.start}-${x.end} c${x.cenaIndice} ${x.prompt.slice(0, 30)}`))))
  assert('sem_continuacao_falsa', pl.blocos[0].planosCurtos.every((x) => !/^Continuation/.test(x.prompt)))

  // 3b. roteiro de frases curtas: no máximo 5 planos por bloco
  const CURTAS = {
    nome: 'curtas', segundosAlvo: 30, aspecto: '9:16', referencias: [],
    cenas: Array.from({ length: 16 }, (_, i) => cena(`Photoreal film. Moment ${i + 1}.`, `The red kite rose again ${i + 1}.`)),
  }
  CURTAS.narracaoCompleta = CURTAS.cenas.map((c) => c.voiceover).join(' ')
  const pc = M.montarBlocosOmni0612({ ...CURTAS, modo: 'internal', casaExata: true, palavrasPorSegundo: PPS })
  assert('teto_5_planos', pc && pc.blocos.every((b) => b.planosCurtos.length <= 5), JSON.stringify(pc?.blocos.map((b) => b.planosCurtos.length)))

  // 4. desligada / cliente / sem régua = planejador da origin/main, byte a byte
  if (!mutMod && !mutPlan) {
    let mainSrc = null
    try { mainSrc = execSync(`git show origin/main:${MOD}`, { encoding: 'utf8', maxBuffer: 16 << 20 }) } catch { mainSrc = null }
    if (mainSrc && !mainSrc.includes('KINEO-FALA-X-IMAGEM-BLOCOS-0912')) {
      const MAIN = carrega(MOD, null, null, mainSrc)
      for (const f of [F45, F60, F30]) {
        const ref = JSON.stringify(MAIN.montarBlocosOmni0612({ ...f, modo: 'internal', casaExata: true, guias0812: true }))
        const off = JSON.stringify(M.montarBlocosOmni0612({ ...f, modo: 'internal', casaExata: true, guias0812: true, palavrasPorSegundo: PPS, modoFalaXImagem0912: 'off' }))
        const semRegua = JSON.stringify(M.montarBlocosOmni0612({ ...f, modo: 'internal', casaExata: true, guias0812: true }))
        assert(`${f.nome}_off_igual_main`, off === ref)
        assert(`${f.nome}_sem_regua_igual_main`, semRegua === ref)
        const refCli = JSON.stringify(MAIN.montarBlocosOmni0612({ ...f, modo: 'public', casaExata: false }))
        const cli = JSON.stringify(M.montarBlocosOmni0612({ ...f, modo: 'public', casaExata: false, palavrasPorSegundo: PPS }))
        assert(`${f.nome}_cliente_igual_main`, cli === refCli)
      }
    } else {
      checks.push('(main já contém a mudança: comparação byte a byte pulada)')
    }
  }
  return checks
}

async function provaDespachoERota() {
  const D = carrega(DESP)
  const chamadas = []
  const r = await D.despacharOmniMultiBloco0612({
    casaExata: true, ehStandard: true, estrelaAtiva: false, guias0812: true, palavrasPorSegundo: PPS, ...F45,
    submit: async (entrada, model) => { chamadas.push(entrada); return { requestId: `r${chamadas.length}`, model, submittedAt: 'x' } },
  })
  if (!r?.ok || r.falaXImagem0912?.versao !== 'fala_x_imagem_blocos_0912_v1' || !(r.falaXImagem0912.falaTotalSegundos > r.falaXImagem0912.imagemSegundos)) throw new Error('FALHA [despacho_repassa_regua]')
  if (chamadas.length !== 3 || !chamadas.some((c) => String(c.prompt).includes('SHOT TIMING'))) throw new Error('FALHA [despacho_prompt_com_relogio]')
  const r0 = await D.despacharOmniMultiBloco0612({ casaExata: true, ehStandard: true, estrelaAtiva: false, ...F45, submit: async (e, model) => ({ requestId: 'x', model, submittedAt: 'x' }) })
  if (!r0?.ok || r0.falaXImagem0912 !== null) throw new Error('FALHA [despacho_sem_regua_caminho_antigo]')
  const rota = fs.readFileSync(ROTA, 'utf8')
  if (!/guias0812: guiasOmniMultiBloco1112, \/\/ KINEO-MOTORES-GUIAS-0812 · KINEO-LONGO-JA-1112 G7 \(era casaExata0212\)\r?\n(?:\s+\.\.\.\(typeof vidu3112 [^\n]+\n\s+\{ forcar3112: forcarBloco3112\([^\n]+\n)?\s+palavrasPorSegundo: narrationRate\.wordsPerSecond,/.test(rota)) throw new Error('FALHA [rota_passa_regua]')
  if (!rota.includes('fala_x_imagem_0912: despachoMultiBloco0612.falaXImagem0912')) throw new Error('FALHA [rota_assina_versao]')
  return ['despacho_repassa_regua', 'despacho_prompt_com_relogio', 'despacho_sem_regua_caminho_antigo', 'rota_passa_regua', 'rota_assina_versao']
}

const MUTANTES = [
  ['chave_sempre_desligada', null, (t) => t.replace("return modo === 'public' || (modo === 'internal' && casaExata === true)", 'return false')],
  ['palavras_por_contagem_igual', null, (t) => t.replace('while (w < N && (ultimo || T(w) < janelas[b].fim)) w++', 'while (w < N && (ultimo || w < Math.round((N * (b + 1)) / duracoes.length))) w++')],
  ['plano_em_fatias_iguais', null, (t) => t.replace('const cortes = pecas.map((p) => Math.round(p.ini))', 'const cortes = pecas.map((_, i) => Math.round((i * duracaoDoBloco) / pecas.length))')],
  ['ignora_fala_que_veio_do_bloco_anterior', null, (t) => t.replace('ini: Math.max(0, fIni - jIni) + trim', 'ini: Math.max(0, fIni - jIni - 2.5) + trim')],
  ['janela_de_15s_sem_trim', null, (t) => t.replace('const util = duracaoUtilFilmagemOmni0612([d], trim, overlap)', 'const util = d + 1.5')],
  ['sem_continuacao', null, (t) => t.replace('const continuacao = fIni < jIni - 1e-6 && mostradasNoAnterior.has(k)', 'const continuacao = false')],
  ['continuacao_falsa', null, (t) => t.replace('const continuacao = fIni < jIni - 1e-6 && mostradasNoAnterior.has(k)', 'const continuacao = fIni < jIni + 99')],
  ['sem_teto_de_planos', null, (t) => t.replace('export const FALA_X_IMAGEM_MAX_PLANOS = 5', 'export const FALA_X_IMAGEM_MAX_PLANOS = 50')],
  ['sem_piso_de_2s', null, (t) => t.replace('if (ov < FALA_X_IMAGEM_PLANO_MIN_S && !emCasa', 'if (ov < 0.3 && !emCasa').replace('cortes[i - 1] + FALA_X_IMAGEM_PLANO_MIN_S', 'cortes[i - 1] + 1').replace('- FALA_X_IMAGEM_PLANO_MIN_S)', '- 1)')],
  ['narracao_do_bloco_antiga', (t) => t.replace('    if (falado0912) {\r\n      narracaoDoBloco = falado0912.narracao', '    if (false) {\r\n      narracaoDoBloco = falado0912.narracao').replace('    if (falado0912) {\n      narracaoDoBloco = falado0912.narracao', '    if (false) {\n      narracaoDoBloco = falado0912.narracao'), null],
  ['tempos_antigos', (t) => t.replace('const tempos = falado0912\r\n', 'const tempos = false\r\n').replace('const tempos = falado0912\n', 'const tempos = false\n'), null],
  ['sem_relogio_no_cabecalho', (t) => t.replace('if (falado0912 && planosCurtos.length > 1) cabecalhoPartes.push(OMNI_CLAUSULA_TEMPO_DOS_PLANOS_0912)', ''), null],
  ['regua_ignorada', (t) => t.replace('palavrasPorSegundo: args.palavrasPorSegundo, frasesDaCena', 'palavrasPorSegundo: null, frasesDaCena'), null],
]

let total = 0
try {
  const base = runSuite()
  base.forEach((c) => console.log(`  ✓ ${c}`))
  total += base.length
  const rd = await provaDespachoERota()
  rd.forEach((c) => console.log(`  ✓ ${c}`))
  total += rd.length
} catch (e) {
  console.error(String(e?.message ?? e))
  process.exit(1)
}
let mortos = 0
for (const [nome, mutMod, mutPlan] of MUTANTES) {
  const alvoTxt = fs.readFileSync(mutMod ? MOD : PLAN, 'utf8')
  const mutado = (mutMod ?? mutPlan)(alvoTxt)
  if (mutado === alvoTxt) { console.error(`  ✗ mutante ${nome}: a troca não casou com a fonte (mutante inválido)`); process.exit(1) }
  try {
    runSuite(mutMod, mutPlan)
    console.error(`  ✗ mutante SOBREVIVEU: ${nome}`)
  } catch {
    mortos++
    console.log(`  ✓ mutante morto: ${nome}`)
  }
}
console.log(`\n${total} checagens verdes · ${mortos}/${MUTANTES.length} mutantes mortos`)
if (mortos !== MUTANTES.length) process.exit(1)
