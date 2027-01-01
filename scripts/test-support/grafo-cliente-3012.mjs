import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { isBuiltin } from 'node:module'
import ts from 'typescript'

// Entradas 'use client' da obra. Percorre o código local em tempo de execução,
// incluindo reexportações, import() e require(). Tipos não entram no pacote.
const entradas = ['app/(dashboard)/generate/GenerateClient.tsx', 'components/video/useReadyBeacon.ts']
const opcoes = { moduleResolution: ts.ModuleResolutionKind.Bundler, allowJs: true,
  paths: { '@/*': ['./*'] }, baseUrl: process.cwd(), resolveJsonModule: true }
// Versão de compilação, limites e chaves liga/desliga sem credenciais.
const configuracoes = new Set(['NODE_ENV', 'KINEO_MONTADA_EM_MS', 'KLING4_PAID_LIVE',
  'KLING4_PROMO_LIVE', 'KLING4_PROMO_LAUNCH_AT', 'KINEO_REVERSE_TRIAL_ENABLED',
  'KINEO_CINEMATIC_ANCHOR_ENABLED', 'KINEO_PRIMEIRO_FILME_CAP_DIA'])
const visitados = new Set()
function verificar(arquivo, texto, caminho) {
  const fonte = ts.createSourceFile(arquivo, texto, ts.ScriptTarget.Latest, true)
  function seguir(nome) {
    const trilha = [...caminho, nome]
    assert.ok(!isBuiltin(nome) && !/^(node:|server-only(?:\/|$))/.test(nome), trilha.join(' → '))
    if (!/^(?:\.|@\/)/.test(nome) || /\.(css|svg|png|jpg|webp)$/.test(nome)) return
    const modulo = ts.resolveModuleName(nome, resolve(arquivo), opcoes, ts.sys).resolvedModule
    assert.ok(modulo, trilha.join(' → '))
    const local = relative('.', modulo.resolvedFileName).replaceAll('\\', '/')
    if (visitados.has(local) || local.endsWith('.json')) return
    visitados.add(local)
    verificar(local, readFileSync(local, 'utf8'), trilha)
  }
  function visitar(n) {
    if (ts.isImportDeclaration(n)) {
      const c = n.importClause, b = c?.namedBindings
      if (!c?.isTypeOnly && (c?.name || !b || !ts.isNamedImports(b) || !b.elements.length || b.elements.some(e => !e.isTypeOnly)))
        seguir(n.moduleSpecifier.text)
    } else if (ts.isExportDeclaration(n) && n.moduleSpecifier && !n.isTypeOnly) {
      const b = n.exportClause
      if (!b || !ts.isNamedExports(b) || b.elements.some(e => !e.isTypeOnly)) seguir(n.moduleSpecifier.text)
    } else if (ts.isCallExpression(n) && (n.expression.kind === ts.SyntaxKind.ImportKeyword ||
      ts.isIdentifier(n.expression) && n.expression.text === 'require') && n.arguments.length && ts.isStringLiteralLike(n.arguments[0])) {
      seguir(n.arguments[0].text)
    }
    if (ts.isPropertyAccessExpression(n) || ts.isElementAccessExpression(n)) {
      const alvo = n.expression
      if (ts.isIdentifier(alvo) && alvo.text === 'process' && (n.name ?? n.argumentExpression)?.text === 'env') {
        const pai = n.parent
        const chave = pai.expression === n && (pai.name?.text ?? pai.argumentExpression?.text)
        const politica = arquivo === 'lib/kling4PaidPolicy.ts' && ts.isParameter(pai) &&
          pai.name.getText(fonte) === 'env' && pai.parent.name?.text === 'kling4PromoPolicy'
        assert.ok(politica || configuracoes.has(chave) || /^NEXT_PUBLIC_/.test(chave), caminho.join(' → ') + ' → process.env.' + chave)
      }
      if (ts.isIdentifier(alvo) && alvo.text === 'env') {
        const chave = (n.name ?? n.argumentExpression)?.text
        assert.ok(configuracoes.has(chave) || /^NEXT_PUBLIC_/.test(chave), caminho.join(' → ') + ' → env.' + chave)
      }
    }
    ts.forEachChild(n, visitar)
  }
  visitar(fonte)
}
for (const arquivo of entradas) {
  const texto = readFileSync(arquivo, 'utf8')
  assert.match(texto, /^['"]use client['"]/m)
  verificar(arquivo, texto, [arquivo])
}
for (const nome of ['acao3112','continuidade3112','tamanhoDaCena0101'])
  assert.ok(visitados.has('lib/cinematic/'+nome+'.ts'), nome)
assert.ok(visitados.has('lib/cinematic/duracoesDosBlocos0612.ts'))
for (const exemplo of ["import 'node:crypto'", "export * from 'server-only'", "import('node:fs')",
  "require('node:path')", 'process.env.OPENAI_API_KEY', "process.env['SUPABASE_SERVICE_ROLE_KEY']"]) {
  assert.throws(() => verificar('controle.ts', exemplo, ['controle']), /controle →/)
}
console.log('Grafo do cliente verificado em', visitados.size, 'módulos locais')
