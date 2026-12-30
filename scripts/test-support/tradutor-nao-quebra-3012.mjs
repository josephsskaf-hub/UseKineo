// Edge local, React DOM de produção, respostas em memória, sem servidor nem conta real.
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { relative } from 'node:path'
import { createOfflineLoader } from './offline-ts-loader.mjs'
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const esbuild = require(process.env.ESBUILD_MODULE || 'esbuild')
const load = createOfflineLoader()
const { SELECT_IDEA } = load('lib/create/selectIdea.ts')
const { TRADUTOR_2912, TRADUTOR_2912_LIGADO } = load('lib/tradutor2912.ts')
const recusa = load('lib/create/dialogoIndisponivel.ts').razaoDaTela2412('lingua')
const mocks = {
  'next/link': 'export default "a"',
  'next/image': 'export default "img"',
  'next/navigation': 'const router={push:u=>location.assign(u),replace:u=>location.replace(u),prefetch(){},refresh(){}};const q=new URLSearchParams(location.search);export const useRouter=()=>router,usePathname=()=>location.pathname,useSearchParams=()=>q,useParams=()=>({})',
  '@/lib/supabase/client': `const user=location.pathname==='/signup'?null:{id:'u1',email:'user@example.test'}
    const client={channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},auth:{getUser:async()=>({data:{user}}),getSession:async()=>({data:{session:user&&{user}}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
      from:()=>new Proxy({}, {get:(_,p,r)=>p==='then'?f=>f({data:null}):()=>r})}
    export const createClient=()=>client`,
}
const entry = `import React from 'react'
import {createRoot} from 'react-dom/client'
import Site,{InterfaceLanguageProvider,ConsentManager} from './components/SiteClient'
import { AccountActorContext } from './components/AccountActorContext'
import { buildFreeTierOffer } from './lib/freeTierOffer'
import Film from './components/create/StudioNaMoldura'
import {filmEntry} from './lib/create/publicEditor'
import Studio from './app/(dashboard)/studio/create/PedidoLocal'
import Library from './app/(dashboard)/library/LibraryClient'
import Pricing from './app/pricing/PricingClient'
import Signup from './app/(auth)/signup/page'
import Recovery from './app/error'
class Boundary extends React.Component {
  state={}
  static getDerivedStateFromError(error){return {error}}
  componentDidCatch(e){console.log('BOUNDARY:'+e.name)}
  render(){return this.state.error?<Recovery error={this.state.error} reset={()=>this.setState({error:null})}/>:this.props.children}
}
const q=new URLSearchParams(location.search)
const choices=new URLSearchParams(decodeURIComponent(document.cookie.split('; ').find(c=>c.startsWith('kineo_route_'+q.get('pedido')+'='))?.split('=')[1]||''))
const page={
 '/create/film':<Film campanha="" motor="seedance" caixaNova fluxoA showFilmStyle entry={{...filmEntry({duration:'15'},false,true),cartoonTalk:true}}/>,
 '/studio/create':<Studio id={q.get('pedido')} initialViralPrompt="" initialUserId="u1" initialChipSeed={.5} fluxoA seedance15 cartoonTalk paisConfirmado telaFinal2812 initialVoiceMode={choices.get('voice_mode')} filmLook={choices.get('look')} publicLookEntry/>,
 '/pricing':<Pricing siteNovoActive contaAberta/>,
 '/library':<Library/>,
 '/signup':<Signup/>
}[location.pathname]
createRoot(document.querySelector('#app')).render(<InterfaceLanguageProvider><Site offer={buildFreeTierOffer(false)}>
 <AccountActorContext.Provider value={location.pathname==='/signup'?null:'u1'}><Boundary>{page}</Boundary></AccountActorContext.Provider>
</Site><ConsentManager marketing={null} clarity={null}/></InterfaceLanguageProvider>)`
const base = file => execFileSync('git', ['show', '32e6872e9:' + file], { encoding: 'utf8', maxBuffer: 2e6 })
async function pacote(antes = false) {
  const { outputFiles } = await esbuild.build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: 'tsx' }, bundle: true, minify: true, write: false, outfile: "out.js", jsx: 'automatic', platform: 'browser',
    define: { 'process.env': '{}', 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
    plugins: [{
      name: 'offline', setup(b) {
        if (antes) b.onLoad({ filter: /(FilmeNoFluxo|RoteiroLongo|DialogoNaoDeu|VisitPageSignal|analytics|quebra2912)\.tsx?$/ }, ({ path }) => {
          const file = relative(process.cwd(), path).replaceAll('\\', '/')
          if (/^(components|lib)\//.test(file)) return { contents: base(file), loader: path.endsWith('tsx') ? 'tsx' : 'ts' }
        })
        b.onResolve({ filter: /.*/ }, ({ path }) => Object.hasOwn(mocks, path) ? { path, namespace: 'mock' } : undefined)
        b.onLoad({ filter: /.*/, namespace: 'mock' }, ({ path }) => ({ contents: mocks[path] }))
      }
    }],
  })
  return { bundle: outputFiles[0].text, css: outputFiles[1].text }
}
const atual = await pacote()
const fotos = []
const visual = process.argv.includes('--visual')
const anterior = visual ? await pacote(true) : null

