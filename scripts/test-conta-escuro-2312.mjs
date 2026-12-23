// Uma aparência só: ninguém abre a tela branca, nem quem tem o tema claro antigo guardado no navegador.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import vm from 'node:vm'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ler = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const arquivos = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', 'app', 'components', 'lib'], { encoding: 'utf8', maxBuffer: 1 << 26 })
  .split('\n').filter(f => /\.(tsx?|css)$/.test(f) && !/^app\/(dev|api|admin)\//.test(f) && fs.existsSync(f))

function provas(troca = {}) {
  const src = f => troca[f] ?? ler(f)
  const { APPEARANCE_BOOT } = createOfflineLoader({ source: (rel, texto) => troca[rel] ?? texto })('lib/ui/appearance.ts')
  for (const guardado of [null, 'light', 'dark', 'lixo']) for (const sistemaClaro of [true, false]) {
    const document = { documentElement: { dataset: {} } }
    vm.runInNewContext(APPEARANCE_BOOT, { document, localStorage: { getItem: () => guardado }, matchMedia: () => ({ matches: sistemaClaro }) })
    assert.equal(document.documentElement.dataset.theme, 'dark')
  }
  const layout = src('app/layout.tsx')
  assert.ok(layout.includes('data-theme={DEFAULT_APPEARANCE}') && layout.includes('themeColor: installColors.dark,'), 'página e barra do navegador')
  for (const f of arquivos) {
    const t = src(f).replace(/\/\*[^]*?\*\/|^\s*\/\/.*$/gm, '')
    assert.ok(!/AppearanceSettings|AppearanceProvider|getItem\([^)]*appearance/i.test(t), 'opção de tema em ' + f)
    assert.ok(!/dataset\.theme\s*=\s*['"]light|<html[^>]*data-theme=["']light/.test(t), 'tela que se põe clara: ' + f)
    assert.ok(!/prefers-color-scheme:\s*light/.test(t), 'tela que segue o tema claro do aparelho: ' + f)
  }
}
provas()
const mutantes = {
  'claro guardado volta a valer': ['lib/ui/appearance.ts', "document.documentElement.dataset.theme='${DEFAULT_APPEARANCE}'", "document.documentElement.dataset.theme=localStorage.getItem('kineo:appearance:v1')||'dark'"],
  'padrão claro': ['lib/ui/appearance.ts', "DEFAULT_APPEARANCE = 'dark'", "DEFAULT_APPEARANCE = 'light'"],
  'opção volta ao topo': ['components/SiteSettingsMenu.tsx', '<InterfaceLanguageSelect />', '<InterfaceLanguageSelect /><AppearanceSettingsButton />'],
  'tela segue o aparelho': ['app/entrada-dominio-antigo-2611/route.ts', '*{box-sizing:border-box}', '@media (prefers-color-scheme: light){:root{--bg:#fff}}*{box-sizing:border-box}'],
}
for (const [nome, [f, de, para]] of Object.entries(mutantes)) {
  const t = ler(f)
  assert.ok(t.includes(de), 'mutante sem alvo: ' + nome)
  assert.throws(() => provas({ [f]: t.replace(de, () => para) }), undefined, 'mutante sobreviveu: ' + nome)
}
console.log(`test-conta-escuro-2312: verde, ${Object.keys(mutantes).length} mutantes mortos`)
