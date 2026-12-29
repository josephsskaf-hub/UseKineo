import { resolveDynamic } from './test-support/dynamic-offline.mjs'
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const path = require('node:path');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const root = path.resolve(process.env.KINEO_CARTOON_ROOT || fileURLToPath(new URL('..', import.meta.url)));
const project = createRequire(path.join(root, 'package.json'));
const reactRequire = createRequire(process.env.KINEO_CITATION_TEST_RENDERER || project.resolve('react-test-renderer'));
const React = global.React = reactRequire('react');
const { create, act } = reactRequire('react-test-renderer');
const Module = require('node:module');
const original = Module._load;
const ts = project('typescript');
require.extensions['.css'] = mod => { mod.exports = new Proxy({}, {get: (_,key) => key === '__esModule' ? false : key}); };
for (const ext of ['.ts','.tsx']) require.extensions[ext] = (mod, filename) => {
  let source = fs.readFileSync(filename,'utf8');
  if (process.argv.includes('--mutate-cora-sheet') && filename === path.join(root,'lib/kidsCartoon/kidsCartoon.ts')) {
    const before=source;
    source=source.replace(/sheet: 'Cora, [^']+'/, "sheet: 'Cora, a capybara'");
    assert.notEqual(before,source);
  }
  if (process.argv.includes('--mutate-cora-auth') && filename === path.join(root,'app/api/kids-cartoon/story/route.ts')) {
    const before=source;
    source=source.replace('validateKidsCartoonRequest(raw, isConfirmedFounder(user))','validateKidsCartoonRequest(raw, true)');
    assert.notEqual(before,source);
  }
  if (process.argv.includes('--mutate-cora-cache') && filename === path.join(root,'app/api/kids-cartoon/cora-portrait/route.ts')) {
    const before=source;
    source=source.replace('private, no-store','public, max-age=3600');
    assert.notEqual(before,source);
  }
  if (process.argv.includes('--mutate-cora-resume') && filename === path.join(root,'components/kidsCartoon/KidsCartoonTemplate.tsx')) {
    const before=source;
    source=source.replace("key === RENDER_KEY ? r?.character === 'cora' :", "key === RENDER_KEY ? false :");
    assert.notEqual(before,source);
  }
  const output = ts.transpileModule(resolveDynamic(source), { fileName: filename, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true, resolveJsonModule:true } });
  mod._compile(output.outputText,filename);
};
let actor = null;
const empty = () => null;
const mocks = {
  '@/components/AccountActorContext': {useAccountActor:()=>actor}, react: React, 'react/jsx-runtime': reactRequire('react/jsx-runtime'), 'next/link': 'a',
  '@/components/ProductStage': { ProductStageStyles: empty, useProductStage: empty },
  '@/components/premiere/Premiere': { usePremiereBeacon: empty, PremiereStage: empty, PremiereResult: empty },
  '@/components/InterfaceLanguage': { useInterfaceLanguage: () => 'en', useUiCopy: () => en => en },
  '@/components/studioKit': {}, '@/app/(dashboard)/ads/v2/AdsV2Quadro': {}, '@/app/(dashboard)/ads/new/adsWizardTheme': {}
};
for (const name of ['studio/FilmVoicePicker','billing/BuyCreditsEntry','billing/SubscriberUpgradeNudge','kidsCartoon/KidsEpisodioGratis']) mocks['@/components/'+name]=empty;
Module._load = function(request,parent,isMain) {
  if (request in mocks) return mocks[request];
  const mapped = request.startsWith('@/') ? path.join(root, request.slice(2)) : request;
  return original.call(this,mapped,parent,isMain);
};
const read = name => project(path.join(root,name));
const storage = () => {
  const data = new Map();
  return {get length(){return data.size}, key:i=>[...data.keys()][i]??null, getItem:k=>data.get(k)??null, setItem:(k,v)=>data.set(k,v), removeItem:k=>data.delete(k), clear:()=>data.clear()};
};
global.sessionStorage = storage(); global.localStorage = storage();
let outbound, plan, tree;
const requests=[];
global.window={location:{}, history:{state:null,replaceState(_state,_title,url){window.location=new URL(url);window.location.assign=value=>{outbound=value};}}, sessionStorage,localStorage,addEventListener(){},removeEventListener(){}};
window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
window.setTimeout=setTimeout; window.clearTimeout=clearTimeout;
window.setInterval=setInterval; window.clearInterval=clearInterval;
global.requestAnimationFrame=cb=>setTimeout(()=>cb(16),0);
global.cancelAnimationFrame=clearTimeout;
global.document={referrer:'',cookie:'',body:{style:{}},addEventListener(){},removeEventListener(){},activeElement:null};
global.HTMLElement=class HTMLElement {};
const nodes={createNodeMock:node=>node.type==='dialog'?{open:false,showModal(){this.open=true},close(){this.open=false},querySelector(){return null}}:null};
const records = new Map();
function idbResult(result, afterRead) {
  const request = { result };
  queueMicrotask(() => {
    request.onsuccess();
    afterRead?.();
  });
  return request;
}
global.indexedDB = {
  open() {
    return idbResult({
      close() {},
      transaction() {
        const transaction = {};
        const finish = () => queueMicrotask(() => transaction.oncomplete?.());
        transaction.objectStore = () => ({
          openCursor: () => idbResult(null),
          put(value, key) { records.set(key, structuredClone(value)); finish(); },
          get(key) { return idbResult(structuredClone(records.get(key)), finish); }
        });
        return transaction;
      }
    });
  }
};
global.fetch=async (url,init={})=>{
  requests.push([url, init.method??'GET']);
  let result;
  if(url==='/api/geo') result={settlement_currency:'usd'};
  else if(url==='/api/me/credits') result={credits:0};
  else if(url==='/api/kids-venda/status') result={cartoon_plan:plan};
  else if(url==='/api/kids-cartoon/story') result={script:'Synthetic paper boat in the rain.',caption:'Synthetic caption'};
  else throw Error('Unexpected fixture request: '+url);
  return {ok:true,json:async()=>result};
};
const analytics=read('lib/analytics.ts');
mocks['@/lib/analytics']={...analytics, trackEvent:async()=>true};
const Editor=read('components/kidsCartoon/KidsCartoonTemplate.tsx').default;
const {createEntryForContentHref}=read('lib/create/entry.ts');
const {watchExampleIdea}=read('lib/home/watchEntry.ts');
const entry='/create/cartoon?example=raposa-lanterna&intent_campaign=push63_niche_cartoon';
const nav=signed=>createEntryForContentHref('cartoon','/ai-kids-cartoon-videos','/kids-cartoon',signed);
const find=(tag,fn=()=>true)=>tree.root.findAllByType(tag).find(n=>fn(n.props,n));
const change=async (el,value)=>act(async()=>el.props.onChange({target:{value,checked:value}}));
const click=async el=>act(async()=>el.props.onClick());
const a=()=>find('textarea');
const input=(type,value)=>find('input',p=>p.type===type&&(value===undefined||p.value===value));
async function mount(url,visitor,hasPlan=false, id=visitor?null:'fixture-a', planSeries=false, coraAllowed=false){
  if(tree) await act(async()=>tree.unmount());
  actor=id;
  const loc=new URL(url,'https://local.invalid');loc.assign=x=>{outbound=x};window.location=loc;outbound=undefined;plan=hasPlan;
  await act(async()=>{tree=create(React.createElement(Editor,{visitante:visitor,accountId:id,planSeries,coraAllowed,personagemInicial:loc.searchParams.get('character') ?? undefined,ideiaInicial:watchExampleIdea(loc.searchParams.get('example'),'cartoon')}),nodes);});
}
const snapshot=()=>({idea:a()?.props.value,character:find('input',p=>p.type==='radio'&&p.checked)?.props.value,
 language:find('select')?.props.value,duration:find('button',(p,n)=>p['aria-pressed']===true&&n.children.includes(' s'))?.children.join('')});
