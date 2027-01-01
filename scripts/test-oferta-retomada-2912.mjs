// Real GenerateClient, polling and GET. Only the starting stage, browser, clock and external I/O are simulated.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pessoa, tela, GERADOR, FILMES } from './test-support/pessoa-na-tela-2712.mjs'

const userId = 'u1', generationId = 'historia-teste', renderId = 'montagem'
const { FILM_COMPLETE_TARGET_SECONDS } = createOfflineLoader()('lib/growth/filmComplete.ts')
const id = '11111111-2222-4333-8444-555555555555', url = '/ilha.mp4'
const row = { id, created_at:new Date().toISOString(), user_id: userId, render_id: renderId, status: 'completed', video_url: url, quality_mode: 'cinematic_ai', duration: 15 }
const free = { credits: 0, plan: 'free', hasPaid: false, isStarter: false, isCreator: false, isStudio: false,
  entitlementsResolved: true, entitlementTier: 'free', filmsDelivered: 1, trialActive: false, seedance15: true, kineo1: false }
const active = '/api/compose/active'
function server(video, mutant) {
  const tables = { events: [], videos: [{ ...row, user_id:'other', video_url:'/private.mp4' },
    { ...row, render_id:'another', created_at:'2001-01-01', duration:60 }, { ...row, status:'failed', duration:60 }, video] }
  const db = { from(name) {
    let rows = tables[name], fields
    return {
      select(cols) { fields = cols.split(',').map(k => k.trim()); return this },
      eq(k,v) { rows = rows.filter(r => r[k] === v); return this },
      gte(k,v) { rows = rows.filter(r => r[k] >= v); return this },
      order() { return this }, or() { return this },
      limit(n) { rows = rows.slice(0,n); return this },
      then(ok) { return ok({data:rows}) },
      maybeSingle() { return {data: rows[0] && Object.fromEntries(fields.map(k => [k,rows[0][k]]))} },
    }
  } }
  const load = createOfflineLoader({
    env: { NEXT_PUBLIC_SUPABASE_URL:'https://local.invalid', SUPABASE_SERVICE_ROLE_KEY:'fixture' },
    mocks: {
      'next/server': { NextResponse:{ json: body => body } },
      '@/lib/supabase/server': { createClient: () => ({ auth:{ getUser: () => ({data:{user:{id:userId}}}) } }) },
      '@supabase/supabase-js': { createClient: () => db },
      '@/lib/cinematic/claim': {}, '@/lib/cinematic/qualityRejection': {}, '@/lib/cinematic/sceneRetry': {},
    },
    source: (file,s) => mutant && file === 'app/api/compose/active/route.ts'
      ? s.replace('quality_mode: data.quality_mode', 'quality_mode: undefined') : s,
  })
  const c = load('lib/composeClaim'), claimId = c.composeClaimId(userId,generationId)
  const signed = { userId, generationId, claimId, status:'done', renderId, quality:'fast', cost:1 }
  tables.events.push({ id:claimId, user_id:userId, name:c.COMPOSE_CLAIM_EVENT, path:c.COMPOSE_CLAIM_PATH, session_id:generationId,
    metadata:{ generation_id:generationId, render_id:renderId, status:'done', quality:signed.quality, cost:1, authority:c.signComposeClaim('fixture',signed) } })
  const { GET } = load('app/api/compose/active/route')
  return path => GET({url:'https://local.invalid'+path})
}

