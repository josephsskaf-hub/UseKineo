// A tela inteira, com as respostas das rotas fornecidas pelo simulador.
import assert from 'node:assert/strict'
import { pessoa, tela, GERADOR, FILMES } from './pessoa-na-tela-2712.mjs'

export async function geradorComHistoria(historia) {
  const alvo = "  if (entryView !== 'render') {"
  const entrada = ['entrar na espera', GERADOR, alvo, `
  window.entrarNaEspera = (id, fase) => {
    generationAttemptRef.current = id
    resumedRenderRef.current = fase === 'composing'
    setMode('cinematic_ai')
    setGenerationId(id)
    setFalRequestIds(['cena'])
    setRenderId(fase === 'composing' ? 'montagem' : null)
    setPhase(fase)
  }
  window.filmePronto = () => {
    setFinalVideoUrl('/teste.mp4')
    setPublicVideoId('teste')
    setPhase('done')
  }
${alvo}`]
  const fotos = '/api/film-preview/first'
  const servidor = c => c === fotos ? [{ fotos:[], fora:[], historia }] : c === '/api/cinematic-clip-status' ? [{allDone:false,clips:[]}] : null
  const t = await tela(pessoa(150),GERADOR,{initialUserId:'u1',initialViralPrompt:'The last train', initialChipSeed:.5, fluxoA:true, seedance15:true},
    '/studio/create?engine=seedance&duration=15', servidor,entrada)
  const audio = () => t.acha((p,tipo)=>tipo==='audio' && p.src===historia.url)
  const video = () => t.acha((p,tipo)=>tipo==='video' && p.src==='/teste.mp4')
  globalThis.requestAnimationFrame = f => setTimeout(f,10)
  globalThis.cancelAnimationFrame = clearTimeout
  try {
    window.entrarNaEspera(historia.geracao,'composing')
    await t.assenta()
    await t.ate(()=>audio().length===1,'voltou à montagem e encontrou a voz')
    assert.equal(t.de(fotos).length,1)
    assert.ok(t.botao(/^Hear your story$/))
    window.entrarNaEspera('outra-geracao','fal_polling')
    await t.assenta()
    assert.equal(audio().length,0)
    window.entrarNaEspera(historia.geracao,'fal_polling')
    await t.assenta()
    await t.clica(t.botao(/^Hear your story$/))
    window.filmePronto()
    await t.assenta()
    assert.equal(audio().length,1)
    assert.equal(video().length,0)
    assert.ok(t.botao(/^Watch it$/))
    t.aba.m('react-dom').flushSync=f=>f()
    await t.clica(t.botao(/^Watch it$/))
    assert.equal(audio().length,0)
    assert.equal(video().length,1)
    assert.equal(t.de(FILMES).length,0)
    assert.equal(t.de('/api/compose').length,0)
    console.log('GenerateClient: retomada, troca de geração e escolha do filme pronto OK')
  } finally {
    t.fala()
    await t.aba.desmontar()
  }
}
