// ESTILO-NA-CHEGADA-3012 — o que o editor carrega depois do código também tem de estar na folha que chega com a página de /create.
// Sem isto, a primeira pintura mostra os cartões do tipo de filme em tamanho cheio e empurra a caixa e o botão para fora da tela.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'

const ENTRADA = 'app/create/[tab]/Editores.tsx'
const ler = f => readFileSync(f, 'utf8')
const caminho = (de, para) => para.startsWith('@/') ? para.slice(2) : posix.normalize(posix.join(posix.dirname(de), para))
const arquivo = base => ['', '.tsx', '.ts', '/index.tsx', '/index.ts'].map(x => base + x).find(x => /\.(tsx?|css)$/.test(x) && existsSync(x))

/** As folhas que a tela puxa por import estático, na ordem em que o navegador as recebe. */
function folhas(raiz, trocas = {}) {
  const vistos = new Set(), css = []
  const anda = f => {
    if (vistos.has(f)) return; vistos.add(f)
    for (const m of (trocas[f] ?? ler(f)).matchAll(/^import\s+(?!type\b)(?:[^'"\n]*?\sfrom\s+)?['"]([^'"]+)['"]/gm)) {
      if (!/^[.@]\/|^\.\.\//.test(m[1])) continue
      const alvo = arquivo(caminho(f, m[1])); if (!alvo) continue
      if (alvo.endsWith('.css')) { if (!css.includes(alvo)) css.push(alvo) } else anda(alvo)
    }
  }
  anda(raiz); return css
}
/** Só o que mexe na primeira pintura de quem chega sem conta: as folhas da casca do editor. */
const CASCA = ['components/fluxoA/filmeEmAndamento.css', 'components/fluxoA/studioVivo.css', 'components/fluxoA/desenhoNumaTela.css', 'components/fluxoA/planos.css', 'components/fluxoA/fluxoA.css']
function prova(trocas = {}) {
  const chega = [...(trocas[ENTRADA] ?? ler(ENTRADA)).matchAll(/^import\s+'([^']+\.css)'/gm)].map(m => caminho(ENTRADA, m[1]))
  for (const [tela, nome] of [['components/fluxoA/FilmeNoFluxo.tsx', 'filme'], ['components/fluxoA/CartoonNoFluxo.tsx', 'desenho']]) {
    const usa = folhas(tela, trocas).filter(f => CASCA.includes(f))
    assert.ok(usa.length >= 3, nome + ': li as folhas da tela')
    for (const f of usa) assert.ok(chega.includes(f), nome + ' chega sem a folha: ' + f)
    const ordem = usa.map(f => chega.indexOf(f)) // a mesma ordem, para uma regra não passar por cima da outra
    assert.deepEqual(ordem, [...ordem].sort((a, b) => a - b), nome + ': ordem das folhas')
  }
}
prova()
const fonte = ler(ENTRADA)
for (const f of ['filmeEmAndamento', 'studioVivo', 'desenhoNumaTela', 'fluxoA']) {
  const linha = `import '@/components/fluxoA/${f}.css'`
  assert.equal(fonte.split(linha).length, 2, 'alvo único: ' + f)
  assert.throws(() => prova({ [ENTRADA]: fonte.replace(linha, '') }), e => e.code === 'ERR_ASSERTION' && e.message.includes(f + '.css'), 'sem ' + f)
}
const a = "import '@/components/fluxoA/filmeEmAndamento.css'", b = "import '@/components/fluxoA/studioVivo.css'"
assert.throws(() => prova({ [ENTRADA]: fonte.replace(a, '#').replace(b, a).replace('#', b) }), e => /ordem das folhas/.test(e.message))
console.log('PASS as folhas do editor chegam com a página, na mesma ordem; 5 mutantes')
