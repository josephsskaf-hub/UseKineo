// Missão U. node scripts/test-elenco-do-autor-2912.mjs. Rota real em memória,
// simulador local de serviços e de relógio do leitor. Nenhum render.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { PESSOA, puro } from './test-support/filme-com-ficha-2712.mjs'
import { mundoDaRota } from './test-support/rota-do-filme-2412.mjs'
const load = createOfflineLoader(), casa = load('@/lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const autor = 'lib/cinematic/elencoDoAutor2912.ts', sem = 'lib/cinematic/elencoSemantico.ts', rota = 'app/api/generate-video-cinematic/route.ts'
const rosa = 'Rosa, an elderly baker with silver hair in a bun and a flour-dusted blue apron'
const tomas = 'Tomas, a thin old fisherman with a white beard and a yellow raincoat'
const visuais = [rosa + ', pulls one round loaf from a brick oven before dawn',
  'Rosa walks alone down an empty cobbled street before dawn, holding a small lantern and a loaf wrapped in white cloth',
  'Rosa bends down on a wooden pier and sets the wrapped loaf on the deck of a small green boat',
  tomas + ', sits on his small green boat in morning light and smiles at a warm round loaf',
  'Tomas carves a tiny wooden boat by lamplight inside his boat cabin at night',
  'Rosa and Tomas stand on the pier at sunrise, Tomas holds out the tiny carved wooden boat to Rosa, two steaming cups of tea on a barrel beside them']
const falas = ['Rosa bakes one extra loaf every single morning, and nobody in town knows why.',
  'Before sunrise, she carries it through the empty streets to the harbor,',
  'and leaves it on a small green boat, still warm.',
  'Old Tomas finds it there every day. He never asks who. He just smiles.',
  'At night, by lamplight, he carves her a little wooden boat, one patient cut at a time.',
  'And one morning, he is waiting for her on the pier, with two cups of tea.']
const roteiros = { A: falas, B: falas.map(t => t.replace('Rosa bakes one extra loaf every single morning', 'Rosa the baker makes one extra loaf every morning').replace('Old Tomas finds', 'Old Tomas, the fisherman, finds')), C: falas.map(t => t.replace('Old Tomas finds it there every day', 'On the harbor, Tomas finds it on his boat')) }
const script = (falas, imagens) => falas.map((t,i) => ['HOOK (0-4s)','MICRO REWARD 1','MICRO REWARD 2','ESCALATION','RHYTHM','PAYOFF'][i] + ': [Pexels: ' + imagens[i] + '] ' + t).join('\n')
const pessoa = (name, role = null) => PESSOA(name, { role_text: role, role_en: role })
const leitura = (protagonist = null, ...supporting) => ({ protagonist, supporting, places_and_orgs: [] })
const respostas = { vazio: leitura(), semPapel: leitura(pessoa('Rosa'), pessoa('Tomas')), soRosa: leitura(pessoa('Rosa','baker')), invertido: leitura(pessoa('Tomas'), pessoa('Rosa')), erro: null, prazo: null }
const igual = (p,t) => t
const retrato = 'lib/cinematic/retratoFiel2612.ts'
const uid = '11111111-1111-4111-8111-111111111111'
const nomes = elenco => puro(elenco.map(f=>f.nome))
// Só a versão local, inclusive quando não há acesso ao histórico.
if (process.argv.includes('--historia-a')) {
  const local = sala()
  for (const caso of Object.keys(respostas)) {
    conferirAtual(await local(roteiros.A,visuais,caso),'A',caso)
    console.log('A',caso,'OK')
  }
  await dupla(local)
  process.exit(0)
}
// Contrafactual sem U. Só as duas bibliotecas exclusivas de U voltam ao pai
// de 2d70a6a8f. A rota mantém T, V e W, exceto a chamada e o import de U.
const original = f => execFileSync('git',['show','df6a75bfb:'+f],{encoding:'utf8',maxBuffer:4e6}).replaceAll('\r\n','\n')
const arquivos = new Map([sem,retrato].map(f=>[f,original(f)]))
const semU = original(rota).split('\n').filter(l=>l.startsWith('    const elencoSemantico = '))
assert.equal(semU.length,1)
const junto = readFileSync(rota,'utf8').replaceAll('\r\n','\n')
const comU = junto.split('\n').filter(l=>l.startsWith('    const elencoSemantico = ') && l.includes('lerElencoDoAutor2912('))
assert.equal(comU.length,1)
const controle = junto.replace(comU[0],semU[0]).replace("import { lerElencoDoAutor2912 } from '@/lib/cinematic/elencoDoAutor2912'\n",'')
assert.ok(!controle.includes('lerElencoDoAutor2912'))
arquivos.set(rota,controle)
const base = (f,t) => arquivos.get(f) ?? t
const muda = (alvo, de, para) => (f,t) => {
  if (f !== alvo) return t
  assert.ok(t.includes(de),de)
  return t.replace(de,para)
}
const off = muda(autor,"'public' = 'casa'","'public' = 'off'")
const publico = muda(autor,"'public' = 'casa'","'public' = 'public'")
function sala(transformar = igual) {
  let caso, rodada = 0, lerPlano
  const usuario = { id:uid, email:casa, email_confirmed_at:'2026-01-01', created_at:'2026-01-01' }
  const tabelas = { profiles:[{ ...usuario, video_credits:400, plan:'creator', has_paid:true, trial_status:null, credit_rule:null }], events:[], videos:[], credit_debits:[] }
  const saldoSimulado=()=>({data:400,error:null})
  const mundo = mundoDaRota({usuario,tabelas,rpc:{debit_video_credits_service:saldoSimulado,refund_render_credits:saldoSimulado},
    source(f,t) {
      const s = transformar(f,t)
      // Só encurta os relógios do leitor, igualmente na base e na entrega.
      return f !== sem ? s : s.replace('LEITOR_SEGURO_ORCAMENTO_MS = 9_000','LEITOR_SEGURO_ORCAMENTO_MS = 100').replace('LEITOR_SEGURO_HEDGE_MS = 3_500','LEITOR_SEGURO_HEDGE_MS = 35').replace('LEITOR_SEGURO_PRAZO_MS = 7_000','LEITOR_SEGURO_PRAZO_MS = 70').replace('LEITOR_SEGURO_RESPIRO_MS = 250','LEITOR_SEGURO_RESPIRO_MS = 5')
    },
    rede: async () => { throw Error('serviço externo') },
    ia: async c => {
      const t=JSON.stringify(c.messages)
      if (/return its CAST/.test(t)) {
        if (caso === 'erro') throw Error('falha simulada')
        if (caso === 'prazo') return new Promise(() => {})
        return JSON.stringify(respostas[caso])
      }
      if (/camera operator/.test(t)) {
        const { cenas, elenco } = JSON.parse(c.messages[1].content)
        return JSON.stringify({ cenas: cenas.map(({ cena, CENA }) => ({
          cena, camera: 'people', nomes: lerPlano?.(CENA) ?? elenco.filter(p=>CENA.includes(p.nome)).map(p=>p.nome)
        })) })
      }
      if (/props master of a short film/.test(t)) return '{"object":null}'
      if (/continuity supervisor/.test(t)) return '{"scenes":[]}'
      if (/You are the casting director/.test(t)) return '{"characters":[{"name":"Rosa","description":"a woman in her thirties"}]}'
      return null
    } })
  const post=mundo.load(rota).POST
  return async (falas,visuais,resposta,duration=30,extra={},leitor) => {
    lerPlano = leitor
    rodada++; caso=resposta
    const generationId='22222222-2222-4222-8222-'+String(rodada).padStart(12,'0')
    const body={generationId,prompt:script(falas,visuais),original_idea:'',duration,engine:'seedance',voice_mode:'narrator',language:'en',script_mode:'verbatim',look:'animated3d',look_source:'create_film',dry_run:true,...extra}
    mundo.registro.length=0
    const res=await post(new mundo.NextRequest('https://www.usekineo.com/api/generate-video-cinematic',{method:'POST',headers:{'content-type':'application/json','x-vercel-ip-country':'US'},body:JSON.stringify(body)}))
    const j=await res.json()
    assert.equal(res.status,200,JSON.stringify(j).slice(0,300))
    assert.equal(tabelas.credit_debits.length,0)
    const eventos=tabelas.events.filter(e=>e.name==='cinematic_cast_checked')
    const chamadas=mundo.registro.filter(x=>x.tipo==='ia').map(x=>x.corpo)
    return {j, chamadas, evento:eventos.at(-1)?.metadata}
  }
}

// PROVAS
const fichas = (pistas, ideia='', lugares=[], loader=load, interna=true) => loader(autor).lerElencoDoAutor2912({casa:interna,segmentos:pistas.map(pexelsQuery=>({pexelsQuery,voiceover:'Nina Luis Luz Luc Anne Zoé Lina Giulia Piero Bia Иван רות Pip Mia Theo Paris Monday Kineo ABC Ada Tom Vera Lia Mickey Taylor Swift Zeus Amaya Iris Rosa Tomas'})),ideia,lugares})
const junta = (pistas, ideia='', lido=null, anterior=[], loader=load) => loader(sem).aplicarElencoSemantico(anterior,lido,pistas.join('\n'),{autor:fichas(pistas,ideia,lido?.places_and_orgs,loader)})
const historias=[
  [['Nina, the quiet florist in a red coat, opens a box.'], '', ['Nina']],
  [['Luis camina al río.', 'Luz (una panadera con delantal azul) sonríe.'], 'Luis es un pescador con barba blanca.', ['Luis','Luz']],
  [['Luc, un homme aux cheveux gris, marche.', 'Anne (une femme en vert) ouvre la porte.', 'Zoé, une boulangère, sourit.', 'Zoé court.'], '', ['Zoé','Luc']],
  [['Lina, eine Bäckerin mit silbernem Haar, öffnet ein Fenster.'], '', ['Lina']],
  [['Giulia porta il pane.', 'Piero, un uomo con la barba, sorride.'], 'Giulia è una donna con gli occhiali.', ['Giulia','Piero']],
  [['Bia, uma menina de oito anos, abre a porta.', 'Bia caminha até o cais.'], '', ['Bia']],
  [['Иван, старый рыбак в плаще, держит лодку.'], '', ['Иван']],
  [['רות (אישה עם שיער לבן) מחייכת.'], '', ['רות']],
  [['Pip, a brown dog with a blue collar, runs across the sand.', 'Mia, a young nurse, waves.'], '', ['Pip','Mia']],
  [['Theo (a 9-year-old boy with curly red hair) lifts a kite.'], '', ['Theo']],
  [['Paris, a city with a baker, sleeps.', 'Monday, a cold day, opens the story.', 'Kineo, a brand, opens a studio.', 'ABC, a young pilot, smiles.'], '', []],
  [['Ada, an engineer, walks home.', 'Tom, a sailor, waits.', 'A portrait of Vera, a painter, hangs in the hall.', 'Ada smiles at a photo of Vera.'], 'Vera is a painter with a green hat.', ['Ada','Tom']],
]
for(const [p,i,n] of historias) assert.deepEqual(nomes(junta(p,i)?.elenco??[]),n,p.join(' '))
assert.equal(junta(...historias[8].slice(0,2)).elenco[0].tipo,'animal')
assert.ok(load('lib/cinematic/folhaDePersonagem.ts').ehCrianca2612(junta(historias[9][0]).elenco[0]))
assert.equal(fichas(['Lia walks home.'],'Lia is a tall  woman with silver hair.')[0].canonica,'Lia, a tall  woman with silver hair')
assert.equal(fichas(['Mickey, a little mouse, runs.', 'Taylor Swift, a singer, waves.', 'Zeus, a farmer, smiles.', 'Amaya, a nurse, walks.'],'',['Amaya']).length,0)
assert.equal(fichas(['Nina smiles.', 'A letter mentions Rosa.'], 'Rosa is a baker.').length,0)
assert.equal(fichas(['Iris, a baker with red hair']).length,0)
assert.equal(fichas(['On the desk is a portrait of Iris, a baker, smiling.']).length,0)
assert.equal(fichas(visuais,'',[],load,false).length,0)
assert.equal(fichas(visuais,'',[],createOfflineLoader({source:publico}),false).length,2)
assert.equal(fichas(visuais,'',[],createOfflineLoader({source:off})).length,0)
const comOficio = load(sem).lerElencoSemantico(JSON.stringify(leitura(pessoa('Tomas','fisherman'),pessoa('Rosa'))),roteiros.B.join(' '))
const isolada = junta([visuais[0]],'',comOficio)
assert.deepEqual(nomes(isolada.elenco),['Tomas','Rosa'])
assert.equal(isolada.elenco[0].canonica,load(sem).aplicarElencoSemantico([],comOficio,visuais[0]).elenco[0].canonica)
console.log('12 histórias, idiomas, teto, criança, bicho, proteções e chaves OK')

// Executa as condições reais sem precisar montar uma conta com foto nem um
// episódio anterior. O leitor não deve ser chamado nestes caminhos.
function entrada(fonte,x) {
  const linhas=fonte.split('\n').filter(l=>/^    const (?:usarElencoSemantico|elencoSemantico) =/.test(l))
  assert.equal(linhas.length,2)
  const escopo={qualidadeHerdada:null,personagem:{ativo:true},hollywoodPath:false,estrelaFicha:null,
    desenhoInfantil:{ativo:false},classicVisualMode:'character_story',pedidoSemantico:{elenco:respostas.semPapel},
    elencoBase2411:[],prompt:script(falas,visuais),kling4TrialCandidate:false,verbatim:true,parsedScript:load('lib/scriptParser.ts').parseUserScript(script(falas,visuais)),
    duration:30,herancaPersonagem0612:null,customLead:null,body:{},casaExata0212:true,viaMultiBloco0612:{ativa:true},
    ehStandardMultiBloco0612:true,estrelaAtiva:false,aspectRequested:'9:16',
    vozPedida2511:load('lib/cinematic/falaDosPersonagens2511.ts').vozPedida2511,vaiEmBlocos0912:load('lib/cinematic/reguaMultiBloco0912.ts').vaiEmBlocos0912,
    lerElencoDoAutor2912:()=>assert.fail('leitor fora do escopo'),aplicarElencoSemantico:load(sem).aplicarElencoSemantico,...x}
  return Function(...Object.keys(escopo),ts.transpile(linhas.join('\n')+'\nreturn elencoSemantico',{target:ts.ScriptTarget.ES2022}))(...Object.values(escopo))
}
for(const x of [{duration:15},{desenhoInfantil:{ativo:true}},{estrelaAtiva:true},{estrelaFicha:{}},{customLead:{}},{body:{voice_mode:'characters'}},{qualidadeHerdada:{}},{herancaPersonagem0612:{}},{viaMultiBloco0612:{ativa:false}}]){
  assert.deepEqual(entrada(readFileSync(rota,'utf8'),x),entrada(arquivos.get(rota),x))
}

function conferir(j,caso) {
  const elenco=j.personagem.elenco
  assert.deepEqual(nomes(elenco),caso==='invertido'?['Tomas','Rosa']:['Rosa','Tomas'])
  assert.deepEqual(elenco.map(e=>e.protagonista),[true,false])
  assert.match(j.personagem.casting,/^fixo/)
  for (const f of elenco) {
    const descricao=f.nome==='Rosa'?rosa:tomas
    assert.equal(f.origem,'autor')
    assert.equal(f.canonica.split(';')[0],descricao)
    for(const p of j.elenco_epoca.elenco.filter(p=>p.nome===f.nome)) assert.equal(p.descricao.split(';')[0],descricao)
  }
  const blocos=j.omni_multibloco_0612.blocos
  assert.equal(blocos.length,2)
  let i=0
  const esperadas=[['Rosa'],['Rosa'],['Rosa'],['Tomas'],['Tomas'],['Rosa','Tomas']]
  const presentes=t=>['Rosa','Tomas'].filter(n=>new RegExp(n,'i').test(t))
  for(const b of blocos){
    const [cabeca,...linhas]=b.prompt_completo.split('\n')
    const refs=cabeca.split('REFERENCES: ')[1]?.split('.')[0]
    assert.ok(refs)
    const doBloco=new Set()
    for(const linha of linhas){
      assert.deepEqual(presentes(linha),esperadas[i],linha)
      assert.doesNotMatch(linha,/thirties|wearing a bun/i)
      assert.ok(linha.includes(visuais[i].split(',')[0]),linha)
      for(const n of esperadas[i++])doBloco.add(n)
    }
    assert.deepEqual(refs.match(/Rosa|Tomas/g),nomes(elenco).filter(n=>doBloco.has(n)),refs)
  }
  assert.equal(i,6)
}
function rejeitaErroNaMontagem(j) {
  for (const mudar of [
    t=>t.replace('REFERENCES:', 'SEM FOTOS:'),
    t=>t.replace(/second reference image shows \w+/, 'second reference image shows Rosa'),
    t=>t.replace('Rosa walks alone','Tomas and Rosa walk together'),
  ]) {
    const erro=puro(j), primeiro=erro.omni_multibloco_0612.blocos[0]
    primeiro.prompt_completo=mudar(primeiro.prompt_completo)
    assert.throws(()=>conferir(erro,'vazio'),{code:'ERR_ASSERTION'})
  }
}
const atual=sala(), antes=sala(base), desligado=sala(off)
function compara(a,b,id) {
  // Só os tempos medidos em milissegundos podem variar entre execuções.
  const bytes=x=>JSON.stringify([x.j,x.chamadas],(k,v)=>{
    if(k==='ms' && v && typeof v.espera_do_descritor==='number')return {...v,espera_do_descritor:0}
    return /(?:^|_)ms$|Ms$/.test(k)&&typeof v==='number'?0:v
  })
  const x=bytes(a),y=bytes(b)
  if(x!==y){
    let i=0
    while(x[i]===y[i])i++
    assert.fail(id+' índice '+i+' '+x.slice(i-65,i+100)+' ≠ '+y.slice(i-65,i+100))
  }
}
function conferirAtual(a,id,caso) {
  conferir(a.j,caso)
  assert.equal(a.evento.status,['erro','prazo'].includes(caso)?'falhou':'ok')
  if(id==='A' && caso==='vazio') rejeitaErroNaMontagem(a.j)
  assert.ok(a.chamadas.some(c=>JSON.stringify(c.messages).includes('return its CAST')))
  assert.ok(!a.chamadas.some(c=>JSON.stringify(c.messages).includes('You are the casting director')))
}
async function dupla(rodar) {
  const ambos = ['Rosa','Tomas']
  for (const [imagem,esperados] of [
    ['Tomas sits alone in his boat and repairs his old fishing net.', ['Tomas']],
    ['Tomas lowers the rope as she steps onto the pier.', ambos],
    ['Rosa and Tomas tie the little boat to the pier.', ambos],
    ['The husband and wife walk together down the old pier.', ambos],
    ['Tomas smiles and the two of them cross the wooden pier.', ambos],
    ['Tomas welcomes his wife on the pier in the morning light.', ambos],
    ['Tomas faces the camera while she stands with her back to it.', ambos],
    ['Tomas reaches out to take her hand at the edge of the pier.', ambos],
  ]) {
    const imagens = [...visuais]
    imagens[0] = imagens[0].replace('elderly baker','elderly wife')
    imagens[3] = imagens[3].replace('old fisherman','old husband')
    imagens[4] = imagem
    // Só o leitor simulado conhece o casal. A rota recebe a resposta pela chamada normal.
    const lerCasal = cena => {
      if (!cena.includes(imagem.replace(/\.$/,''))) return
      if (/\b(?:she|her|wife|the two of them)\b/.test(cena)) return ['Tomas','Rosa']
    }
    async function conferirPlano(leitor,nomes) {
      const {j} = await rodar(falas,imagens,'invertido',30,{},leitor)
      const plano = j.omni_multibloco_0612.blocos.flatMap(b=>b.prompt_completo.split('\n').slice(1))[4]
      assert.ok(plano.includes(imagem),plano)
      assert.deepEqual(ambos.filter(n=>plano.includes('Identity: '+n+',')),nomes,plano)
    }
    await conferirPlano(lerCasal,esperados)
    // Mesma imagem com o leitor literal de antes. Não completar uma omissão pelo texto.
    if (lerCasal(imagem)) await conferirPlano(undefined,ambos.filter(n=>imagem.includes(n)))
    console.log('Dupla OK',imagem)
  }
}
await dupla(atual)
for (const [id,f] of Object.entries(roteiros)) for(const caso of Object.keys(respostas)){
  const a=await atual(f,visuais,caso), b=await antes(f,visuais,caso), d=await desligado(f,visuais,caso)
  conferirAtual(a,id,caso)
  if(id==='A' && caso==='semPapel') assert.equal(b.j.personagem.casting,'sem_elenco')
  if(id==='B' && caso==='soRosa') assert.deepEqual(nomes(b.j.personagem.elenco),['Rosa'])
  compara(d,b,'off '+id+caso)
  console.log(id,caso,a.evento?.status,b.j.personagem.casting,'→',nomes(a.j.personagem.elenco),a.j.omni_multibloco_0612.blocos.map(b=>b.planos_curtos.length))
}

let semente=2912
const sorteia=xs=>{semente=(Math.imul(semente,1664525)+1013904223)>>>0;return xs[semente%xs.length]}
const distintos=new Set()
for(let k=0;k<40;k++){
  const n=sorteia(['Amira','Hana','Sofia','June','Dora','Rita','Ines']), lugar=sorteia(['market','school','bakery','tower','harbor','house']), cor=sorteia(['red','green','purple','yellow','orange'])
  const imagens=[n+', a young baker in a '+cor+' coat, walks to the '+lugar,n+' opens a wooden door','Tomas, an old fisherman, waves to '+n]
  const falas=[n+' found a little clue outside the old '+lugar+'.','She opened the door just before the morning sunrise.','There was Tomas, holding the missing key in his hands.']
  if (distintos.has(script(falas,imagens))) { k--; continue }
  distintos.add(script(falas,imagens))
  respostas.curta=sorteia([leitura(),leitura(pessoa(n),pessoa('Tomas')),leitura(pessoa(n)),leitura(pessoa('Tomas'),pessoa(n)),leitura(pessoa(n))])
  const args=[falas,imagens,'curta',15,{look:sorteia(['animated3d','cinematic','animated3d','anime','animated3d'])}]
  const b=await antes(...args)
  assert.ok(b.j.personagem && !b.j.omni_multibloco_0612)
  compara(await atual(...args),b,'15 s #'+k)
  compara(await desligado(...args),b,'off 15 s #'+k)
}
assert.equal(distintos.size,40)
console.log('40 filmes sorteados de 15 s, casa e off iguais à base')
const separados=await atual([...falas.slice(0,3),'She sits by the boat for a moment and then she walks slowly back home.', 'Old Tomas finds a loaf there every day and smiles in the warm morning sun.', 'At night he carves a little wooden boat by lamplight, one patient cut at a time.'],
  [...visuais.slice(0,3),'Rosa sits by the small green boat on the pier',visuais[3],visuais[4]],'vazio')
const porBloco=separados.j.omni_multibloco_0612.blocos.map(b=>b.prompt_completo.split('\n')[0].split('REFERENCES: ')[1]?.split('.')[0].match(/Rosa|Tomas/g))
assert.deepEqual(porBloco,[['Rosa'],['Tomas']])
console.log('Blocos com elencos separados',porBloco)
const alvos=[
  [autor,'if (f && (!descritos.has(k)',"if (f && n !== 'Tomas' && (!descritos.has(k)"],
  [autor,'if (acao(d?.depois ?? resto))','if (true)'],
  [autor,"origem: 'autor'","origem: 'modelo'"],
  [sem,'primeiro || autor[0]','autor[0]'],
  [sem,'.slice(0, PERSONAGEM_MAX_PERSONAGENS).map((f, i)', '.slice(0, 3).map((f, i)'],
  [retrato,'const literal = f[APOSTO_DO_AUTOR_2912]','const literal = undefined'],
]
for(const [i,m] of alvos.entries()){
  const mundo=createOfflineLoader({source:muda(...m)})
  const ler=(p,i='',sem=null)=>junta(p,i,sem,[],mundo)?.elenco??[]
  const f=ler(visuais,'',respostas.invertido)
  const fiel=mundo(retrato).elencoFiel2612(f,{pedido:'',roteiro:script(falas,visuais),epoca:null}).elenco
  assert.throws(()=>{
    assert.equal(ler(['Iris, a baker with red hair']).length,0)
    assert.deepEqual(nomes(f),['Tomas','Rosa'])
    assert.ok(f.every(p=>p.origem==='autor'))
    assert.equal(ler(historias[2][0]).length,2)
    assert.equal(fiel[1].canonica.split(';')[0],rosa)
  }, {code:'ERR_ASSERTION'},'sobreviveu mutante '+i)
}
console.log(alvos.length+' contraprovas reprovadas')


// Leitor real da rota, respostas de terceiros simuladas. Compare inclusive
// o texto final montado para o motor, sem confundir menção com ficha de U.
const antesDaVolta = new Map([autor, sem, retrato, rota].map(f=>[f,execFileSync('git',['show','c9fa74774:'+f],{encoding:'utf8',maxBuffer:4e6})]))
const vulneravel=sala((f,t)=>antesDaVolta.get(f)??t)
const planos = j=>j.omni_multibloco_0612.blocos.map(b=>b.prompt_completo).join('\n')
for(const [nome,atributo] of [
  ['Moana','a young girl with long curly hair'],['Elsa','a young queen with a blond braid'],
  ['Barbie','a young woman in a pink dress'],['Mona Lisa','a woman with folded hands'],['Einstein','an old man with wild white hair'],
]){
  const f=falas.map(t=>t.replaceAll('Rosa',nome).replaceAll('Tomas','Bruno'))
  const imagens=visuais.map(t=>t.replaceAll('Rosa',nome).replaceAll('Tomas','Bruno').replace(tomas.replace('Tomas','Bruno'),'Bruno'))
  imagens[0]=nome+', '+atributo+(nome==='Elsa'?', walks on the ice':', walks down the pier')
  const args=[f,imagens,'vazio']
  const novo=(await atual(...args)).j, semU=(await desligado(...args)).j, antigo=(await vulneravel(...args)).j
  const marca=x=>x.personagem.elenco.some(e=>e.nome===nome&&e.canonica.includes(atributo))
  assert.equal(planos(novo),planos(semU),nome)
  assert.equal(marca(novo),false,nome)
  console.log('motor',nome,'ficha antes/agora',marca(antigo),marca(novo),'nome no plano',planos(novo).includes(nome),'descrição no plano',planos(novo).includes(atributo))
}
const papeldog={...pessoa('Pip'),kind:'animal',species:'dog',species_text:null}
respostas.cachorro=leitura(pessoa('Rosa'),papeldog)
for (const pista of ['Next to Rosa, a small brown dog sits by the door','Behind Rosa, an old bearded fisherman in a yellow raincoat waits by the door','Rosa, a small dog and a boy walk along the pier','Pip, a brown dog with a red collar, runs ahead']){
  const f=falas.map(t=>t.replaceAll('Tomas','Pip'))
  const cenas=['Rosa opens the wooden bakery door early in the morning',pista,'Rosa walks slowly to the empty wooden pier','The tide rises under the abandoned wooden bridge','The small green boat rocks in the waves','Rosa smiles and holds out a lantern on the pier']
  const args=[f,cenas,'cachorro']
  const a=(await atual(...args)).j
  assert.equal(a.personagem.elenco[0]?.nome,'Rosa',pista)
  assert.equal(a.personagem.elenco[0]?.tipo,'humano')
  assert.ok(!/brown dog|bearded fisherman/.test(a.personagem.elenco[0].canonica))
  for(const linha of planos(a).split('\n').filter(l=>/Rosa (opens|walks|smiles)/.test(l))) assert.doesNotMatch(linha,/No people, no human figures/)
  assert.ok(!a.personagem.elenco.some(e=>e.nome==='Behind Rosa'||(e.nome==='Pip'&&e.protagonista)))
  console.log('motor com Rosa em primeiro:',pista)
}
