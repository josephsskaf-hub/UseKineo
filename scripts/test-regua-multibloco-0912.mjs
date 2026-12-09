// KINEO-REGUA-MULTIBLOCO-0912 — guardião offline + mutantes. Zero rede, zero banco, zero gasto.
// Prova: (1) a régua do filme em blocos ao Gemini é 2,85 × fator da persona × roteiro, só em inglês, só nesse caminho, chave 'off' = null
//     [reancorado KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912: era 3,1 × persona; a fala real medida em 09/12 é ~2,85 de 0,90 a 0,97 — guardião
//     scripts/test-regua-multibloco-calibrada-0912.mjs];
// (2) com ela, os roteiros reais de 09/12 dão a duração que o MP4 mediu (±6 %), e a régua antiga errava ~20 %;
// (3) a rota e a montagem chamam a função no lugar certo (a rota antes do portão do roteiro e do escritor de cena;
//     a montagem dentro da régua do escalador), e a montagem lê o despacho em blocos do claim assinado.
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (nome, cond) => {
  if (cond) { ok++; console.log('  ok  ' + nome) }
  else { falhas.push(nome); console.log('  FALHA ' + nome) }
}
const MOD = 'lib/cinematic/reguaMultiBloco0912.ts'
const carrega = (muts = {}) =>
  createOfflineLoader({
    source: (rel, text) => {
      const norm = text.replace(/\r\n/g, '\n')
      return muts[rel] ? muts[rel](norm) : norm
    },
  })(MOD)

// Filmes entregues em 09/12 (render_delivered_measured): palavras, segundos do MP4, persona da rota (log da Vercel).
const MEDIDOS = [
  { nome: '45 s alloy 0,9', palavras: 114, mp4: 41.0, persona: 0.9, alvo: 45 },
  { nome: '35 s alloy 0,9', palavras: 97, mp4: 34.5, persona: 0.9, alvo: 35 },
  { nome: '60 s onyx 0,92', palavras: 171, mp4: 59.375, persona: 0.92, alvo: 60 },
  { nome: '60 s onyx 0,92 (b)', palavras: 163, mp4: 59.375, persona: 0.92, alvo: 60 },
  { nome: '35 s nova 0,97', palavras: 114, mp4: 40.0, persona: 0.97, alvo: 35 },
]

