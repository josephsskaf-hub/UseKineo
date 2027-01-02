// node scripts/test-espera-honesta-3012.mjs [--base] [--matrix | --visual]
import React from 'react'
import { semPedidos0101 } from './test-support/modos-historia-0101.mjs'
import { pedidoLocal } from './test-support/pedido-local-2912.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { roteiros0101, tela, pessoa, GERADOR, CLIQUE, ESCRITOR, ANALISE, FILMES, IDEIA, PRONTO, le } from './test-support/pessoa-na-tela-2712.mjs'

const local = 'app/(dashboard)/studio/create/PedidoLocal.tsx'
const origem = 'https://offline.invalid'
const roteiro = '[Pexels: A lighthouse keeper opens a letter]\nThe letter was dated tomorrow. Elias read it twice.\n\n[Pexels: Wet ink on yellow paper]\nThe ink was still wet.\n\n[Pexels: The dark lamp room at dusk]\nIt told him not to light the lamp tonight.'
const frase = 'The letter was dated tomorrow. Elias read it twice.'
const historia = frase + ' A courier had carried it across the ocean in a wooden box that floated all the way to the lighthouse without a single drop of water touching the paper inside.'
const outro = '22222222-2222-4222-8222-222222222222'
const base = process.argv.includes('--base')
const fonte = le(GERADOR)
const visual = process.argv.includes('--visual')
const antiga = execFileSync('git', ['show', '2b2208f7e:' + GERADOR], {encoding:'utf8',maxBuffer:4e6}).replaceAll('\r','')
const adiar = () => Promise.withResolvers()
const ler = t => t.texto(t.acha((_, tipo) => tipo === 'main')[0])
const trecho = t => t.texto(t.classe('fa-dele'))
const fechar = async t => {
  // A análise da revisão usa setTimeout(0). Esvaziar essa fila antes de trocar o fetch da aba.
  await new Promise(resolve=>setTimeout(resolve,0))
  // Não deixar a confirmação pendente disparar outra tentativa na aba do próximo cenário.
  t.encerrarAnalise?.()
  await t.assenta()
  t.fala()
  await t.aba.desmontar()
}

function pedido(engine, duration, extra) {
  const a = abrir()
  const link = a.m('lib/growth/studioSimples').pedidoDoStudioSimples({
    motor: engine, texto: IDEIA, duracao: duration, formato:'9:16', lingua:'en',
    palavraPorPalavra:false, campanha:'create_film', publicFilm:true,
  })
  const url = new URL(link, origem)
  for (const [k,v] of Object.entries(extra)) url.searchParams.set(k,v)
  const draft = {text:IDEIA, duration, engine, language:'en', verbatim:false, aspect:'9:16', dialogue:null}
  const path = a.m('lib/create/pedidoNaAba2912').sendFilmRequest('u1', draft, url.pathname + url.search)
  assert.ok(path)
  a.log.sessao.set(CLIQUE, JSON.stringify({t:Date.now(),prompt:IDEIA,engine}))
  return { path, id:new URL(path, origem).searchParams.get('pedido'), memoria:a.log.sessao, link:url.pathname+url.search }
}

