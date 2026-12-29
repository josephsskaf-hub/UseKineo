// KINEO-PLANO-DO-GEMINI-2612 — todos os cenários em que a casa corrige a imagem pela fala (gesto, observação, objeto, elenco, desenho), tirados do guardião dela.
// Cada envio daquele teste é refeito com o texto maior ao lado e comparado plano a plano: ou a linha é a de hoje, letra por letra, ou NENHUMA palavra que a câmera
// recebe hoje falta na maior. Uma correção que se perdesse ("watches" que volta a "lifts") falha aqui.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const FONTE = 'scripts/test-cartoon-fidelity-1612.mjs', BLOCO = 'lib/cinematic/omniMultiBloco0612.ts'
const EXTRA = ' Extra amber light from a far window over the old wooden floor.'
const linhas = (p) => String(p).split('\n').filter((l) => /\(shot \d+, hard cut\)/.test(l))
const palavras = (t) => { const m = new Map(); for (const w of t.replace(/<IMAGE_REF_\d>/g, ' ').toLowerCase().match(/[\p{L}\d'-]+/gu) ?? []) m.set(w, (m.get(w) ?? 0) + 1); return m }
const falta = (hoje, agora) => { const a = palavras(agora); return [...palavras(hoje)].filter(([w, n]) => (a.get(w) ?? 0) < n).map(([w]) => w) }
const comMaior = (c) => { const p = String(c.prompt), b = / Mouth closed, no speaking\.\s*$/.exec(p); return { ...c, inteiro: (b ? p.slice(0, b.index) : p) + EXTRA + (b ? b[0] : '') } }

async function roda(troca) {
  const conta = { envios: 0, planos: 0, iguais: 0, maiores: 0, corrigidos: 0, erros: [] }
  globalThis.__espia2612 = (dispatch) => async (args) => {
    const manda = async (cenas) => { const saiu = []; const r = await dispatch({ ...args, cenas, submit: async (input, model) => { saiu.push(String(input.prompt)); return { requestId: 'x' + saiu.length, model } } }); return r?.ok ? saiu : null }
    try {
      const cenas = [...args.cenas], hoje = await manda(cenas), agora = await manda(cenas.map(comMaior))
      if (hoje && agora) {
        conta.envios++
        assert.equal(agora.length, hoje.length)
        agora.forEach((x, i) => {
          // KINEO-ULTIMA-ACAO-2912 — o texto maior pode dizer a última ação do bloco anterior que o curto não tinha; o resto do cabeçalho é o de hoje
          const ACAO = / CONTINUING IMMEDIATELY AFTER: .*?(?= (?:Final shot of the whole film|No dialogue|STYLE|CARTOON CAST|REFERENCES?|CHARACTERS?|CAST|SETTING|Keep |Camera )\b|$)/, semAcao = (c) => c.replace(ACAO, '')
          assert.equal(semAcao(x.split('\n')[0]), semAcao(hoje[i].split('\n')[0]), 'o cabeçalho é o de hoje')
          if (ACAO.test(hoje[i].split('\n')[0])) assert.ok(ACAO.test(x.split('\n')[0]), 'a última ação que ia não vai mais')
          const a = linhas(x), h = linhas(hoje[i]); assert.equal(a.length, h.length)
          a.forEach((l, k) => {
            conta.planos++
            const crua = cenas.some((c) => !falta(String(c.prompt), h[k]).length)
            if (!crua) conta.corrigidos++
            if (l === h[k]) { conta.iguais++; return }
            conta.maiores++
            assert.deepEqual(falta(h[k], l), [], 'palavra de hoje que falta na linha maior:\nHOJE  ' + h[k] + '\nAGORA ' + l)
          })
        })
      }
    } catch (e) { if (conta.erros.length < 3) conta.erros.push(e.message) }
    return dispatch(args)
  }
  let t = fs.readFileSync(FONTE, 'utf8').replace(/\r\n/g, '\n')
  const a = "const { despacharOmniMultiBloco0612: dispatch } = load('lib/cinematic/omniMultiBlocoDespacho0612.ts')"
  assert.equal(t.split(a).length, 2, 'o guardião da casa carrega o envio')
  t = t.replace(a, () => "const dispatch = globalThis.__espia2612(load('lib/cinematic/omniMultiBlocoDespacho0612.ts').despacharOmniMultiBloco0612)")
  t = t.replace("from './test-support/offline-ts-loader.mjs'", () => `from ${JSON.stringify(pathToFileURL(path.resolve('scripts/test-support/offline-ts-loader.mjs')).href)}`)
  if (troca) { const b = 'createOfflineLoader({evaluationTimeoutMs'; assert.equal(t.split(b).length, 2); t = t.replace(b, () => `createOfflineLoader({source:(rel,s)=>{s=s.replace(/\\r\\n/g,'\\n');if(rel!==${JSON.stringify(troca[0])})return s;const p=s.split(${JSON.stringify(troca[1])});if(p.length!==2)throw Error('alvo único');return p.join(${JSON.stringify(troca[2])})},evaluationTimeoutMs`) }
  const arq = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kineo-2612-')), 'casa.mjs')
  fs.writeFileSync(arq, t)
  const log = console.log, erro = console.error, saida = process.exitCode
  console.log = console.error = () => {}
  try { await import(pathToFileURL(arq).href) } finally { console.log = log; console.error = erro; process.exitCode = saida }
  return conta
}
const c = await roda()
assert.deepEqual(c.erros, [], c.erros.join('\n\n'))
assert.ok(c.envios > 100 && c.corrigidos > 100 && c.maiores > 100, JSON.stringify(c))
const MUTANTES = [
  [BLOCO, 'original.inteiro && corrected[i] !== original.prompt ? { ...original, inteiro: null } : original', 'original'], [BLOCO, 'if (!camera || planosCurtos[i].prompt !== camera.nasceu) return []', 'if (!camera) return []'],
]
let caiu = 0
for (const m of MUTANTES) { const x = await roda(m); assert.ok(x.erros.length > 0, 'contraprova passou: ' + m[1].slice(0, 80)); caiu++ }
console.log(`ok: as correções da casa chegam à câmera (${c.envios} envios, ${c.planos} planos, ${c.corrigidos} mudados pela casa, ${c.maiores} com a linha maior, ${caiu}/${MUTANTES.length} contraprovas reprovadas)`)
