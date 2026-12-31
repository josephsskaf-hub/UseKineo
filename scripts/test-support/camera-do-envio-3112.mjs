import assert from 'node:assert/strict'

// O envio lê as opções de câmera calculadas no começo da rota. Executar o mesmo
// trecho com a conta e o corpo do caso evita simular a decisão com booleanos fixos.
export function cameraDoEnvio3112(rota, load) {
  const inicio = rota.indexOf('    const formato3112 = body as')
  const fim = rota.indexOf('    if (movimento3112 && formato3112.voice_mode', inicio)
  assert.ok(inicio > 0 && fim > inicio, 'opções da câmera antes do envio')
  const { vertical3112, conversaComMovimento3112, contraplano3112 } = load('@/lib/cinematic/conversaComMovimento3112.ts')
  const { cameraAmbiente3112 } = load('@/lib/cinematic/cameraAmbiente3112.ts')
  const { isDryRunAccount } = load('@/lib/cinematic/classicDryRun.ts')
  const { contaDaCasaExata: contaDaCasaExata2511 } = load('@/lib/internalAccounts.ts')
  return { codigo: rota.slice(inicio, fim), escopo: {
    vertical3112, conversaComMovimento3112, contraplano3112, cameraAmbiente3112, isDryRunAccount, contaDaCasaExata2511,
  } }
}
