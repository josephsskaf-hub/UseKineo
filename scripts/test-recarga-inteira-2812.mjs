#!/usr/bin/env node
// RECARGA-INTEIRA-2812 — a recarga de créditos soma sobre o saldo que foi lido. O trecho de verdade do aviso de pagamento roda aqui sobre uma conta em
// memória, com um filme cobrado ou devolvido entre a leitura e a gravação. Sem rede e sem banco. Cada regra tem um estrago que precisa reprovar.
// Rodar: node scripts/test-recarga-inteira-2812.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROTA = 'app/api/stripe/webhook/route.ts', texto = fs.readFileSync(ROTA, 'utf8').replace(/\r\n/g, '\n')
const COMECA = "          let updateErr: { message: string; code?: string } | null = null\n", ACABA = '\n          if (updateErr) {'
const { sobreOLido } = createOfflineLoader()('lib/payments/sobreOLido.ts')
class Retentavel extends Error {}

/** O trecho da rota, do começo da gravação ao tratamento do erro. */
function trecho(estrago) {
  let t = texto
  if (estrago) { assert.equal(t.split(estrago[0]).length, 2, 'estrago sem alvo único: ' + estrago[0]); t = t.replace(estrago[0], () => estrago[1]) }
  const i = t.indexOf(COMECA), f = t.indexOf(ACABA, i); assert.ok(i > 0 && f > i, 'o trecho da recarga mudou de lugar')
  const leitura = t.slice(t.lastIndexOf('          let lido:', i), t.indexOf('\n\n', t.lastIndexOf('          let lido:', i))); assert.ok(leitura.includes('profile?.video_credits'), 'a primeira leitura é a da conta')
  const codigo = `(async (profile) => {\n${leitura}\nconst profileUpdate = { video_credits: next, has_paid: true }\n${t.slice(i, f)}\nreturn { updateErr, next, profileUpdate } })`
  return ts.transpileModule(codigo, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
}
/** Uma conta. `meio(n)` = o que outra tela faz logo antes da n-ésima gravação; `falha` = o banco recusa a gravação ou a releitura. */
async function recarga({ saldo = 30, creditos = 60, meio = () => {}, falha = null, estrago } = {}) {
  const conta = { id: 'u', video_credits: saldo, has_paid: false }, c = { gravacoes: 0, leituras: 0, conta }
  const supabase = { from: () => {
    const q = { filtros: [], dado: null }, api = {
      update(d) { q.dado = d; return api }, select() { return api }, eq(k, v) { q.filtros.push((r) => r[k] != null && r[k] === v); return api }, is(k, v) { q.filtros.push((r) => (r[k] ?? null) === v); return api },
      maybeSingle: async () => { c.gravacoes++; if (c.gravacoes > 40) throw new Error('não para de tentar'); meio(c.gravacoes, conta); if (falha === 'gravar') return { data: null, error: { message: 'offline' } }
        if (!q.filtros.every((f) => f(conta))) return { data: null, error: null }; Object.assign(conta, q.dado); return { data: { id: 'u' }, error: null } },
      single: async () => { c.leituras++; return falha === 'reler' ? { data: null, error: { message: 'offline' } } : { data: { video_credits: conta.video_credits }, error: null } },
    }
    return api } }
  const f = vm.runInNewContext(trecho(estrago), { supabase, sobreOLido, RetryableEntitlementError: Retentavel, userId: 'u', creditsToAdd: creditos, String })
  const r = await f({ video_credits: saldo })
  return { ...c, r }
}

const provas = {
  async soma(estrago) { const a = await recarga({ estrago }); assert.equal(a.conta.video_credits, 90); assert.equal(a.r.next, 90); assert.equal(a.conta.has_paid, true); assert.equal(a.gravacoes, 1); assert.equal(a.leituras, 0) },
  async filmeNoMeio(estrago) {
    const cobrado = await recarga({ meio: (n, c) => { if (n === 1) c.video_credits -= 10 }, estrago }); assert.equal(cobrado.conta.video_credits, 80, 'o filme cobrado e a recarga ficam'); assert.equal(cobrado.r.next, 80)
    const voltou = await recarga({ meio: (n, c) => { if (n <= 2) c.video_credits += 10 }, estrago }); assert.equal(voltou.conta.video_credits, 110, 'o crédito devolvido e a recarga ficam')
  },
  async contaSemSaldo(estrago) { const a = await recarga({ saldo: null, estrago }); assert.equal(a.conta.video_credits, 60); assert.equal(a.gravacoes, 1) },
  async naoAssenta(estrago) { let n = 0; await assert.rejects(recarga({ meio: (k, c) => { n = k; c.video_credits += 1 }, estrago }), (e) => e instanceof Retentavel && /did not settle/.test(e.message)); assert.equal(n, 5) },
  async bancoFora(estrago) {
    const a = await recarga({ falha: 'gravar', estrago }); assert.equal(a.r.updateErr.message, 'offline', 'o erro da gravação segue para o tratamento de sempre'); assert.equal(a.conta.video_credits, 30); assert.equal(a.gravacoes, 1)
    await assert.rejects(recarga({ falha: 'reler', meio: (n, c) => { c.video_credits -= 1 }, estrago }), (e) => e instanceof Retentavel)
  },
}
const estragos = [
  ['grava só sobre o saldo lido', 'filmeNoMeio', '{ video_credits: lido })\n              .select', '{})\n              .select'],
  ['soma de novo sobre o saldo novo', 'filmeNoMeio', '            profileUpdate.video_credits = next\n', ''],
  ['lê de novo o saldo', 'filmeNoMeio', '            lido = deNovo.video_credits\n', ''],
  ['para depois de cinco voltas', 'naoAssenta', 'volta >= 5 ? { data: null, error: null } : ', ''],
  ['o erro não vira nova tentativa', 'bancoFora', 'if (error || gravado?.id) break', 'if (gravado?.id) break'],
]
let erros = 0
const diz = (certo, t) => { if (!certo) erros++; console.log(`${certo ? '  ok  ' : '  FALHA'} ${t}`) }
for (const [n, p] of Object.entries(provas)) { try { await p(); diz(true, n) } catch (e) { diz(false, `${n}: ${e.stack?.split('\n').slice(0, 5).join('\n')}`) } }
for (const [regra, prova, de, para] of estragos) { let caiu = false; try { await provas[prova]([de, para]) } catch (e) { caiu = !/alvo único|mudou de lugar/.test(e.message) ; if (!caiu) console.log(e.message) } diz(caiu, `sem a regra "${regra}", ${prova} reprova`) }
console.log(`\n${Object.keys(provas).length} provas e ${estragos.length} estragos · ${erros} falha(s)`)
process.exit(erros ? 1 : 0)
