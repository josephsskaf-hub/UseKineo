// Offline. PLAYWRIGHT_CORE e ESBUILD podem apontar para instalações locais.
// --antes lê os cinco arquivos originais sem trocar a árvore. --letras imprime cada evento.
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { relative } from 'node:path'
import assert from 'node:assert/strict'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const esbuild = require(process.env.ESBUILD || 'esbuild')
const antes = process.argv.includes('--antes')
const frase = 'My grandmother kept a small blue notebook in the kitchen and nobody was ever allowed to open it until last winter.'
const mutantes = {
  Film: ['components/fluxoA/FilmeNoFluxo.tsx', 'if (erroLogin) setErroLogin(false)', 'setErroLogin(false)'],
  Cartoon: ['components/kidsCartoon/KidsCartoonTemplate.tsx', 'if (planChoice !== null) setPlanChoice(null)', 'setPlanChoice(null)'],
  Studio: ['app/(dashboard)/studio/StudioClient.tsx', "if (clipDesvio === 'venda') setClipDesvio(null)", "setClipDesvio(d => d === 'venda' ? null : d)"],
  Personagem: ['components/create/AccountDrafts.tsx', "if (message) show('')", "show('')"],
  Volta: ['components/studio/StudioSimples.tsx', 'if (signupStep !== null) setSignupStep(null)', 'setSignupStep(null)'],
  Series: ['components/temporada/TemporadaCriar.tsx', 'if (guardada !== g.guardou) setGuardada(g.guardou)', 'setGuardada(g.guardou)'],
  Roteiro: ['components/fluxoA/Palco.tsx', 'if (frente > 0 && frente >= total) setFrente(0)', 'useEffect(() => { setFrente(f => f < total ? f : 0) }, [total])'],
}
const mocks = {
  'next/navigation': `const router={push(){},replace(){},prefetch(){},refresh(){}}
    const params=new URLSearchParams(location.search)
    export const useRouter=()=>router,usePathname=()=>location.pathname,useSearchParams=()=>params`,
  'next/link': "export default 'a'",
  'next/image': "export default 'img'",
  '@/lib/supabase/client': `const db={
    auth:{getUser:async()=>({data:{user:window.caso==='Visitante'?null:{id:'pessoa-teste'}}})},
    channel:()=>({on(){return this},subscribe(){return this}}), removeChannel(){},
    from(){return new Proxy({}, {get:(o,k)=>k==='then'?resolve=>resolve({data:[],error:null}):()=>this.from()})}}
    export const createClient=()=>db`,
}

async function pacote(mutar) {
  const fontes = new Map()
  for (const [caso, [file, de, para]] of Object.entries(mutantes)) {
    if (antes) fontes.set(file, execFileSync('git', ['show', '32e6872e9:' + file], { encoding:'utf8' }))
    else if (mutar) {
      const original = readFileSync(file, 'utf8')
      assert.equal(original.split(de).length, 2, file)
      // Cada mutante só entra na sua tela. A variante de Cartas substitui um hook
      // durante toda a montagem, inclusive antes de começar a contar as letras.
      fontes.set(file, original.replace(de, "if (window.caso === '" + caso + "') { " + para + " } else { " + de + " }"))
    }
  }
  const result = await esbuild.build({
    entryPoints:['scripts/test-support/letra-perdida-3012.jsx'], bundle:true, write:false, jsx:'automatic',
    loader:{'.css':'empty','.module.css':'empty'},
    alias:{ react:'next/dist/compiled/react', 'react-dom':'next/dist/compiled/react-dom' },
    define:{'process.env.NODE_ENV':'"production"', 'process.env':'{}'},
    plugins:[{name:'offline', setup(build) {
      build.onResolve({filter:/^(next\/|@\/lib\/supabase\/client$)/}, ({path}) => mocks[path] ? {path,namespace:'mock'} : null)
      build.onLoad({filter:/.*/,namespace:'mock'}, ({path}) => ({contents:mocks[path]}))
      build.onLoad({filter:/\.tsx$/}, ({path}) => {
        const contents = fontes.get(relative('.', path).replaceAll('\\','/'))
        if (contents) return { contents, loader:'tsx' }
      })
    }}],
  })
  return result.outputFiles[0].text
}

const casos = {
  Film:'Film', Cartoon:'Cartoon', Studio:'Studio', Editar:'Studio', Roteiro:'Cartoon', MaisFilm:'Film',
  MaisCartoon:'Cartoon', Episodio:'Film', Personagem:'Cartoon', Clip:'Clip', Ads:'Ads', Image:'Image',
  Simples:'Simples', Recreate:'Recreate', Visitante:'Film', Volta:'Film', Series:'Series',
}