const dock=()=>tree.root.find(n=>n.type==='nav'&&'data-cartoon-purchase' in n.props).findByType('a');
const edits={idea:'A paper boat carries a blue bell.',character:'dino',language:'pt',duration:'15 s'};
async function edit(){
 await change(a(),edits.idea);await change(input('radio','dino'),true);await change(find('select'),'pt');
 await click(find('button',(p,n)=>n.children.join('')==='15 s'));assert.deepEqual(snapshot(),edits);
}
const writeButton=()=>tree.root.find(n=>n.type==='div'&&n.props['data-kineo']==='kids-botao').findAllByType('button').at(-1);

// The only writes in this test are JS maps. Refuse every unlisted endpoint.
const label = 'Synthetic final edit:  the bell is green.\nDo not trim.';
async function priceReturn(url, identity) {
  const u=new URL(url,'https://local.invalid');
  assert.equal(u.pathname,'/pricing');
  assert.equal(u.searchParams.get('from'),'cartoon','a visit to prices must retain a cartoon return reference');
  const reference=u.searchParams.get('draft');
  assert.match(reference,/^[\da-f-]{36}$/i);
  assert.equal([...u.searchParams.keys()].sort().join(','),'draft,from');
  if(tree) await act(async()=>tree.unmount());
  actor=identity;
  mocks['./PricingClient']=empty;
  mocks['@/components/PreviewPricingStrip']=empty;
  const Pricing=read('app/pricing/page.tsx').default;
  // Resolve the server page to its actual client return island. Keep the async plan/auth siblings on the server.
  const page=Pricing({searchParams:Object.fromEntries(u.searchParams)});
  const Return=read('components/kidsCartoon/CartoonPricingReturn.tsx').default;
  const island=React.Children.toArray(page.props.children).find(el=>el.type===Return);
  assert.equal(island?.props.reference,reference,'the pricing page must pass the same draft to the client');
  await act(async()=>{tree=create(island);});
  return tree.root.findAllByType('a')[0]?.props.href;
}
await mount(entry,true);
assert.ok(snapshot().idea.includes('fox'));
await edit();
let pricing=dock().props.href; await click(dock());
const guestReturn=await priceReturn(pricing,null);
assert.ok(guestReturn);
assert.equal(await priceReturn(pricing,'fixture-a'),undefined);
await mount(guestReturn,true); assert.deepEqual(snapshot(),edits);
await click(writeButton());
const signup=new URL(outbound,'https://local.invalid');
assert.equal(signup.pathname,'/signup');
const back=signup.searchParams.get('redirect');
assert.equal(await priceReturn(pricing,null),undefined,'signup retires the anonymous prices draft');
const signupTab = sessionStorage;
global.sessionStorage = storage();
await mount(back,false,true,'fixture-b');
assert.equal(snapshot().idea,'','a different tab cannot claim the pending signup transfer');
global.sessionStorage = signupTab;
await mount(back,false);
assert.deepEqual(snapshot(),edits);
await change(a(),'A silver compass under a leaf.');
await click(find('button',p=>p['data-kineo']==='kids-ver-planos'));
assert.equal(outbound,undefined,'open the plan chooser before navigating');
const comparePlans=tree.root.findByType('dialog').findByType('a');
const planForm=comparePlans.props.href;
await click(comparePlans);
assert.equal(requests.filter(r=>r[1]==='POST').length,0,'comparing plans cannot buy or render');
assert.equal(new URL(planForm,'https://local.invalid').searchParams.get('draft'),new URL(back,'https://local.invalid').searchParams.get('draft'));
await mount(back,false,true);
assert.equal(a().props.value,'A silver compass under a leaf.','old signup URL restores latest edit of the same reservation');
await click(writeButton()); await change(a(),label); await change(input('checkbox'),false);
pricing=dock().props.href; await click(dock());
const writes=requests.filter(r=>r[1]==='POST').length;
const reviewReturn=await priceReturn(pricing,'fixture-a');
assert.ok(reviewReturn);
assert.equal(await priceReturn(pricing,null),undefined);
assert.equal(await priceReturn(pricing,'fixture-b'),undefined);
await mount(reviewReturn,false,true,'fixture-a');
assert.equal(a().props.value,label); assert.equal(input('checkbox').props.checked,false);
await mount(back,false,true);
assert.equal(a().props.value,label);
assert.equal(requests.filter(r=>r[1]==='POST').length,writes,'return must not write, buy or generate');
await mount(back,false,true,'fixture-b');
assert.equal(a().props.value,'','the signup transfer stays claimed by the first authenticated owner');
await mount(back,true); assert.equal(a().props.value,'','a guest cannot claim the signed-in edit');
await mount(nav(true),false,true); assert.equal(snapshot().idea,'','menu is a fresh drawing');
console.log('PASS Cartoon: guest, signup, same-account form and review, current revision through old URL, literal script and captions off, clean menu and deliberate return.');