async function abrirFilme({conta='assinante', engine='seedance', direto=false, extra={}, troca, outra=false, duration=30, pedidoEditor}={}) {
  const o = pedidoEditor ?? pedido(engine,duration,extra)
  const analise = adiar(), envio = adiar(), lista = adiar()
  const k1 = ['antigo','casa'].includes(conta), pago = !['nova','gratis'].includes(conta)
  const props = { initialUserId:'u1', fluxoA:true, seedance15:true, kineo1Visible:k1, initialViralPrompt:'', initialChipSeed:.5 }
  const servidor = (p,b,url) => {
    if (p.endsWith('/credits')) return [{credits:150, plan:pago?'basic':'free', hasPaid:pago, isStarter:false, isCreator:pago,
      isStudio:false, filmsDelivered:conta==='nova'?0:2, trialActive:!pago, seedance15:true, kineo1:k1, entitlementsResolved:true, entitlementTier:pago?'creator':'free'}]
    if (p===ESCRITOR) return [{script:roteiro,language:'en'}]
    if (p===ANALISE) return analise.promise
    if (p==='/api/compose/active') {
      const id = new URL(url,origem).searchParams.get('generationId')
      return [id ? {state:'rendering',generation_id:id,starting:false} : {state:'none'}]
    }
    if (p==='/api/generate-broll-plan') return [{globalStyle:'film',scenes:[{sceneNumber:1,brollPrompt:'light',shotType:'wide'}]}]
    if (p===FILMES) return envio.promise
    if (p==='/api/renders/in-flight') return lista.promise
    if (p==='/api/cinematic-clip-status') return [{allDone:false,clips:[]}]
  }
  const change = troca ?? (base ? ['base',GERADOR,fonte,antiga] : null)
  const montar = (memoria, url) => tela(pessoa(150),direto?GERADOR:local,direto?props:{...props,id:o.id},url,servidor,change,memoria)
  const t = await montar(o.memoria,direto?o.link:o.path)
  globalThis.requestAnimationFrame = window.requestAnimationFrame
  return Object.assign(t, {
    encerrarAnalise: () => analise.resolve([{error:'fim do cenário'},400]),
    confirmar: async () => {
      await t.ate(()=>t.botao(/create my film/i),'revisão')
      await t.clica(t.botao(/create my film/i))
      assert.equal(t.de(ANALISE).length,1)
    },
    enviar: async () => {
      analise.resolve([{title:historia, summary:'A letter', niche:'mystery',scenePlan:['a','b'],hook:PRONTO,voiceover_script:PRONTO,scenes:[{voiceover:PRONTO}],hashtags:[]}])
      await t.ate(()=>t.de(FILMES).length,'envio')
      const id = t.de(FILMES)[0].generationId
      lista.resolve([{films:(outra?[id,outro]:[id]).map(id=>({id,started_at:new Date().toISOString(),stage:'scenes'}))}])
      await t.assenta()
      return id
    },
    aceitar: async (id,texto) => {
      envio.resolve([{generationId:id,quality:'cinematic_ai',fal_request_ids:['a','b'],scene_captions:[texto,'The ending'],voiceover_script:historia}])
      await t.assenta()
    },
    voltar: async () => {
      const url = location.pathname+location.search, memoria = new Map(t.aba.log.sessao)
      await fechar(t)
      return montar(memoria,url)
    },
  })
}
async function prova(n,troca,outra=false,texto=historia,esperado=frase) {
  let t = await abrirFilme({conta:n===1?'casa':'assinante',troca,outra})
  try {
    if (n===1) {
      assert.deepEqual(roteiros0101(t).map(b=>[b.engine,b.targetSeconds]),[['cinematic_ai',30]],'motor do roteiro')
      return
    }
    await t.confirmar()
    if (n===2) {
      assert.match(ler(t),/Step 3 of 4 · Filming.*Preparing your scenes.*Keep this tab open until we confirm your film request/,'etapa da confirmação')
      assert.doesNotMatch(ler(t)+document.title,/Writing your script|You review|Nothing is charged|Directing your film|Step 2/i)
    }
    const id = await t.enviar()
    if (n===3) {
      assert.deepEqual(t.acha(p=>p['data-outros-em-voo']).map(n=>n.props['data-outros-em-voo']),outra?[1]:[],'excluir a própria geração')
    }
    await t.aceitar(id,texto)
    const antes = trecho(t)
    if (n===4) {
      assert.equal(antes,texto ? '“'+esperado+'”' : esperado,'corte da história')
      assert.equal(t.classe('fa-dele').props.dir,'auto')
      assert.doesNotMatch(antes,/\uFFFD/)
    }
    if (n===5) {
      assert.ok(antes.includes(frase),'história ao vivo')
      const receipt = t.aba.m('lib/create/pedidoNaAba2912')
      const pedido = t.de(FILMES)[0].studio_order
      receipt.saveFilmExcerpt?.('u2',pedido,id,'Not this account')
      receipt.saveFilmExcerpt?.('u1',pedido,outro,'Not this film')
      assert.equal(receipt.submittedRequest('u1',pedido)?.excerpt,undefined)
      t = await t.voltar()
      assert.equal(trecho(t),antes,'mesma história depois de recarregar')
      assert.equal(t.de(FILMES).length+roteiros0101(t).length,0)
      assert.doesNotMatch(ler(t),/Generating AI clips/)
    }
  } finally { await fechar(t) }
}

