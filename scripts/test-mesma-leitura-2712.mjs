import assert from 'node:assert/strict'
import { naMesmaLeitura2712 as ler } from './test-support/mesma-leitura-2712.mjs'
import { semConsertos2710 } from './test-support/desfaz-consertos-2710.mjs'
import { semTrilha15s1610 } from './test-support/desfaz-trilha-15s-1610.mjs'

let chamadas = 0
const base = (i,t,f) => { chamadas++; return [i,f,t].join('|') }
function raiz(t,f) {
  assert.equal(ler(base,t,f,0), '0|a|oi\n')
  assert.equal(ler(base,t,f,0), '0|a|oi\n')
  assert.equal(chamadas,1)
  assert.equal(ler(base,t,f,1), '1|a|oi\n')
  assert.equal(ler(base,t,'b',1), '1|b|oi\n')
  assert.equal(ler(base,t.replace('\n','\r\n'),'b',1),'1|b|oi\r\n')
  assert.equal(chamadas,4)
  const outro = () => 'outra transformação'
  assert.equal(ler(outro,t,f), 'outra transformação')
  let falhas = 0
  const falha = () => { falhas++; throw Error('trecho inválido') }
  for(let n=0;n<2;n++) assert.throws(()=>ler(falha,t,f),/trecho inválido/)
  assert.equal(falhas,2)
  return 'ok'
}
assert.equal(ler(raiz,'oi\n','a'),'ok')
chamadas=0
assert.equal(ler(raiz,'oi\n','a'),'ok')
assert.throws(()=>ler((t,f)=>{ ler(base,t,f,1); throw Error('fora') },'oi','a'),/fora/)
ler(base,'oi','a',1)
assert.equal(chamadas,6)
for (const texto of ['nada\n','nada\r\n','🟡\r\nlinha\n','']) {
  // Sem marca, Consertos preserva bytes. Trilha padroniza texto misto em CRLF.
  const arquivo = 'scripts/test-mesma-leitura-2712.mjs'
  assert.equal(semConsertos2710(texto,arquivo),texto)
  const uniforme = texto.includes('\r\n') ? texto.replace(/\r?\n/g,'\r\n') : texto
  assert.equal(semTrilha15s1610(texto,arquivo),uniforme)
  assert.equal(semTrilha15s1610(uniforme,arquivo),uniforme)
}
console.log('Leitura síncrona com controles de camada, caminho, função, LF, CRLF, exceção e textos novos OK')