async function preparar(page, caso, tipo) {
  const caminho = {Studio:'studio', Simples:'studio', Recreate:'recreate'}[tipo] ?? 'create/' + tipo.toLowerCase()
  const query = caso === 'Editar' ? '?avancado=1&episode_review=d6190ff0-4a43-4fd7-9d63-6a27cd1ab457' : ''
  await page.goto('https://offline.invalid/' + caminho + query)
  await page.evaluate(({tipo, caso}) => {
    Object.assign(window, {tipo, caso})
    // O Profiler comum fica desligado no build de produção.
    window.addEventListener('error', e => { if (window.letra) window.letra.erro = e.message })
    window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
      supportsFiber:true, inject:()=>1, onCommitFiberRoot() { if (window.letra) window.letra.commits++ },
    }
    window.fetch = async url => Response.json(url === '/api/kids-cartoon/story' ? {script:'A fox runs home.'}
      : String(url).includes('credits') ? {balance:200, credits:200, plan:'pro', has_paid:true, hasPaid:true}
        : {catalog:[], videos:[], items:[]})
  }, {tipo,caso})
  await page.addScriptTag({url:'/editor.js'})
  await page.waitForSelector('textarea:not([readonly])', {state:'attached'})
  const assentar = () => page.evaluate(async () => { for (let i=0; i<6; i++) await new Promise(requestAnimationFrame) })
  await assentar()
  if (caso.startsWith('Mais')) {
    await page.locator('.fa-mais-ideias').click()
    await page.locator('dialog .fa-ideias-grade button').first().click()
    assert.ok(await page.locator('#cx-ideia').inputValue())
  }
  if (caso === 'Episodio') await page.locator('[aria-controls="cx-ideia"]').first().click()
  if (caso === 'Editar') await page.getByRole('button',{name:'Edit script'}).click()
  if (caso === 'Personagem') {
    await page.locator('[data-cx-chip="mais"]').click()
    await page.locator('.own-lead summary').click()
    await page.locator('[data-own=name]').fill('Fox')
    await page.locator('[data-own=look]').fill('A red coat')
  }
  if (caso === 'Roteiro') {
    await page.locator('#cx-ideia').fill('A fox runs home.')
    await page.locator('[data-testid="fluxo-ideia-segue"]').click()
    await page.waitForSelector('[data-kids-story]')
  }
  if (tipo === 'Recreate') await page.locator('#rc-prompt').evaluate(b => { b.closest('details').open = true })
  await assentar()
}

// Uma só tarefa do navegador. O DOM produz os eventos input, inclusive o desfazer nativo.
// Colagem sintética não tem a ação padrão do SO. Insira o bloco se onPaste não o consumiu.
function digitar({texto, editar}) {
  const selector = {Personagem:'[data-own=story]', Ads:'textarea[maxlength="1200"]', Roteiro:'[data-kids-story]'}[caso] ?? 'textarea:not([readonly])'
  const box = document.querySelector(selector)
  box.focus()
  box.select()
  const rows = []
  let esperado = ''
  function acao(tecla, proximo, executar) {
    const row = window.letra = {tecla, commits:0, sets:[], erro:''}
    const anterior = box.value
    executar()
    esperado = proximo
    row.perdeu = box.value === anterior
    row.ok = box.isConnected && box.value === esperado
    rows.push(row)
  }
  const inserir = v => document.execCommand('insertText', false, v)
  for (const char of texto) {
    acao(char, esperado + char, () => inserir(char))
    if (editar && rows.length === 150) {
      const salvo = esperado
      acao('apagar', salvo.slice(0,-1), () => document.execCommand('delete'))
      const semUltima = esperado
      box.setSelectionRange(2,5)
      acao('colar', esperado.slice(0,2) + 'azul' + esperado.slice(5), () => {
        const clipboardData = new DataTransfer()
        clipboardData.setData('text/plain','azul')
        if (box.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData}))) inserir('azul')
      })
      acao('desfazer', semUltima, () => document.execCommand('undo'))
      box.setSelectionRange(esperado.length,esperado.length)
      acao('repor', salvo, () => inserir(salvo.at(-1)))
    }
  }
  window.letra = null
  const gravado = window.rascunho() === esperado
  return {rows, gravado, versao:window.versao, final:box.value}
}

