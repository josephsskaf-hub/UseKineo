// node scripts/test-ficha-pelos-planos-3012.mjs
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { mundoDaRota, pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const rota = 'app/api/generate-video-cinematic/route.ts'
const email = createOfflineLoader()('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const usuario = { id: '11111111-1111-4111-8111-111111111111', email, email_confirmed_at: '2026-01-01', created_at: '2026-01-01' }
const titulos = ['HOOK (0-2s)', 'MICRO REWARD 1', 'MICRO REWARD 2', 'MICRO REWARD 3', 'ESCALATION', 'RHYTHM', 'PAYOFF']

const falas = [
 'What happens when a dark line suddenly crosses the wrong page?',
 'The first narrow mark appears along the edge of the paper.',
 'From here the difference looks too small to see at first.',
 'Under the fading light the tiny line takes a different shape.',
 'The next step depends on the thickness of that outer layer.',
 'As the light returns the surface starts to look smooth again.',
 'The only clue is a pale spot beside the last thin line.'
]
const pedido = 'Why did a medieval scribe keep a knife beside the quill? End on the spot where the mistake used to be.'
const imagens = [
 'A scribe in a brown robe places a small knife beside a quill.',
 'The scribe unrolls the parchment across the old wooden table.',
 'The scribe trims the quill carefully near the candle flame.',
 'The scribe presses the parchment flat against the oak desk.',
 'The scribe lifts the blade above a dark line of ink.',
 'The scribe gently scrapes the ink away from the parchment.',
 'The scribe brushes the pale spot with a linen cloth.'
]
function sala(fontes = {}) {
  let resposta, sistemas
  const tabelas = { profiles: [{ ...usuario, plan: 'creator', has_paid: true, video_credits: 400, credit_rule: null, trial_status: null }], events: [], videos: [], credit_debits: [] }
  const mundo = mundoDaRota({ usuario, tabelas, rpc: { debit_video_credits_service: () => ({data:400,error:null}), refund_render_credits: () => ({data:400,error:null}) }, segundosDaVoz: 28.5,
    source: (f,t) => fontes[f] ?? t,
    rede: async () => { throw Error('rede proibida') },
    ia: async c => {
      const t = JSON.stringify(c.messages)
      if (/world-class viral/.test(t)) { sistemas.push(c.messages[0].content); return resposta }
      if (/hook_promises_answer/.test(t)) return '{"hook_promises_answer":false,"ends_with_concrete_answer":true}'
      if (/return its CAST/.test(t)) return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
      if (/props master of a short film/.test(t)) return '{"object":null}'
      if (/continuity supervisor/.test(t)) return '{"scenes":[]}'
      if (/You are the casting director/.test(t)) return '{"characters":[]}'
      return null
    } })
  const post = mundo.load(rota).POST
  return async (planos = imagens, original_idea = pedido, duration = 30, extra = {}, gratis = false, voz = falas) => {
    Object.assign(tabelas.profiles[0], {plan:gratis?"free":"creator",has_paid:!gratis,trial_status:gratis?"active":null,trial_ends_at:new Date(Date.now()+86400000).toISOString(),trial_credits_used:0,trial_credits_granted:40})
    const prompt = planos.map((p,i) => titulos[i] + ': [Pexels: ' + p + '] ' + voz[i]).join('\n\n')
    sistemas = []; resposta = prompt
    const body = { generationId: randomUUID(), prompt, original_idea, duration, engine: 'seedance', voice_mode: 'narrator', language: 'en', script_mode: 'verbatim', look: 'photoreal', look_source: 'create_film', dry_run: true, como_cliente: false, ...extra }
    const res = await post(new mundo.NextRequest('https://www.usekineo.com/api/generate-video-cinematic', { method:'POST', headers:{ 'content-type':'application/json','x-vercel-ip-country':'US' }, body:JSON.stringify(body) }))
    const json = await res.json()
    if(res.status===422 && json.reason==="scene_description_requires_review") return json
    assert.equal(res.status, 200, JSON.stringify(json).slice(0,450))
    assert.equal(tabelas.credit_debits.length, 0)
    return {...json,sistemas}
  }
}

const leitor = 'lib/cinematic/fichaPelosPlanos3012.ts'
const fonte = readFileSync(leitor, 'utf8').replaceAll('\r','')
const base = execFileSync('git',['show','d77b4df07:'+rota],{encoding:'utf8',maxBuffer:4e6})
const projeto = (pessoa, papel, acoes) => acoes.map((a,i) => (i ? papel : pessoa)+' '+a+'.')
const pao = projeto('A Roman baker with a long braid in a white tunic','The baker',[
 'pours water into flour at a stone counter in Pompeii','mixes the flour with a long wooden spoon','kneads the sticky dough on a dusty stone slab','rolls the dough into a smooth round loaf','scores a deep line across the floury top','slides the bread into a stone oven on a paddle','lifts the golden loaf onto a woven mat'])
const mar = projeto('A weathered sailor in a blue coat','The sailor',[
 'places a brass hourglass beside the ship wheel','turns the hourglass near the edge of the deck','watches the sand fall beside the tall mast','ties a rope around the base of the hourglass','checks the sand level under the canvas awning','flips the hourglass above the polished wooden rail','holds the empty hourglass against the morning sky'])
const chapa = projeto('A wet-plate photographer in a dark vest','The photographer',[
 'cleans a glass plate on a wooden bench','pours a silver liquid onto the clear glass','tilts the plate toward the dark corner of the room','slides the wet plate into a black holder','lifts the lens cap above the brass lens','rinses the glass in a shallow water tray','holds the finished picture beside the wooden camera'])
const mara = projeto('Mara in a red coat with curly hair','Mara',[
 'unfolds a map on the empty station bench','traces a line down the folded paper map','marks a small dot with a green pencil','folds the map under the yellow station clock','walks across an empty platform beside the rails','waves a folded map above the iron railing','steps onto the train with the folded map'])
const objeto = imagens.map((_, i) => 'The silver knife rests on the oak table beside candle number '+(i+1)+'.')
const troca = (p) => imagens.map(t=>t.replace(/A scribe in a brown robe|The scribe/,p))
const dupla = imagens.map((v,i)=>[1,3,4,6].includes(i)? mar[i]:v)
const casos = [
 ['Escriba',imagens,['scribe'],pedido],['Pompeia',pao,['baker'],'Bread in ancient Pompeii.'],['Ampulheta',mar,['sailor']],
 ['Chapa',chapa,['photographer'],'A wet plate process in Paris in 1860.'],['Mara',mara,['Mara']],['Dupla',dupla,['scribe','sailor']],
 ['Plural',imagens.map(t=>t.replace(/A scribe in a brown robe|The scribe/,'Medieval scribes').replace(/(place|unroll|trim|presse|lift|scrape|brushe)s /,'$1 ')),[]],
 ['Mãos',troca('A hand'),[]],['Objeto',objeto,[]],['Animal',troca('A brown otter'),[]],['Multidão',troca('A crowd of scribes'),[]],
 ['3D',troca('A woman in a red coat'),['woman'],undefined,{look:'animated3d'}],
]
const resumo = j => ({
 elenco:j.foto_com_ficha_2612?.map(f=>[f.nome,f.pedido_da_folha])??[],
 fotos:j.ficha_pelos_planos_3012?.fotos??[],
 blocos:j.omni_multibloco_0612?.blocos.map((b,i)=>({referencias:j.fotos_que_combinam_2612?.imagens_por_bloco[i]??[],ref:b.tem_referencia,texto:b.prompt_completo})),
 motor:j.prompt_do_motor
})
const executar = async post => {
 const saidas = []
 for (const [,planos,,ideia='A mark on an old surface.',extra] of casos) {
   const j = await post(planos,ideia,30,extra)
   const r = resumo(j)
   assert.equal(r.blocos.length,2)
   saidas.push(r)
 }
 for (const gratis of [true,false]) {
   const r=resumo(await post(imagens.slice(0,3),pedido,15,{},gratis))
   assert.ok(r.motor)
   saidas.push(r)
 }
 return saidas
}
// As dependências são as mesmas em todas as contraprovas. Só a unidade sob teste varia.
function trocar(s,a,b) { assert.equal(s.split(a).length,2,a); return s.replace(a,()=>b) }
const dep = createOfflineLoader()
const mocks = Object.fromEntries([...fonte.matchAll(/from '([^']+)'/g)].map(([,p])=>[p,dep(p.replace('./','lib/cinematic/')+'.ts')]))
const ler = t => createOfflineLoader({ mocks,source:(f,s)=>f===leitor?t+'\nexport { papeis }':s })(leitor)
const novos='archivist apothecary bookbinder botanist calligrapher curator dentist engraver florist geologist herbalist illustrator interpreter midwife optician pharmacist restorer silversmith translator vintner'.split(' ')
function contrato(m) {
 assert.equal(m.ligada3012(false),false)
 assert.equal(m.ligada3012(true),true)
 assert.equal(m.ligada3012(true,'off'),false)
 assert.equal(m.ligada3012(false,'all'),true)
 const elenco=(visuais,existentes=[],ideia='',voz=[],corte=1,mostrados=visuais)=>{
   const planos=visuais.map((imagem,cena)=>({imagem,cena,parte:cena,fala:voz[cena]??'A scratch on the paper.'}))
   const curtos=mostrados.map((prompt,cenaIndice)=>({prompt,cenaIndice}))
   return Array.from(m.fichasPelosPlanos3012(planos,existentes,ideia,()=>[curtos.slice(0,corte),curtos.slice(corte)].map(planosCurtos=>({planosCurtos}))))
 }
 const primeira=imagens[0], ultima=imagens[6].replace('The scribe','A medieval scribe')
 const par=[primeira,ultima]
 const uma=elenco(par,[],pedido)
 assert.equal(uma.length,1)
 assert.match(uma[0].ficha.canonica,/brown robe.*medieval/)
 assert.equal(uma[0].ficha.nome,'scribe')
 assert.ok(uma[0].ficha.protagonista)
 assert.equal(elenco(par,[{nome:'the medieval scribe',nucleo:'scribe',canonica:'a medieval scribe'}]).length,0)
 assert.equal(elenco(par,[],'',[],2).length,0)
 assert.equal(elenco(par,[],'',[],1,[primeira,objeto[0]]).length,0)
 assert.equal(elenco(par,[],'',par).length,0)
 assert.equal(elenco(par,[],'',par.map(p=>p.slice(0,-1)+' and then the light fades.')).length,0)
 assert.equal(elenco(par,[],'',par.map(p=>p.split(' ').slice(0,6).join(' '))).length,0)
 assert.equal(elenco(par,[],'A film about Taylor Swift.').length,0)
 assert.equal(elenco(par,[],'The scribe is a 12 year old child.').length,0)
 assert.equal(elenco([mar[0],ultima]).length,0)
 assert.equal(elenco([primeira,mar[0],pao[0],ultima,mar[2],pao[2]],[],'',[],3).length,2)
 assert.deepEqual(elenco([primeira,mar[0],ultima,mar[2]],[{nome:'Nia',nucleo:'nia',canonica:'Nia'}],'',[],2).map(x=>x.ficha.nome),['scribe'])
 for (const sujeito of ['The hands','A hand','The scribes','An otter','The knife','The crowd','A toy scribe','A different scribe','The scribe often','A group of scribes']) {
   const p=sujeito+' lifts a parchment sheet under a burning candle.'
   assert.equal(elenco([p,p]).length,0,sujeito)
 }
 for(const p of ['The scribe lifts a pen.','The scribe in a brown robe near the oak table.','The scribe calmly remembers the day of the battle.']) assert.equal(elenco([p,p]).length,0)
 assert.equal(elenco(mara).length,1)
 for(const oficio of novos) {
   assert.ok(!m.papeis.has(oficio),oficio)
   const planos=['The '+oficio+' unrolls a long chart across the desk by the window.',
     'The '+oficio+' lifts a corner of the chart in the morning light.']
   assert.equal(elenco(planos)[0]?.ficha.nome,oficio)
 }
 for(const p of ['The boat drifts across the still lake in a thin mist.',
   'The boat unrolls a long chart across the desk by the window.',
   'The balloon rises over the edge of the hill at dawn.',
   'The lantern swings across the empty room in the evening light.']) assert.equal(elenco([p,p]).length,0)
 const roupa='The archivist in a blue apron lifts a book beside the open window.'
 assert.equal(elenco([roupa,roupa]).length,1)
 assert.equal(elenco([mar[0],objeto[2],mar[5]])[0].cenas.has(1),false)
 assert.equal(elenco([mar[0],objeto[2],mar[5]])[0].partes.has(1),false)
}
contrato(ler(fonte))
const mutacoes=[
 ["modo === 'internal' && casa","modo === 'internal'"],
 ["modo === 'all'","modo === 'off'"],
 ["modo === 'all'","false"],
 ["vistos.size < 2","vistos.size < 1"],
 ["&& contem(p.prompt, a.trecho)",""],
 ["contem(fala, imagem)","false"],
 ["normal(plano.fala).split(' ').length >= 5","false"],
 ["mentionsRealPerson(historia)","false"],
 ["textoDizMenor2511(historia)","false"],
 ["PERSONAGEM_MAX_PERSONAGENS - elenco.length","PERSONAGEM_MAX_PERSONAGENS"],
 ["resultado.length >= vagas","false"],
 ["elenco.some(f =>","false && elenco.some(f =>"],
 ["< PALAVRAS_DE_PLANO_ESCRITO_2412","< 1"],
 ["sujeito + (onde","nome + (onde"],
 ["const onde = [epoca,","const onde = ["],
 ["papel?.[2] ?? cabeca","cabeca"],
 ["papel ? chave : cabeca","cabeca"],
 ["protagonista: !elenco.length","protagonista: false"],
 ["[a.plano.parte]","[1,a.plano.parte]"],
 ["verbos.has(m[0])","m[0] === 'remembers' || verbos.has(m[0])"],
 ["naoHumano.test(sujeito)","false"],
 ["desconhecido ? evidenciaHumana(sujeito, acao[0])","desconhecido ? false"],
 ["desconhecido ? evidenciaHumana(sujeito, acao[0])","desconhecido ? true"],
 ["boat|ship","ship"],
 ["second|different|no","second|no"],
 ["!nome.test(cabeca)","true"],
 ["!papeis.has(chave)","false"],
 ...['scribes','knife'].map(p=>['!papeis.has(chave)',"(!papeis.has(chave) && chave !== '"+p+"')"])
]
let mortas=0
for(const [a,b] of mutacoes){
 const m=ler(trocar(fonte,a,b))
 try{ contrato(m) }catch(e){ if(e.code!=='ERR_ASSERTION') throw e; mortas++; continue }
 console.log('sobreviveu',a,b)
}
assert.equal(mortas,mutacoes.length)
console.log('Contraprovas detectadas',mortas)

if (process.argv.includes('--leitor')) process.exit(0)
if (!process.argv.includes('--envio')) {
const antes = await executar(sala({[rota]:base}))
const post = sala()
const depois = await executar(post)
async function ensaio(run) {
 const j=await run(imagens,pedido,30,{como_cliente:true})
 assert.equal(j.ficha_pelos_planos_3012,undefined,'ensaio sem ficha')
 assert.deepEqual(resumo(j).elenco,[])
}
await ensaio(post)
const semPorta=trocar(readFileSync(rota,'utf8'),'body.como_cliente !== true && ligada3012(contaDaCasaExata2511(user.email))','ligada3012(contaDaCasaExata2511(contaDaCasaNoEnsaio2412 ?? user.email))')
await assert.rejects(ensaio(sala({[rota]:semPorta})),e=>e.code==='ERR_ASSERTION' && e.message.includes('ensaio sem ficha'))

const off = await executar(sala({[leitor]:trocar(fonte," = 'internal'\n"," = 'off'\n")}))
const bytes = x => Buffer.from(JSON.stringify(x))
assert.ok(bytes(antes).equals(bytes(off)),'off')
assert.ok(bytes(antes.slice(-2)).equals(bytes(depois.slice(-2))),'15 s grátis e pago')
const provas = {}
for (const [i,[id,planos,nomes]] of casos.entries()) {
 const a=antes[i], d=depois[i]
 provas[id]={antes:a,depois:d}
 assert.deepEqual(a.elenco,[])
 assert.deepEqual(d.elenco.map(x=>x[0]),nomes,id)
 if (!nomes.length) assert.ok(bytes(a).equals(bytes(d)),id)
 else {
   for (const b of d.blocos) {
     assert.equal(b.ref,true,id)
     assert.deepEqual(b.referencias,nomes.map(n=>'folha: '+n),id)
     for (const n of nomes) assert.ok(b.texto.split('\n')[0].includes(n),id+' '+n)
   }
   assert.ok(d.fotos.length && d.fotos.every(f=>f.folhas.length===1),id)
   if (nomes.length>1) assert.deepEqual(d.fotos.map(f=>f.folhas[0]),['scribe','scribe','sailor','sailor'])
   for (const p of planos) assert.ok(d.blocos.some(b=>b.texto.includes(p.replace(/\.$/,''))),id+' '+p)
 }
 console.log(id,d.elenco.map(x=>x[0]).join('+')||'—')
}
assert.match(depois[0].elenco[0][1], /brown robe.*medieval/i)
assert.match(depois[1].elenco[0][1], /long braid.*white tunic.*Pompeii/i)
assert.match(depois[2].elenco[0][1], /weathered sailor in a blue coat/)
assert.match(depois[3].elenco[0][1], /dark vest.*1860.*Paris/)
assert.match(depois[4].elenco[0][1], /red coat with curly hair/)
assert.match(depois[11].elenco[0][1], /3D/i)
if (process.argv.includes('--provas')) console.log('PROVAS '+JSON.stringify(provas))
for (const [id,pl,voz] of [
 ['um bloco',[...imagens.slice(0,3),...objeto.slice(3)]],
 ['só pista',Array(7).fill('The scribe lifts a blade.')],
 ['fala',imagens,imagens],
 ['real',troca('Taylor Swift in a blue coat')],
 ['menor',troca('Mara, a 12-year-old girl in a red coat,')],
 ['sem ação',Array(7).fill('The scribe in a brown robe near an old wooden table.')],
 ['ofício',Array(7).fill('A scribe often lifts a knife to correct ink mistakes.')],
]) {
 const j=await post(pl,'A story on paper.',30,{},false,voz)
 assert.equal(j.reason,id==='fala'?'scene_description_requires_review':undefined,id)
 assert.equal(j.ficha_pelos_planos_3012,undefined,id)
}
const longa=await post([...imagens.slice(0,5),...objeto.slice(5)],pedido,45,{como_cliente:false},false,falas.map(f=>f+' Light reaches across the wooden surface.'))
assert.deepEqual(longa.fotos_que_combinam_2612.imagens_por_bloco,[['folha: scribe'],['folha: scribe'],[]])
assert.ok(!longa.omni_multibloco_0612.blocos[2].tem_referencia)
const ia = await post(imagens.map(p=>p.replace('trims','cuts').replace('flame.', 'flame on a table.').replace('oak desk.', 'oak desk beside the candle.').replace('linen cloth.', 'linen cloth on the table.')),'',30,{prompt:pedido,script_mode:'ai',language_chosen:true,cena_inteira:true},false,falas.map((v,i)=>i<5?v.replace(' the ',' the very '):v))
assert.ok(ia.sistemas.some(s=>s.includes('12-22 words')))
assert.deepEqual(ia.ficha_pelos_planos_3012.elenco,[{nome:'scribe',blocos:[1,2]}])
assert.ok(ia.ficha_pelos_planos_3012.fotos.every(f=>f.folhas[0]==='scribe'))
}
async function envio(source,conta=email,falha=false,visuais=imagens) {
 const script=visuais.map((p,i)=>titulos[i]+': [Pexels: '+p+'] '+falas[i]).join('\n\n')
 const r=await pedirFilme({ source,email:conta, perfil:{video_credits:400,plan:'creator',has_paid:true,trial_status:null},script,idea:pedido,
   corpo:{duration:30,voice_mode:'narrator',dialogue_or_ask:undefined,dialogue_idea:undefined,script_mode:'verbatim',look:'photoreal',look_source:'create_film'}, segundosDaVoz:28.5,
   redeAntes:async url=>{
     if(!url.includes('nano-banana-pro/edit/requests/')) return
     const data=url.endsWith('/status')?{status:falha?'FAILED':'COMPLETED'}:{images:[{url:'https://fal.media/edicao-'+url.split('/').at(-1)+'.png'}]}
     return Response.json(data)
   },
   iaAntes:t=>{
     if (/return its CAST/.test(t)) return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
     if (/props master of a short film/.test(t)) return '{"object":null}'
     if (/continuity supervisor/.test(t)) return '{"scenes":[]}'
     if (/You are the casting director/.test(t)) return '{"characters":[]}'
     if (/You look at ONE picture of a character|You describe one character reference image/.test(t)) return JSON.stringify({medium:'photo',characters:1,who:{kind:'human',sex:'male',age:'middle_aged'},traits:[{trait:'robe',category:'clothing',appearance:'yes',visible:'yes'}]})
     if (/inspect ONE still|You check ONE still/.test(t)) return JSON.stringify({seen:'scribe',medium:'photo',people_visible:1,subject_kind_ok:true,ground_side:'bottom',head_from_body:'above',turn_needed:0,verdict:'PASS',issues:[],reason:'',score:95})
     return null
   }})
 const pedidos=r.pedidos.filter(x=>/fal\.run/.test(x.url)).map(x=>typeof x.corpo==='string'?JSON.parse(x.corpo):x.corpo)
 assert.equal(r.status,200,r.json.reason)
 const folhas=pedidos.filter(p=>/Character reference sheet|studio photograph of one real/i.test(p?.prompt))
 const fotos=pedidos.filter(p=>/^Any person who appears/.test(p?.prompt))
 const blocos=pedidos.filter(p=>/\(Part \d+ of \d+/.test(p?.prompt))
 const edicoes=pedidos.filter(p=>p.resolution==='1K' && p.image_urls?.length)
 return {folhas,fotos,blocos,edicoes}
}
function conferirEnvio(e) {
 assert.equal(e.folhas.length,1,'folha única')
 assert.equal(e.fotos.length,4,'sem refazer as fotos')
 for (const p of e.fotos) {
   assert.match(p.prompt,/brown robe.*medieval/i)
   assert.equal(p.seed,e.folhas[0].seed)
   assert.equal(p.image_urls,undefined)
 }
 assert.equal(e.blocos.length,2)
 assert.equal(e.edicoes.length,2,'uma edição por bloco')
 assert.equal(e.blocos[0].image_urls?.length,2)
 assert.notEqual(e.blocos[0].image_urls[1],e.blocos[1].image_urls[1])
 for (const [i,p] of e.edicoes.entries()) {
   assert.deepEqual(p.image_urls,[e.blocos[i].image_urls[0]])
   assert.match(p.prompt,/character sheet/i)
   assert.ok(p.prompt.includes(imagens.find(t=>e.blocos[i].prompt.split('\n')[1].includes(t.slice(0,-1)))?.slice(0,-1)),p.prompt)
 }
 for (const b of e.blocos) {
   assert.match(b.prompt,/reference image shows scribe/i)
   assert.equal(b.image_urls[0],e.blocos[0].image_urls[0])
   assert.match(b.image_urls[1],/edicao-/)
   assert.match(b.prompt,/IMAGE_REF_1> is how shot 1 looks/)
 }
}
const peloTexto = (t) => (f,s) => f===rota?t:s
const e=await envio()
conferirEnvio(e)
const rotaAtual=readFileSync(rota,'utf8').replaceAll('\r','')
for (const [de,para] of [
 ["paraFotos3012 = buscarPessoas3012(null)","paraFotos3012 = []"],
 ["gerarStillComFolha({ prompt, imageUrls,","gerarStillComFolha({ prompt, imageUrls: [],"],
 ["return { url: foto?.url ?? null }","return { url: null }"],
 ["qualitySnapshot.characterReferences.push({ nome: r.p.ficha.nome, url: r.url })","void r"],
 ["seed: generationSeed, pollWindowMs: resta()","seed: generationSeed + 1, pollWindowMs: resta()"]
]) {
 const alterado=await envio(peloTexto(trocar(rotaAtual,de,para)))
 assert.throws(()=>conferirEnvio(alterado),{code:'ERR_ASSERTION'},de)
}
for(const r of [await envio(undefined,email,true),await envio(peloTexto(trocar(rotaAtual,'const janela = 40_000','const janela = 0')))]) {
 assert.equal(r.blocos.length,2)
 for(const b of r.blocos) {
   assert.equal(b.image_urls.length,2)
   assert.match(b.image_urls[1],/img[0-9]+/)
 }
}
const tardia=await envio(undefined,email,false,[objeto[0],...imagens.slice(1)])
assert.equal(tardia.edicoes.length,2)
assert.match(tardia.edicoes[0].prompt,/Its subject appears later/)
assert.match(tardia.edicoes[0].prompt,/silver knife rests/)
assert.doesNotMatch(tardia.edicoes[0].prompt,/brown robe/)
const externa=await envio(undefined,'trial@example.invalid')
assert.equal(externa.folhas.length,0)
const aberta=await envio((f,s)=>f===leitor?trocar(fonte," = 'internal'\n"," = 'all'\n"):s,'trial@example.invalid')
conferirEnvio(aberta)
const semTempo=await envio(peloTexto(trocar(rotaAtual,'Date.now() + 4_900','Date.now() - 1')))
assert.ok(semTempo.blocos.every(b=>!b.image_urls?.length))
console.log('OK · 15 s, ideia, roteiro marcado, três blocos, despacho offline, porta e prazo')