const { savedSeries, startSeries, episodeIdea }=read('lib/kidsCartoon/seriesPlan.ts');
await mount(entry+'&utm_source=chatgpt.com',true,false,null,true);
await click(find('button',p=>p.className==='series-entry'));
const modal=()=>tree.root.findByType('dialog');
const button=label=>modal().findAllByType('button').find(n=>n.children.join('')===label);
await change(modal().findAllByType('input').find(n=>n.props.maxLength===80),'Lantern');
await change(modal().findAllByType('textarea').filter(n=>n.props.dir==='auto')[2],'The lantern opens.');
await click(button('Chapter 2'));
assert.ok(button('Use this chapter').props.disabled, 'an inherited ending alone is not a new episode');
await change(modal().findAllByType('textarea').filter(n=>n.props.dir==='auto')[0],'x'.repeat(300));
assert.ok(button('Use this chapter').props.disabled, 'the inherited ending counts toward the server limit');
await change(modal().findAllByType('textarea').filter(n=>n.props.dir==='auto')[0],'A compass falls out.');
const priorPosts=requests.filter(r=>r[1]==='POST').length;
await click(button('Use this chapter'));
const planned='The lantern opens.\nA compass falls out.';
assert.equal(snapshot().idea,planned);
assert.equal(savedSeries(null)[0].name,'Lantern');
assert.equal(savedSeries('fixture-b').length,0);
await click(dock());
const guestBack=await priceReturn(dock().props.href,null);
await mount(guestBack,true,false,null,true);
assert.equal(snapshot().idea,planned);
await click(writeButton());
const signupBack=new URL(outbound,'https://local.invalid').searchParams.get('redirect');
await mount(signupBack,false,true,'fixture-a',true);
assert.equal(snapshot().idea,planned);
assert.equal(savedSeries(null).length,0);
assert.equal(savedSeries('fixture-a')[0].episodes[0][2],'The lantern opens.');
assert.equal(savedSeries('fixture-b').length,0);
assert.equal(requests.filter(r=>r[1]==='POST').length,priorPosts,'planning and account transfer must not generate');
const sample=startSeries('Uma nova semente','leo','seed','pt');
assert.match(episodeIdea(sample,0),/broto/);
console.log('PASS Series: two editable episodes, inherited ending, honest length cap, guest → pricing → signup, owner isolation and zero render.');

