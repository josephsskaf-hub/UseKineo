// A consulta adicional de um link usa os mesmos campos e a mesma conta da coleção.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { loader } = createRequire(import.meta.url)('../docs/recreate-0911/test-recreate.cjs')
const primeiro = 'filme-recente', antigo = 'filme-antigo'
const { loadLibraryCinemaData } = loader({
  './cartoonSeriesServer': {}, './libraryShelfServer': {}, './cartoonSequelServer': {}, './episodeLookServer': {},
  '@supabase/supabase-js': { createClient: () => assert.fail('sem serviço externo') },
})('lib/library/libraryEpisode2Server')
for (const alvo of [undefined, primeiro, antigo, 'outra-conta', 'erro-de-rede', 'inválido!']) {
  const pedidos = []
  const from = tabela => {
    const filtros = {}
    return {
      select(campos) { if (tabela === 'videos') pedidos.push({ campos, filtros }); return this },
      eq(k, v) { filtros[k] = v; return this }, order() { return this },
      limit() { return { data: [{ id: primeiro }] } },
      maybeSingle() {
        if (tabela === 'profiles') return {}
        if (alvo === 'erro-de-rede') throw new Error('offline')
        return { data: filtros.id === antigo ? { id: antigo } : null }
      },
    }
  }
  const r = await loadLibraryCinemaData({ from }, 'dono', false, alvo)
  assert.equal(r.loadError, false)
  assert.deepEqual(r.films.map(f => f.id), alvo === antigo ? [primeiro, antigo] : [primeiro])
  if ([antigo, 'outra-conta', 'erro-de-rede'].includes(alvo)) {
    assert.deepEqual(pedidos[1], { campos: pedidos[0].campos, filtros: { user_id: 'dono', id: alvo } })
  } else assert.equal(pedidos.length, 1)
}
console.log('OK · busca por ID fora da coleção, outra conta e indisponibilidade')
