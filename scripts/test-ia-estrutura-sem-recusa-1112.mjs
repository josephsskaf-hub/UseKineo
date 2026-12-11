// Guardião KINEO-IA-ESTRUTURA-SEM-RECUSA-1112 [CEO 11/12 15:15, cliente c38b31d9 (EUA, grátis, 10 créditos)].
// Caso real (reconstruído no mesmo formato; o texto da pessoa não entra no repositório): ideia longa colada, 15 s, "Let AI structure"
// (script_mode 'ai'). O resgate da recusa devolveu ~93 palavras com uma pista [Pexels: …] antes de cada frase; o escritor não achou
// onde cortar (short_film_cut 'none') e a rota recusou com "Shorten it to about 56 words… or pick 35 s (21 credits)".
// Provas:
//  S1  o corte do escritor (finishShortFilmScript, a régua do 15 s: teto 32, duro 56) agora corta o texto com pistas antes de cada frase
//  C1  modo IA, 15 s Seedance: o roteiro condensado cabe nas três guardas da rota, ≤ 56 palavras, começo e fim da história mantidos
//  C2  "Use my script as is" (verbatim): nada muda — a recusa continua
//  C3  a chave em 'off': nada muda
//  C4  uma frase gigante sem pontuação de frase: ainda cabe (fim numa pausa de oração), nunca corta dentro de uma pista
//  C5  texto que já cabe e texto sem pistas: intocados
//  C6  sem pausa de oração fora da pista: fim em palavra inteira, a pista [Pexels: …] nunca fica aberta
//  R1  o trecho REAL da rota (entre os marcadores): modo IA → o prompt que segue passa nas guardas do 15 s (zero recusa); verbatim → recusa
//  R2  ordem na rota: o bloco vem depois do escritor do servidor e antes do parseUserScript que alimenta as guardas
import fs from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROTA = 'app/api/generate-video-cinematic/route.ts'
const LIB = 'lib/cinematic/iaEstruturaSemRecusa1112.ts'
const SF = 'lib/shortFilmScript.ts'
const ROTEIRO = [
  '[Pexels: city cafe at dusk] Mia sits alone at a corner table, a small green box beside her cup.',
  '[Pexels: autumn leaves falling] Flashback to a windy park... Mia and Leo meeting for the first time.',
  '[Pexels: kids laughing in a park] They grew up side by side, sharing secrets, snacks and long summer afternoons.',
  '[Pexels: moving truck on a street] Then one winter morning, a moving truck carried Leo to a city far away.',
  '[Pexels: girl reading letters] Mia kept every letter he sent and read them again on the longest nights.',
  '[Pexels: cafe door opening] Tonight the cafe door swings open. Leo walks in, taller, smiling, holding the same green box.',
  '[Pexels: two friends hugging] Some friendships wait for you, no matter how far the road goes.',
].join('\n\n')
const ULTIMA = 'Some friendships wait for you, no matter how far the road goes.'
const PRIMEIRA = 'Mia sits alone at a corner table, a small green box beside her cup.'
const GIGANTE = '[Pexels: rainy city street] ' + Array.from({ length: 14 }, (_, i) => `the rain kept falling over street number ${i + 1}, where nobody walked and the lights stayed on`).join(', ') + ' and then the night ended.'

