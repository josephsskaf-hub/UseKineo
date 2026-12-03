// KINEO-PLUGIN-MOTOR-HONESTO-0312 [dono 03/12 ~13:20: "corrige o nome do motor"] — guardião OFFLINE do nome do motor 'seedance' na RESPOSTA do kineo_facts
// do app do ChatGPT (lib/mcp/chatgptContract.ts, perfil 'chatgpt' de lib/mcp/kineoMcp.ts, servido em /api/mcp/chatgpt). EXECUTA o handleMcpMessage real nos
// 3 estados da chave da porta do filme de 15 s (lib/cinematic/filme15sSemH30212 FILME_15S_SEM_H3_0212: off, internal, public), trocada só na fonte carregada,
// e compara com o de ANTES desta entrega (o chatgptContract.ts de `git show b3bb49596:` com o resto do disco, no mesmo loader):
//   (T) tools/list do ChatGPT IDÊNTICO byte a byte ao de antes E ao retrato aprovado (docs/chatgpt-plugin/contrato-v1.0.0.json) nos 3 estados e com a
//       chave da entrega desligada; initialize idem; o tools/list e o kineo_facts do conector do Claude (/api/mcp) iguais aos de antes desta entrega;
//   (R) kineo_facts: com 'off'/'internal' a resposta é a de antes desta entrega byte a byte; com 'public' muda SÓ o `name` do 'seedance' (o rótulo de hoje + " — " + a
//       nota da porta de lib/mcp/notaDaPorta15s0212.ts, a mesma que o conector Kineo Studio reexporta); o resto (outros motores, durações, family, aspects,
//       limites, behavior) igual;
//   (S) a resposta passa no outputSchema do contrato v1.0.0 (ajv) nos 3 estados; o item de `engines` não aceita campo extra (por isso a nota vai no `name`);
//   (H) o texto diz "tries"/"falls back", nunca "uses"; os nomes vêm de lib/engineLabel (nada digitado);
//   (K) a chave PLUGIN_MOTOR_HONESTO_0312 = false devolve a resposta de antes byte a byte mesmo com a porta em 'public';
//   (E) [CEO 03/12, volta 2] o conector Kineo Studio (kineo_account.engines, tools/list do Studio, rótulo do pedido, porta e nota) é idêntico byte a byte ao
//       da base b3bb49596 nos 3 estados: a regra, a ordem e a nota da porta saíram de studioMcp para o módulo-folha lib/mcp/notaDaPorta15s0212.ts sem mudar saída;
//   (C) [CEO 03/12, volta 2] sem import circular: percorrendo os imports de valor (fora `import type`, que o compilador apaga) a partir de
//       lib/mcp/chatgptContract.ts, nunca se volta a ele; e o módulo-folha não importa kineoMcp, studioMcp nem chatgptContract;
//   (O) [CEO 03/12, volta 2] carregadas em 3 ordens (rota do ChatGPT primeiro, rota do Claude primeiro, rota do Studio primeiro), kineo_facts (ChatGPT e
//       Claude) e o catálogo do Studio respondem, com a mesma nota, e nada sai undefined.
// Mutantes no fim (cada um TEM de deixar o guardião vermelho).
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'