function bateria(m, rotulo = '') {
  const t = (n, c) => checa(rotulo + n, c)
  const r = (o) => m.reguaDoMultiBloco0912({ ehMultiBloco: true, family: 'classic', personaSpeed: 0.9, speed: null, language: 'en', ...o })
  t('A1 alloy 0,9 em inglês = 2,85 (medido)', r({}) === 2.85)
  t('A2 onyx 0,92 = 2,85 (medido)', r({ personaSpeed: 0.92 }) === 2.85)
  t('A3 roteiro speed 1,1 multiplica', r({ speed: 1.1 }) === Math.round(2.85 * 1.1 * 100) / 100)
  t('A4 sem persona = 2,85', r({ personaSpeed: null }) === 2.85)
  t('A4b nova 0,97 = 2,85 (medido); fable 1,10 = 2,85 × 1,10 ÷ 0,97', r({ personaSpeed: 0.97 }) === 2.85 && r({ personaSpeed: 1.1 }) === Math.round(2.85 * 1.1 / 0.97 * 100) / 100)
  t('A5 chave off = null', r({ modo: 'off' }) === null)
  t('A6 fora do multibloco = null', r({ ehMultiBloco: false }) === null)
  t('A7 família hollywood = null', r({ family: 'hollywood' }) === null)
  t('A8 português (sem medida) = null', r({ language: 'pt' }) === null)
  t('A9 en-US conta como inglês', r({ language: 'en-US' }) === 2.85)
  t('A10 língua ausente = inglês', r({ language: undefined }) === 2.85)
  t('A11 persona absurda fica na faixa 0,5..2', r({ personaSpeed: 9 }) === Math.round(2.85 * 2 / 0.97 * 100) / 100 && r({ personaSpeed: -1 }) === 2.85)
  // Os filmes reais: a régua nova prevê a duração do MP4 a ±6 %; a antiga (2,3) errava 15 % ou mais.
  for (const f of MEDIDOS) {
    const nova = f.palavras / r({ personaSpeed: f.persona })
    const antiga = f.palavras / 2.3
    t(`B ${f.nome}: prevista ${nova.toFixed(1)} s ~ medida ${f.mp4} s`, Math.abs(nova / f.mp4 - 1) <= 0.06)
    t(`B ${f.nome}: a régua antiga errava ≥ 15 %`, antiga / f.mp4 - 1 >= 0.15)
  }
  // Errar para cima: com a régua nova, um roteiro no piso de 95 % do alvo nunca sai abaixo de 92 % na voz mais rápida medida.
  const maisRapida = Math.max(...MEDIDOS.map((f) => f.palavras / f.mp4 / f.persona)) // pal/s a 1,0
  for (const alvo of [35, 45, 60]) {
    const piso = Math.ceil(alvo * 0.95 * r({}))
    t(`C piso de ${alvo} s (${piso} pal) sai ≥ 92 % na voz mais rápida`, piso / (maisRapida * 0.9) / alvo >= 0.92)
  }
  // [revisor 09/12, defeito 1] paridade previsão × despacho: só vai em blocos o que o despacho aceita.
  const v = (o) => m.vaiEmBlocos0912({ viaAtiva: true, hollywoodPath: false, ehStandard: true, estrelaAtiva: false, segundos: 45, aspecto: '9:16', kling4Candidato: false, ...o })
  t('G1 Standard 45 s 9:16 vai em blocos', v({}) === true)
  t('G2 porta fechada não vai', v({ viaAtiva: false }) === false)
  t('G3 Kling/Veo/Sora (não Standard) não vai', v({ ehStandard: false }) === false)
  t('G4 estrela não vai', v({ estrelaAtiva: true }) === false)
  t('G5 hollywood não vai', v({ hollywoodPath: true }) === false)
  t('G6 Kling 4 grátis no lugar não vai', v({ kling4Candidato: true }) === false)
  t('G7 15 s e 90 s não vão; 16 e 60 vão', v({ segundos: 15 }) === false && v({ segundos: 90 }) === false && v({ segundos: 16 }) === true && v({ segundos: 60 }) === true)
  t('G8 16:9 vai; 1:1 não; aspecto ausente = 9:16', v({ aspecto: '16:9' }) === true && v({ aspecto: '1:1' }) === false && v({ aspecto: null }) === true)
  t('D claim com omni_multibloco_0612 = em blocos', m.claimEhMultiBloco0912({ omni_multibloco_0612: { blocos_qtd: 3 } }) === true)
  t('D claim sem o campo = não', m.claimEhMultiBloco0912({ verbatim: true }) === false)
  t('D claim nulo = não', m.claimEhMultiBloco0912(null) === false && m.claimEhMultiBloco0912({ omni_multibloco_0612: null }) === false)
}

console.log('== régua (código real)')
bateria(await carrega())

