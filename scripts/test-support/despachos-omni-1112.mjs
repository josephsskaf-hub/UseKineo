import ts from 'typescript'

// Só argumentos diretos dos dois envios. O pré-planejamento e a edição da
// abertura também montam objetos de opções, mas não despacham o filme.
let ultimaRota, ultimoResultado
export function despachosOmni(rota) {
  if (rota === ultimaRota) return ultimoResultado
  const fonte = ts.createSourceFile('route.ts', rota, ts.ScriptTarget.Latest, true)
  const envios = []
  function visitar(no) {
    if (ts.isCallExpression(no) && ts.isIdentifier(no.expression) &&
        no.expression.text === 'despacharOmniMultiBloco0612' && ts.isAwaitExpression(no.parent)) {
      const opcoes = no.arguments[0]
      if (!opcoes || !ts.isObjectLiteralExpression(opcoes)) return
      const campo = nome => {
        const itens = opcoes.properties.filter(p => p.name?.getText(fonte) === nome)
        if (itens.length !== 1) return null
        const p = itens[0]
        return ts.isShorthandPropertyAssignment(p) ? nome : ts.isPropertyAssignment(p) ? p.initializer.getText(fonte) : null
      }
      let alvo = no.parent
      while (ts.isConditionalExpression(alvo.parent)) alvo = alvo.parent
      const pai = alvo.parent
      const destino = ts.isVariableDeclaration(pai) ? pai.name.getText(fonte)
        : ts.isBinaryExpression(pai) && pai.operatorToken.kind === ts.SyntaxKind.EqualsToken ? pai.left.getText(fonte) : null
      envios.push({ inicio: no.getStart(fonte), destino, campo })
    }
    ts.forEachChild(no, visitar)
  }
  visitar(fonte)
  ultimaRota = rota
  ultimoResultado = envios.length === 2 && envios[0].destino === 'despachoFalaLongaAssinante0712' &&
    envios[1].destino === 'despachoMultiBloco0612' && envios[1].campo('modo') === 'viaMultiBloco0612.modoDespacho'
    ? envios : []
  return ultimoResultado
}