function translate(mode) {
  if (!mode || mode === 'fora') return
  const done = new WeakSet()
  const walk = () => {
    // Variação agressiva separada. Reescrever um bloco também recria os elementos filhos.
    if (mode === 'bloco') for (const list of document.querySelectorAll('ul')) {
      if (!done.has(list)) { done.add(list); list.replaceChildren(...[...list.childNodes].map(n => n.cloneNode(true))) }
    }
    const nodes = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (w.nextNode()) if (!done.has(w.currentNode) && w.currentNode.data.trim() && !w.currentNode.parentElement.closest('script,style,textarea,option,noscript,[translate=no]')) nodes.push(w.currentNode)
    for (const t of nodes) {
      done.add(t)
      if (mode === 'safari' || mode === 'bloco') {
        const a = document.createTextNode(t.data)
        t.replaceWith(a)
        done.add(a); done.add(a.splitText(Math.ceil(a.length / 2)))
      } else {
        const el = document.createElement(mode === 'chrome' ? 'font' : mode + '-translate')
        t.replaceWith(el)
        if (mode === 'chrome') { const f = document.createElement('font'); el.append(f); f.textContent = t.data; done.add(f.firstChild) }
        else el.append(t)
      }
    }
  }
  new MutationObserver(walk).observe(document.body, { childList: true, subtree: true })
  walk()
}
const { linguaDoEscritor2612 } = load('lib/linguaNaDuvida2612.ts')
const ideias = {
  ru: 'Мальчик и девочка встретились у реки и решили отправиться в путешествие по миру. Они увидели лодку. ',
  de: 'Zwei Kinder suchen ihren verlorenen Hund. Plötzlich hören beide lautes Bellen. Hinter grünen Bäumen wartet jemand. ',
}
const roteiros = {
  ru: '[Pexels: An empty harbour]\nВечером они пришли на пристань и увидели маленькую лодку.\n\n[Pexels: A blue boat]\nНа берегу их ждал старый друг.\n\n[Pexels: Sunrise]\nОни сели в лодку и отправились навстречу солнцу.'
  , de: '[Pexels: An empty harbour]\nAm Abend kommen die Kinder an den Hafen.\n\n[Pexels: A blue boat]\nEin alter Freund wartet auf sie.\n\n[Pexels: Sunrise]\nSie fahren zusammen in einem kleinen Boot der Sonne entgegen.'
}
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-background-networking', '--disable-gpu', '--host-resolver-rules=MAP * ~NOTFOUND'] })

