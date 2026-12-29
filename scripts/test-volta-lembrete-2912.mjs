// GET e seleção reais, dados inventados, respostas e correio só em memória.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222'
const now = Date.parse('2026-12-30T11:00:00Z')
const ago = minutes => new Date(now - minutes * 60000).toISOString()
const view = (video_id, minutes = 20) => ({
  user_id: 'owner', name: 'video_ready_viewed', created_at: ago(minutes),
  metadata: video_id === undefined ? {} : {video_id, surface: 'library'},
})
const other = (name, video_id = A) => ({...view(video_id),name})
const noop = () => ''
let count = 0

async function check(events, expected, options = {}) {
  count++
  const film = {user_id:'owner',status:'completed',duration:45}
  const tables = {
    videos: [{...film,id:A,title:'Old',created_at:ago(140)}, {...film,id:B,title:'Newest',created_at:ago(70)}],
    events, profiles:[{ id:'owner', email:'person@example.invalid', video_ready_sent_at:null, email_opted_out:false, ...options.profile }],
  }
  const messages = [], receipts = []
  let packs = 0
  function from(table) {
    let rows = tables[table].slice(), columns
    const query = {
      select(fields) { columns = fields.split(',').map(x => x.trim()); return query },
      in(k, values) { rows = rows.filter(r => values.includes(r[k])); return query },
      eq(k, v) { rows = rows.filter(r => r[k] === v); return query },
      is(k, v) { return query.eq(k,v) },
      gte(k,v) { rows = rows.filter(r => r[k] >= v); return query },
      lte(k,v) { rows = rows.filter(r => r[k] <= v); return query },
      order(k, opts) { if (k === 'created_at') rows.sort((a,b) => a[k].localeCompare(b[k]) * (opts.ascending ? 1 : -1)); return query },
      async range() {
        if (options.error && table === 'events') return {data:null,error:{message:'offline'}}
        return {data:rows.map(row => Object.fromEntries(columns.map(field => {
          const [alias,key] = field.split(':metadata->>')
          return [alias, (key ? row.metadata?.[key] : row[alias]) ?? null]
        }))), error:null}
      },
      update() { assert.equal(table,'profiles'); return query },
      insert(row) { assert.equal(table,'events'); receipts.push(row) },
    }
    return query
  }
  const { GET } = createOfflineLoader({
    env: { KINEO_LIFECYCLE_EMAILS_ENABLED:'true', CRON_SECRET:'fixture', RESEND_API_KEY:'fixture', NEXT_PUBLIC_SUPABASE_URL:'https://example.invalid', SUPABASE_SERVICE_ROLE_KEY:'fixture' },
    globals: {
      Date: class extends Date { static now() { return now } },
      fetch: async (_, options) => { messages.push(JSON.parse(options.body)); return {ok:true} },
    },
    source: (file, text) => file.endsWith('send-video-ready/route.ts') && options.mutation ? text.replace(...options.mutation) : text,
    mocks: {
      'next/server': {NextResponse:{json: data => data}}, '@supabase/supabase-js':{createClient:()=>({from})},
      '../serverEvents':{}, '@/lib/lifecycle/freshFetch':{}, '@/lib/lifecycle/skipStamp':{},
      '@/lib/emailSuppression':{emailFooterHtml:noop,emailFooterText:noop,unsubscribeHeaders:()=>({})},
      '@/lib/lifecycle/suppression':{loadLifecycleSuppression:async()=>({isSuppressed:()=>options.suppressed})},
      '@/lib/lifecycle/videoReadyFooter':{isSubscriberProfile:()=>false,videoReadyFooterFromRows:()=>({kind:'plan_generic',html:''})},
      '@/lib/credits/filmeNaCompra2612':{numerosDoRodape:noop},
      '@/lib/credits/regraDaConta2701':{regrasDe:()=>({}),regrasParaTexto:noop},
      '@/lib/publishPackServer':{garantirPacote:async()=>{ packs++; return {} }},
      '@/lib/publishPackEmail':{packEmailHtml:noop,packEmailText:noop},
      '@/lib/videoShareLink':{publishHref:noop,unpublishHref:noop},
      '@/lib/filmFeedback':{feedbackRowHtml:noop,feedbackRowText:noop},
      '@/lib/growth/filmReady60s':{film60UpsellEligible:()=>false},
      '@/lib/growth/filmCompleteCopy':{}, '@/lib/growth/filmComplete':{},
    },
  })('app/api/cron/send-video-ready/route.ts')
  const call = () => GET({headers:{get:()=> 'Bearer fixture'}})
  if (options.error) await assert.rejects(call(),/offline/)
  else {
    const result = await call()
    if (options.invalid) assert.equal(result.all_downloaded,false,'ID duvidoso não é download')
  }
  const sent = expected === null ? 0 : 1
  assert.deepEqual([messages.length, receipts.length, packs], [sent,sent,sent], 'sem envio adicional, caso '+count)
  if (!sent) return
  assert.equal(receipts[0].name,'video_ready_nudge_sent')
  assert.equal(receipts[0].metadata.video_id,B)
  assert.equal(receipts[0].metadata.saw_ready_screen,expected,'atribuição a B')
  assert.match(messages[0].subject, expected ? /Newest.*saved/ : /Your video is ready/)
  assert.match(messages[0].html, expected ? /Download the MP4/ : /Watch &amp; download/)
}
await check([],false)
await check([view(A)],false)
await check([view(B)],true)
await check([view(B),view(A)],true)
await check([{...view(B),user_id:'other'}],false)
await check([view(undefined,100)],true)
await check([view(undefined,150)],false)
await check([view('??')],null,{invalid:true})
for (const name of ['video_downloaded','video_download_clicked','video_download_manual_link_clicked','video_ready_email_sent','stranded_ready_sent','stranded_fast_ready_sent']) {
  await check([view(A),other(name)],null)
}
await check([view(B)],null,{profile:{video_ready_sent_at:ago(5)}})
await check([view(B)],null,{profile:{email_opted_out:true}})
await check([view(B)],null,{suppressed:true})
await check([],null,{error:true})
for (const mutation of [['row.video_id === entry.id','true'],[', video_id:metadata->>video_id','']]) {
  await assert.rejects(check([view(A)],false,{mutation}),/atribuição a B/)
}
console.log('OK · lembrete, ID de A e B, legado, supressões, falha sem envio e duas mutações')