const entradas = ['aba','url','login','pagamento','rascunho','episodio','claude','chatgpt']
async function editor(entrada) {
  const a = abrir({conta:()=> 'u1'})
  const draft = {text:IDEIA,duration:30,engine:'seedance',language:'en',verbatim:false,aspect:'9:16',dialogue:null}
  const editor = a.m('lib/create/publicEditor'), biblioteca = a.m('lib/create/libraryFilmDraft')
  let q = {prompt:IDEIA, engine:'seedance',duration:'30',script_mode:'ai'}
  if (entrada==='login') q = Object.fromEntries(editor.saveGuestFilmDraft(draft,sessionStorage))
  if (entrada==='pagamento') {
    q = {checkout_return:crypto.randomUUID()}
    assert.ok(biblioteca.leaveFilmForLibrary('u1',{...draft,retomadaPaga:true},q.checkout_return))
  }
  if (entrada==='rascunho') {
    q={}
    assert.ok(biblioteca.leaveFilmForLibrary('u1',draft))
  }
  if (entrada==='episodio') Object.assign(q,{series:'1',continuation_source:'next_episode_button',series_parent:outro})
  if (entrada==='chatgpt') Object.assign(q,{chatgpt_quickstart:'idea',intent_campaign:'chatgpt_quickstart_v6'})
  if (entrada==='claude') Object.assign(q,{utm_source:'claude',voice_mode:'narrator'})
  window.location = new URL('/create/film?'+new URLSearchParams(q),origem)
  const entry = editor.filmEntry(q,false,true)
  entry.origem = a.m('lib/create/chegadaNaTelaNova2412').chegadaNaTelaNova(q).origem
  await a.montar(React.createElement(a.m('components/create/StudioNaMoldura').default,{
    showFilmStyle:true,caixaNova:true,fluxoA:true,entry,motor:'seedance',campanha:q.intent_campaign??'create_film',ideiaInicial:entry.text,
  }))
  assert.equal(a.um(p=>p.id==='cx-ideia',entrada).props.value,IDEIA)
  await a.clicar(p=>p['data-testid']==='studio-simple-generate',entrada)
  const {url,id,query} = pedidoLocal(a,0,'u1')
  assert.equal(query.get('engine'),'seedance')
  const memoria = new Map(a.log.sessao)
  await a.desmontar()
  return {path:url.pathname+url.search,id,memoria,duration:Number(query.get('duration'))}
}

// Guarda o body antes do JSON.parse do servidor simulado. Exercita também os três
// serializadores no estado da tela, mesmo quando a entrada pula a escrita (Kling 4).
function observar(original) {
  const marca = '  const opcoesDeDuracao ='
  const envio = 'async function fetchResilienteSemDinheiro(url: string, init: RequestInit): Promise<Response> {'
  const corpos = [...original.matchAll(/fetchResilienteSemDinheiro\('\/api\/generate-script', \{[\s\S]*?body: (JSON\.stringify\(\{[\s\S]*?\}\)),\s*\}\),/g)].map(m=>m[1])
  assert.equal(corpos.length,3)
  const instrumentado = original.replace(envio, envio + `
    if (url === '/api/generate-script') window.enviados.push(init.body)
  `).replace(marca, () => `
    window.enviados ??= []
    window.primeiroMotor ??= [mode,aiEngine,quality]
    window.corpos = (rawSource, duracaoPedida) => {
      const ideia = rawSource, alvo = {targetSeconds:duracaoPedida}
      const falaGratis = {texto:rawSource,segundos:15,fala:{palavrasQueCabem:28}}
      const alvoAnalise = duracaoPedida, opts = {scriptModeOverride:'ai'}, modoDoTextoNoCurto = null
      return [${corpos.join(',\n')}]
    }
  ` + marca)
  const fechado = semPedidos0101()
  const chaves = ['lib/cinematic/estiloNoTexto0101.ts','lib/pedidoVisual0101.ts'].map(f=>['base',f,le(f),fechado(f,le(f))])
  return [['corpos do roteiro',GERADOR,fonte,instrumentado],...chaves]
}