const point = "  if (entryView !== 'render') {"
const stage = ['start in flight', GERADOR, point, `
  window.evidence = [falUsedRef.current,falQualityRef.current,finalVideoTiming,activationAccountStatus,notPaidProven,commercialPlan,episodeActor,deliveryOfferSlot,phase,renderId,publicVideoId,planTier]
  window.begin = phase => {
    setGenerationId('historia-teste')
    setRenderId(phase === 'composing' ? 'montagem' : null)
    setFalRequestIds(['scene'])
    falUsedRef.current = window.direct
    falQualityRef.current = 'cinematic_ai'
    setPhase(phase)
  }
  window.late = async () => {
    setAindaNoForno({desde:Date.now()-60000,motivo:'late'})
    await refreshServerActiveRender()
  }
  window.redraw = () => setRenderProgress(99)
`+point]
const clock = Date.now, schedule = globalThis.setTimeout
async function visit({ mode='server', patch={}, account=free, mutant=false, switchUser=false, expect=true, localQuality='fast' }={}) {
  const video = {...row,...patch}, get = server(video,mutant)
  const completed = await get(active+'?generationId='+generationId)
  assert.equal(completed.video_url,url)
  const reload = mode === 'reload' || mode === 'second'
  const snapshot = { userId, renderId, stage:'rendering', quality:localQuality, duration:60, startedAt:clock()-10000 }
  const storage = { *[Symbol.iterator]() {
    if (reload) localStorage.setItem('kineo_active_render_v1:u1',JSON.stringify(snapshot))
  } }
  let tick, now=clock(), exact=0
  const reply = async (path,body,address) => {
    if (path === active) {
      if (address === path) return [mode === 'notice' ? await get(address) : {state:'none'}]
      exact++
      return [await get(address)]
    }
    if (path === '/api/credits' || path === '/api/me/credits') return [account]
    if (path === '/api/me/plan') return [{plan:account.plan}]
    if (path === '/api/cinematic-clip-status') return [{},404]
    if (path.startsWith('/api/compose/status/')) return mode === 'second' ? [{},404]
      : [{phase:'done',video_id:id,final_video_url:url,quality_mode:'cinematic_ai',engine_used:'kling4'}]
    if (path === '/api/film-complete/preview') return [{state:'none'}]
    return null
  }
  Date.now = () => now
  globalThis.setTimeout = (fn,ms,...args) => {
    if (['pollFal','poll','fire'].includes(fn.name)) { tick = fn; return 0 }
    return schedule(fn,ms,...args)
  }
  let t
  try {
    t = await tela(pessoa(150),GERADOR,{initialUserId:userId,initialViralPrompt:'The paper island',initialChipSeed:.5,fluxoA:true,seedance15:true},
      '/studio/create?engine=seedance&duration=60',reply,stage,storage)
    globalThis.requestAnimationFrame = window.requestAnimationFrame
    if (mode === 'notice') await window.late()
    else if (!reload) {
      window.direct = mode === 'direct'
      window.begin(window.direct ? 'composing' : 'fal_polling')
      await t.assenta()
    }
    if (mode !== 'notice') {
      assert.ok(tick, mode+' poll')
      now += 1600
      await tick()
    }
    await t.assenta(12)
    const player = t.acha((p,tag) => tag === 'video' && p.src === url && (mode === 'notice' || p.controlsList === 'nodownload'))[0]
    assert.ok(player, mode+' completed')
    const cards = () => t.acha(p => p['data-kineo'] === 'film15-full-version-upsell')
    if (mode === 'direct' || localQuality === 'cinematic_ai') {
      player.props.onLoadedMetadata({currentTarget:{closest:()=>null,style:{},getAttribute:()=>null,setAttribute(){},duration:15,videoWidth:720,videoHeight:1280}})
      await t.assenta()
    }
    assert.equal(cards().length,Number(expect), mode+' offer '+JSON.stringify(patch)+' '+JSON.stringify(window.evidence))
    assert.equal(exact, ['direct','notice'].includes(mode) ? 0 : 1,mode+' exact reads')
    assert.equal(t.de('/api/film-complete/preview').length,Number(expect && Math.round(video.duration) < FILM_COMPLETE_TARGET_SECONDS),mode+' continuation')
    if (switchUser) {
      t.aba.m('@/components/AccountActorContext').useAccountActor = () => 'other'
      window.redraw()
      await t.assenta()
      assert.equal(cards().length,0,'switched account')
    }
    console.log('checked',mode,JSON.stringify(patch),expect)
    assert.equal(t.de(FILMES).length,0)
    assert.equal(t.de('/api/compose').length,0)
  } finally {
    Date.now = clock
    globalThis.setTimeout = schedule
    t?.fala()
    await t?.aba.desmontar()
  }
}
try {
  assert.equal((await server({...row,user_id:'other'})(active+'?renderId='+renderId)).state,'none')
  await visit({mode:'direct'})
  await visit({switchUser:true})
  await visit({mode:'reload'})
  await visit({mode:'second'})
  await visit({mode:'notice'})
  await visit({account:{...free,hasPaid:true,plan:'basic',isCreator:true},expect:false})
  await visit({account:{...free,entitlementsResolved:false},expect:false})
  await visit({patch:{duration:20}})
  await visit({patch:{duration:30}})
  await visit({patch:{duration:35},expect:false})
  await visit({mode:'reload',localQuality:'cinematic_ai',patch:{quality_mode:'fast'},expect:false})
  await visit({patch:{duration:null},expect:false})
  await visit({patch:{quality_mode:null},expect:false})
  await visit({mode:'reload',localQuality:'cinematic_ai',patch:{duration:null}})
  await assert.rejects(visit({mutant:true}), e => e.code === 'ERR_ASSERTION' && e.message.includes('server offer'))
  console.log('OK delivery, owned recovery, refresh, second tab, account switch, paid, unknown, 30/35s, quality, missing data, fallback, mutant caught')
} catch (err) { process.stderr.write(err.stack+'\n'); process.exitCode = 1 }
process.exit(process.exitCode ?? 0)
