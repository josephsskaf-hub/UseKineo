import fs from 'node:fs'
import ts from 'typescript'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const rota=fs.readFileSync('app/api/cron/finish-stranded-renders/route.ts','utf8').replaceAll('\r','')
const trecho=rota.slice(rota.indexOf('for (let n = 0; n < 4 && Date.now() - inicioDaRodada3011'),rota.indexOf('} else await cutucarComSegunda'))
const {pedeSegundaCutucada}=createOfflineLoader()('lib/velocidade3011.ts')
async function prova(src){
  const js=ts.transpileModule('(async()=>{'+src+'})()', {compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
  async function consultas(quem, fases, tempo=0, corte=10) {
    let t=tempo
    const alvo={quem}, chamadas=[]
    await vm.runInNewContext(js,{alvo, Date:{now:()=>t},inicioDaRodada3011:0,admin:{},pessoa:{},
      podeSeguir:async()=>chamadas.length<corte,APP_URL:'',renderId:'a',userId:'a',NextRequest:class{},serviceHeaders:()=>({}),
      corpoDaCutucada:x=>x,pedeSegundaCutucada,medir:async()=>{},setTimeout:(f,ms)=>{t+=ms;f()},
      composeStatusGet:async()=>{chamadas.push(t);return fases.shift()??{phase:'processing'}}})
    return [chamadas,!!alvo.terminal,t]
  }
  const aviso='aviso_creatomate', done={phase:'done'}, p={phase:'processing'}
  assert.deepEqual(await consultas(aviso,[p,done]),[[0,2000],true,2000])
  assert.deepEqual(await consultas(aviso,[{phase:'composing'},done]),[[0,2000],true,2000])
  assert.deepEqual(await consultas(aviso,[{phase:'unknown'}]),[[0],false,0])
  assert.deepEqual(await consultas(aviso,[]),[[0,2000,6000,12000],false,12000])
  assert.deepEqual(await consultas(aviso,[{phase:'failed'}]),[[0],true,0])
  assert.deepEqual(await consultas(aviso,[],208000),[[208000],false,208000])
  assert.deepEqual(await consultas(aviso,[],0,1),[[0],false,2000])
  for(const quem of ['aba_escondida','aviso_fal','robo']) assert.deepEqual(await consultas(quem,[]),[[0],false,0])
  assert.deepEqual(await consultas('aba_escondida',[{...p,quality_review:true},done]),[[0,0],true,0])
  assert.deepEqual(await consultas(aviso,[{...p,quality_review:true},done]),[[0,2000],true,2000])
}
await prova(trecho)
for (const [de,para] of [
  ["alvo.quem === 'aviso_creatomate' && (fase", "true && (fase"],
  ["fase === 'composing'", "false"],
  ["fase === 'processing'", "fase === 'done'"],
  ['(n + 1) * 2000','2000'],['+ espera >=','+ espera >'],['n === 3','n === 2'],
  ['if (!await podeSeguir(admin, pessoa))','if (false)'],['alvo.terminal = true','alvo.terminal = false'],
]) {
  assert.ok(trecho.includes(de))
  await assert.rejects(prova(trecho.replace(de,para)),{code:'ERR_ASSERTION'},de)
}
console.log('Aviso do montador e mutantes OK')
