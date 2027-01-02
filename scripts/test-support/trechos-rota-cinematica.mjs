import assert from 'node:assert/strict'

// Nos testes de ordem, leia cada corpo no ponto em que a rota o chama.
export function trechosDaRota(fonte) {
  const texto = fonte.replace(/\r\n/g, '\n')
  const inicio = texto.indexOf('\ntype ContextoVisual = {')
  assert.ok(inicio > 0, 'Funções da rota cinematográfica')
  let rota = texto.slice(0, inicio)
  for (const nome of [
    'prepararElencoDoPedido', 'montarCenasDoRoteiro',
    'aplicarElencoNosPlanos', 'ajustarDetalhesDosPlanos',
  ]) {
    const assinatura = texto.indexOf('function ' + nome + '({\n')
    const de = texto.indexOf(') {\n', assinatura) + 4
    const ate = texto.indexOf('\n}', de)
    const chamada = (nome === 'ajustarDetalhesDosPlanos' ? '= ' : '= await ') + nome + '({\n'
    const pos = rota.indexOf(chamada)
    const fim = rota.indexOf('\n    })', pos)
    assert.ok(assinatura > inicio && de > assinatura && ate > de, nome)
    assert.ok(pos > 0 && fim > pos && pos === rota.lastIndexOf(chamada), chamada)
    const corpo = texto.slice(de, ate).replace(/^  /gm, '    ')
    rota = rota.slice(0, fim + 7) + '\n' + corpo + rota.slice(fim + 7)
  }
  return rota
}