async function prova(idioma, mode, { width = 390, antes = false, local = false, foto = false, semProtecao = false } = {}) {
  const { bundle, css } = antes ? anterior : atual
  const protecao = antes ? base('lib/tradutor2912.ts').split('`')[1] : semProtecao ? '' : TRADUTOR_2912
  const ideia = (local ? 'Der Junge und das Mädchen fahren mit dem Boot auf dem Fluss und entdecken eine kleine Insel. ' : ideias[idioma]).repeat(3).slice(0, 221).trimEnd().padEnd(221, '!'), script = roteiros[idioma]
  const ctx = await browser.newContext({ locale: idioma + '-' + idioma.toUpperCase(), viewport: { width, height: 844 }, isMobile: width < 600, hasTouch: true, serviceWorkers: 'block', offline: true })
  const requests = [], events = [], errors = [], films = []
  await ctx.route('**/*', async r => {
    const req = r.request(), u = new URL(req.url()), p = u.pathname
    if (u.origin !== 'https://offline.test') return r.abort()
    if (req.resourceType() === 'document') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><head><meta charset=utf-8><style>body{margin:0;font-family:system-ui}button{font-family:inherit}*{box-sizing:border-box}' + css + '</style><meta name="viewport" content="width=device-width"><script>' + SELECT_IDEA + '</script><script>' + protecao + '</script></head><body><div id="app"></div><script src="/local.js"></script></body>' })
    if (p === '/local.js') return r.fulfill({ contentType: 'application/javascript', body: bundle })
    if (/^\/home-zero\/[\w/-]+\.webp$/.test(p) && fs.existsSync('public' + p)) return r.fulfill({ path: 'public' + p })
    if (!p.startsWith('/api/')) return r.abort()
    const data = req.postDataJSON()
    if (p === '/api/events') { events.push(data); return r.fulfill({ json: { stored: true } }) }
    if (p.endsWith('/credits')) await new Promise(f => setTimeout(f, 150))
    if (p.endsWith('/credits')) return r.fulfill({ json: { credits: 10, plan: 'free', filmsDelivered: 0, hasPaid: false, trial: { phase: "active", creditsGranted: 10, msLeft: 300000, creditsUsedForDisplay: 0 }, trialActive: true, seedance15: true, entitlementsResolved: true } })
    if (['/api/images', '/api/audio', '/api/videos', '/api/clips', '/api/library/favorites'].includes(p)) return r.fulfill({ json: { videos: [], audios: [], clips: [], images: [], favorites: [] } })
    if (p === '/api/compose/active' && u.searchParams.has('generationId')) return r.fulfill({ json: { state: 'completed', generation_id: u.searchParams.get('generationId'), video_id: 'film', render_id: 'render', video_url: 'https://offline.test/ready.mp4' } })
    if (p === '/api/compose/active') return r.fulfill({ json: { state: 'none' } })
    if (p === '/api/generate-script' && !data.dialogue_or_ask) { requests.push(data); return r.fulfill({ json: { script, alreadyStructured: false } }) }
    if (p === '/api/analyze-idea') return r.fulfill({ json: { title: 'Boat', summary: 'River', niche: 'story', scenePlan: ['A', 'B'], voiceover_script: script, scenes: [{ voiceover: script }], hashtags: [] } })
    if (p === '/api/generate-broll-plan') return r.fulfill({ json: { globalStyle: 'film', scenes: [{ sceneNumber: 1, brollPrompt: 'light', shotType: 'wide' }] } })
    if (p === '/api/generate-video-cinematic') films.push(data)
    if (p === '/api/generate-video-cinematic') return r.fulfill({ json: { generationId: data.generationId, quality: 'cinematic_ai', fal_request_ids: ['a', 'b'], scene_captions: [script, 'The ending'], voiceover_script: script } })
    if (p === '/api/cinematic-clip-status') return r.fulfill({ status: 404, json: {} })
    if (p === '/api/generate-script') { requests.push(data); await new Promise(f => setTimeout(f, 600)); return r.fulfill({ json: { dialogueUnavailable: recusa } }) }
    return r.fulfill({ status: 404, json: {} })
  })

  const page = await ctx.newPage()
  page.setDefaultTimeout(15000)
  page.on('pageerror', e => errors.push(e.stack || e.message))
  page.on('console', m => { if (m.text().startsWith('BOUNDARY:')) errors.push(m.text()) })
  const go = async path => { await page.goto('https://offline.test' + path); await page.locator('button').first().waitFor({ state: 'attached' }); if (!visual) await page.evaluate(translate, mode) }
  const texto = () => page.locator('body').innerText()
  try {
    await go('/create/film')
    await page.locator('.fa-vai:enabled').waitFor()
    await page.evaluate(() => sessionStorage.setItem("kineo_signup_source", "chatgpt"))
    await page.locator("textarea").first().fill(ideia)
    const click = async name => page.getByRole('button', { name, exact: true }).click()
    if (idioma === 'ru' && !visual && mode !== 'fora') {
      await page.waitForFunction(t => sessionStorage.getItem('kineo:ideia-da-aba')?.includes(t), ideia)
      await go('/library')
      await click(/^Images/); await click(/^Videos/); assert.match(await page.locator('.pill.on').innerText(), /^Videos/)
      await go('/pricing')
      await click('Monthly')
      assert.doesNotMatch((await texto()).slice(0, 240), /billed yearly/)
      await page.locator('button').filter({ hasText: /^Annual/ }).first().click()
      assert.match((await texto()).slice(0, 240), /billed yearly/)
      await go('/signup')
      await page.getByText('Use email', { exact: true }).first().click()
      await page.locator('input[type=email]').first().fill('user@example.test')
      await page.locator('input[type=password]').first().fill('example-ONLY-42')
      await go('/create/film')
      await page.waitForFunction(t => document.querySelector('textarea')?.value === t, ideia)
      await page.locator('.fa-vai:enabled').waitFor()
    }

    await click('Cartoon style')
    if (!await page.locator("button").filter({ hasText: /^Narrator$/ }).count()) await page.getByText('More', { exact: true }).first().click()
    await page.locator("button").filter({ hasText: /^Narrator$/ }).last().click()
    await page.getByText('Characters talk', { exact: true }).first().click()
    await page.keyboard.press('Escape')
    await page.locator('.fa-vai').click()
    await page.waitForURL('**/studio/create?**')

    if (!local) await page.getByText('Writing your script', { exact: true }).first().waitFor()
    await page.evaluate(translate, mode)
    if (mode === 'fora') {
      // Contraprova adicional, sem atribuição a um navegador. A etapa sai antes de o React removê-la.
      await page.locator('[data-fluxo-filme-etapa=escrevendo]').evaluate(el => el.remove())
      if (semProtecao) {
        await page.locator('.page-recovery').waitFor()
        assert.ok(errors.includes('BOUNDARY:NotFoundError'))
        await page.waitForTimeout(3500)
        assert.ok(errors.every(e => e === 'BOUNDARY:NotFoundError'))
        await page.locator('.page-recovery button').click()
        await page.waitForFunction(t => document.querySelector('textarea')?.value === t, ideia)
        console.log('OK mutante sem proteção caiu e recuperou a ideia')
        return
      }
    }
    const registrar = async () => {
      const imagem = await page.screenshot({ type: 'jpeg', quality: 84, animations: 'disabled' })
      fotos.push('<figure><figcaption>' + (antes ? 'Antes · falha reproduzida' : 'Depois · narrador disponível') + ' · ' + width + ' px</figcaption><img alt="Captura do Studio" src="data:image/jpeg;base64,' + imagem.toString('base64') + '"></figure>')
    }
    if (antes) {
      await page.locator('.page-recovery').waitFor()
      await page.waitForTimeout(3500)
      assert.deepEqual(errors, ['BOUNDARY:NotFoundError', 'BOUNDARY:NotFoundError'])
      assert.ok(events.some(e => e.name === 'dialogue_unavailable_shown'))
      await registrar()
      await page.locator('.page-recovery button').click()
      await page.waitForURL('**/create/film?checkout_return=*')
      await page.waitForFunction(t => document.querySelector('textarea')?.value === t, ideia)
      assert.equal(requests.length, 1)
      assert.equal(films.length, 0)
      console.log('OK quebra dupla, sem TypeError, Try again recuperou 221 caracteres', width)
      return
    }
    const copy = JSON.parse(fs.readFileSync('lib/ui/criacao/' + idioma + '.json')).roteiro
    await page.getByText(copy.falaNarrar, { exact: true }).waitFor()
    await page.locator('.fa-vai:enabled').waitFor()
    assert.equal(await page.locator('#dnd-motivo').textContent(), copy.falaLingua)
    assert.equal(await page.locator('textarea').first().inputValue(), ideia)
    if (foto) await registrar()
    assert.equal(requests.length, local ? 0 : 1)
    assert.equal(films.length, 0)
    if (!local) {
      assert.equal(requests[0].voice_mode, 'characters')
      assert.equal(requests[0].topic, ideia)
      assert.equal(requests[0].look, 'animated3d')
    }
    await page.locator('.rl-ir').tap()
    await page.locator('.ff-gerar').waitFor()
    assert.equal(requests.length, local ? 1 : 2)
    const b = requests.at(-1)
    assert.equal(b.topic, ideia)
    assert.equal(b.voice_mode, 'narrator')
    assert.equal(b.dialogue_or_ask, undefined)
    const lang = b.language === 'en' && !b.language_chosen ? await linguaDoEscritor2612({ texto: b.topic, motor: b.engine, pedir: async () => ({ choices: [{ message: { content: JSON.stringify({ language: idioma }) } }] }) }) : b.language
    assert.equal(lang, idioma)
    await page.locator('.ff-gerar').click()
    await page.locator('[data-fluxo-a-filme=filming]').waitFor()
    await page.locator('[data-fluxo-a-filme=ready]').waitFor({ timeout: 15000 })
    assert.equal(films.length, 1)
    assert.equal(films[0].look, 'animated3d')
    assert.equal(films[0].voice_mode, 'narrator')
    const voz = load('lib/linguaPelaEscrita3011.ts')
    assert.equal(voz.linguaDaNarracao(films[0].language, films[0].prompt, voz.linguaPelaEscritaLigada(voz.LINGUA_PELA_ESCRITA_3011, false)).language, idioma)
    assert.deepEqual(errors, [])
    assert.equal(events.filter(e => e.name === 'page_crashed').length, 0)
    const contained = events.filter(e => e.name === 'dom_trocado_contido')
    assert.ok(contained.length <= 1)
    if (!mode || mode === 'bloco') assert.equal(contained.length, 0)
    if (mode === 'fora') {
      assert.equal(contained.length, 1)
      assert.equal(contained[0].path, '/studio/create')
      assert.deepEqual(contained[0].metadata, { tipo: 'removeChild', traduzida: false })
    }
    console.log('OK', idioma, mode || 'original', contained.map(e => [e.path, e.metadata]))
  } catch (e) { console.error('FAILED', mode, idioma, page.url(), errors, events.filter(e => e.name === 'dom_trocado_contido'), (await texto()).slice(0, 850)); throw e }
  finally { await ctx.close() }
}
async function custo() {
  const page = await browser.newPage({ offline: true })
  await page.route('**/*', r => r.abort())
  const metricas = await page.evaluate(([codigo, original]) => {
    const p = Node.prototype
    const nativo = { removeChild: p.removeChild, insertBefore: p.insertBefore }
    Function(original)()
    const base = { removeChild: p.removeChild, insertBefore: p.insertBefore }
    Object.assign(p, nativo)
    delete window.__kineoTradutor
    Function(codigo)()
    const protegido = { removeChild: p.removeChild, insertBefore: p.insertBefore }
    const pai = document.createElement('div'), filho = document.createTextNode('x'), irmao = pai.appendChild(document.createTextNode('y'))
    let chamadas = 0
    window.__kineoTradutor.enviar = () => { chamadas++ }
    function serie(funcoes) {
      const inicio = performance.now()
      for (let i = 0; i < 50000; i++) {
        funcoes.insertBefore.call(pai, filho, irmao)
        funcoes.removeChild.call(pai, filho)
      }
      return performance.now() - inicio
    }
    const a = [], b = [], c = []
    serie(nativo); serie(protegido); serie(base)
    for (let i = 0; i < 11; i++) {
      if (i % 2) { a.push(serie(nativo)); c.push(serie(base)); b.push(serie(protegido)) }
      else { b.push(serie(protegido)); c.push(serie(base)); a.push(serie(nativo)) }
    }
    const mediana = valores => valores.sort((x, y) => x - y)[5].toFixed(2)
    return { nativo: mediana(a), anterior: mediana(c), protegido: mediana(b), chamadas }
  }, [TRADUTOR_2912, base('lib/tradutor2912.ts').split('`')[1]])
  assert.equal(metricas.chamadas, 0)
  console.log('Mediana em ms, 11 séries de 50000 pares em árvore desconectada', metricas)
  await page.close()
  for (const modo of ['', 'chrome', 'safari', 'yandex', 'samsung']) {
    const contexto = await browser.newContext({ offline: true, serviceWorkers: 'block' })
    const tela = await contexto.newPage(), enviados = []
    await contexto.route('**/*', r => {
      const req = r.request()
      if (req.resourceType() === 'document') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><head><meta charset=utf-8><script>' + TRADUTOR_2912 + '</script></head><body><div id="app"></div><div id="demo">welcome</div>' })
      if (new URL(req.url()).pathname === '/api/events') {
        const msg = req.postDataJSON()
        if (msg.name === 'dom_trocado_contido') enviados.push([msg, req.headers().referer])
        return r.fulfill({ json: { stored: true } })
      }
      return r.abort()
    })
    await tela.goto('https://offline.test/signup?prompt=private')
    await tela.evaluate(translate, modo)
    await tela.evaluate(() => {
      const pai = document.getElementById('demo'), solto = document.createTextNode('x')
      pai.insertBefore(document.createElement('i'), solto)
      pai.removeChild(solto)
    })
    await tela.addScriptTag({ content: atual.bundle })
    await tela.locator('button').first().waitFor({ state: 'attached' })
    await tela.waitForFunction(() => !!window.__kineoTradutor.enviar)
    await tela.evaluate(() => document.body.removeChild(document.createElement('p')))
    await tela.waitForTimeout(100)
    assert.equal(enviados.length, 1)
    assert.equal(enviados[0][1], undefined)
    assert.deepEqual(enviados[0][0].metadata, { tipo: 'insertBefore', traduzida: ['chrome', 'yandex', 'samsung'].includes(modo) })
    assert.equal(enviados[0][0].path, '/signup')
    assert.ok(!JSON.stringify(enviados).includes('private'))
    await contexto.close()
  }
  console.log('OK evento antes da montagem, sem Referer, códigos fechados, sinais explícitos')
}
try {
  assert.equal(TRADUTOR_2912_LIGADO, true)
  if (process.argv.includes('--custo')) await custo()
  else if (process.argv.includes('--matriz')) {
    for (const mode of ['bloco', '', 'safari', 'chrome', 'yandex', 'samsung']) for (const idioma of ['ru', 'de']) await prova(idioma, mode)
  }
  else if (process.argv.includes('--local')) {
    await prova('de', '', { local: true })
    await prova('ru', 'fora', { semProtecao: true })
    await prova('ru', 'fora')
  }
  else if (visual) {
    for (const width of [390, 1440]) {
      await prova('ru', 'bloco', { antes: true, width })
      await prova('ru', 'bloco', { foto: true, width })
    }
    fs.writeFileSync('docs/semana-3/TRADUTOR-NAO-QUEBRA-3012.html', '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Studio · 30/12</title><style>body{background:#15151a;color:white;font:16px system-ui;margin:3vw}main{display:grid;grid-template-columns:1fr 1fr;gap:2vw}figure{margin:0;text-align:center}img{max-width:100%;display:block;margin:12px auto}figcaption{font-weight:600}@media(max-width:720px){main{display:block}figure{margin-bottom:25px}}</style><h1>Studio · Depois da recusa por idioma</h1><p>Teste local com conta simulada. O tradutor reescreveu uma lista antes da resposta do saldo. À esquerda, a versão 32e6872e9. À direita, a correção local.</p><main>' + fotos.join('') + '</main></html>')
  } else {
    await prova('de', '', { local: true })
    await prova('ru', 'fora', { semProtecao: true })
    await prova('ru', 'fora')
    for (const mode of ['safari', 'yandex', 'samsung', 'chrome', '', 'bloco']) for (const idioma of ['ru', 'de']) await prova(idioma, mode)
  }
} finally { await browser.close() }
