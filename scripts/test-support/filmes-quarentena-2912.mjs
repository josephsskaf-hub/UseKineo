import assert from 'node:assert/strict'

// Uma conta com um filme pago, outro em quarentena e um terceiro de outro dono.
export function acervo(dono, pago, falha) {
  const rows = [
    { ...pago, user_id: dono, published_via: null },
    { ...pago, user_id: dono, published_via: 'quarantine', id: 'retirado' },
    { ...pago, user_id: 'outra', published_via: null, id: 'outro' },
  ]
  const pedidos = []
  function videos() {
    const filtros = {}
    pedidos.push(filtros)
    return {
      abortSignal(signal) { filtros.signal = signal; return this },
      select(s) { filtros.campos = s; return this },
      eq(k, v) { filtros[k] = v; return this },
      or(s) { filtros.or = s; return this },
      order() { return this },
      limit() {
        if (filtros.or && falha === 'demora') return new Promise(() => {})
        if (falha === 'tudo' || (filtros.or && falha === 'erro')) return { error: { message: 'offline' }, data: null }
        const data = rows.filter(r => (!filtros.user_id || r.user_id === filtros.user_id)
          && (!filtros.or || r.published_via !== 'quarantine'))
        return { data, error: null }
      },
    }
  }
  function conferir() {
    assert.equal(pedidos.length, falha ? 2 : 1)
    assert.equal(pedidos[0].or, 'published_via.is.null,published_via.neq.quarantine')
    for (const p of pedidos) {
      assert.equal(p.user_id, dono)
      assert.match(p.campos, /\bpublished_via\b/)
    }
    assert.equal(pedidos[0].signal.aborted, falha === 'demora')
    if (falha) assert.equal(pedidos[1].or, undefined)
  }
  return { videos, conferir }
}