const require = createRequire(import.meta.url)
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const Ajv = require('ajv')
const lf = (s) => s.replace(/\r\n/g, '\n')
const disco = (f) => lf(fs.readFileSync(f, 'utf8'))
// A referência "antes" é o chatgptContract.ts da base desta entrega (b3bb49596, a origin/main de 03/12 13:20) com TODO o resto do disco: isola o efeito desta
// entrega e continua valendo depois do merge (comparar com a origin/main viva viraria comparar o arquivo com ele mesmo).
const BASE = 'b3bb49596'
const daBase = (f) => lf(execFileSync('git', ['show', `${BASE}:${f}`], { encoding: 'utf8', maxBuffer: 64 << 20 }))
const NOTA = 'lib/mcp/notaDaPorta15s0212.ts', PORTA = 'lib/cinematic/filme15sSemH30212.ts', CONTRATO = 'lib/mcp/chatgptContract.ts', MCP = 'lib/mcp/kineoMcp.ts', STUDIO = 'lib/mcp/studioMcp.ts', HAND = 'lib/gptHandoff.ts'
const LINHA = "export const FILME_15S_SEM_H3_0212: ModoFilme15sSemH30212 = 'public'"
const CHAVE = 'export const PLUGIN_MOTOR_HONESTO_0312 = true'
const ESTADOS = ['off', 'internal', 'public']
const snap = JSON.parse(disco('docs/chatgpt-plugin/contrato-v1.0.0.json'))
const STUBS = { '@supabase/supabase-js': { createClient: () => ({}) }, 'server-only': {} }

function comChave(modo, src) {
  if (src.split(LINHA).length !== 2) throw new Error('chave da porta não achada')
  return src.replace(LINHA, `export const FILME_15S_SEM_H3_0212: ModoFilme15sSemH30212 = '${modo}'`)
}
const deps = (profile, paused) => ({
  profile, pausedEngines: paused,
  facts: async () => ({ plans: [], engines: [] }),
  createHandoff: async () => { throw new Error('nada deveria ser gravado aqui') },
})
async function rodar(over) {
  const r = loader(STUBS, over)
  const K = r('lib/mcp/kineoMcp'), L = r('lib/engineLaunch'), S = r('lib/mcp/studioMcp'), C = r('lib/mcp/chatgptContract'), E = r('lib/engineLabel'), H = r('lib/gptHandoff')
  const paused = L.UNAVAILABLE_ENGINE_KEYS
  const call = async (profile, method, params) => (await K.handleMcpMessage({ jsonrpc: '2.0', id: 7, method, ...(params ? { params } : {}) }, deps(profile, paused))).response.result
  const init = await call('chatgpt', 'initialize', { protocolVersion: '2025-06-18' })
  return {
    S, C, E, H,
    initialize: { serverInfo: init.serverInfo, capabilities: init.capabilities, instructions: init.instructions },
    tools: (await call('chatgpt', 'tools/list')).tools,
    facts: await call('chatgpt', 'tools/call', { name: 'kineo_facts', arguments: {} }),
    claudeTools: (await call('claude', 'tools/list')).tools,
    claudeFacts: await call('claude', 'tools/call', { name: 'kineo_facts', arguments: {} }),
    studio: JSON.stringify({ catalogo: S.engineCatalog(paused), tools: S.buildStudioTools({ pausedEngines: paused }),
      pedidos: [15, 35, 60].flatMap((seconds) => ['9:16', '16:9'].flatMap((aspect) => ['seedance', 'hollywood', 'h3'].map((engine) => S.studioEngineLabelDoPedido({ engine, seconds, aspect, format: 'film' })))),
      porta: [S.portaPublica15s0212({ engine: 'seedance', seconds: 15, aspect: '9:16' }), S.rotuloDaPorta15s0212(), S.notaDaPorta15s0212('seedance'), S.notaDaPorta15s0212('hollywood')] }),
  }
}

