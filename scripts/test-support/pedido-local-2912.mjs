import assert from 'node:assert/strict'

// The older standalone control renderer does not mount the account provider
// or attach its own simulated sessionStorage to window.
export function comSessaoDoEditor(t, path = '/create/film') {
  t.m('components/AccountActorContext').useAccountActor = () => 'conta-de-teste'
  window.sessionStorage = globalThis.sessionStorage
  window.location = Object.assign(new URL(path, 'https://x.test'), { assign: u => { t.log.pushes.push(u) } })
  return t
}

// Read exactly the request received by PedidoLocal in the active test tab.
// Do not synthesize an address from the input or rely on the last saved draft.
export function pedidoLocal(t, index = 0, owner = 'conta-de-teste') {
  const url = new URL(t.log.pushes[index], 'https://x.test')
  assert.equal(url.pathname, '/studio/create')
  assert.deepEqual([...url.searchParams.keys()].sort(), ['autoanalyze', 'pedido', 'studio'])
  assert.equal(url.searchParams.get('autoanalyze'), '1')
  assert.equal(url.searchParams.get('studio'), '1')
  const id = url.searchParams.get('pedido')
  const { readFilmRequest } = t.m('lib/create/pedidoNaAba2912')
  const saved = readFilmRequest(owner, id)
  assert.ok(saved, 'o destinatário precisa conseguir abrir o pedido exato desta aba')
  assert.equal(readFilmRequest(owner + '-outra', id), null)
  return { ...saved, url, id }
}
