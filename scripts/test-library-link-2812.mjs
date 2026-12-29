// A consulta adicional de um link usa os mesmos campos e a mesma conta da coleção.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { loader } = createRequire(import.meta.url)('../docs/recreate-0911/test-recreate.cjs')
const primeiro = 'filme-recente', antigo = 'filme-antigo'
const { loadLibraryCinemaData } = loader({
  './cartoonSeriesServer': {}, './libraryShelfServer': {}, './cartoonSequelServer': {}, './episodeLookServer': {},
  '@supabase/supabase-js': { createClient: () => assert.fail('sem serviço externo') },
})('lib/library/libraryEpisode2Server')
for (const alvo of [undefined, primeiro, antigo, 'outra-conta', 'erro-de-rede', 'retirado', 'inválido!']) {
  const pedidos = []
  const from = tabela => {
    const filtros = {}
    let filtroDaColecao = false
    return {
      select(campos) { if (tabela === 'videos') pedidos.push({ campos, filtros }); return this },
      eq(k, v) { filtros[k] = v; return this },
      or(expr) { assert.equal(expr, 'published_via.is.null,published_via.neq.quarantine'); filtroDaColecao = true; return this },
      order() { return this },
      limit() { return { data: [{ id: primeiro }] } },
      maybeSingle() {
        if (tabela === 'profiles') return {}
        // Uma falha específica do filtro da coleção não pode impedir a leitura por ID.
        if (filtroDaColecao) return { data: null, error: { message: 'filter unavailable' } }
        if (alvo === 'retirado') return { data: { id: alvo, published_via: 'quarantine' } }
        if (alvo === 'erro-de-rede') throw new Error('offline')
        return { data: filtros.id === antigo ? { id: antigo, published_via: null } : null }
      },
    }
  }
  const r = await loadLibraryCinemaData({ from }, 'dono', false, alvo)
  assert.equal(r.loadError, false)
  assert.deepEqual(r.films.map(f => f.id), alvo === antigo ? [primeiro, antigo] : [primeiro])
  if ([antigo, 'outra-conta', 'erro-de-rede', 'retirado'].includes(alvo)) {
    assert.match(pedidos[1].campos, /\bpublished_via\b/)
    assert.deepEqual(pedidos[1], { campos: pedidos[0].campos, filtros: { user_id: 'dono', id: alvo } })
  } else assert.equal(pedidos.length, 1)
}
console.log('OK · busca por ID fora da coleção, outra conta e indisponibilidade')