function verificar({rows, final, gravado, versao}, caso, texto, erros) {
  assert.match(versao, /canary/)
  const falhas = []
  rows.forEach(({tecla, commits, sets, ok, erro}, i) => {
    // A primeira edição do episódio troca o resumo pelo baralho e fecha o editor do resumo.
    const transicao = (caso === 'Episodio' && i === 0 && sets.every(s => /setLivre\(|setAberto\(null\)/.test(s))) ||
      // A primeira letra de quem volta do cadastro desiste do envio automático.
      (caso === 'Volta' && i === 0 && sets.every(s => /setSignupStep\(null\)/.test(s))) ||
      // A segunda gravação relê as escolhas guardadas e as adota uma vez; da terceira letra em diante, nada.
      (caso === 'Series' && i === 1 && sets.every(s => /^set(?:Ideia|E|Temporada|FeitaCom|Origem)\(/.test(s)))
    if (commits !== 1 || !ok || erro || (sets.length && !transicao)) falhas.push({i:i+1, tecla, commits, sets, ok, erro})
  })
  assert.equal(falhas.length, 0, caso + ' ' + JSON.stringify(falhas.slice(0,3)))
  assert.equal(final, texto, caso)
  assert.deepEqual(erros, [], caso)
  if (['Film','Cartoon','MaisFilm','MaisCartoon','Episodio','Editar','Volta'].includes(caso)) assert.ok(gravado, caso + ' última letra')
}

async function executar(browser, mutar) {
  const code = await pacote(mutar)
  const lines = code.split('\n')
  for (const [caso, tipo] of Object.entries(casos)) {
    if (mutar && !mutantes[caso]) continue
    const ctx = await browser.newContext({offline:true, serviceWorkers:'block', locale:process.env.LINGUA_DA_PROVA || 'en-US'})
    const page = await ctx.newPage()
    page.setDefaultTimeout(6000)
    const erros = []
    page.on('pageerror', e => erros.push(e.message))
    await ctx.route('**/*', r => {
      if (r.request().url() === 'https://offline.invalid/editor.js') return r.fulfill({contentType:'application/javascript',body:code})
      if (r.request().isNavigationRequest()) return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><div id="app"></div>'})
      return r.abort()
    })
    await preparar(page, caso, tipo)
    const texto = antes ? frase : (frase + ' ').repeat(3).slice(0, mutar ? 120 : 300)
    const dados = await page.evaluate(digitar, {texto, editar:!antes && !mutar})
    for (const row of dados.rows) {
      row.sets = row.sets.map(s => lines[Number(s.match(/editor.js:(\d+)/)?.[1])-1]?.trim() || s)
    }
    if (process.argv.includes('--letras')) console.table(dados.rows)
    const perdas = dados.rows.flatMap((r,i) => r.perdeu ? [i+1] : [])
    const commits = dados.rows.reduce((sum,r) => sum+r.commits,0)
    const sets = dados.rows.flatMap(r => r.sets)
    const profundidade = dados.rows.filter(r => r.erro.includes('#185')).length
    console.log(mutar ? 'mutante' : antes ? 'base' : 'atual', caso, { commits, efeitos:sets.length, perdas, profundidade, origem:[...new Set(sets)] })
    if (mutar) {
      assert.ok(caso === 'Roteiro' ? sets.some(s => s.includes('setFrente')) : sets.length > 50, caso)
      assert.throws(() => verificar(dados, caso, texto, erros), /"sets"/)
    } else if (!antes) {
      verificar(dados, caso, texto, erros)
      if (caso === 'Film' || caso === 'Cartoon') {
        await preparar(page, caso, tipo)
        assert.equal(await page.locator('#cx-ideia').inputValue(), texto, caso + ' ao recarregar')
      }
      if (caso === 'Roteiro') {
        const cartas = page.locator('.fa-cartas .fa-carta')
        await cartas.nth(1).click()
        const campo = page.locator('[data-kids-story]')
        await campo.fill('One. Two.')
        assert.ok(await cartas.nth(1).evaluate(el => el.hasAttribute('data-frente')))
        await campo.fill('One.')
        await campo.fill('One. Two.')
        assert.ok(await cartas.first().evaluate(el => el.hasAttribute('data-frente')))
      }
    }
    await ctx.close()
  }
}
const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'msedge', headless:true,
  args:['--disable-background-networking','--disable-gpu','--host-resolver-rules=MAP * ~NOTFOUND']})
try {
  await executar(browser, false)
  if (!antes) await executar(browser, true)
} finally { await browser.close() }
