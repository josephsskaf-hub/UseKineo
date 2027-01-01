// Prova offline: quem volta da Dodo ou do PayPal, que nunca mandam o número da Stripe, é confirmado pela própria conta.
// A tela, os efeitos e a rota do recibo são os do produto; só as respostas da rede e o relógio são simulados.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { checkout, sessionId } from './test-support/recibo-na-tela-2912.mjs'

const paid = { plan: 'basic', hasPaid: true, entitlementsResolved: true, credits: 87 }
const free = { plan: 'free', hasPaid: false, entitlementsResolved: true, credits: 15 }
const dodo = 'success=true&rail=dodo&sku=creator&tier=basic&currency=inr&amount=99900'
const pack = 'success=true&rail=dodo&sku=starter&pack=starter&currency=usd&amount=900'
const state = p => p.main().props['data-state']
const credits = p => p.requests.filter(u => u === '/api/credits').length
const verify = p => p.requests.filter(u => String(u).includes('/checkout/verify')).length
let n = 0
const ok = (value, message) => { assert.ok(value, message); n++ }
const eq = (a, b, message) => { assert.equal(a, b, message); n++ }

export async function prova(options = {}) {
  const abre = (query, replies, extra = {}) => checkout('success', query, replies, [], {}, { semNumero: true, ...options, ...extra })

  // 1. A conta já está paga: confirma na hora, mostra o saldo e leva ao editor.
  let p = await abre(dodo, [paid])
  await p.advance(100)
  eq(state(p), 'ready', 'a paid account is confirmed without a Stripe number')
  ok(p.text().includes('87'), 'the balance is the one of the account')
  ok(p.links().includes('/create/film?intent_campaign=checkout_empty'), 'the next step is the editor')
  eq(verify(p), 0, 'there is no Stripe receipt to read')
  eq(credits(p), 1, 'one read is enough')
  await p.advance(60_000)
  eq(credits(p), 1, 'the reads stop after the confirmation')
  await p.stop()

  // 2. O pagamento demora: espera, avisa, e confirma quando a conta muda, mesmo depois do aviso.
  p = await abre(dodo, [free, free, free, free, free, paid])
  await p.advance(16_000)
  eq(state(p), 'delayed', 'nothing is confirmed before the account changes')
  await p.advance(15_000)
  eq(state(p), 'ready', 'a late payment is still confirmed on this screen')
  await p.stop()

  // 3. Nunca confirma quem não pagou, nem com leitura incerta, nem com a rede fora.
  for (const reply of [free, { ...paid, plan: 'free' }, { ...paid, entitlementsResolved: false }, { ...paid, credits: undefined }, null]) {
    p = await abre(dodo, [reply])
    await p.advance(50_000)
    eq(state(p), 'delayed', 'no confirmation without a paid account')
    eq(credits(p), 7, 'the reads are bounded')
    await p.stop()
  }

  // 4. Pacote de créditos: mostra o saldo e não fala em plano.
  p = await abre(pack, [{ ...paid, plan: 'free' }])
  await p.advance(100)
  eq(state(p), 'ready', 'a pack is confirmed by the paid account')
  ok(!p.text().includes('Studio Ads is included'), 'a pack does not promise a plan')
  await p.stop()
  for (const reply of [free, { ...paid, entitlementsResolved: false }]) {
    p = await abre(pack, [reply])
    await p.advance(50_000)
    eq(state(p), 'delayed', 'a pack is not confirmed for an account that did not pay')
    await p.stop()
  }

  // 5. PayPal: o pacote e a assinatura, que voltam com dois endereços diferentes.
  for (const query of ['success=true&pack=starter&currency=usd&amount=900&via=paypal', 'provider=paypal&pending=1']) {
    for (const suffix of ['', '&pp=fake']) {
      p = await abre(query + suffix, [paid])
      await p.advance(50000)
      eq(state(p), 'delayed', 'a paid account alone cannot confirm PayPal')
      await p.stop()
    }
    p = await abre(query + '&pp=valid', [paid], { paypalReceipt: true })
    await p.advance(100)
    eq(state(p), 'ready', 'both PayPal returns need a receipt and a paid account')
    await p.stop()
  }

  // 6. Endereço da Stripe sem o número, ou com ele cortado, não é prova de nada: a conta nem é lida.
  for (const query of ['success=true&pack=starter', 'success=true&session_id=', dodo + '&session_id=cs_live_', 'success=true&rail=other']) {
    p = await abre(query, [paid])
    await p.advance(50_000)
    eq(state(p), 'delayed', 'a Stripe address without its number confirms nothing')
    eq(credits(p), 0, 'and does not read the account')
    await p.stop()
  }
  p = await abre('success=true&session_id=' + sessionId, [paid])
  await p.advance(60_000)
  eq(state(p), 'ready', 'the Stripe receipt still confirms')
  eq(credits(p), 0, 'the account is not read when the Stripe number is there')
  await p.stop()
  return n
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('test-volta-sem-numero-2912.mjs')) {
  const total = await prova()
  // Contraprovas: cada mudança errada tem de derrubar a prova.
  const page = 'app/checkout/success/page.tsx', lib = 'lib/growth/confirmaPelaConta2912.ts'
  const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
  const cuts = [
    [page, 'useEffect(() => actor ? confirmaPelaConta({', 'useEffect(() => null ? confirmaPelaConta({'],
    [lib, "if (data.hasPaid !== true || data.entitlementsResolved !== true) return", ''],
    [lib, "if (!ready) return", ''],
    [lib, "!semNumero || input.q.has('session_id')", "input.q.has('session_id')"],
    [lib, "!semNumero || input.q.has('session_id')", '!semNumero'],
    [lib, " || input.q.get('via') === 'paypal'", ''],
    [lib, " || input.q.get('provider') === 'paypal'", ''],
    [lib, '      done = true\n      input.onReceipt({', '      input.onReceipt({'],
    [lib, '20_000, 30_000, 45_000]', '20_000]'],
  ]
  let caught = 0
  for (const [file, from, to] of cuts) {
    const source = read(file)
    assert.equal(source.split(from).length, 2, 'the counterproof must change exactly one place: ' + from)
    let failed = false
    try { await prova({ sources: { [file]: source.replace(from, () => to) } }) } catch (error) { failed = error?.code === 'ERR_ASSERTION' ; if (!failed) throw error }
    assert.ok(failed, 'this wrong change must fail the proof: ' + from)
    caught++
  }
  console.log(`Volta sem número: ${total} conferências, ${caught}/${cuts.length} contraprovas`)
}
