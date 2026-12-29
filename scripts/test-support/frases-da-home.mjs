// Apenas nos testes reunimos as colunas da home para conferir o vocabulário,
// a ordem es/de/fr/it e os mesmos campos dinâmicos nas quatro traduções.
import assert from 'node:assert/strict'
export const idiomasDaHome = ['es', 'de', 'fr', 'it']
export const arquivoDaHome = idioma => `lib/ui/homeZero/${idioma}.ts`
export function frasesDaHome(load) {
  const tabelas = idiomasDaHome.map(idioma => load(arquivoDaHome(idioma)).DICT)
  const chaves = Object.keys(tabelas[0]).sort()
  assert.ok(chaves.length > 0)
  for (const tabela of tabelas) assert.deepEqual(Object.keys(tabela).sort(), chaves, 'as mesmas frases em cada idioma')
  return Object.fromEntries(chaves.map(en => [en, tabelas.map(tabela => tabela[en])]))
}
