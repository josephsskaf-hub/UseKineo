import assert from 'node:assert/strict'
import { createOfflineLoader } from './offline-ts-loader.mjs'
const G = 'app/api/generate-script/route.ts'

export function world(changes = {}, plan='pro', observar = null) {
  let clock, queue, events, calls
  const q = { select:()=>q, eq:()=>q, neq:()=>q, like:()=>q, is:()=>q, gte:()=>q, order:()=>q, limit:()=>q,
    maybeSingle: async()=>({data:{plan,has_paid:plan==='pro'}}), then: ok=>ok({count:0,data:[]}) }
  const ai = { chat:{ completions:{ create:async (req,op) => {
    if (!/world-class viral|You EXPAND|Describe one moving shot/.test(req.messages[0].content))
      return {choices:[{message:{content:'{"hook_promises_answer":false,"ends_with_concrete_answer":true}'}}]}
    observar?.(req.model)
    calls.push({req,op})
    const [content, elapsed = 0] = queue.shift() || ['']
    clock += elapsed
    if (content instanceof Error) throw content
    if (typeof content === 'function') return content(req)
    return {choices:[{message:{content}}]}
  }}}}
  const load = createOfflineLoader({
    evaluationTimeoutMs: 90000,
    source: (r,s) => changes[r] ?? s,
    globals:{ console: { log(){}, warn(){}, error: console.error }, setTimeout,clearTimeout,AbortController,AbortSignal,
      Date: class extends Date { static now(){return 1798632000000+(clock||0)} } },
    mocks:{
      'next/server':{ NextResponse:{ json:(body,o)=>({status:o?.status??200,body}) } },
      '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:{id:'offline', email:'reader@example.org'}}})},from:()=>q})},
      '@/app/api/admin/_shared/mrr':{isPayingPlan:p=>p==='pro'},
      '@/lib/openai':{openai:ai,OPENAI_SCRIPT_TIMEOUT_MS:35000},
      '@/lib/openaiDireto2512':{openaiDireto2512:()=>{ observar?.('direct'); return ai }},
      '@/lib/serverEvents':{writeServerEvent:async e=>{ events.push(e); return true }},
      '@/lib/openaiAlert':{looksOpenAiQuotaDead:()=>false,looksOpenAiHanging:()=>false,alertOpenAiExhausted:async()=>{}},
      '@/lib/safety/contentModeration':{moderateContent:async()=>({ok:true})},
      '@/lib/safety/topicModeration':{moderateTopic:async()=>({ok:true})},
      '@/lib/reverseTrial':{getEffectiveEntitlement:()=>({maxDurationSeconds:null}),TRIAL_ENTITLEMENT_COLUMNS:'plan'},
    }
  })
  return async (seconds, answers, extra = {}, route = G, raw = false) => {
    clock = 0; queue = [...answers]; calls = []; events = []
    const body = {topic:'Mara bakes a pie for the family next door', targetSeconds:seconds, language:'en',
      language_chosen:true, engine:'seedance', ...extra}
    const res = await load(route).POST({json:async()=>body,headers:new Headers()})
    if (raw) return { status: res.status, ...res.body, calls, events }
    assert.equal(res.status,200, JSON.stringify([seconds,extra.language,extra.topic?.slice(0,40),res.body]))
    const event = events.find(e=>e.name==='script_autofit_3012')
    if (event) assert.deepEqual(Object.keys(event.metadata).sort(),
      ['after_words','auto_continued','before_words','max_words','min_words','stage','target_seconds'])
    return { ...res.body, calls, event, events }
  }
}