// Fiação na rota e na montagem (texto da fonte).
const rota = readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8').replace(/\r\n/g, '\n')
const comp = readFileSync('app/api/compose/route.ts', 'utf8').replace(/\r\n/g, '\n')
const iRegua = rota.indexOf('const reguaMultiBloco0912 = reguaDoMultiBloco0912(')
const iPortao = rota.indexOf('let fit = narrationFitAt(parsedScript.narration, duration, narrationRate)')
const iEscritor = rota.indexOf('const classicWriterOptions = { wordsPerScene: wordsPerSceneFor(duration, clipCount, narrationRate.wordsPerSecond)')
const iEnsaio = rota.indexOf('const classicReport = classicDryRunReport({')
const iRate = rota.indexOf('const narrationRate = speechRateFor(')
checa('E1 a rota calcula a régua em blocos', iRegua > 0)
checa('E2 depois de nascer a régua da voz', iRate > 0 && iRegua > iRate)
checa('E3 DEPOIS do portão do roteiro literal (nenhuma recusa nova) [revisor 09/12]', iPortao > 0 && iRegua > iPortao)
checa('E4 antes do escritor de cena', iEscritor > 0 && iRegua < iEscritor)
checa('E5 antes do ensaio de US$ 0', iEnsaio > 0 && iRegua < iEnsaio)
checa('E6 a rota troca a régua viva (narrationRate.wordsPerSecond = …)', /narrationRate\.wordsPerSecond = reguaMultiBloco0912/.test(rota))
checa('E7 a rota usa a porta do despacho E as travas dele (vaiEmBlocos0912)', /ehMultiBloco: vaiEmBlocos0912\(\{\s*viaAtiva: resolverViaMultiBloco0612\(/.test(rota))
checa('E8 a rota passa as travas reais (hollywood, Standard, estrela, duração, aspecto, Kling 4)', /hollywoodPath,\s*ehStandard: !wantsKling && !wantsVeo && !wantsSora && costQuality === 'cinematic_ai',\s*estrelaAtiva,\s*segundos: duration,\s*aspecto: aspectRequested,\s*kling4Candidato: kling4TrialCandidate,/.test(rota))
checa('E9 a régua só nasce uma vez na rota', rota.split('reguaDoMultiBloco0912({').length === 2)
const iComposeRate = comp.indexOf('const composeRate = (() => {')
const iMulti = comp.indexOf('reguaDoMultiBloco0912({ ehMultiBloco: claimEhMultiBloco0912(cinematicBirthClaim?.response)')
const iAlvo = comp.indexOf('const composeTargetWords =')
checa('F1 a montagem calcula a régua em blocos dentro do composeRate', iComposeRate > 0 && iMulti > iComposeRate && iMulti < iAlvo)
checa('F2 a montagem troca wordsPerSecond só quando não é null', /\.\.\.\(multiBloco0912 != null \? \{ wordsPerSecond: multiBloco0912 \} : \{\}\)/.test(comp))

// Mutantes: cada um tem de derrubar pelo menos uma checagem da bateria.
const MUTANTES = [
  ['base 2,5 em vez de 2,85', (s) => s.replace('MULTIBLOCO_PAL_S_MEDIDO_0912 = 2.85', 'MULTIBLOCO_PAL_S_MEDIDO_0912 = 2.5')],
  ['esquece a persona mais rápida', (s) => s.replace('return Math.max(1, faixa(persona) / MULTIBLOCO_PERSONA_TETO_DA_MEDIDA_0912)', 'return 1')],
  ['chave ignorada', (s) => s.replace("if (modo !== 'public') return null", '')],
  ['vale fora do multibloco', (s) => s.replace("a.ehMultiBloco !== true || a.family !== 'classic'", "a.family !== 'classic'")],
  ['vale no hollywood', (s) => s.replace("a.ehMultiBloco !== true || a.family !== 'classic'", 'a.ehMultiBloco !== true')],
  ['vale em toda língua', (s) => s.replace('if (!MULTIBLOCO_LINGUAS_MEDIDAS_0912.has(lingua)) return null', '')],
  ['esquece o roteiro', (s) => s.replace(' * faixa(a.speed) * 100', ' * 100')],
  ['previsão ignora Standard', (s) => s.replace('a.ehStandard !== true || ', '')],
  ['previsão ignora estrela', (s) => s.replace('|| a.estrelaAtiva ||', '||')],
  ['previsão ignora Kling 4', (s) => s.replace(' || a.kling4Candidato)', ')')],
  ['previsão ignora duração', (s) => s.replace('return duracoesDosBlocosOmni0612(a.segundos) != null', 'return true')],
  ['previsão ignora aspecto', (s) => s.replace("if (a.aspecto && a.aspecto !== '9:16' && a.aspecto !== '16:9') return false", '')],
  ['claim sempre em blocos', (s) => s.replace("return !!mb && typeof mb === 'object'", 'return true')],
]
let pegos = 0
for (const [nome, mut] of MUTANTES) {
  const antes = falhas.length
  const okAntes = ok
  console.log(`== mutante: ${nome}`)
  bateria(await carrega({ [MOD]: mut }), '[m] ')
  const caiu = falhas.length > antes
  falhas.length = antes
  ok = okAntes
  if (caiu) pegos++
  checa(`M mutante pego: ${nome}`, caiu)
}

console.log(`\n${ok} ok · ${falhas.length} falhas · mutantes pegos ${pegos}/${MUTANTES.length}`)
if (falhas.length) { console.log(falhas.join('\n')); process.exit(1) }