const coraCatalog = read('lib/kidsCartoon/kidsCartoon.ts');
if (!process.argv.includes('--cora-preview')) {
  await mount('/create/cartoon',true,false,null,true);
  assert.equal(find('input',p=>p.value==='cora'),undefined);
  await click(find('button',p=>p.className==='series-entry'));
  assert.equal(button('Start with Cora'),undefined);
  assert.equal(coraCatalog.validateKidsCartoonRequest({character:'cora',idea:'Cora checks the map.',language:'en',duration:15}).ok,false);
  console.log('PASS Cora OFF in editor and server validation.');
} else {
  const writer=[], requests=[];
  const accounts=read('lib/internalAccounts.ts');
  const founder={id:'cora-account',email:accounts.INTERNAL_EXACT_EMAILS[0],email_confirmed_at:'2026-11-29'};
  let sessionUser=founder;
  Object.assign(mocks,{
    'next/server':{NextResponse:{json:(body,opts)=>({ok:!opts || opts.status<400,json:async()=>body})}},
    '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:sessionUser}})}})},
    '@/lib/kidsVenda/planoDoDesenho':{kidsAcessoAoDesenho:async()=>({}),kidsRecusaDeAcesso:()=>null},
    '@/lib/safety/topicModeration':{moderateTopic:async()=>({ok:true})},
    '@/lib/safety/contentModeration':{moderateContent:async()=>({ok:true})},
    '@/lib/serverEvents':{writeServerEvent:async()=>true},
    '@/lib/openai':{openai:{chat:{completions:{create:async({messages})=>{
      writer.push(messages);
      const content=/footprints/.test(messages[1].content)
        ? 'Cora follows the little footprints through the mud beside the reeds. She finds the new river branch, carefully patches her paper map, and draws the bend for her neighbors. Her neighbors thank her and hang the map beside their little boat. Which path would you mark?'
        : 'Cora sees a paper boat bobbing by the reeds. It carries the missing half of her map! She sets the edges together and sees the river has changed. She puts the pieces in her bag and decides to look for the new bend tomorrow. What would you draw next?';
      return {choices:[{message:{content}}]};
    }}}}}
  });
  const story=read('app/api/kids-cartoon/story/route.ts');
  const portrait=read('app/api/kids-cartoon/cora-portrait/route.ts');
  const body={character:'cora',idea:'Cora checks her map.',language:'en',duration:15,coraAllowed:true};
  const unknown={id:'outsider',email:'outsider@example.invalid',email_confirmed_at:'2026-11-29'};
  for(const other of [null, unknown, {...founder,email:accounts.INTERNAL_EXACT_EMAILS[1]}, {...founder,email_confirmed_at:null}]) {
    sessionUser=other;
    assert.equal((await story.POST({json:async()=>body})).ok,false,'unauthorized session accepted Cora');
    const unavailable=await portrait.GET();
    assert.equal(unavailable.status,404);
    assert.equal(unavailable.headers.get('cache-control'),'private, no-store');
    if(other) assert.equal(accounts.isConfirmedFounder(other),false);
  }
  assert.equal(writer.length,0);
  sessionUser=founder;
  const image=await portrait.GET();
  assert.equal(image.status,200);
  assert.equal(image.headers.get('cache-control'),'private, no-store');
  assert.equal(image.headers.get('vary'),'Cookie');
  assert.equal(image.headers.get('content-type'),'image/webp');
  assert.ok((await image.arrayBuffer()).byteLength>0);
  assert.equal(fs.existsSync(path.join(root,'public/kids-cartoon/cora.webp')),false);
  assert.equal(coraCatalog.KIDS_CHARACTERS.some(x=>x.id==='cora'),false);
  const editorPage=fs.readFileSync(path.join(root,'app/create/[tab]/page.tsx'),'utf8');
  assert.ok(editorPage.includes("params.tab === 'cartoon' && isKidsCharacterId(arrival.character, true)) delete arrival.character"), 'explicit character stays on the real editor route');
  assert.ok(editorPage.includes('coraAllowed={loggedIn && isConfirmedFounder(user)}'));
  const renderSource=fs.readFileSync(path.join(root,'app/api/generate-video-cinematic/route.ts'),'utf8');
  const restriction=renderSource.indexOf("kids_cartoon === 'cora' && !isConfirmedFounder(user)");
  assert.ok(restriction>=0 && restriction<renderSource.indexOf('const kidsSemPlano = await kidsRecusaSemPlano'), 'render rejects Cora before plan/claim');
  assert.ok(renderSource.includes('coraAllowed: isConfirmedFounder(user)'));
  const claim={kids_cartoon:coraCatalog.kidsClaimField({character:'cora',captions:false})};
  assert.deepEqual(coraCatalog.desenhoDoClaim(claim),{character:'cora',captions:false});
  assert.equal(coraCatalog.desenhoInfantilDoPedido({raw:'cora',engine:'seedance',duration:15,aberto:true,texto:body.idea}).ativo,false);

  const fixtureFetch=global.fetch;
  global.fetch=async(url,init)=>{
    if(url!=='/api/kids-cartoon/story')return fixtureFetch(url,init);
    const body=JSON.parse(init.body);
    requests.push(body);
    const result=await story.POST({json:async()=>body}); if(!result.ok) console.error(await result.json()); return result;
  };
  window.confirm=()=>false;
  await mount('/create/cartoon?character=dino',false,true,founder.id,true,true);
  assert.equal(snapshot().character,'dino','explicit character wins');
  await mount('/create/cartoon?example=raposa-lanterna',false,true,founder.id,true,true);
  assert.equal(snapshot().character,'leo','example is not a blank Cartoon');
  await mount('/create/cartoon',false,true,founder.id,true,true);
  assert.equal(snapshot().character,'cora','blank founder editor defaults to Cora');
  await edit();
  assert.equal(snapshot().character,'dino','manual choice wins');
  await mount('/create/cartoon?character=cora',true,false,null,true);
  assert.equal(snapshot().character,'leo');
  await mount('/create/cartoon',false,true,founder.id,true,true);
  await click(find('button',p=>p.className==='series-entry'));
  await click(button('Start with Cora'));
  assert.match(modal().findByType('img').props.src,/cora-portrait$/);
  await click(button('Use this chapter'));
  assert.match(snapshot().idea,/missing half/);
  await click(find('button',(p,n)=>n.children.join('')==='15 s'));
  const priceUrl=dock().props.href;
  await click(dock());
  const back=await priceReturn(priceUrl,founder.id);
  assert.ok(back);
  assert.doesNotMatch(back,/Cora|missing|map/i);
  assert.equal(await priceReturn(priceUrl,'other-account'),undefined);
  await mount(back,false,true,founder.id,true,true);
  assert.equal(snapshot().character,'cora');
  assert.equal(snapshot().duration,'15 s');
  assert.equal(savedSeries(founder.id,true)[0].character,'cora');
  await click(writeButton());
  assert.match(find('textarea',p=>p.className==='kkc-edit')?.props.value??'',/river has changed/);
  await click(find('button',(_props,node)=>node.children.join('')==='Change the idea'));
  await click(find('button',p=>p.className==='series-entry'));
  await click(button('Chapter 2'));
  const oldIdea=snapshot().idea;
  await click(button('Use this chapter'));
  assert.equal(snapshot().idea,oldIdea);
  window.confirm=()=>true;
  await click(button('Use this chapter'));
  assert.match(snapshot().idea,/new branch/);
  await click(writeButton());
  assert.match(find('textarea',p=>p.className==='kkc-edit')?.props.value??'',/patches her paper map/);
  assert.deepEqual(requests.map(b=>b.character),['cora','cora']);
  assert.equal(writer.length,2);
  for(const [i,messages] of writer.entries()) {
    const traits=/brown .*capybara.*broad muzzle.*short ears.*teal crossbody satchel.*orange patch.*torn paper map/i;
    assert.match(messages[0].content,traits,'chapter '+(i+1)+' lost Cora sheet in writer');
    const lock=coraCatalog.desenhoInfantilDoPedido({raw:'cora',engine:'seedance',duration:15,aberto:true,coraAllowed:true,texto:requests[i].idea});
    assert.equal(lock.ativo,true);
    assert.match(coraCatalog.travarDesenhoInfantil('Cora stands by the river.',{personagem:lock.personagem,ancora:null}),traits);
  }
  const renderKey='kineo:kids-cartoon:render:v1';
  const scopedKey=renderKey+':cora:'+founder.id;
  const pendingCora={generationId:'fixture-render',startedAt:Date.now(),script:'PRIVATE CORA SCRIPT',caption:'private',character:'cora',language:'en',duration:15,ids:['queued'],models:[],captions:[]};
  const followCalls=[];
  const originalTimer=global.setTimeout;
  global.setTimeout=(fn,ms,...args)=>ms===5000 ? queueMicrotask(()=>fn(...args)) : originalTimer(fn,ms,...args);
  const oldFetch=global.fetch;
  global.fetch=(url,init)=>{
    if(url.startsWith('/api/') && /(?:status|progress)/.test(url) && url!=='/api/kids-venda/status'){
      followCalls.push(url);
      return new Promise(()=>{});
    }
    return oldFetch(url,init);
  };
  localStorage.setItem(renderKey,JSON.stringify(pendingCora));
  localStorage.setItem(scopedKey, JSON.stringify({...pendingCora,ownerId:founder.id}));
  await mount('/create/cartoon',false,true,'other-account',true,false);
  assert.equal(followCalls.length,0,'foreign account must not start following an unowned Cora render');
  assert.equal(JSON.stringify(tree.toJSON()).includes(pendingCora.script),false);
  assert.ok(localStorage.getItem(scopedKey));
  await mount('/create/cartoon',false,true,founder.id,true,true);
  assert.ok(followCalls.length>0,'owner resumes the private render after reload');
  await mount('/create/cartoon',false,true,'other-account',true,false);
  assert.equal(JSON.stringify(tree.toJSON()).includes(pendingCora.script),false);
  global.setTimeout=originalTimer;
  console.log('PASS Cora chapters 1 and 2 through editor and Story handler, fixed sheet, owner-scoped draft, protected portrait and existing idea protected. Services simulated.');
}
