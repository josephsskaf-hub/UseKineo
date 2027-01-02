import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { bancoFalso } from './test-support/rota-do-filme-2412.mjs'

const file = 'lib/limiteCampanha3012.ts'
const dia = '2027-01-02'
const conta = i => ({ userId:'user-'+i, generationId:'filme-'+i })
const linha = i => ({
  user_id:conta(i).userId, job_id:conta(i).generationId, country:'US', request_day:dia,
  reserved_milliusd:2355, settled_milliusd:null, released_at:null, piso_envios_0201:0
})
function carregar(mutante, pausas=[], sorteio=0) {
  const math = Object.create(Math)
  math.random = () => sorteio
  return createOfflineLoader({globals:{Math:math,setTimeout(fn,ms){if(pausas===null)return setTimeout(fn,ms);pausas.push(ms);fn()}},
    source:(f,s)=>{
      if(f!==file || !mutante)return s
      if(typeof mutante==='string')return mutante
      assert.equal(s.split(mutante[0]).length,2,mutante[0])
      return s.replace(...mutante)
    }})(file)
}
const atual = carregar()
function mundo({total=55000, n=1, falha='leitura', leituras=0, latencia=0, conflitos=0, pais='US'}={}) {
  const filmes = Array.from({length:n},(_,i)=>({...linha(i),country:pais}))
  const events = filmes.map((f,i)=>({name:'custo_fotos_3112',created_at:dia,session_id:f.job_id,
    metadata:{etapa:'inicio',pais_campanha:pais,request_id:'foto-'+i,fotos_milliusd:42}}))
  let restante=total-n*2397
  assert.ok(restante>=0)
  while(restante>0){
    const valor=Math.min(restante,2355)
    filmes.push({...linha(filmes.length),country:pais,settled_milliusd:valor})
    restante-=valor
  }
  const local = bancoFalso({kling4_trial_films:filmes,events},{},{})
  const stats = { consultas:0, tentativas:0, confirmacoes:0, chamadas:0 }
  async function aguardar() { stats.chamadas++; if(latencia)await sleep(latencia) }
  const db = {
    from(t){
      const q=local.from(t)
      let inserindo=false
      const proxy=new Proxy({}, {get(_,k){
        if(k==='then')return (ok,no)=>aguardar().then(()=>{
          if(t==='events' && !inserindo && ++stats.consultas<=leituras)throw Error('rede')
          return q
        }).then(ok,no)
        return (...args)=>{if(k==='insert')inserindo=true;q[k](...args);return proxy}
      }})
      return proxy
    },
    async rpc(nome,p){
      await aguardar()
      const f=filmes.find(x=>x.job_id===p.p_job_id && x.user_id===p.p_user_id)
      if(nome==='motor_filme_0201'){
        f.motor_0201=p.p_motor; f.estado_motor_0201=p.p_acao
        return {data:{code:'ok'}}
      }
      assert.equal(nome,'teto_envio_0201')
      if(!p.p_versao){
        stats.tentativas++
        if(falha==='rede')throw Error('rede')
        if(falha==='unavailable')return {data:{code:'unavailable'}}
        if(falha==='leitura')return {error:{code:'PGRST202'}}
        return {data:{code:'ler',versao:'local',dia,pais,piso:f.piso_envios_0201}}
      }
      stats.confirmacoes++
      if(stats.confirmacoes<=conflitos)return {data:{code:'mudou'}}
      if(falha==='confirmacao')return {error:{code:'timeout'}}
      if(falha==='perdeu'){
        f.piso_envios_0201=p.p_piso
        if(p.p_motor){f.motor_0201=p.p_motor;f.estado_motor_0201='reservar'}
        throw Error('perda da resposta')
      }
      return {data:{code:falha==='cap'?'cap':'ok'}}
    }
  }
  return {
    filmes,stats,db,avisos:()=>events.filter(e=>e.name==='teto_envio_falhou_0201'),
    enviar:(etapa='inicio',i=0,m=atual)=>m.reservarEnvio0201({...conta(i),db},etapa)
  }
}
async function regras(m) {
  for(const falha of ['leitura','confirmacao','rede','mudou']){
    const op={falha,conflitos:falha==='mudou'?6:0}
    const limite=mundo(op)
    assert.equal(await limite.enviar('inicio',0,m),true,falha)
    assert.equal(limite.avisos().length,1)
    const meta=limite.avisos()[0].metadata
    assert.deepEqual(Object.keys(meta).sort(),['etapa','motivo','total'])
    assert.ok(Object.values(meta).every(Number.isSafeInteger))
    assert.equal(meta.total,55000)
    assert.equal(await mundo({...op,total:55001}).enviar('inicio',0,m),false)
  }
  assert.equal(await mundo({falha:'unavailable',total:8000}).enviar('inicio',0,m),false)
  assert.equal(await mundo({falha:'cap',total:8000}).enviar('inicio',0,m),false)
  assert.equal(await mundo({pais:'BR',total:20001}).enviar('inicio',0,m),false)
  const semReserva=mundo({total:8000})
  semReserva.filmes[0].released_at=dia
  assert.equal(await semReserva.enviar('inicio',0,m),false)
  const repetido=mundo({total:55000})
  repetido.filmes[0].piso_envios_0201=2355
  assert.equal(await repetido.enviar('reenvio',0,m),false)
  for(const falha of ['leitura','ok']){
    for(const leituras of [1,2]){
      const x=mundo({falha,leituras,total:8000})
      assert.equal(await x.enviar('inicio',0,m),leituras===1)
      assert.equal(x.stats.consultas,2)
    }
  }
  for (const [etapa,extra] of [['muse2',1200],['kling45',3690],['kling',1229],['kling_apos_vidu',1425],['vidu',299],['refilmagem',0],['reenvio',103]]) {
    for(const falha of ['leitura','perdeu']){
      const a=mundo({total:55000-extra,falha})
      assert.equal(await a.enviar(etapa,0,m),true,etapa)
      assert.equal(a.avisos()[0].metadata.total,55000)
      assert.equal(await mundo({total:55001-extra,falha}).enviar(etapa,0,m),false,etapa)
    }
  }
}
async function disputas(mutante) {
  for(const sorteio of [0,0.999999]){
    for(const conflitos of [5,6]){
      const pausas=[], m=carregar(mutante,pausas,sorteio)
      const x=mundo({falha:'ok',conflitos})
      assert.equal(await x.enviar('inicio',0,m),true)
      assert.equal(x.stats.tentativas,6)
      assert.equal(x.stats.confirmacoes,6)
      assert.deepEqual(pausas,Array(5).fill(sorteio?120:20))
      assert.equal(x.avisos().length,conflitos===6?1:0)
    }
  }
}

