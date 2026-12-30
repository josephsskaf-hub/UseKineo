// node scripts/test-continua-a-historia-3012.mjs — servidor real, rede e armazenamento simulados.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const filmes = [
  ['en','The Last Train','dog','The old dog boards the train at the abandoned station. His owner died forty years ago. The conductor finds a ticket.',
    'The Torn Ticket|The dog takes the ticket to the empty seat of his late owner.',
    'A Second Fare|The dog finds a fresh ticket under the seat on the train.',
    'The Ledger|The conductor shows the dog the list of riders who paid his fare.',
    'Home at Dawn|The dog leaves the train at the station with the conductor.'],
  ['es','La gata del puerto','Luna','La gata Luna busca a su hija en el puerto y descubre una caja en la barca.',
    'El maullido|Luna oye a su hija dentro de la caja en la barca.',
    'La trampa|Luna abre la caja y descubre una radio en la barca.',
    'Otra voz|Luna reconoce en la radio la voz de su hija.',
    'El regreso|Luna sigue la señal hasta el puerto y abraza a su hija.'],
  ['fr','La tour','Milo','Milo cherche son père dans la tour et trouve une clé derrière la porte.',
    'La serrure|Milo ouvre la porte de la tour avec la clé.',
    'Le miroir|Milo découvre un miroir à la place de la fenêtre.',
    'Le reflet|Milo voit son père dans le miroir de la tour.',
    'Le passage|Milo traverse le miroir et retrouve son père.'],
  ['de','Das Ei','Dino','Der kleine Dino sucht seine Familie und findet ein Ei im Wald.',
    'Ein Geräusch|Dino hört im Wald eine Stimme aus dem Ei.',
    'Die Spur|Dino sieht die Spur eines Riesen neben dem Ei.',
    'Die Mutter|Dino entdeckt seine Mutter hinter dem Baum im Wald.',
    'Zu Hause|Dino trägt das Ei mit seiner Mutter nach Hause.'],
  ['ru','Письмо','Анна','Анна ищет брата на вокзале и находит письмо под скамейкой.',
    'Адрес|Анна читает письмо и узнаёт адрес дома.',
    'Зеркало|Анна замечает в письме зеркальные буквы.',
    'Шифр|Анна читает имя брата в зеркале.',
    'Встреча|Анна встречает брата на вокзале у скамейки.'],
  ['he','המפתח','נועה','נועה מחפשת את אחיה ומוצאת מפתח ליד השער של הבית.',
    'הדלת|נועה פותחת את הדלת עם המפתח.',
    'הקול|נועה שומעת קול מאחורי השער.',
    'החדר|נועה מגלה חדר נסתר בבית של אחיה.',
    'המשפחה|נועה חוזרת הביתה עם אחיה והמפתח.'],
  ['en','The Glass Tide','Rae','Rae wants to save the boats. She lights the lighthouse but a second lamp answers at sea.',
    'The Signal|Rae counts three flashes from the lamp at sea.',
    'The Wreck|Rae sees that the lamp shines from a sunken boat.',
    'The Diver|Rae spots the diver holding the lamp below the boat.',
    'Safe Harbour|Rae guides the diver and the boats home.'],
  ['es','El puente','Luis','Luis busca a su familia y encuentra una foto bajo el puente de la ciudad.',
    'La fecha|Luis descubre que la foto es de mañana.',
    'El río|Luis ve la misma foto en el río bajo el puente.',
    'La niña|Luis encuentra a su hija con la foto en la mano.',
    'En casa|Luis cruza el puente con su familia y guarda la foto.'],
  ['en','Kitchen science','sourdough','The bubbles in sourdough come from the yeast in the dough.',
    'Water|How water changes the texture of sourdough.',
    'Heat|Why the heat of the oven lifts sourdough.',
    'Storage|How to keep sourdough fresh in a small kitchen.'],
  ['fr','La tasse','café','Le café est une boisson dont le goût dépend de la torréfaction.',
    'La mouture|Comment la mouture change le goût du café.',
    'La chaleur|Pourquoi la température de l’eau change le café.',
    'Le filtre|Comment choisir un filtre pour le café.'],
  ['de','Energie','Solarzelle','Die Solarzelle verwandelt das Licht der Sonne in Strom.',
    'Der Winkel|Wie der Winkel die Leistung der Solarzelle verändert.',
    'Der Schatten|Warum ein Schatten auf der Solarzelle den Strom verringert.',
    'Die Pflege|Wie man die Solarzelle mit Wasser reinigt.'],
  ['ru','Оптика','линза','В камере линза направляет свет на матрицу.',
    'Фокус|Как линза меняет фокус камеры.',
    'Цвет|Почему линза разделяет белый свет на цвета.',
    'Уход|Как очищается линза без царапин.'],
]
function caso(i) {
  const [language,title,anchor,script,...linhas] = filmes[i]
  const filme = {id:'film',title,topic:'Original request '+i,script}
  const resposta = {language, kind:i<8?'story':'topic', dead:i===0?['owner']:[], episodes:linhas.map(l => {
    const [title,seed] = l.split('|')
    return {title,seed,anchor,actors:i<8?[anchor]:[]}
  })}
  return {filme,resposta}
}
const server = 'lib/temporadaServer.ts'
async function run(i, respostas, {meta, opts, source, semFala, expira}={}) {
  const {filme,resposta}=caso(i), calls=[], gravou=[], prazos=[]
  const admin={from(table){
    return {select(){return this},eq(){return this},order(){return this},
      async limit(){return {data:meta?[{metadata:meta,created_at:new Date().toISOString()}]:[]}},
      async maybeSingle(){return {data:{script:semFala?'':filme.script,render_id:i===10?'receipt':null}}},
      async insert(row){assert.equal(table,'events');gravou.push(row.metadata)}
    }
  }}
  const m=createOfflineLoader({source,mocks:{'@/lib/library/episodeLookServer':{settingsForRender:async()=>({language:resposta.language})}},env:{OPENAI_API_KEY:'offline'},globals:{
    AbortSignal:{timeout(ms){prazos.push(ms);return {aborted:false}}},
    fetch:async(_,p)=>{
      const body=JSON.parse(p.body)
      calls.push(body)
      if(expira)p.signal.aborted=true
      const reply=respostas?.[calls.length-1]??resposta
      return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(reply)}}]})}
    }
  }})
  const t=await m(server).garantirTemporada(admin,'owner',{...filme,script:undefined},opts)
  return {t,calls,gravou,prazos,model:m('lib/aiModels.ts').AI_TEXT_MODELS.storyWriter}
}
const solto={title:'The Mystery of the Midnight Librarian',seed:'The librarian finds a key in the library at midnight.',anchor:'librarian',actors:['librarian']}
for(let i=0;i<filmes.length;i++){
  const {filme,resposta}=caso(i), {t,calls,gravou}=await run(i)
  const input=JSON.parse(calls[0].messages[1].content)
  assert.equal(input.language,resposta.language,filme.title)
  assert.equal(input.title,filme.title)
  assert.equal(input.request,filme.topic)
  assert.equal(input.narration,filme.script)
  assert.equal(t?.episodes.length,resposta.episodes.length,filme.title+' '+JSON.stringify(t))
  assert.equal(gravou.length,1)
  const ruim={...resposta,episodes:[solto,...resposta.episodes.slice(0,2)]}
  const falhou=await run(i,[ruim,ruim])
  assert.equal(falhou.t,null);assert.equal(falhou.gravou.length,0);assert.equal(falhou.calls.length,2)
}
const {resposta:ok}=caso(0)
const trio=e=>({...ok,episodes:[e,...ok.episodes.slice(1,3)]})
const primeira=ok.episodes[0]
const checks=[
 ['fala',trio(solto), r=>r.t===null],
 ['frase',trio({...solto,anchor:'dog'}), r=>r.t===null],
 ['palavra inteira',trio({...primeira,seed:'The dogwood tree loses its leaves.'}),r=>r.t===null],
 ['âncora vazia',trio({...primeira,anchor:'the'}),r=>r.t===null],
 ['morto atuando',trio({...primeira,actors:['owner'],seed:'The owner feeds the dog on the train.'}),r=>r.t===null],
 ['ressurreição',trio({...primeira,seed:'The owner comes back to life and takes the dog home.'}),r=>r.t===null],
 ['idioma declarado', {...ok,language:'fr'}, r=>r.t===null],
 ['idioma real', trio({...primeira,seed:'El perro se llama dog y vive en una casa con su familia.'}), r=>r.t===null],
 ['repetição',trio({...primeira,title:'A SECOND FARE!'}), r=>r.t===null],
 ['modelo',ok,r=>r.calls[0].model===r.model && r.calls[0].reasoning_effort==='low'],
 ['prazo',ok,r=>r.calls.length===1 && r.t===null && !r.gravou.length,{expira:true}],
 ['nova tentativa',trio(solto),r=>r.calls.length===2 && r.t?.episodes.length===4 && r.prazos.join()==='25000',{retry:true}],
 ['antiga',ok,r=>!r.calls.length && !r.t,{meta:ok}],
 ['GET',ok,r=>!r.calls.length && !r.t,{opts:{escrever:false}}],
 ['sem narração',ok,r=>!r.calls.length && !r.t,{semFala:true}],
]
async function prova([name,response,valid,opts],source){
  const r=await run(0,[response,opts?.retry?ok:response],{...opts,source})
  return Boolean(valid(r))
}
for(const c of checks)assert.ok(await prova(c),c[0])
const post=await run(0,[ok],{meta:ok,opts:{renovarAntiga:true}})
assert.equal(post.gravou[0].version,2)
const cache=await run(0,[],{meta:post.gravou[0],opts:{escrever:false}})
assert.equal(cache.calls.length,0);assert.deepEqual(JSON.parse(JSON.stringify(cache.t)),JSON.parse(JSON.stringify(post.t)))
const batch=await run(0,[trio(solto),ok],{opts:{timeoutMs:10000}})
assert.equal(batch.prazos.join(),'10000')
assert.equal(batch.calls.length,2)
const mutantes=[
 ['fala','!contains(fala, anchor)','false'],
 ['frase','!contains(words(e.seed), anchor)','false'],
 ['âncora vazia','anchor.split(\' \').every','false && anchor.split(\' \').every'],
 ['morto atuando','!e.actors.some','true || !e.actors.some'],
 ['ressurreição','returnsAlive.test','false && returnsAlive.test'],
 ['idioma declarado','r?.language !== language','false'],
 ['idioma real','wrongLanguage(e.seed, language, script)','false'],
 ['modelo','AI_TEXT_MODELS.storyWriter','AI_TEXT_MODELS.utility'],
 ['prazo','!t || signal.aborted','!t'],
 ['nova tentativa','attempt < 2','attempt < 1'],
 ['antiga','!opts?.renovarAntiga','false'],
 ['GET','opts?.escrever === false','false'],
]
for(const [nome,de,para] of mutantes){
  assert.ok(readFileSync(server,'utf8').includes(de),nome)
  assert.equal(await prova(checks.find(c=>c[0]===nome),(f,s)=>f===server?s.replace(de,para):s),false,nome)
}
console.log('12 filmes, 8 histórias, 4 assuntos, 6 idiomas. '+mutantes.length+' mutantes detectados.')
