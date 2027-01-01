import { BRAND_URL } from '@/lib/brandIdentity'
import { cinematicClaimId } from '@/lib/cinematic/claim'
import { depoisDaResposta } from '@/lib/posResposta'
import { eid, event, read, rows, since, type DB, type Row } from './db'
import { seconds } from './offer'

const delay = 180000
const generation = (p: Row) => 'br-' + p.id + '-' + p.metadata.attempt
const refunded = (db: DB,p: Row) => read(rows(db,'refund').eq('metadata->>payment',p.metadata.payment).limit(1).maybeSingle())

export async function launch(db: DB, paid: Row, text: string, rescue = false) {
  const generationId = generation(paid), user = paid.user_id, secret = process.env.CRON_SECRET
  if (!secret || !text || (paid.metadata.payment && await refunded(db,paid))) return
  if (!await event(db,'launch',eid((rescue ? 'rescue:' : 'launch:') + generationId),{ generationId,rescue },paid.session_id,user)) return
  const run = async () => {
    const r = await fetch(BRAND_URL + '/api/generate-video-cinematic', {
      method:'POST', cache:'no-store', redirect:'error', signal:AbortSignal.timeout(240000),
      headers:{ 'Content-Type':'application/json', authorization:'Bearer ' + secret, 'x-kineo-service-user':user, 'x-kineo-service-country':'BR' },
      body:JSON.stringify({ generationId, prompt:text, engine:'seedance', duration:seconds, language:'pt',
        language_chosen:true, script_mode:'ai', voice_mode:'narrator', aspect:'9:16', allow_shorter_duration:false }),
    })
    const body = await r.json().catch(() => null)
    if (!r.ok && !body?.pending && !body?.queued && !body?.retryable &&
        (body?.charged === false || r.status === 400 || r.status === 422))
      await event(db,'failed',eid('failed:' + generationId),{},paid.session_id,user)
  }
  if (!depoisDaResposta('br-film',run)) await run()
}

export async function progress(db: DB,p: Row,text: string,retry?: string): Promise<Row> {
  const m=p.metadata, user=p.user_id, original=generation(p)
  let gen=original
  if (await refunded(db,p)) return {state:'reversed'}
  const find = (names:string[]) => read(db.from('events').select('metadata').eq('session_id',gen).eq('user_id',user)
    .in('name',names).order('created_at',{ascending:false}).limit(1).maybeSingle())
  const closed = await find(['render_parked_closed'])
  if (closed?.metadata.outcome === 'resumed' && closed.metadata.resume_generation_id) gen=closed.metadata.resume_generation_id
  const composed = await find(['stranded_composed','stranded_recovery_composed','stranded_ready_sent'])
  if (composed?.metadata.render_id) {
    const v = await read(db.from('videos').select('id,video_url,final_video_url').eq('user_id',user)
      .eq('render_id',composed.metadata.render_id).eq('status','completed').maybeSingle())
    if (v?.final_video_url || v?.video_url) {
      await event(db,'filmed',eid('filmed:' + gen),{video:v.id},p.session_id,user)
      return {state:'ready', video:v.id, url:v.final_video_url || v.video_url}
    }
  }
  const claim = await find(['cinematic_submission_claim'])
  const debit = await read(db.from('credit_debits').select('refunded_at').eq('user_id',user)
    .eq('render_id','cinematic-' + cinematicClaimId(user,gen)).maybeSingle())
  if (debit?.refunded_at || (!debit && (claim?.metadata.status === 'released' || !claim && await read(rows(db,'failed').eq('id',eid('failed:' + gen)).maybeSingle())))) {
    if (await find(['render_parked']) && !await find(['render_parked_closed'])) return {state:'filming'}
    if (retry !== gen) return {state:'failed',generation:gen}
    const metadata = {...m,finished:null,attempt:m.attempt+1,started:new Date().toISOString()}
    const updated = await read(db.from('events').update({metadata}).eq('id',p.id).eq('user_id',user)
      .eq('metadata->>attempt',String(m.attempt)).select('id').maybeSingle())
    if (updated) await launch(db,{...p,metadata},text)
    return {state:'paid'}
  }
  if (!claim && !debit && !composed && gen === original) {
    if ((m.started || p.created_at) <= since(delay)) await launch(db,p,text,true)
    return {state:'paid'}
  }
  return {state:'filming'}
}

export async function recover(db: DB) {
  const pending = await read(rows(db,'paid').lt('created_at',since(delay)).is('metadata->>finished',null)
    .order('metadata->>checked',{ nullsFirst:true }).order('created_at').limit(20))
  for (const p of pending) {
    const o = await read(rows(db,'open').eq('id',p.metadata.order).eq('user_id',p.user_id).single())
    const {state} = await progress(db,p,o.metadata.text)
    const finished = ['ready','failed','reversed'].includes(state) || null
    await db.from('events').update({metadata:{...p.metadata,finished,checked:Date.now()}}).eq('id',p.id).eq('metadata->>attempt',String(p.metadata.attempt))
  }
}
