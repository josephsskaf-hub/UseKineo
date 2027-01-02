import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { fonteGit } from './test-support/dupla-abre-3012.mjs'
import { bancoFalso, ENV_FALSO } from './test-support/rota-do-filme-2412.mjs'
import { modoComoEscrita0201 } from './test-support/modos-historia-0101.mjs'
import { salaHistoria } from './test-support/sala-historia-3112.mjs'
import { ideia, gato, ceia, filmarCeia } from './test-support/ceia-0201.mjs'

const id = '11111111-1111-4111-8111-111111111111'
const casa = createOfflineLoader()('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const cliente = 'writer@example.org'
const arquivos = new Map()
const armazenamento = { env: ENV_FALSO, db: bancoFalso({}, null, {id}, arquivos) }
const escrever = salaHistoria({ source:modoComoEscrita0201('off'), armazenamento, casa, ideia, ligado:{historia_3112:true},
  texto:JSON.stringify({...gato,l2:'We looked away for a moment and the whole ham was gone before we could eat.'}), velho:'', okIdeia:'{"kind":"story","minor":false}', okHistoria:'{"minor":false}' })
const obra = await escrever({}, {user:{id,email:casa}})
assert.equal(obra.prova.mapa_0201.motivo, 'ok')

async function filme(email, falhar = false, source) {
  const reservas = [], video = []
  const r = await filmarCeia({ arquivos, source, email, obra, id, falhar, corpo:{historia_3112:true},
    aoEnviar:(url,bytes)=>{ if (/queue\.fal\.run\/(meta\/muse-video-2|google\/gemini)/.test(url)) video.push({url,bytes}) },
    bancoDoCredito:()=>({motor_filme_0201:args=>{ reservas.push(args.p_acao); return {data:{code:'ok'}} }}) })
  assert.equal(r.status, 200, JSON.stringify(r.json).slice(0,200))
  assert.equal(video.length, 1, r.pedidos.map(p=>p.url.split('?')[0]).join(' '))
  const {url, bytes} = video[0]
  assert.equal(typeof bytes,'string')
  const pedido = JSON.parse(bytes)
  if (email === cliente) {
    assert.match(url, /google\/gemini/)
    assert.deepEqual(reservas, [])
    assert.doesNotMatch(bytes, /THE SET:|\{\{set:/)
    return bytes
  }
  assert.match(url, /meta\/muse-video-2/)
  assert.deepEqual(reservas, ['reservar'])
  const salvo = r.claim[0].metadata.response
  assert.equal(salvo.cena_do_roteirista.mapa_foto.motivo, 'lida')
  assert.match(pedido.prompt, /THE SET: .*rectangular dining table to the right of the small gray tabby cat/)
  assert.match(pedido.image_url, falhar ? /flux/ : /qwen/)
  assert.equal(salvo.abertura_3112.url, pedido.image_url)
  assert.equal(salvo.scene_fal_inputs[0].image_url, pedido.image_url)
  assert.doesNotMatch(JSON.stringify(r.tabelas.events), /THE SET:|table to the right of the small gray tabby cat/)
  for (const t of [ceia.start,...ceia.props]) assert.ok(!JSON.stringify(r.tabelas.events).includes(t))
  const repor = r.mundo.load('lib/mapaPrivado0201.ts').reporMapa0201
  assert.equal((await repor(id,salvo.scene_fal_inputs[0])).prompt, pedido.prompt)
  const fotos = r.tabelas.events.filter(e=>e.name==='custo_fotos_3112')
  assert.equal(fotos.filter(e=>e.metadata.qwen || e.metadata.fotos_milliusd===25).length, falhar ? 2 : 1)
  assert.equal(fotos.filter(e=>e.metadata.fotos_milliusd===15).length, 2)
  assert.ok(fotos.every(e=>e.metadata.pais_campanha==='US'))
  const muse = r.mundo.load('lib/cinematic/motorPadrao0201.ts').custo0201('muse2')
  assert.equal(salvo.kling4_trial.cost_usd, muse)
  const {cabemPerdas3112} = r.mundo.load('lib/limiteCampanha3012.ts')
  const dia = new Date().toISOString().slice(0,10)
  const custo = muse*1000 + fotos.reduce((s,e)=>s+e.metadata.fotos_milliusd,0)
  for (const estado_motor_0201 of ['reservar','entregar']) {
    const linha = { country:'US',request_day:dia,released_at:null,settled_milliusd:null,reserved_milliusd:2355 }
    const total = custo + (estado_motor_0201==='reservar' ? linha.reserved_milliusd : 0)
    const filmes = [{...linha,job_id:fotos[0].session_id,motor_0201:'muse2',estado_motor_0201},
      {...linha,job_id:'outro',reserved_milliusd:60000-total}]
    const db = bancoFalso({events:fotos,kling4_trial_films:filmes},null,{id},arquivos)
    assert.equal(await cabemPerdas3112(db,'US',dia),true)
    filmes[1].reserved_milliusd++
    assert.equal(await cabemPerdas3112(db,'US',dia),false)
  }
}
await filme(casa)
await filme(casa,true)
const base = fonteGit('9d90e5d00')
assert.ok(base)
assert.equal(await filme(cliente), await filme(cliente,false,base.fonte))
console.log('OK mapa e Muse com Qwen e FLUX, cliente igual à base')
