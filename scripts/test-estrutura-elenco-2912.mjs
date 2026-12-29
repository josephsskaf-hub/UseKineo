// node scripts/test-estrutura-elenco-2912.mjs
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const autor='lib/cinematic/elencoDoAutor2912.ts', sem='lib/cinematic/elencoSemantico.ts'
const anterior = new Map([autor,sem].map(p=>[p,execFileSync('git',['show','c9fa74774:'+p],{encoding:'utf8'})]))
const antes=createOfflineLoader({source:(f,t)=>anterior.get(f)??t}), atual=createOfflineLoader()
const ler=(loader,pistas,voz='',leitor=null,ideia='')=>loader(autor).lerElencoDoAutor2912({casa:true,segmentos:pistas.map(pexelsQuery=>({pexelsQuery,voiceover:voz})),leitor,ideia})
const nome=x=>Array.from(x,f=>f.nome).join(', ')||'—'
function corrige(pista,voz='',extras=[]){
  const p=[pista,...extras]
  const ruim=ler(antes,p,voz)
  assert.ok(ruim.length,'não reproduziu: '+pista)
  assert.equal(ler(atual,p,voz).length,0,pista)
  console.log('corrigido',pista,nome(ruim))
}
for(const p of ['Next to Rosa','Behind Rosa','Beside Rosa','With Rosa']) corrige(p+', a small brown dog sits by the door','Rosa walks home.',['Rosa walks home.'])
corrige('Behind Rosa, an old bearded fisherman waits by the door','Rosa opens the door.',['Rosa walks home.'])
corrige('Rosa, a small dog and a boy walk along the pier','Rosa smiles.',['Rosa opens the door.'])
corrige('Rosa, a dog and a boy, walk home.','Rosa smiles.',['Rosa walks.'])
for(const p of ['Tokyo, a young woman walks under neon lights','London, a detective walks in the fog','New York, a young dancer runs to the subway','Dawn, an old fisherman pushes his boat into the water','Night, a lonely man stands under a street lamp','Close-up, an old man smiles at the camera','Rolex, a Swiss watchmaker, opens its first workshop','Mount Everest, a sleeping giant, stands above the clouds','Titanic, a giant ship with four funnels, sails into the night']) corrige(p,'Hana arrives late.')
const famosos=['Moana, a young girl with long curly hair, sails a small canoe','Elsa, a young queen with a blond braid, walks on the ice','Barbie, a young woman in a pink dress, smiles','Mona Lisa, a woman with folded hands, smiles in a dark museum hall','Einstein, an old man with wild white hair, writes on a blackboard']
for(const p of famosos) corrige(p,p.split(',')[0]+' finds a box.')
const rosa={name:'Rosa',kind:'human',species:'human',role:null,age_text:null}
const leitor={protagonist:rosa,supporting:[{name:'Pip',kind:'animal',species:'dog'}],places_and_orgs:[]}
const p=['Rosa opens the door.','Pip, a brown dog, runs home.']
const aplica=l=>l(sem).aplicarElencoSemantico([],leitor,p.join(' '),{autor:ler(l,p,'Rosa and Pip walk home.',leitor)})
assert.equal(aplica(antes).protagonista,'Pip')
assert.equal(aplica(atual),null)
assert.equal(nome(ler(atual,p,'',leitor)),'Pip')
assert.equal(nome(ler(atual,p,'Pippa runs home.')),'—')
assert.equal(nome(ler(atual,['Rosa walks.'],'Rosa walks.',null,'Next to Rosa, a little dog sits.')),'—')
assert.equal(ler(atual,['Rosa, a young baker, walks.','Beside Rosa, a small brown dog, sits.'],'Rosa walks.')[0].canonica,'Rosa, a young baker')
for(const [primeiro,segundo] of [['Rosa, a baker with a linen apron','Nico, a courier with a bicycle'],['Pip, a brown dog','Theo, a small boy with a kite']]){
  const f=ler(atual,[primeiro+', walks.',segundo+', smiles.'],primeiro.split(',')[0]+' meets '+segundo.split(',')[0]+'.')
  assert.deepEqual(Array.from(f,x=>x.canonica),[primeiro,segundo])
}
const grupos=[
  ['lugar','Kyiv|Berlin|São Paulo|Venice|Brooklyn','a young fisherman, walks to the water'],
  ['hora','Sunrise|Dusk|Midnight|Noon|Twilight','an old woman, opens a window'],
  ['câmera','Pan|Tracking|Zoom|Overhead|Cutaway','a young girl, lifts a kite'],
  ['marca','Omega|Nike|Adidas|Cartier|Ford','a skilled watchmaker, opens a workshop'],
  ['título','Prelude|Epilogue|Chapter|Prologue|Finale','a tired sailor, smiles'],
  ['dia','Montag|Martes|Mercredi|Giovedì|Пятница','a young baker, walks to work'],
  ['mês','Januar|Febrero|Mars|Aprile|Май','a small brown dog, runs'],
]
const casos=grupos.flatMap(([grupo,n,acao])=>n.split('|').map(x=>[grupo,x+', '+acao+'.']))
casos.push(['de','Hamburg, eine Bäckerin, hält ein Brot.'],['es','Madrid, una panadera, abre la puerta.'],['fr','Lyon, une femme, marche.'],['it','Roma, una donna, sorride.'],['ru','Москва, старый рыбак, идёт домой.'])
casos[34]=['he','ינואר (אישה עם שיער לבן) מחייכת.']
assert.equal(new Set(casos.map(c=>c[1])).size,40)
console.log('| Categoria | Pista | U antigo | U novo |\n|---|---|---|---|')
for(const [grupo,pista] of casos){
  const voz='The door opens and someone steps inside.'
  const velho=nome(ler(antes,[pista],voz)), novo=nome(ler(atual,[pista],voz))
  console.log('| '+[grupo,pista,velho,novo].join(' | ')+' |')
  assert.equal(novo,'—',pista)
}