// (C) os imports de VALOR de um arquivo (comentários e `import type` fora), resolvidos como o Next resolve (@/ e relativos; pacote fica de fora).
function importsDe(rel, fontes) {
  const src = (fontes[rel] ?? disco(rel)).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')
  const out = []
  for (const m of src.matchAll(/^\s*(import|export)\s+(type\s+)?([\s\S]*?)\s*from\s*'([^']+)'|^\s*import\s+'([^']+)'/gm)) {
    if (m[2]) continue
    const spec = m[4] ?? m[5]
    let base = spec.startsWith('@/') ? spec.slice(2) : spec.startsWith('.') ? [...rel.split('/').slice(0, -1), spec].join('/') : null
    if (!base) continue
    const partes = []
    for (const s of base.split('/')) { if (s === '..') partes.pop(); else if (s !== '.') partes.push(s) }
    base = partes.join('/')
    const alvo = [base, base + '.ts', base + '.tsx', base + '/index.ts'].find((c) => fontes[c] !== undefined || (fs.existsSync(c) && fs.statSync(c).isFile()))
    if (alvo && /\.tsx?$/.test(alvo)) out.push(alvo)
  }
  return out
}
function cicloAte(origem, fontes) {
  const visto = new Set(), fila = [[origem, [origem]]]
  while (fila.length) {
    const [f, caminho] = fila.shift()
    for (const g of importsDe(f, fontes)) {
      if (g === origem) return [...caminho, g]
      if (!visto.has(g)) { visto.add(g); fila.push([g, [...caminho, g]]) }
    }
  }
  return null
}

const ANTES = { [CONTRATO]: daBase(CONTRATO), [STUDIO]: daBase(STUDIO) }

