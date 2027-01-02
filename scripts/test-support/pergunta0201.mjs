import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import ts from 'typescript'

export async function testBrowser({page,show,invite,errors,files,bundle,read}) {
  const out=process.env.FOTOS_PERGUNTA, pictures=[]
  const survey=page.locator('.ask0201'), field=survey.locator('input'), frame=page.locator('.ew-frame')
  let landing='text', requests=[],reads=0,admin=0
  await page.route('**/api/entry-survey',route=>{
    const body=route.request().postDataJSON()
    if(body)requests.push(body)
    else reads++
    return route.fulfill({json:{step:!body?'source':body.answer==='ChatGPT or another AI'?'ask':'done',landing}})
  })
  await page.route('**/api/admin/perguntas-ia',route=>{
    admin++
    return route.fulfill({json:{rows:[
      {text:'How can I turn a script into a short film?',page:'/text-to-video',country:'US',seen:true,checkout:true},
      {text:'Can I animate my family photos?',page:'/cartoon',country:'CA',seen:true,checkout:false},
      {text:'What is a good free AI video maker?',page:'/',country:'GB',seen:false,checkout:false},
    ]}})
  })
  async function snap(label,width) {
    if(!out)return
    mkdirSync(out,{recursive:true})
    await page.mouse.move(0,0)
    const data=await page.screenshot({path:join(out,label+'-'+width+'.png')})
    pictures.push('<figure><figcaption>'+label+' · '+width+' px</figcaption><img src="data:image/png;base64,'+data.toString('base64')+'"></figure>')
  }
  const photo=async()=>{
    await page.evaluate(()=>step(3))
    await page.locator('.ew-photo:not([hidden])').waitFor()
  }
  async function fits(){
    const rect=await survey.boundingBox()
    assert.ok(rect && rect.y>=0 && rect.y+rect.height<=page.viewportSize().height,JSON.stringify(rect))
    assert.ok(await survey.evaluate(el=>Array.from(el.querySelectorAll('button')).every(b=>b.scrollWidth<=b.clientWidth+1)))
  }
  for(const width of [390,1920]){
    const height=width===390?844:1080
    await page.setViewportSize({width,height})
    if(page.url().startsWith('https:'))await page.evaluate(()=>localStorage.clear())
    await show('espera',{before:true,permission:'granted'})
    await photo()
    await snap('espera-antes',width)
    reads=0
    await show('espera')
    await invite.waitFor()
    await photo()
    assert.equal(reads,0)
    const pos=await frame.boundingBox()
    await invite.locator('button').first().click()
    await survey.waitFor()
    assert.equal(await invite.count(),0)
    assert.deepEqual(await frame.boundingBox(),pos)
    assert.equal(await survey.locator('.ask-choices button').count(),6)
    await fits()
    await snap('origem',width)
    async function languages() {
      if(width!==390)return
      for(const lang of Object.keys(JSON.parse(read('lib/ui/espera3112.json')))){
        await page.evaluate(lang=>language(lang),lang)
        await fits()
      }
      await page.evaluate(()=>language('en'))
    }
    await languages()
    await survey.locator('.ask-choices button').first().click()
    await field.waitFor()
    await fits()
    assert.equal(await field.getAttribute('maxlength'),'160')
    assert.match(await survey.innerText(),/Text to video/)
    await snap('pergunta',width)
    await languages()
    await field.fill('How can I film my script?')
    await page.evaluate(()=>{for(const h of [true,false]){hiddenTest=h; document.dispatchEvent(new Event('visibilitychange'))}})
    assert.equal(await field.inputValue(),'How can I film my script?')
    if(width===390){
      await page.setViewportSize({width,height:460})
      await page.waitForFunction(()=>document.querySelector('.ew-room').style.getPropertyValue('--ask-height')==='460px')
      await fits()
      assert.equal(await page.evaluate(()=>scrollY),0)
      assert.equal(await page.locator('.fa-so-topo').isVisible(),false)
      await snap('teclado-area-visivel',width)
    }
    await field.fill('A film for a@site.org 555-1234')
    if(width===390)await survey.locator('.ask-line button').click()
    else await field.press('Enter')
    await survey.waitFor({state:'detached'})
    assert.equal(requests.at(-1).answer,'A film for [email] [number]')
    await page.setViewportSize({width,height})
    assert.equal(await page.evaluate(()=>JSON.stringify([events,{...sessionStorage},{...localStorage}]).includes('A film for')),false)
    const prior=admin
    await show('admin')
    const details=page.locator('details.ask-report')
    await details.waitFor({state:'attached'})
    assert.equal(admin,prior)
    await snap('admin-fechado',width)
    await details.locator('summary').click()
    await details.locator('li').first().waitFor()
    assert.equal(admin,prior+1)
    await snap('admin',width)
    await details.locator('summary').click()
    await details.locator('li').first().waitFor({state:'detached'})
    console.log(width,'source, follow-up, masking and lazy admin OK')
  }
  if(out)writeFileSync(join(out,'comparacao.html'),'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{background:#101010;color:white;font:16px system-ui}main{display:flex;flex-wrap:wrap;gap:12px}figure{margin:0;width:48%}img{display:block;margin:8px 0;max-width:100%}</style><h1>Espera e painel · dados fictícios</h1><main>'+pictures.join('')+'</main>')
  reads=0
  await show('espera',{permission:'denied'})
  assert.equal(reads,0)
  await photo()
  await survey.locator('.ask-head button').click()
  await survey.waitFor({state:'detached'})
  assert.equal(requests.at(-1).skip,true)
  await show('espera')
  await invite.locator('button').last().click()
  assert.equal(await survey.count(),0)
  landing='cartoon'
  await photo()
  await survey.locator('.ask-choices button').first().click()
  await survey.locator('.ask-examples button').first().click()
  await survey.waitFor({state:'detached'})
  assert.equal(requests.at(-1).answer,'Make a cartoon')
  await page.evaluate(()=>localStorage.clear())
  for(const [key,from,to] of [
    ['stage','timing.photoSeen &&','true &&'],
    ['stage',"!canPush || estado !== 'convite'",'true'],
    ['./Pergunta0201','maxLength={160}','maxLength={161}'],
    ['report','open && <Answers','true && <Answers'],
  ]) {
    const fileName=files[key],src=read(fileName)
    assert.ok(src.includes(from))
    const code=ts.transpileModule(src.replace(from,to),{fileName,compilerOptions:{
      target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText
    const changed={...bundle,[key]:code}
    const start=admin
    await show(key==='report'?'admin':'espera',{permission:to==='true'?'default':'denied',bundle:changed})
    if(key==='report'){
      await page.locator('li').first().waitFor({state:'attached'})
      assert.ok(admin>start)
    }else{
      if(to!=='true &&')await photo()
      await survey.waitFor()
      if(key==='stage')assert.equal(await invite.count(),0)
      else {
        await survey.locator('.ask-choices button').first().click()
        assert.notEqual(await field.getAttribute('maxlength'),'160')
      }
    }
  }
  assert.deepEqual(errors,[])
  console.log('Skip, decline, blocked, cartoon and four browser mutants OK')
}
