// node scripts/test-pedido-pronto-0101.mjs
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { salaHistoria } from './test-support/sala-historia-3112.mjs'
import { modosPedido0201, semPedido0201 } from './test-support/modos-historia-0101.mjs'

const mod = 'lib/historia3112.ts'
const rota = 'app/api/generate-script/route.ts'
const ler = f => readFileSync(f, 'utf8').replaceAll('\r','')
const anterior = f => execFileSync('git',['show','76c5c94b504f7f646304b88d0cb02e4565683aae:'+f],{encoding:'utf8'}).replaceAll('\r','')
const publicada = ler(mod)
const fonte = modosPedido0201('internal')(mod,publicada)
const sinal = '        historia_3112: body.historia_3112 === true && body.como_cliente !== true,\n'
const pedidoNaRota = codigo => codigo.slice(codigo.indexOf('const disputa = faixaHistoria ?'),codigo.indexOf('        chamar:',codigo.indexOf('const disputa = faixaHistoria ?')))
assert.ok(pedidoNaRota(ler(rota)).includes(sinal))
const longo = 'somenteVisual: !historia && !pedidoLongo,\n        ...(pedidoLongo && { pedidoLongo, limiteEspera: !historia && !lerVisual ? leituraPedido?.limite : undefined }),'
assert.equal(pedidoNaRota(ler(rota)).split(longo).length,2)
assert.equal(pedidoNaRota(ler(rota)).replace(longo,'somenteVisual: !historia,').replace(sinal,''),pedidoNaRota(anterior(rota)))
const relogio = new Map()
let agora = 0
const globals = {AbortController,AbortSignal,Date:{now:()=>agora},
  setTimeout(fn,ms){relogio.set(fn,agora+ms);return fn},clearTimeout(fn){relogio.delete(fn)}}