async function bateria(fontes) {
  const p = []
  const ok = (c, n) => { if (!c) p.push(n) }
  const resultado = {}
  for (const modo of ESTADOS) {
    let b, m
    try {
      b = await rodar({ ...fontes, [PORTA]: comChave(modo, fontes[PORTA] ?? disco(PORTA)) })
      m = await rodar({ ...ANTES, [PORTA]: comChave(modo, disco(PORTA)) })
    } catch (e) { return { p: ['carregar: ' + e.message], resultado } }
    const sd = (x) => x.facts.structuredContent.engines.find((e) => e.id === 'seedance')
    resultado[modo] = { antes: sd(m), depois: sd(b) }
    // (E) o conector Kineo Studio não muda um byte
    ok(b.studio === m.studio, `(E1 ${modo}) conector Kineo Studio (catálogo, tools/list, rótulo do pedido, porta e nota) idêntico byte a byte ao da base b3bb49596`)
    // (T) o metadado não muda
    ok(JSON.stringify(b.tools) === JSON.stringify(m.tools), `(T1 ${modo}) tools/list do ChatGPT idêntico ao de antes desta entrega (base b3bb49596)`)
    ok(JSON.stringify(b.tools) === JSON.stringify(snap.tools), `(T2 ${modo}) tools/list do ChatGPT idêntico ao retrato aprovado contrato-v1.0.0.json`)
    ok(JSON.stringify(b.initialize) === JSON.stringify(snap.initialize) && JSON.stringify(b.initialize) === JSON.stringify(m.initialize), `(T3 ${modo}) initialize idêntico`)
    ok(JSON.stringify(b.claudeTools) === JSON.stringify(m.claudeTools) && JSON.stringify(b.claudeFacts) === JSON.stringify(m.claudeFacts), `(T4 ${modo}) conector do Claude: tools/list e kineo_facts iguais aos de antes desta entrega`)
    // (S) a resposta vale no outputSchema do contrato
    const facts = b.tools.find((t) => t.name === 'kineo_facts')
    const valida = new Ajv({ strict: false, allErrors: true }).compile(facts.outputSchema)
    ok(valida(b.facts.structuredContent), `(S1 ${modo}) resposta válida no outputSchema v1.0.0: ${JSON.stringify(valida.errors)}`)
    ok(!new Ajv({ strict: false }).compile(facts.outputSchema)({ ...b.facts.structuredContent, engines: [{ ...sd(b), note: 'x' }] }), `(S2 ${modo}) o item de engines recusa campo extra (a nota tem de ir no name)`)
    ok(b.facts.isError !== true && b.facts.content?.[0]?.text === JSON.stringify(b.facts.structuredContent, null, 1), `(S3 ${modo}) o texto da resposta é o mesmo objeto estruturado`)
    // (R) a resposta
    const nota = b.S.notaDaPorta15s0212('seedance')
    if (modo === 'public') {
      const esperado = `${b.H.ENGINE_LABELS.seedance} — ${nota}`
      ok(typeof nota === 'string' && nota.length > 0, '(R1 public) a porta tem nota')
      ok(sd(b).name === esperado, `(R2 public) name do seedance = rótulo + nota da porta: ${sd(b).name}`)
      const semNome = (x) => JSON.stringify({ ...x.facts.structuredContent, engines: x.facts.structuredContent.engines.map((e) => e.id === 'seedance' ? { ...e, name: '' } : e) })
      ok(semNome(b) === semNome(m), '(R3 public) fora o name do seedance, a resposta é a de antes desta entrega byte a byte')
      ok(sd(m).name === m.H.ENGINE_LABELS.seedance && sd(m).name === 'MiniMax H3 Turbo', '(R4) antes desta entrega o seedance mostrava só o rótulo (MiniMax H3 Turbo)')
      // (H) honesto: tenta e cai, nomes da régua única
      const n = sd(b).name
      ok(n.includes(`tries ${b.E.engineLabelFor(null, 'omni')}`) && n.includes(`falls back to ${b.E.engineLabelFor(null, 'kling4')}, then ${b.E.engineLabelFor(null, 'h3_max_turbo')}`), '(H1) "tries" o Gemini e "falls back to" Kling 4.0 e H3 Turbo, nomes de lib/engineLabel')
      ok(n.includes('15s vertical (9:16) film') && n.includes('other lengths and aspects: MiniMax H3 Turbo'), '(H2) diz a condição (15 s, 9:16, filme) e o motor do resto')
      ok(!/\buses\b/i.test(n), '(H3) nunca "uses"')
      ok(b.E.engineLabelFor(null, 'omni') === 'Gemini Omni Flash 1.2', '(H4) o primeiro motor é o Gemini Omni Flash 1.2')
    } else {
      ok(nota === null, `(R5 ${modo}) a porta não dá nota`)
      ok(JSON.stringify(b.facts) === JSON.stringify(m.facts), `(R6 ${modo}) kineo_facts idêntico ao de antes desta entrega byte a byte`)
    }
    for (const e of b.facts.structuredContent.engines) if (e.id !== 'seedance') ok(e.name === b.H.ENGINE_LABELS[e.id], `(R7 ${modo}) ${e.id} com o rótulo de sempre`)
  }
  // (K) a chave de uma linha desliga tudo, mesmo com a porta em 'public'
  const contrato = fontes[CONTRATO] ?? disco(CONTRATO)
  if (contrato.split(CHAVE).length !== 2) p.push('(K0) chave PLUGIN_MOTOR_HONESTO_0312 não achada (uma linha só)')
  else {
    try {
      const b = await rodar({ ...fontes, [CONTRATO]: contrato.replace(CHAVE, 'export const PLUGIN_MOTOR_HONESTO_0312 = false'), [PORTA]: comChave('public', fontes[PORTA] ?? disco(PORTA)) })
      const m = await rodar({ ...ANTES, [PORTA]: comChave('public', disco(PORTA)) })
      ok(JSON.stringify(b.facts) === JSON.stringify(m.facts) && JSON.stringify(b.tools) === JSON.stringify(m.tools), '(K1) chave em false = kineo_facts e tools/list de antes desta entrega byte a byte')
    } catch (e) { p.push('(K) carregar: ' + e.message) }
  }
  // (C) sem ciclo
  const ciclo = cicloAte(CONTRATO, fontes)
  ok(ciclo === null, '(C1) nenhum caminho de imports volta ao chatgptContract: ' + (ciclo ?? []).join(' → '))
  const daFolha = importsDe(NOTA, fontes)
  ok(daFolha.length > 0 && !daFolha.some((g) => [MCP, STUDIO, CONTRATO].includes(g)), '(C2) o módulo-folha não importa kineoMcp, studioMcp nem chatgptContract: ' + daFolha.join(', '))
  ok(importsDe(CONTRATO, fontes).includes(NOTA) && !importsDe(CONTRATO, fontes).includes(STUDIO), '(C3) o chatgptContract importa a nota do módulo-folha, não do studioMcp')
  ok(cicloAte(STUDIO, fontes) === null && cicloAte(MCP, fontes) === null, '(C4) nem o studioMcp nem o kineoMcp voltam a si mesmos')
  // (O) três ordens de carga, nada undefined
  for (const primeiro of ['app/api/mcp/chatgpt/route', 'app/api/mcp/route', 'app/api/mcp/studio/route']) {
    try {
      const r = loader(STUBS, { ...fontes, [PORTA]: comChave('public', fontes[PORTA] ?? disco(PORTA)) })
      r(primeiro)
      const K = r('lib/mcp/kineoMcp'), S = r('lib/mcp/studioMcp'), L = r('lib/engineLaunch')
      const call = async (profile) => (await K.handleMcpMessage({ jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name: 'kineo_facts', arguments: {} } }, deps(profile, L.UNAVAILABLE_ENGINE_KEYS))).response.result
      const g = await call('chatgpt'), c = await call('claude')
      const nome = g.structuredContent?.engines?.find((e) => e.id === 'seedance')?.name
      const nota = S.engineCatalog(L.UNAVAILABLE_ENGINE_KEYS).find((e) => e.engine === 'seedance')?.note
      ok(typeof nome === 'string' && nome.includes('tries Gemini Omni Flash 1.2') && !JSON.stringify(g).includes('undefined'), `(O1 ${primeiro} primeiro) kineo_facts do ChatGPT com o nome e sem undefined`)
      ok(c && c.isError !== true && c.structuredContent && !JSON.stringify(c).includes('undefined'), `(O2 ${primeiro} primeiro) kineo_facts do Claude responde sem undefined`)
      ok(typeof nota === 'string' && nome === `MiniMax H3 Turbo — ${nota}`, `(O3 ${primeiro} primeiro) a nota do Studio e a do ChatGPT são a mesma`)
    } catch (e) { p.push(`(O ${primeiro} primeiro) carregar: ` + e.message) }
  }
  return { p, resultado }
}