// Cada participante tem a reserva original. As vinte chamadas começam antes
// de receber qualquer resposta. Contar só o gasto autorizado, sem somar duas
// vezes a reserva-base e o clipe que ela já cobre.
async function simultaneos(m,mostrar=false) {
  for(const [etapa,extra] of [['inicio',0],['kling',1229],['kling_apos_vidu',1425],['reenvio',103],['kling45',3690]]){
    const inicial=55000-extra
    const x=mundo({total:inicial,n:20,falha:'rede'})
    const deu=await Promise.all(Array.from({length:20},(_,i)=>x.enviar(etapa,i,m)))
    const aceitos=deu.filter(Boolean).length
    const custo=inicial+aceitos*extra
    assert.ok(custo<=65000,etapa+' '+custo)
    assert.equal(x.avisos().length,aceitos)
    assert.equal(aceitos,extra?1:20)
    const medido={job:'-',piso:0,total:0}
    await m.cabemPerdas3112(x.db,'US',dia,undefined,0,undefined,medido)
    assert.equal(medido.total,custo)
    if(mostrar)console.log({etapa,aceitos,custo,semConferencia:inicial+20*extra})
  }
}
// Todos os vinte aumentos cabem, juntos, até o último milésimo.
for (const etapa of ['vidu','reenvio','refilmagem']){
  const extra={vidu:299,reenvio:103,refilmagem:0}[etapa]
  const x=mundo({total:55000-20*extra,n:20,falha:'rede'})
  const ok=await Promise.all(Array.from({length:20},(_,i)=>x.enviar(etapa,i)))
  assert.ok(ok.every(Boolean))
  assert.equal(x.avisos().length,20)
  const saldo={job:'-',piso:0,total:0}
  await atual.cabemPerdas3112(x.db,'US',dia,undefined,0,undefined,saldo)
  assert.equal(saldo.total,55000)
  console.log('20/20',etapa,saldo.total)
}
// Instâncias sem memória compartilhada disputam o mesmo saldo.
async function servidores(mutante){
  const processos=Array.from({length:20},()=>carregar(mutante))
  for(const [etapa,extra] of [['kling_apos_vidu',1425],['kling45',3690],['vidu',299]]){
    for(const vagas of extra===299?[20,1]:[1]){
      const total=55000-vagas*extra
      const x=mundo({total,n:20,falha:'rede'})
      const r=await Promise.all(processos.map((m,i)=>x.enviar(etapa,i,m)))
      const aceitos=r.filter(Boolean).length
      const custo=total+aceitos*extra
      assert.ok(custo<=65000,etapa+' '+custo)
      if(vagas===20)assert.equal(aceitos,20)
      if(!mutante)console.log('20 instâncias',etapa,{aceitos,custo})
    }
  }
}
await servidores()
await regras(atual)
await disputas()
await simultaneos(atual,true)
const mutantes=[
  [regras,'55_000','55_001'],
  [regras,'!f || f.released_at ||','!f ||'],
  [regras,'envio.total <= LIMITE_COM_FOLGA','envio.total < LIMITE_COM_FOLGA'],
  [regras,'?? await conferirSoma(...args)','?? false'],
  [regras,'if (r.data?.code === \'cap\' ||',"if (false ||"],
  [regras,"name: 'teto_envio_falhou_0201'","name: 'ausente'"],
  [disputas,'TENTATIVAS = 6','TENTATIVAS = 5'],
  [disputas,'Math.random() * 101','Math.random() * 102'],
  [servidores,'if (!await cabe(0))','if (false)'],
]
for(const [teste,de,para] of mutantes){
  const mut=[de,para]
  const m=carregar(mut)
  await assert.rejects(()=>teste(teste===disputas||teste===servidores?mut:m),assert.AssertionError,de)
}
console.log('PASS folga e '+mutantes.length+' mutantes')
const base=carregar(execFileSync('git',['show','d2c3fe1e6:'+file],{encoding:'utf8'}))
for(const [nome,m,falha,conflitos] of [['base',base,'ok'],['normal',atual,'ok'],['sem RPC',atual,'rede'],['sem confirmação',atual,'confirmacao'],['6 mudanças, pausa máxima',carregar(null,null,0.999999),'ok',6]]){
  const x=mundo({latencia:60,falha,total:52000,conflitos})
  const inicio=performance.now()
  assert.ok(await x.enviar('inicio',0,m))
  console.log(nome,x.stats.chamadas,'chamadas',Math.round(performance.now()-inicio),'ms')
}