const deps = createOfflineLoader({globals})
const mocks = Object.fromEntries([...fonte.matchAll(/from '(\.\/[^']+)'/g)].map(([,id])=>[id,deps('lib/'+id.slice(2))]))
const carregar = codigo => createOfflineLoader({globals,mocks,source:(f,s)=>f===mod?codigo:s})(mod)
const base = carregar(semPedido0201()(mod,anterior(mod))), off = carregar(semPedido0201()(mod,publicada))
const publico = carregar(publicada), atual = carregar(fonte)
assert.equal(publico.PEDIDO_PRONTO_0101,'public')
assert.equal(publico.MARCA_CRUA_0201,'public')
assert.equal(atual.PEDIDO_PRONTO_0101,'internal')
const corpo = {engine:'cinematic_ai',historia_3112:true}
const entra = (h,t,casa=true,b=corpo) => h.entraHistoria3112(b,t,15,casa,true)
const sim = [
 'Título: A ponte de papel\nHistória: Uma barqueira dobra um mapa molhado, põe o barco de papel na água e o segue até encontrar o remo perdido.\nEstilo visual: aquarela\nPersonagem principal: mulher de botas verdes\nNarração: voz feminina calma\nÁudio: chuva\nLegendas: não\nFormato: vertical\nDuração: 15 segundos',
 'Aqui está o pedido:\n**Personagens:**\n- Marido: florista de cabelo ruivo e óculos redondos\n- Esposa: pintora com um avental amarelo\n**Enredo:** Ele salva uma flor da chuva e ela pinta a flor na janela da loja.',
 'Create a short vertical clip in chalk. Characters:\n- Alma: a baker with brown curls and copper earrings\n- Nik: her brother in a floury apron\nStory: A gust blows a pie off the sill and Nik catches it in his hat.',
 'Title: A frozen note\nVisual style: ink\nRequirements:\n- vertical\n- fifteen seconds\nStory:\nAn organist frees a key with a warm glove and hears a chord from the empty loft.\nMain character: red scarf\nEditing: one take',
 'Título: El hilo\nHistoria: Una costurera sigue un hilo rojo hasta la calle y descubre que su perro lleva la madeja en la boca.\nEstilo visual: óleo\nPersonaje principal: costurera\nVoz: suave\nDuración: quince segundos',
 'Formato: vertical\n**Escena 1:** Una panadera abre el horno.\n**Escena 2:** Un pan tiene forma de llave.\n**Escena 3:** La llave abre el armario de las recetas.\nCámara:\n- plano fijo\n- luz natural',
 'Titre: Une cloche\nHistoire: Une femme tire sur un ruban et une petite cloche tombe dans sa tasse. Elle la pose sur le comptoir et appelle le chat.\nStyle visuel: gravure\nPersonnage principal: fleuriste\nVoix: douce\nDurée: brève',
 'Personnages:\n- Iris: grande, lunettes vertes\n- Paco: facteur à vélo\nIntrigue:\nUn paquet glisse du panier de Paco. Iris le ramasse et y découvre les graines de son jardin.\nSous-titres: aucun',
 'Titel: Das Holzboot\nGeschichte: Eine Frau schnitzt ein kleines Boot und legt es auf den See. Der Wind treibt es zu ihrem alten Steg zurück.\nVisueller Stil: Tusche\nHauptfigur: Frau mit Hut\nDauer: kurz\nSprache: Deutsch',
 'Szene 1: Ein Gärtner öffnet das Tor zum Garten.\nSzene 2: Die Blumen drehen sich zu ihm.\nSzene 3: Er nimmt die kleine Sonne aus der Tasche.\nRegeln:\n- keine Stimmen\n- ruhige Kamera',
 'Titolo: Il guanto rosso\nStoria: Un sarto trova un guanto sotto la porta e scopre che la sua gatta lo usa per dormire. Le cuce un cuscino.\nStile visivo: collage\nPersonaggio principale: sarto\nDurata: breve\nVoce: calma',
 'Cena 1: Uma mulher abre o quiosque com uma chave azul.\nCena 2: Um pássaro traz outra chave.\nCena 3: Ela abre a velha caixa de música.\nSom:\n- vento leve\n- assobio de pássaro\nFormato: vertical',
]
const nao = [
 'Enid: Did you put the spare oar in the shed before leaving for the station?\nTom: I thought you took it with you when the last ferry left.\nEnid: I only took the keys.',
 'Lia: Você deixou as ferramentas perto da escada quando saiu para abrir a porta do galpão do seu tio?\nRui: Deixei as duas caixas na varanda da oficina, debaixo do toldo azul.',
 'Inés: ¿Has visto el sobre que dejé junto a la máquina de escribir de la biblioteca esta mañana?\nLuz: Lo guardé en el cajón de arriba para que nadie se lo llevara por error.',
 'Título: Dois sinos\nEstilo: giz\nBia: O sino da praça já tocou ou eu ainda tenho tempo de buscar o meu casaco?\nCaio: Você tem tempo de sobra para ir até a loja e voltar.',
 '3 tips for keeping your paper boats afloat in a shallow pond\n- Start with stiff paper and fold it twice.\n- Seal every edge before launch.\n- Pick a calm corner away from the wind.',
 'Top 5 quiet places to draw a sunset in a fictional mountain town, ranked by the view from each bench. Include the clock tower, the old mill and the abandoned observatory.',
 'Create an advertisement for a new folding stool with a bright green seat. Show a gardener setting it up beside a fountain and folding it with one hand.\nCTA: Order yours now.',
 '[Verse]\nThe tiny moon was hiding in a pale blue shell beside the sea, the silver fish were singing back the words you wrote for me.\n[Chorus]\nHold the shell and count to three.',
 'Narration: The woman at the loom has been waiting for this shade of blue all summer. Today the postman finally brings her the thread and she finishes the last blanket on the shelf.',
 'HOOK: A woman circles the fountain with an empty basket.\nMICRO REWARD 1: A wooden fish falls from the water into her basket.\nPAYOFF: She puts the fish back and the fountain stops.',
 "Please don't change a word of this little tale. A woman takes the last train home, looks out of the window and sees a bright red scarf flying behind the last carriage.",
 '1. Spread the large sheet across a clean wooden table and smooth the edges. 2. Fold each corner toward the center. 3. Press firmly along each crease and turn the sheet over.',
]
function formas(h){
  for(const t of sim)assert.equal(entra(h,t),true,t)
  for(const t of nao)assert.equal(entra(h,t),false,t)
  assert.ok(!entra(h,nao[1].replace('\n',' / ')))
  assert.ok(!entra(h,'Título:\nOs dois sinos\nEstilo visual:\nGiz de cera\n'+nao[1]))
  assert.ok(!entra(h,'Estilo visual: giz\n'+nao[1].replace('Lia:', 'Voice 1:').replace('Rui:', 'Voice 2:')))
  assert.ok(!entra(h,'Requirements:\n- vertical\n- no music\n'+nao[11]))
  assert.ok(entra(h,'Scenes:\n1. A gardener notices a trail of blue paint in a row of empty pots.\n2. The trail leads under the garden gate.\n3. A tortoise with a blue shell emerges from the hedge.'))
  assert.ok(!entra(h,'Regras:\n- luz suave\n- tons frios\nPassos:\n- '+nao[1].replace('\n','\n- ')))
  assert.ok(entra(h,'História: “A mesa sumiu.”\nTema: “Uma casa sem móveis.”\n'+nao[1]))
  for(const label of ['Camera','Format','Rules','Sound','Visual style','Settings','Cast']){
    assert.ok(entra(h,sim[3].replace('Requirements',label)),label)
  }
  for(const [hist,est,pessoa] of [['Fabuła','Styl wizualny','Główna postać'],['Сюжет','Визуальный стиль','Главный герой'],['Hikâye','Görsel stil','Ana karakter'],['Verhaal','Visuele stijl','Hoofdpersoon']]){
    const t=hist+': '+sim[0].split('\n')[1]+'\n'+est+': pastel\n'+pessoa+': Ada\nFormat: portrait\nAudio: soft bells'
    assert.ok(entra(h,t),t)
    assert.ok(!entra(h,est+': pastel\n'+pessoa+': Marta\n'+nao[1]))
  }
  assert.equal(entra(h,sim[0].padEnd(2001,'a')),false)
  for(const marca of ['[Pexels: pond]','Use my exact words','PAYOFF:'])assert.equal(entra(h,marca+'\n'+sim[0]),false)
}
assert.equal(sim.length,12)
assert.equal(nao.length,12)
for(const t of [...sim,...nao]){
  assert.ok(t.length>160,t)
  const original=entra(base,t)
  assert.equal(entra(off,t),original)
  assert.equal(entra(atual,t,false),original)
  assert.equal(entra(atual,t,true,{...corpo,como_cliente:true}),original)
  assert.equal(entra(atual,t,true,{engine:corpo.engine}),original)
  assert.equal(entra(publico,t,false),sim.includes(t))
  assert.equal(entra(publico,t,true,{engine:corpo.engine,como_cliente:true}),sim.includes(t))
  assert.equal(atual.admiteVisual0101(t),base.admiteVisual0101(t))
}
formas(atual)
const cenasProntas = [
  'Handlung: Die Buchbinderin entdeckt zwischen den alten Seiten eine zerrissene Karte. Sie klebt die Hälften am Fenster zusammen und erkennt den Weg zum verschollenen Brunnen hinter ihrem Haus.\nAnforderungen:\n- Hochformat\n- leise\n- weich\n- kein Text\n- Abendrot\n- Regen\n- Kreide\n- nah\n- warm\n- kurz',
  'Scene 1 (0–5 seconds):\nVisual: A tailor unfolds a square of silk.\nNarration: A small surprise awaits.\nScene 2 (5–10 seconds):\nVisual: The silk catches the wind.\nNarration: The wind takes over.\nScene 3 (10–15 seconds):\nVisual: A kite rises above the roof.\nNarration: It finally flies.',
  'Video prompt: A ceramic artist finds a tiny footprint in a wet bowl.\nHook: The paw print moves.\nTwist: A mouse climbs out wearing a clay hat.\nPayoff: The artist makes a matching cup.\nImportant: Keep the bowl blue.',
  'Primera escena: Una mujer escucha un ruido en el puerto.\nSegunda escena: Saca una caja del agua.\nTercera escena: Se abre la tapa.\nCuarta escena: Un pato vuelve al mar.\nNarración femenina en español latino: alegre\nAnimación: acuarela',
  '0–3 seconds: Görüntü: Bir terzi eski bir sandığı açar.\nAnlatıcı: Yumuşak ses\n3-6 s: Görüntü: İçinden kırmızı bir uçurtma çıkar.\nEkran yazısı: Rüzgâr\n0:06–0:15 Görüntü: Uçurtma atölyenin penceresinden dışarı süzülür.',
  'A violin maker finds a melody carved into the wooden floor of her workshop and slides a paper strip across the grooves until the hidden tune fills the room.\nRequirements:\n- soft shadows\n- oak\n- dawn\n- close framing\n- no captions',
]
const outrasFormas = [
  '🐢 Pipa: Se a chuva continuar desse jeito, como vamos levar a cesta de morangos até a feira sem molhar os panos? / 🦊 Tico: Eu trouxe duas folhas enormes para cobrir a cesta inteira.',
  'Nila: I found a painted button under the floorboards of the old inn.\nOmar: That button used to belong to the station master.\nRina: His coat is still hanging by the ticket window.',
  'For a restful evening:\n- Put your notebook on a table away from the bed before turning in.\n- Leave tomorrow’s tasks on the first page.\n- Set a quiet alarm and dim the lights.',
  'Como fazer:\n1. Recorte uma tira de papel azul da largura de uma régua e dobre ao meio.\n2. Passe um fio de algodão pela dobra e faça um nó na ponta.\n3. Prenda a outra ponta na capa do caderno.',
]
function estrutura(h){
  function testar(t,aceita){
    assert.ok(Array.from(t).length>160,t)
    assert.equal(entra(h,t),aceita,t)
    assert.equal(h.admiteVisual0101(t,corpo,true),aceita,t)
  }
  for(const t of cenasProntas)testar(t,true)
  for(const t of outrasFormas)testar(t,false)
  const acoes=[
    'A potter notices tiny paw prints across a row of wet clay tiles.',
    'She follows the tracks to a wicker basket under the workbench.',
    'A kitten peeks out and rests a muddy paw on her sleeve.',
  ]
  for(const nome of ['Scene','Cena','Escena','Szene','Scène','Shot']){
    testar(acoes.map((acao,i)=>`- ${nome} ${i+1}: ${acao}`).join('\n'),true)
  }
  const ficha='Title: Small traces\nCharacters: A potter and a kitten\nStyle: watercolour\n'
  const numeros=acoes.map((acao,i)=>`${i+1}. ${acao}`).join('\n')
  testar(ficha+numeros,true)
  testar(numeros,false)
  testar(ficha+outrasFormas[3],false)
  testar(outrasFormas[0].replace(' / ','\n'),false)
  testar(cenasProntas[0].replace('Anforderungen','Feinschliff'),true)
  testar(cenasProntas[1].replaceAll('Narration:', 'Narrator:'),true)
  testar(cenasProntas[4].replaceAll('Görüntü:', 'Text on screen:'),true)
  let numero=0
  testar(cenasProntas[5].replace('Requirements','Finishing touches').replace(/^- /gm,()=>++numero+'. '),true)
  const musica='Música de fundo para a festa na praça central'
  assert.equal(musica.length,45)
  const tecnica=musica+': Imagine um conjunto de instrumentos de madeira tocando junto ao chafariz durante todo o filme.\nNotas adicionais:\n- Acrescente duas velas.\n- Mude a cor das mesas.'
  testar(tecnica,false)
  testar(tecnica.replace('na praça','nas praças'),true)
  for(const rotulo of ['Exact narration','Voiceover script'])testar(nao[8].replace('Narration',rotulo),false)
  const prosa='The basket opens and a flock of tiny paper birds flies over the water'
  const ajuste='A little paper boat follows the birds'
  const n=t=>t.match(/\p{L}/gu).length
  for(const itens of [['- ','- '],['1. ','2. ']]){
    const borda='Video style: '+prosa+'\nStory: '+prosa+'\n\nUnlisted finishing notes:\n'+itens[0]+ajuste+'\n'+itens[1]+'a'.repeat(n(prosa)-n(ajuste))
    testar(borda,true)
    testar(borda+'b',false)
    testar(borda.slice(0,-1),true)
  }
}
estrutura(atual)
function dialogoNoElenco(h){
  const testar=(cabecalho,x,y,aceita=false)=>{
    const t=cabecalho+':\n- Enid: '+x+'\n- Tom: '+y+'\nStory: A pair of rowers arrive on the riverbank at dawn. They find the old boat tucked beneath a willow and push it into the stream together.'
    assert.equal(entra(h,t),aceita,t)
    assert.equal(h.admiteVisual0101(t,corpo,true),aceita,t)
    assert.equal(entra(off,t),entra(base,t),t)
  }
  testar('Characters','Did you bring the spare oar?','I left it outside your house.')
  testar('Characters','Ready?','Already?')
  testar('Cast','“Wait here.”','"Too late."')
  testar('Characters','I found it.','Your coat is wet.')
  testar('Personagens','Eu trouxe o remo.','Você chegou tarde.')
  testar('Personajes','Yo llegué primero.','Tú llegaste después.')
  testar('Personnages','Je pars.','Tu restes.')
  testar('Figuren','Ich gehe allein.','Du bleibst hier.')
  testar('Personaggi','Io resto.','Tu vai.')
  testar('Postacie','Ja zostaję.','Ty idziesz.')
  testar('Персонажи','Я нашла весло.','Ты опоздал.')
  testar('Karakterler','Ben geldim.','Sen bekle.')
  testar('Personages','Ik blijf.','Jij gaat.')
  testar('Characters','Where is the oar?','A tall man in a striped shirt',true)
  testar('Characters','A tailor with a linen bag','A boatman in a blue coat',true)
  testar('Personnages','La boulangère du village','Le gardien du port',true)
  testar('Personagens','Lenço nos cabelos','Óculos nos olhos',true)
  testar('Requirements','Use my preferred angle','Keep my original colors',true)
}
dialogoNoElenco(atual)
for(const t of [...cenasProntas,...outrasFormas]){
  assert.equal(entra(off,t),entra(base,t))
  assert.equal(entra(atual,t,false),entra(base,t))
  assert.equal(atual.admiteVisual0101(t,corpo,false),base.admiteVisual0101(t))
}
console.log('PASS seis pedidos, quatro exclusões e limites de lista nas duas portas')
const visuais = [
  'Personagens:\n- Dália: jardineira com tranças e um chapéu amarelo\n- Teo: vendedor com avental azul\nCena 1: Ela sopra uma semente.\nCena 2: Ele ergue o chapéu e a recolhe.\nEstilo: pintura em guache.',
  'Visual style: cut paper\nCharacters:\n- Etta: a weaver in a wool cap\n- Len: a sailor in a green coat\nScene 1: Etta spins a silver thread.\nScene 2: Len ties it around a paper boat.\nFormat: portrait.',
]
function portaVisual(h){
  for(const t of visuais) {
    assert.ok(h.admiteVisual0101(t,corpo,true))
    assert.equal(h.admiteVisual0101(t,corpo,false),false)
    assert.equal(h.admiteVisual0101(t,{...corpo,como_cliente:true},true),false)
    assert.equal(h.admiteVisual0101(t,{},true),false)
  }
  for(const t of nao)assert.equal(h.admiteVisual0101(t,corpo,true),false,t)
}
portaVisual(atual)
for(const t of visuais){
  assert.equal(off.admiteVisual0101(t,corpo,true),false)
  assert.equal(base.admiteVisual0101(t),false)
  assert.equal(publico.admiteVisual0101(t,{},false),true)
  assert.equal(publico.admiteVisual0101(t,{como_cliente:true},true),true)
}
console.log('PASS forma, modos e exclusões')

const boa = {kind:'story',given:'a sailor returns a bell to a shop',why:'It belongs to the shop.',object:'bell',
  s1:'The sailor carries a brass bell across the floor',s2:'The sailor hangs the bell over the door',s3:'The sailor opens the door and smiles',
  place:'In a narrow shop with a blue door and two windows',
  l1:'The sailor brings a small brass bell back to the empty shop.',
  l2:'He stands on a chair and hangs the bell over the door.',
  l3:'He opens the door and hears the sound of home again.'}
const grande = {...boa,l1:boa.l1+' The door has been closed for longer than anyone in the town can remember.'}
const longa2 = {...grande,l2:boa.l2+' He steps down.'}
const tr = {...boa,
  l1:'Küçük dükkânın önündeki denizci heyecanla çantasını karıştırıyor.',
  l2:'Sonunda yıllardır yanında taşıdığı küçük pirinç çanı çıkarıyor ve kapının üzerine asıyor.',
  l3:'Sonra kapıyı açıyor ve yıllar sonra evinin sesini yeniden duyuyor.'}
const fi = {...boa,
  l1:'Vanha merimies seisoo suljetun pikkukaupan ikkunan vieressä.',
  l2:'Hän ottaa laukustaan pienen messinkikellon ja ripustaa sen varovasti oven yläpuolelle.',
  l3:'Kun hän avaa oven, hän kuulee jälleen tutun äänen ja hymyilee.'}
const curta = {tr:['Bir adam eski bir çanı eline alıyor ve usulca bakıyor.','Adam kapıya doğru gidiyor ve çanı oraya asıyor.','Sonra o kapıyı açıyor ve güzel bir ses duyuyor.'],
  fi:['Yksi mies ottaa pienen kellon ja katsoo sitä nyt.','Hän vie sen ovelle ja nostaa sen ihan hitaasti ylös.','Kun hän avaa oven, hän kuulee taas tutun äänen.']}
const ideia='A sailor returns a brass bell to a shop.'
const semResposta = null
async function escrever(h,opcoes,respostas,atrasos=[],disputar=false){
  agora=0
  const chamadas=[],escritas=[],sinais=[]
  const chamar=async (c,ms,sinal)=>{
    const nome=c.response_format.json_schema.name
    chamadas.push([agora,ms,c])
    if(nome==='leitura_ideia_3112')return '{"kind":"story","minor":false}'
    if(nome==='leitura_historia_3112')return '{"minor":false}'
    const i=escritas.push(c)-1
    sinais.push(sinal)
    const valor=respostas[i]
    if(valor===semResposta)return new Promise(resolve=>sinal.addEventListener('abort',()=>resolve(null),{once:true}))
    if(atrasos[i])await new Promise(resolve=>{
      globals.setTimeout(resolve,atrasos[i])
      sinal.addEventListener('abort',()=>{globals.clearTimeout(resolve);resolve()},{once:true})
    })
    return JSON.stringify(valor)
  }
  let resultado
  const p={ideia,lingua:'en',faixa:{min:34,max:48},prazoMs:24000,chamar,casa:true,historia_3112:true,...opcoes}
  const rodada=disputar?h.disputar3112(p,async()=>'reserva'):h.escreverHistoria3112(p)
  const fim=rodada.then(r=>{resultado=r})
  for(let i=0;i<8;i++){
    await new Promise(r=>setImmediate(r))
    if(resultado)break
    const [fn,t]=[...relogio].sort((a,b)=>a[1]-b[1])[0]??[]
    assert.ok(fn)
    agora=t
    relogio.delete(fn)
    fn()
  }
  assert.ok(resultado)
  await fim
  assert.equal(relogio.size,0)
  const {script,historia}=resultado
  return {script,historia,chamadas,escritas,tempo:agora,abortadas:sinais.map(s=>s.aborted)}
}
function ganhou(r,n,quantas=2){
  assert.ok(r.script,JSON.stringify(r.historia))
  assert.equal(r.historia.vencedora,n)
  assert.equal(r.escritas.length,quantas)
}
const lugares = {
  es:['En la sala de una tienda con dos ventanas y una puerta azul','Un patio de piedra','Bajo el puente junto al río, a la luz de la luna','Calle estrecha al atardecer'],
  pt:['Na varanda de uma casa com vista para o mar','Um salão vazio','No fundo de uma oficina onde a luz entra pela janela','Praça debaixo de chuva'],
  fr:['Dans la cour de la ferme, sous un ciel gris','Une petite gare','Au bord de la rivière avec un banc sous les arbres'],
  it:['Nella cucina di una casa con la porta aperta','Un cortile soleggiato','Sotto il ponte dove la strada incontra il fiume'],
  de:['In einer alten Werkstatt mit einem Fenster zur Straße','Am stillen See','Vor dem Haus auf der anderen Seite des Marktes'],
  pl:['W małym pokoju z oknem na ulicę','Stara kuźnia','Na środku placu, gdzie widać most i rząd drzew'],
}
const estrangeira={...boa,place:lugares.es[0]}
async function corrida(h){
  for(const extra of [{},{longa:true,ideia:sim[2]}]){
    const segunda=await escrever(h,extra,[grande,boa])
    ganhou(segunda,2)
    const primeira=await escrever(h,extra,[boa,semResposta])
    ganhou(primeira,1)
    assert.equal(primeira.tempo,0)
    assert.equal(primeira.abortadas[1],true)
    for(const rival of [longa2,semResposta]){
      const r=await escrever(h,extra,[grande,rival,boa])
      ganhou(r,1,3)
      assert.equal(r.escritas[2].reasoning_effort,'none')
      assert.equal(r.escritas[2].messages.at(-2).content,JSON.stringify(grande))
      assert.equal(r.tempo,rival?0:3000)
    }
    ganhou(await escrever(h,extra,[estrangeira,boa]),2)
    ganhou(await escrever(h,extra,[{...boa,s1:boa.s1.repeat(6)},boa]),2)
  }
}
async function janela(h){
  for(const longa of [false,true]){
    const revisoes=[]
    const op={longa,ideia:longa?sim[6]:ideia,lingua:'fi',conferir:async()=>{revisoes.push(agora);return null}}
    const lugar={...fi,place:estrangeira.place}
    const acao={...fi,s2:'El hombre cuelga la campana sobre la puerta de la tienda'}
    for(const primeira of [lugar,acao]){
      const r=await escrever(h,op,[primeira,semResposta],[4000])
      ganhou(r,1)
      assert.equal(r.tempo,7000)
      assert.equal(r.abortadas[1],true)
      assert.equal(revisoes.pop(),7000)
      assert.equal(r.chamadas.find(([, ,c])=>c.response_format.json_schema.name==='leitura_historia_3112')[0],7000)
      const s=await escrever(h,op,[primeira,fi],[4000,6000])
      ganhou(s,2)
      assert.equal(s.tempo,6000)
      assert.equal(revisoes.pop(),6000)
    }
    const curto=await escrever(h,{...op,prazoMs:9500},[lugar,semResposta],[4000])
    ganhou(curto,1)
    assert.equal(curto.tempo,5500)
    const corrigida=await escrever(h,op,[{...fi,l2:fi.l2.repeat(2)},semResposta,fi],[4000])
    ganhou(corrigida,1,3)
    assert.equal(corrigida.tempo,7000)
    assert.equal(revisoes.pop(),7000)
    const fraco=await escrever(h,op,[{...fi,place:'Quiet harbor pier, gray water, pale dawn'},semResposta],[4000])
    ganhou(fraco,1)
    assert.equal(fraco.tempo,4000)
  }
}
await janela(atual)
async function reservaFinal(h){
  for(const [chegada,inicio,espera] of [[4000,0,true],[8000,0,true],[11000,0,false],[13000,0,false],[14000,0,false],[8000,-2000,false]]){
    for(const rival of [true,false]){
      let revisao
      const op={longa:true,inicioDaRota:inicio,ideia:sim[6],prazoMs:35000,conferir:async()=>{
        revisao=agora
        return new Promise(resolve=>globals.setTimeout(()=>resolve(null),1000))
      }}
      const r=await escrever(h,op,[estrangeira,rival?boa:semResposta],[chegada,chegada+500],true)
      ganhou(r,espera&&rival?2:1)
      const t=chegada+(espera?(rival?500:3000):0)
      assert.equal(revisao,t)
      assert.equal(r.chamadas.find(([, ,c])=>c.response_format.json_schema.name==='leitura_historia_3112')[0],t)
      assert.equal(r.tempo,t+1000)
      assert.ok(r.tempo-inicio<16000)
    }
  }
}
await reservaFinal(atual)
console.log('PASS disputa em inglês aos 4, 8, 11, 13 e 14 s com concorrente pronta ou travada')
async function pisos(h){
  for(const [lingua,versao] of [['fi',fi],['tr',tr]]){
    const op={lingua}
    const r=await escrever(h,op,[versao,semResposta])
    ganhou(r,1)
    assert.equal(r.tempo,0)
    assert.ok(r.historia.palavras>=28 && r.historia.palavras<=31 && r.historia.letras>=190 && r.historia.letras<=250)
    const [l1,l2,l3]=curta[lingua]
    assert.equal(curta[lingua].join(' ').length,150)
    const pequena={...boa,l1,l2,l3}
    const ruim=await escrever(h,op,[pequena,pequena,pequena])
    assert.equal(ruim.historia.motivo,'tamanho',JSON.stringify(ruim.historia))
    ganhou(await escrever(h,op,[pequena,versao]),2)
  }
  const limite={...fi,l1:'Merimies odottaa vanhan kaupan oven vieressä.',l2:'Hän ottaa laukusta esiin sen pienen kellon ja ripustaa sen taas oven yläpuolelle.'}
  const op={lingua:'fi',longa:true,ideia:sim[1]}
  const certo=await escrever(h,op,[limite,semResposta])
  ganhou(certo,1)
  assert.equal(certo.historia.letras,190)
  assert.equal(limite.l1.length,45)
  assert.equal(certo.tempo,0)
  for(const [motivo,fora] of [['tamanho',{...limite,l2:limite.l2.replace('taas','nyt')}],['linha',{...fi,l1:limite.l1.replace('vanhan','uuden')}]]){
    const r=await escrever(h,op,[fora,fora,fora])
    assert.equal(r.historia.motivo,motivo,JSON.stringify(r.historia))
    ganhou(await escrever(h,op,[fora,limite]),2)
  }
  const poucas={...boa,l1:'The sailor carefully unwraps the battered brass instrument.',l2:'The familiar sound brings back memories of the neighborhood.',l3:'For the first time in twenty years he remembers exactly where it belongs.'}
  assert.ok([poucas.l1,poucas.l2,poucas.l3].join(' ').length>=190)
  assert.equal((await escrever(h,{},[poucas,poucas,poucas])).historia.motivo,'tamanho')
}
async function rubricas(h){
  for(const [campo,rotulo] of [['l1','**história:** '],['s2','estilo visual: '],['place','personagem principal: ']]){
    const suja={...boa,[campo]:rotulo+boa[campo]}
    const r=await escrever(h,{longa:true,ideia:sim[2]},[suja,suja,suja])
    assert.equal(r.script,null)
    assert.equal(r.historia.motivo,'formato')
  }
}
await corrida(atual)
await pisos(atual)
await rubricas(atual)
const recibo=async (h,op,resp)=>JSON.stringify(await escrever(h,op,resp))
for(const op of [{},{longa:true,ideia:sim[0]},{lingua:'fi'}]){
  for(const resp of [[boa,semResposta],[grande,boa,boa],[estrangeira,boa],[fi,fi,fi]]){
    const antes=await recibo(base,op,resp)
    assert.equal(await recibo(off,op,resp),antes)
    assert.equal(await recibo(atual,{...op,casa:false},resp),antes)
    assert.equal(await recibo(atual,{...op,historia_3112:false},resp),antes)
  }
}
assert.equal(await recibo(atual,{},[boa,semResposta]),await recibo(base,{},[boa,semResposta]))
ganhou(await escrever(publico,{casa:false},[grande,boa]),2)
console.log('PASS duas escritas, prazo, pisos e pedidos contra 76c5c94b5')
const {ritmoDaVozNoIdioma,SEEDANCE_SHORT_SECONDS:segundos}=deps('lib/durationByEngine.ts')
const {speechRateFor,narrationFitAt}=deps('lib/speechRate.ts')
const {minCoverageFor}=deps('lib/narrationFit.ts')
const {letrasEnchem}=deps('lib/create/falaDoFilmeGratis.ts')
const {vozDoFilmeCurto}=deps('lib/vozDoFilmeCurto.ts')
const {vozQueCabe}=deps('lib/vozQueCabe3011.ts')
const {narrationWordCount}=deps('lib/textLanguage.ts')
const falaDe=d=>[d.l1,d.l2,d.l3].join(' ')
const tabela=[
  ['de','Der Leuchtturmwärter Heinrich findet eine geheimnisvolle Flaschenpost. Unverkennbar ist die Handschrift seiner Großmutter. Am Weihnachtsmorgen erreicht Großmutters Segelboot den Heimathafen.',
    'Die Schneiderin entdeckt im alten Wintermantel eine kleine silberne Taschenuhr. Sie dreht vorsichtig an dem winzigen Rädchen. Plötzlich schlägt die Uhr und ihr alter Kater springt aus dem Schrank.'],
  ['tr','Çömlekçinin dükkânındaki mavi sürahiler sabahleyin kendiliğinden devriliyor. Tezgâhın arkasındaki kaplumbağanın kabuğundan rengârenk kurdeleler sarkıyor. Çömlekçi gülümseyerek kurdeleleri çözüyor.',
    falaDe(tr)],
  ['fi','Kaupunginkirjaston vahtimestari löytää lukusalista salaperäisen sateenvarjon. Sateenvarjon sisäpuolelle piirretyt pääskyset liikkuvat hiljalleen. Vahtimestari avaa ikkunan ja pääskyset lentävät ulos.',
    falaDe(fi)],
  ['ru','Смотрительница обсерватории открывает серебристую шкатулку. Внутри неожиданно загорается крошечное созвездие. Удивлённая смотрительница осторожно поднимает крышку и выпускает звёздочки наружу.',
    'На старой деревянной пристани рыбак вытаскивает из воды странную деревянную коробку. Он поднимает крышку и слышит знакомый голос. Из коробки вылетает его любимый попугай и садится ему прямо на плечо.'],
  ['pl','Właścicielka księgarni odnajduje tajemniczą pozytywkę. Zaniepokojona księgarka przekręca niewielką srebrną korbkę. Niespodziewanie wszystkie książki otwierają się jednocześnie na ostatniej stronie.',
    'Na końcu starej ulicy piekarz znajduje pod drzwiami maleńkie drewniane pudełko. Ostrożnie otwiera pokrywkę i nieśmiało zagląda do środka. W pudełku siedzi jego kot i trzyma w łapkach ostatnią bułkę.'],
  ['pt','A restauradora encontra uma fotografia misteriosa escondida na moldura. Reconhece imediatamente a paisagem fotografada. Cuidadosamente remove a fotografia e descobre outra paisagem idêntica.',
    'Na varanda da pequena marcenaria, a costureira encontra uma caixa de madeira. Ela levanta a tampa e reconhece o som. Dentro da caixa, um passarinho canta a melodia da antiga máquina de costura.'],
]
// Reproduz a escolha de voz e os dois caminhos de cobertura da rota do filme.
function reguaDoFilme(fala,language){
  const voz=vozDoFilmeCurto({engine:'cinematic_ai',seconds:segundos,narration:fala,language})
  function ritmo(personaSpeed){
    const rate=speechRateFor({family:'classic',language,voice:voz.voice,personaSpeed})
    rate.wordsPerSecond=ritmoDaVozNoIdioma(rate.wordsPerSecond,language)
    return rate
  }
  const palavras=narrationWordCount(fala,language)
  const ajustada=vozQueCabe(voz,v=>palavras/ritmo(v).wordsPerSecond,segundos)
  const letras=letrasEnchem(fala,segundos*minCoverageFor(segundos),language)
  const fit=v=>narrationFitAt(fala,segundos,ritmo(v.defaultSpeed))
  return {palavras,letras,base:fit(voz),ajustada:fit(ajustada)}
}
function reguas(h,mostrar=false){
  let aceitas=0
  assert.equal(tabela.length,6)
  for(const [lingua,...falas] of tabela){
    const medidas=[]
    for(const fala of falas){
      const r=reguaDoFilme(fala,lingua)
      const aceita=h.pisoPorLetras({lingua,casa:true,historia_3112:true},fala)
      assert.ok(r.palavras<34 && fala.length>=190 && fala.length<=250)
      assert.ok(!aceita || r.letras || r.base.ok,lingua+' sem ajuste')
      assert.ok(!aceita || r.letras || r.ajustada.ok,lingua+' com ajuste')
      if(lingua==='de' && fala===falas[0]){
        assert.equal(r.palavras,20)
        assert.equal(fala.length,190)
        assert.equal(r.ajustada.speech.toFixed(2),'11.11')
        assert.ok(!r.letras && !r.ajustada.ok && !aceita)
        const rente=fala.replace('eine geheimnisvolle','eine alte geheimnisvolle')
        assert.ok(reguaDoFilme(rente,lingua).letras)
        assert.equal(h.pisoPorLetras({lingua,casa:true,historia_3112:true},rente),false)
      }
      if(fala===falas[1])assert.ok(aceita,lingua+' segunda fala')
      aceitas+=Number(aceita)
      medidas.push([r.palavras,fala.length,aceita,r.base.ok,r.ajustada.ok,r.letras])
    }
    if(mostrar)console.log(lingua,JSON.stringify(medidas))
  }
  if(mostrar)console.log('PASS régua',aceitas,'aceitas, nenhuma recusada pelo filme')
}
reguas(atual,true)
const ingleses = [
  'Mountain meadow, late summer light','Brass lamp, dusty attic','Tall window, pale curtains',
  'Stone wall, wild roses','Open barn door','Copper sky, empty beach','Rainy night, railway platform',
  'Cold morning, frozen lake','Late evening, orchard path','Narrow cobbled street','Small farmhouse kitchen',
  'Round reading room','Beneath striped awnings','Two arches beside a fountain','Empty boardwalk, foggy dawn',
]
async function lugaresNaDupla(h,medir=false){
  const op={lingua:'fi'}
  const espera=async place=>{
    const r=await escrever(h,op,[{...fi,place},fi])
    assert.ok(r.script,JSON.stringify(r.historia))
    assert.equal(r.escritas.length,2)
    return r.historia.vencedora===2
  }
  let fora=0, dentro=0
  for(const place of Object.values(lugares).flat())if(await espera(place))fora++
  for(const place of ingleses)if(!await espera(place))dentro++
  if(medir)console.log('Lugares estrangeiros',fora,'/20, ingleses',dentro,'/15')
  assert.equal(fora,10)
  assert.equal(dentro,15)
  assert.ok(await espera('古い家の台所と大きな窓, light'))
  assert.ok(await espera(lugares.es[0]+', night'))
  assert.ok(!await espera('Cathedral courtyard, sandstone'))
  const so=await escrever(h,op,[{...fi,place:ingleses.at(-1)},semResposta])
  ganhou(so,1)
  assert.equal(so.tempo,0)
  assert.equal((await escrever(h,{},[{...boa,place:ingleses.at(-1)},semResposta])).tempo,0)
}
await lugaresNaDupla(atual,true)

for(const [de,para,prova] of [
  ['return narrationFitAt(fala, segundos, rate).speech >= piso','return true',reguas],
  ['minCoverageFor(segundos) * 1.05','minCoverageFor(segundos)',reguas],
  ['letrasItens * 2 > total','letrasItens > 0',estrutura],
  ['letrasItens * 2 > total','letrasItens > total',estrutura],
  ['letrasItens * 2 > total','letrasItens * 2 >= total',estrutura],
  ['cabecalhoCena.test(cena)','cabecalhoCena.test(t)',estrutura],
  [' || !!elenco || (cenas && tecnico)','',estrutura],
  ["'görüntü|bölüm|anlatıcı'","'bölüm|anlatıcı'",estrutura],
  ['.replace(emojiInicial, \'\')','',estrutura],
  ['<= 2000 && formaAdmitida0101(ideia, body, casa)','<= 2000 && formaAdmitida0101(ideia, {}, false)',portaVisual],
  ['agora + 3000 > limiteLonga','false',reservaFinal],
  ['+ tetoDupla(p) - prazoLeituraFinal','+ tetoDupla(p)',reservaFinal],
  ['(p.inicioDaRota ?? Date.now()) + tetoDupla(p)','Date.now() + tetoDupla(p)',reservaFinal],
  ['Math.min(fim, agora + 3000)','fim',janela],
  ['Math.min(fim, agora + 3000)','Math.min(fim, agora + 1000)',janela],
  ['Math.min(fim, agora + 3000)','agora + 3000',janela],
  ['linguaDoTexto2612(d.place)','true',janela],
  ['++falasElenco >= 2','++falasElenco >= 3',dialogoNoElenco],
  ['++falasElenco >= 2','++falasElenco >= 1',dialogoNoElenco],
  ['|| pessoaNaFala.test(t)','',dialogoNoElenco],
  ['|| aspas.test(t) ||','||',dialogoNoElenco],
  ['/[?¿？]/u.test(t)','false',dialogoNoElenco],
  ['dominantScript(d.place) || ','',lugaresNaDupla],
  ['const conteudo = conteudoPedido.has(nome)','const conteudo = false',formas],
  ['if (bloco && item && !conteudo) {','if (false) {',formas],
  ['bloco = blocoPedido.has(nome)','bloco = true',formas],
  ['!falanteNumerado.test(t) && (bloco','(bloco',formas],
  ['if (prontoNaEscrita(p) && !cabe)','if (false)',corrida],
  ['guardada ??= { raw, numero, cabe }','guardada = { raw, numero, cabe }',corrida],
  ['prontoNaEscrita(p) && (dominantScript(d.place)','false && (dominantScript(d.place)',corrida],
  ['const pisoLetras = 190','const pisoLetras = 191',pisos],
  ['linha ? 45 : pisoLetras','linha ? 44 : pisoLetras',pisos],
  ["|| p.lingua === 'en' || contarLetras3112(fala)","|| contarLetras3112(fala)",pisos],
  ['|| pisoPorLetras(p, fala)','',pisos],
  ['|| pisoPorLetras(p, t, true)','',pisos],
  ['&& !pisoPorLetras(p, fala)','',pisos],
  ['&& !pisoPorLetras(p, linhas[j], true)','',pisos],
  ['prontoNaEscrita(p) && campos.some(campoNaSaida)','false',rubricas],
]){
  assert.equal(fonte.split(de).length,2,de)
  await assert.rejects(async()=>prova(carregar(fonte.replace(de,para))),{code:'ERR_ASSERTION'},de)
}
console.log('PASS mutantes')

const casa=deps('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const velho='HOOK: [Pexels: ferry] A sailor takes the morning ferry to the other side of town.\nMICRO REWARD 1: [Pexels: parcel] A small parcel waits for him on the empty pier.\nPAYOFF: [Pexels: compass] He opens the parcel and finds his old compass inside.'
const abrir=(codigo,servidor=ler(rota))=>salaHistoria({
  source:(f,t)=>f===mod?codigo:f===rota?servidor:t,
  casa,ideia,ligado:corpo,velho,okIdeia:'{"kind":"story","minor":false}',okHistoria:'{"minor":false}',
})
const post=abrir(fonte)
const fechado=abrir(semPedido0201()(mod,publicada))
const roteiro=(api,language,d)=>api({language,topic:language==='tr'?'Bir denizci eski bir çanı alıp dükkâna geri götürüyor.':'Vanha merimies tuo kellon takaisin pieneen kauppaan.'},{
  nova:()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify({...d,pose:'moving',arrival:'none'})}}]}),
})
async function entrega(api,language,d){
  const r=await roteiro(api,language,d)
  assert.equal(r.res.status,200)
  assert.equal(r.meta?.historia?.ok,true,JSON.stringify([language,r.meta?.historia,r.res.body.script?.slice(0,80)]))
  assert.equal(r.res.body.short_film_in_band,true)
  assert.equal(r.res.body.fits,true)
  assert.equal(r.meta.historia.palavras,29)
  const falas=r.res.body.script.split('\n').filter(Boolean).map(l=>l.replace(/^.*?\]\s*/,''))
  assert.deepEqual(falas,[d.l1,d.l2,d.l3])
}
for(const [language,d] of [['tr',tr],['fi',fi]]){
  await entrega(post,language,d)
  const r=await roteiro(fechado,language,d)
  assert.equal(r.meta?.historia?.motivo,'tamanho')
  assert.ok(r.res.body.script.includes('old compass'))
}
const visual={kind:'visual',pose:'other',arrival:'none',lettering:[],object:'paper boat',why:'The thread keeps the boat close.',
  given:'1: silver thread\n2,3: paper boat',
  l1:'Etta has always wondered how far a little boat could go without her.',
  l2:'Len has a simple trick that lets her try it for herself.',
  l3:'She lets the boat go and brings it back with one pull.',
  s1:'Etta the weaver in a wool cap spins a silver thread',
  s2:'Len the sailor in a green coat ties the silver thread around a paper boat',
  s3:'Etta the weaver in a wool cap pulls the paper boat back to shore',
  place:'Beside a quiet stream with willow trees in the morning light'}
const v=await post({topic:visuais[1]},{leituraIdeia:'{"kind":"visual","minor":false}',
  nova:()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify(visual)}}]})})
assert.ok(v.prova.visual_0101)
assert.ok(v.res.body.script.includes(visual.s2))
const semPiso=ler(rota).replace("typeof pisoPorLetras !== 'function'","true")
assert.notEqual(semPiso,ler(rota))
await assert.rejects(()=>entrega(abrir(fonte,semPiso),'tr',tr),{code:'ERR_ASSERTION'})
console.log('PASS rota real, turco e finlandês, reserva e porta visual')