const real = await bateria({})
if (real.p.length) { console.error('FALHA\n' + real.p.join('\n')); process.exit(1) }
for (const modo of ESTADOS) console.log(`  ${modo}: antes ${JSON.stringify(real.resultado[modo].antes)}\n  ${modo}: depois ${JSON.stringify(real.resultado[modo].depois)}`)

const troca = (f, de, para) => { const src = disco(f); if (src.split(de).length !== 2) throw new Error(`mutante sem âncora única em ${f}: ${de}`); return { [f]: src.replace(de, para) } }
const mutantes = [
  ['nome volta ao rótulo seco', troca(CONTRATO, "id, name: nomeDoMotorNoPlugin0312(id) /*", "id, name: ENGINE_LABELS[id] /*")],
  ['nota em campo novo do item', troca(CONTRATO, "id, name: nomeDoMotorNoPlugin0312(id) /* KINEO-PLUGIN-MOTOR-HONESTO-0312 — era: ENGINE_LABELS[id] */,", "id, name: ENGINE_LABELS[id], ...(id === 'seedance' && notaDaPorta15s0212(id) ? { note: notaDaPorta15s0212(id) } : {}),")],
  ['nota em todos os motores', troca(CONTRATO, "PLUGIN_MOTOR_HONESTO_0312 && id === 'seedance' ? notaDaPorta15s0212(id) : null", "PLUGIN_MOTOR_HONESTO_0312 ? notaDaPorta15s0212('seedance') : null")],
  ['nota digitada à mão', troca(CONTRATO, "return nota ? `${ENGINE_LABELS[id]} — ${nota}` : ENGINE_LABELS[id]", "return nota ? `${ENGINE_LABELS[id]} — the 15s vertical (9:16) film uses Gemini Omni Flash 1.2` : ENGINE_LABELS[id]")],
  ['nota sem olhar a porta', troca(CONTRATO, "id === 'seedance' ? notaDaPorta15s0212(id) : null", "id === 'seedance' ? notaDaPorta15s0212(id, 'public') : null")],
  ['chave ignorada', troca(CONTRATO, "const nota = PLUGIN_MOTOR_HONESTO_0312 && id === 'seedance'", "const nota = id === 'seedance'")],
  ['descrição do kineo_facts no tools/list leva o motor', troca(CONTRATO, "'Returns available video engines, supported frame shapes and durations, and script length limits.", "'Returns available video engines (the 15s film tries Gemini Omni Flash 1.2), supported frame shapes and durations, and script length limits.")],
  ['outputSchema aceita campo extra', troca(CONTRATO, "type: 'object', additionalProperties: false,\n      required: ['id', 'name', 'family', 'durations'],", "type: 'object', additionalProperties: true,\n      required: ['id', 'name', 'family', 'durations'],")],
  ['descrição congelada com o nome novo', troca(MCP, '${ROTULOS_DO_CONTRATO_CONGELADO[e as keyof typeof ROTULOS_DO_CONTRATO_CONGELADO]}', '${ENGINE_LABELS[e as keyof typeof ENGINE_LABELS]}')],
  ['porta afirma "uses"', troca(NOTA, 'return `the 15s vertical (9:16) film tries ${rotuloDaPorta15s0212()}', 'return `the 15s vertical (9:16) film uses ${rotuloDaPorta15s0212()}')],
  ['porta sem olhar a chave', troca(NOTA, "return modo === 'public' && i.engine === 'seedance'", "return i.engine === 'seedance'")],
  ['outro motor perde o rótulo', troca(CONTRATO, "return nota ? `${ENGINE_LABELS[id]} — ${nota}` : ENGINE_LABELS[id]", "return nota ? `${ENGINE_LABELS[id]} — ${nota}` : id === 'h3' ? 'MiniMax H3 Turbo' : ENGINE_LABELS[id]")],
  ['chatgptContract volta a importar do studioMcp (ciclo)', troca(CONTRATO, "import { notaDaPorta15s0212 } from '@/lib/mcp/notaDaPorta15s0212'", "import { notaDaPorta15s0212 } from '@/lib/mcp/studioMcp'")],
  ['módulo-folha importa o studioMcp (ciclo)', troca(NOTA, "import { engineLabelFor } from '@/lib/engineLabel'\n", "import { engineLabelFor } from '@/lib/engineLabel'\nimport { STUDIO_DEFAULT_ENGINE } from '@/lib/mcp/studioMcp'\nvoid STUDIO_DEFAULT_ENGINE\n")],
  ['a nota do Studio muda um byte', troca(NOTA, '; other lengths and aspects: ${rotuloDoMotorNaData(engine)}`', '; other lengths and aspects: ${rotuloDoMotorNaData(engine)}.`')],
  ['a nota do Studio usa o rótulo com data', troca(NOTA, '${rotuloDoMotorNaData(engine)}`', "${rotuloDoMotorNaData(engine, '2026-11-01T00:00:00Z')}`")],
]
let mortos = 0
for (const [n, over] of mutantes) {
  const r = await bateria(over)
  if (r.p.length) mortos++
  else console.error('MUTANTE VIVO: ' + n)
}
if (mortos !== mutantes.length) process.exit(1)
console.log(`PASS nome honesto do motor seedance no kineo_facts do app do ChatGPT (off, internal, public, chave desligada): tools/list igual ao de antes (base b3bb49596) e ao retrato v1.0.0, resposta válida no outputSchema, nota da porta só em 'public' (${mortos}/${mutantes.length} mutantes mortos)`)