function mundo(transform) {
  const load = createOfflineLoader({ source: transform ? (rel, src) => transform(rel, src) : null })
  const sf = load(SF), ia = load(LIB), sp = load('lib/scriptParser.ts'), dbe = load('lib/durationByEngine.ts'), tl = load('lib/textLanguage.ts')
  const palavras = (t) => tl.narrationWordCount(sp.parseUserScript(t).narration, 'en')
  const cabe15 = (t) => ia.cabeNasGuardasCurtas1112({ roteiro: t, engine: 'seedance', seconds: 15, language: 'en' })
  const guardaDaRota = (texto, scriptMode) => { // espelho das 3 guardas da rota (o verbatim como a rota calcula)
    const ps = sp.parseUserScript(texto)
    const verbatim = (ps.hasMarkers && ps.segments.length > 0) || String(scriptMode ?? '').toLowerCase() === 'verbatim'
    const a = dbe.fatorDoRitmoDoIdioma('en') < 1 ? dbe.checarFalaDoFilmeCurto({ engine: 'seedance', seconds: 15, verbatim, narration: ps.narration, language: 'en' }).ok : true
    const b = dbe.checarFalaDoFilmeCurto({ engine: 'seedance', seconds: 15, verbatim, narration: ps.narration }).ok
    const c = dbe.checarFalaCurtaDoMotor({ engine: 'seedance', seconds: 15, verbatim, narration: ps.narration, language: 'en' }).ok
    return a && b && c
  }
  const r = {}
  const fim = sf.finishShortFilmScript(ROTEIRO, { maxWords: 32, minWords: 31, countWords: palavras, hardMaxWords: 56 })
  r.S1 = fim.cut !== 'none' && fim.words <= 56 && guardaDaRota(fim.script, 'ai')
  const c = ia.condensarRoteiroDaIa1112({ scriptMode: 'ai', roteiro: ROTEIRO, language: 'en', cabe: cabe15 })
  const norm = (t) => t.replace(/\s+/g, ' ')
  r.C1 = !guardaDaRota(ROTEIRO, 'ai') && c.mudou && c.corte === 'frases' && c.palavrasDepois <= 56 && c.palavrasDepois >= 45 && guardaDaRota(c.roteiro, 'ai') && norm(c.roteiro).includes(PRIMEIRA) && norm(c.roteiro).trim().endsWith(ULTIMA)
  const v = ia.condensarRoteiroDaIa1112({ scriptMode: 'verbatim', roteiro: ROTEIRO, language: 'en', cabe: cabe15 })
  const sem = ia.condensarRoteiroDaIa1112({ scriptMode: undefined, roteiro: ROTEIRO, language: 'en', cabe: cabe15 })
  r.C2 = !v.mudou && v.roteiro === ROTEIRO && !sem.mudou && !guardaDaRota(ROTEIRO, 'verbatim')
  const off = ia.condensarRoteiroDaIa1112({ modo: 'off', scriptMode: 'ai', roteiro: ROTEIRO, language: 'en', cabe: cabe15 })
  r.C3 = !off.mudou && off.roteiro === ROTEIRO && ia.IA_ESTRUTURA_SEM_RECUSA_1112 === 'public'
  const g = ia.condensarRoteiroDaIa1112({ scriptMode: 'ai', roteiro: GIGANTE, language: 'en', cabe: cabe15 })
  r.C4 = !guardaDaRota(GIGANTE, 'ai') && g.mudou && g.corte === 'oracoes' && guardaDaRota(g.roteiro, 'ai') && g.palavrasDepois >= 30 && g.roteiro.startsWith('[Pexels: rainy city street] ') && /[.!?]$/.test(g.roteiro)
  const curto = '[Pexels: sunrise over a lake] The lake wakes up slowly. [Pexels: heron] A heron waits for the first fish of the day.'
  const prosa = 'A long idea without any cue at all. '.repeat(20)
  const k = ia.condensarRoteiroDaIa1112({ scriptMode: 'ai', roteiro: curto, language: 'en', cabe: cabe15 })
  const p = ia.condensarRoteiroDaIa1112({ scriptMode: 'ai', roteiro: prosa, language: 'en', cabe: cabe15 })
  const palavrasSoltas = (n, base) => Array.from({ length: n }, (_, i) => `${base}${i}`).join(' ')
  const SEM_PAUSA = '[Pexels: open road] ' + palavrasSoltas(50, 'road') + ' [Pexels: rain, night, neon, street, cars, lights] ' + palavrasSoltas(30, 'city') + '.'
  const q = ia.condensarRoteiroDaIa1112({ scriptMode: 'ai', roteiro: SEM_PAUSA, language: 'en', cabe: cabe15 })
  const aberta = (t) => (t.match(/\[/g) ?? []).length !== (t.match(/\]/g) ?? []).length
  r.C6 = !guardaDaRota(SEM_PAUSA, 'ai') && q.mudou && q.corte === 'palavras' && !aberta(q.roteiro) && guardaDaRota(q.roteiro, 'ai') && q.roteiro.includes('[Pexels: rain, night, neon, street, cars, lights]')
  r.C5 = !k.mudou && k.roteiro === curto && !p.mudou && p.roteiro === prosa
  // R1 — o trecho real da rota
  const fonte = transform ? transform(ROTA, fs.readFileSync(ROTA, 'utf8').replace(/\r\n/g, '\n')) : fs.readFileSync(ROTA, 'utf8').replace(/\r\n/g, '\n')
  const ini = fonte.indexOf('    { // KINEO-IA-ESTRUTURA-SEM-RECUSA-1112\n'), fimB = fonte.indexOf('    } // KINEO-IA-ESTRUTURA-SEM-RECUSA-1112\n')
  const rodaRota = async (scriptMode) => {
    if (ini < 0 || fimB < ini) return null
    const trecho = fonte.slice(ini, fimB + '    } // KINEO-IA-ESTRUTURA-SEM-RECUSA-1112\n'.length)
    const js = ts.transpileModule(`async function corre(ctx) { let prompt = ctx.prompt; const { body, user, duration, narrationLanguage, writeServerEvent, condensarRoteiroDaIa1112, cabeNasGuardasCurtas1112, IA_ESTRUTURA_SEM_RECUSA_1112_EVENTO, IA_ESTRUTURA_SEM_RECUSA_1112_VERSAO } = ctx;\n${trecho}\n return prompt }`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
    const corre = new Function(js + '\nreturn corre')()
    const eventos = []
    const saida = await corre({ prompt: ROTEIRO, body: { script_mode: scriptMode, engine: 'seedance', generationId: 'g1' }, user: { id: 'u1' }, duration: 15, narrationLanguage: { language: 'en' }, writeServerEvent: async (e) => { eventos.push(e) }, condensarRoteiroDaIa1112: ia.condensarRoteiroDaIa1112, cabeNasGuardasCurtas1112: ia.cabeNasGuardasCurtas1112, IA_ESTRUTURA_SEM_RECUSA_1112_EVENTO: ia.IA_ESTRUTURA_SEM_RECUSA_1112_EVENTO, IA_ESTRUTURA_SEM_RECUSA_1112_VERSAO: ia.IA_ESTRUTURA_SEM_RECUSA_1112_VERSAO })
    return { saida, eventos }
  }
  r.R2 = ini > fonte.indexOf('    if (ideiaNoEscritor.usar) prompt = ideiaNoEscritor.prompt') && fonte.indexOf('    const parsedScript = parseUserScript(prompt)\n') > fimB && fonte.indexOf("const falaCurta = checarFalaDoFilmeCurto(") > fimB
  return { r, rodaRota, guardaDaRota }
}

async function provas(transform) {
  const m = mundo(transform)
  const ia = await m.rodaRota('ai'), vb = await m.rodaRota('verbatim')
  m.r.R1 = !!ia && !!vb && m.guardaDaRota(ia.saida, 'ai') && ia.eventos.length === 1 && ia.eventos[0].name === 'ai_script_condensed_to_target' && ia.eventos[0].metadata.words_after <= 56
    && vb.saida === ROTEIRO && vb.eventos.length === 0 && !m.guardaDaRota(vb.saida, 'verbatim')
  return m.r
}

const troca = (arquivo, de, para) => (rel, src) => {
  if (rel !== arquivo) return src
  if (!src.includes(de)) throw new Error(`mutante sem âncora em ${arquivo}: ${de.slice(0, 70)}`)
  return src.replace(de, para)
}
const MUTANTES = [
  ['M1 separador sem a pista', 'S1', troca(SF, String.raw`"'“¿¡\[])`, String.raw`"'“¿¡])`)],
  ['M2 verbatim conta como IA', 'C2', troca(LIB, "scriptMode.trim().toLowerCase() === 'ai'", "scriptMode.trim().length > 0")],
  ['M3 chave nasce off', 'C1', troca(LIB, "IA_ESTRUTURA_SEM_RECUSA_1112: ModoIaEstrutura1112 = 'public'", "IA_ESTRUTURA_SEM_RECUSA_1112: ModoIaEstrutura1112 = 'off'")],
  ['M10 a última frase pode sair', 'C1', troca(LIB, '    const texto = [primeira, ...meio.filter((_, i) => escolha.has(i)), ultima].join(\' \')\n', '    const texto = [primeira, ...meio.filter((_, i) => escolha.has(i))].join(\' \')\n')],
  ['M11 subconjunto pega o 1º que cabe, não o maior', 'C1', troca(LIB, '  for (let s = Math.max(0, orcamento); s >= 0; s--) if (alcance[s]) return new Set(alcance[s] as number[])\n', '  for (let s = 0; s <= Math.max(0, orcamento); s++) if (alcance[s] && s > 0) return new Set(alcance[s] as number[])\n')],
  ['M4 cabe ignora a guarda do Seedance 15 s', 'C1', troca(LIB, '  if (!checarFalaDoFilmeCurto(base).ok) return false\n', '')],
  ['M5 rota não troca o prompt', 'R1', troca(ROTA, '        prompt = condensa1112.roteiro\n', '        void condensa1112.roteiro\n')],
  ['M6 sem o corte por oração', 'C4', troca(LIB, "for (const corte of ['oracoes', 'palavras'] as const)", "for (const corte of [] as const)")],
  ['M7 corta dentro da pista', 'C6', troca(LIB, '      if (pistaAberta(prefixo)) continue\n', "      if (prefixo.length < 0) continue\n")],
  ['M8 rota manda o script_mode errado', 'R1', troca(ROTA, 'condensarRoteiroDaIa1112({ scriptMode: body.script_mode,', "condensarRoteiroDaIa1112({ scriptMode: 'ai',")],
  ['M9 bloco depois do parse', 'R2', (rel, src) => {
    if (rel !== ROTA) return src
    const a = '    { // KINEO-IA-ESTRUTURA-SEM-RECUSA-1112\n', b = '    } // KINEO-IA-ESTRUTURA-SEM-RECUSA-1112\n'
    const i = src.indexOf(a), j = src.indexOf(b) + b.length, bloco = src.slice(i, j), resto = src.slice(0, i) + src.slice(j)
    const p = '    const parsedScript = parseUserScript(prompt)\n', k = resto.indexOf(p) + p.length
    return resto.slice(0, k) + bloco + resto.slice(k)
  }],
]

const base = await provas(null)
let falhas = 0
for (const [k, ok] of Object.entries(base)) { console.log(`${ok ? 'ok  ' : 'FALHA'} base ${k}`); if (!ok) falhas++ }
let pegos = 0
for (const [nome, prova, t] of MUTANTES) {
  let r
  try { r = await provas(t) } catch (e) { r = { [prova]: false, erro: e.message } }
  const pego = r[prova] === false
  if (pego) pegos++
  console.log(`${pego ? 'pego ' : 'VIVO '} ${nome} (prova ${prova})${r.erro ? ' — ' + r.erro.slice(0, 80) : ''}`)
}
console.log(`mutantes ${pegos}/${MUTANTES.length}`)
if (falhas || pegos !== MUTANTES.length) { console.log('FAIL test-ia-estrutura-sem-recusa-1112'); process.exit(1) }
console.log('PASS test-ia-estrutura-sem-recusa-1112')