async function matriz() {
  const antes = observar(antiga), depois = observar(fonte)
  for (const entrada of [...entradas,'fast','hollywood']) {
    const pedidoEditor = entradas.slice(2).includes(entrada) ? await editor(entrada) : null
    const engine = entradas.includes(entrada)?'seedance':entrada
    const duration = pedidoEditor?.duration ?? (engine==='seedance'?30:60)
    const linha = []
    for (const conta of ['nova','gratis','assinante','antigo','casa']) {
      const k1 = ['antigo','casa'].includes(conta)
      const fast = engine==='fast' && k1
      const pula = fast || engine==='hollywood'
      const caso = entrada+' '+conta
      async function medir(troca) {
        const memoria = pedidoEditor && {...pedidoEditor, memoria:new Map(pedidoEditor.memoria)}
        const t = await abrirFilme({conta,engine,direto:entrada==='url'||engine!=='seedance',duration,pedidoEditor:memoria,troca})
        try {
          const modo = (troca===antes ? k1 : fast) ? 'fast' : 'cinematic_ai'
          assert.deepEqual(window.primeiroMotor,[modo,troca===depois && engine==='hollywood'?'hollywood':'seedance',modo],caso)
          assert.deepEqual(roteiros0101(t).map(p=>[p.engine,p.targetSeconds]),pula?[]:[[modo,duration]],caso)
          assert.equal(window.enviados.length,pula?0:1,caso)
          // A revisão atual antecipa uma análise do roteiro. A base esperava o clique.
          const antecipada = troca===depois && !pula
          if (antecipada) await new Promise(resolve=>setTimeout(resolve,0))
          assert.equal(t.de(ANALISE).length,pula||antecipada?1:0,caso)
          if (antecipada) {
            assert.equal(t.de(ANALISE)[0].duration,duration,caso)
            assert.ok(t.de(ANALISE)[0].prompt.includes('lighthouse keeper'),caso)
            assert.equal(t.de(FILMES).length,0,caso)
          }
          const fase = t.aba.log.events.find(([k])=>k==='analyze_idea_clicked')
          assert.equal(fase?.[1].mode,fast?'fast':'cinematic_ai',caso)
          const corpos = window.corpos('Café "azul"\n東京',duration)
          const [zero,curta,principal] = corpos.map(b=>JSON.parse(b))
          assert.equal(zero.forceAuthoring,true)
          assert.equal(curta.shorten_to_words,28)
          assert.equal(principal.targetSeconds,duration)
          assert.deepEqual([zero.engine,curta.engine,principal.engine],[modo,modo,modo],caso)
          return {motor:pula?'—':modo, bytes:[...corpos,...window.enviados]}
        } finally { await fechar(t) }
      }
      const inicial = await medir(antes)
      if (base) { linha.push(inicial.motor); continue }
      const final = await medir(depois)
      for (const [i,corpo] of inicial.bytes.entries()) {
        let esperado = k1 && !fast ? corpo.replace('"engine":"fast"','"engine":"cinematic_ai"') : corpo
        // O episódio preserva a câmera do filme anterior no pedido principal e no envio.
        if (entrada==='episodio' && i>=2) esperado=esperado.slice(0,-1)+',"sem_movimento_0101":true}'
        assert.deepEqual(Buffer.from(final.bytes[i]),Buffer.from(esperado),caso+' '+['zero','encurtar','principal','envio'][i])
      }
      linha.push(inicial.motor+' → '+final.motor)
    }
    console.log(entrada,duration,linha.join(' | '))
  }
}
const motivos = ['','motor do roteiro','etapa da confirmação','excluir a própria geração','corte da história','mesma história depois de recarregar']
const rejeita = n => e=>e.code==='ERR_ASSERTION' && motivos[n]===e.message.split('\n')[0]
async function contraprovas() {
  const mutantes = [
    [1, "useState<Quality>(initialMode)", "useState<Quality>(kineo1NaMontagem ? 'fast' : 'cinematic_ai')"],
    [2, 'const preparingScenes = confirmouNaRevisaoRef.current > 0', 'const preparingScenes = false'],
    [2, 'preparingScenes ? filmSubmissionNotice(capacityLocale, true).note', "preparingScenes ? 'Preparing your scenes'"],
    [3, 'Boolean(currentFilmId), currentFilmId)', 'Boolean(currentFilmId), generationId)'],
    [4, 'trechoDaEspera(sceneText, language)', 'sceneText.slice(0, 120)'],
    [5, 'returningFilm ? submitted?.excerpt : excerpt', 'excerpt'],
  ]
  for (const [n,de,para] of mutantes) {
    await assert.rejects(prova(n,[motivos[n],GERADOR,de,para]),rejeita(n))
    console.log('mutante eliminado',n)
  }
  await prova(3,null,true)
  await prova(4,null,false,historia.slice(0,120))
  await prova(4,null,false,'')
  await prova(5,null,false,'')
  const a = abrir()
  for (const lang of ['es','fr','de','it','nl','pl','ru','he','pt']) {
    const dict=a.m('lib/ui/interface/'+(['pt','he'].includes(lang)?'':'mais/')+lang).DICT
    for(const key of ['Preparing your scenes']) {
      assert.ok(dict[key]?.trim() && dict[key]!==key,lang+' '+key)
    }
  }
  for(const [texto,fim] of [
    ['月が昇った。'+'図書館で静かに本を読む'.repeat(18),'月が昇った。'],
    ['لماذا عاد؟ '+'عاد البحّار إلى البيت '.repeat(15),'لماذا عاد؟'],
    ['lighthouse '.repeat(18),'lighthouse '.repeat(10).trim()+'…'],
    ['東京'.repeat(90),'東京'.repeat(59)+'…'],
    ['שלום '.repeat(40),'שלום '.repeat(24).trim()+'…'],
  ]) await prova(4,null,false,texto,fim)
  console.log('outra geração, legenda no limite, palavras, japonês e RTL ok')
}

try {
  if (visual) {
    const {comparar} = await import('./test-support/espera-honesta-3012.mjs')
    await comparar(abrirFilme,['antes',GERADOR,fonte,antiga],historia.slice(0,120))
  } else if (process.argv.includes('--matrix')) await matriz()
  else {
    for (let n=1;n<=5;n++) {
      if (base) await assert.rejects(prova(n),rejeita(n))
      else await prova(n)
      console.log(n,base?'falhou como esperado na base':'ok')
    }
    if (!base) {
      await contraprovas()
      await matriz()
    }
  }
} catch(e) {process.stderr.write(e.stack+'\n');process.exitCode=1}
process.exit(process.exitCode??0)
