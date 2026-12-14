import { createHash } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'

// One founder project. No user-supplied direction, upload path or alternate voice text.
const hash = (v:string) => createHash('sha256').update(v).digest('hex')
const expires = Date.parse('2026-12-14T09:00:00Z')
const scriptId = 'cf3a91a221a05a0e1072bf9ae75b6ef69c1738fc0eb959734ea06ea1bded17e0'
const requestId = '014b89577ef5a913a00229755aa24b224835f524033cc67855db394dddf316a8'
export function isRiverFilm(house:boolean, seconds:unknown, script:unknown) {
  return house && seconds === 60 && Date.now() < expires && typeof script === 'string'
    && hash(script.trim().replace(/\s+/g,' ')) === scriptId
}

// Carry visual identifiers independently of camera position. A cut never resets
// an object's state. The fourth act starts with the verified state of act three.
type State = 'floating' | 'stuck' | 'released'
type Beat = { before:State; after:State; shot:string }
const beats: Beat[] = [
  { before:'floating', after:'floating', shot:'0-7s: Cora gently launches the red paper boat from the bank. 7-15s: water level tracking shot, Mia runs along the bank, her eyes following the boat as it rounds a bend. Cora follows on land.' },
  { before:'floating', after:'stuck', shot:'0-6s: close view of the red paper bow drifting onto a thin forked twig protruding from the lake. The paper catches. 6-15s: from the bank Mia stretches one paw then her fluffy tail towards the distant boat, well short of it. It remains caught. Cora watches from her side.' },
  { before:'stuck', after:'released', shot:'0-6s: Cora wades in beside Mia, who climbs onto her broad back. 6-12s: as Cora reaches the twig, Mia leans from her back and gently lifts the red paper bow clear with one paw. 12-15s: the boat drifts free ahead. Mia stays on Cora.' },
  { before:'released', after:'released', shot:'0-9s: warm sunset. The red paper boat glides freely across open water. Cora swims just behind, Mia riding safe and dry on her back. 9-15s: camera pulls back to show the two friends sailing behind the boat into the golden reflection. Hold this ending. No twig or return to land.' },
]
const cast = 'Original cinematic 3D cartoon, soft fur, amber sunlight after rain on the same tree-lined lake. Only two friends. Cora is a large chestnut capybara with a blunt muzzle, tiny round ears, a blue crossbody satchel. Mia is a tiny golden squirrel, one quarter her height, cream belly, one bushy curled tail. Keep scale, species, clothes and colours fixed. One tiny folded red paper boat. Natural animal movements, mouths closed, no writing.'
export function directRiverFilm(house:boolean, seconds:number, narration:string, durations:number[]) {
  if (!isRiverFilm(house, seconds, narration) || durations.length !== beats.length ||
      durations.some(s=>s!==15)) return null
  if (beats.some((b,i)=>i>0 && b.before !== beats[i-1].after)) return null
  return beats.map(b=>cast+' '+b.shot)
}

const spanish = "Cada vez que llovía, Cora, la capibara del bolso azul, llevaba un barquito de papel rojo al lago. Y Mía, la pequeña ardilla dorada, corría por la orilla para ver hasta dónde llegaba. En la curva, desaparecía. Aquella tarde, el barco se detuvo. La punta quedó atrapada en una rama, en medio del agua. Mía estiró la patita, pero hasta su enorme cola era demasiado corta para alcanzar el barquito. Entonces Cora entró al agua muy despacio, sin levantar ni una ola. Mía se subió al lomo de su amiga y, con mucho cuidado, soltó la punta del papel. Pero esta vez ninguna de las dos quiso volver a la orilla. Cuando el sol se escondió tras los árboles, el barquito rojo seguía a flote. Y justo detrás, con Mía en el lomo y el bolso azul al hombro, nadaba Cora. Por primera vez, las dos eran parte del viaje."
export function dubPath(generation:string) {
  return 'vo-'+hash('river-es:'+generation)+'.mp3'
}

// Only the render owner after the primary generation claim has settled.
// Exactly one extra speech call, never a second video or a second debit.
export async function companionVoice(db:SupabaseClient, userId:string, generation:string) {
  if (Date.now() >= expires || !generation || !userId || spanish.length>1000) return
  const job = await db.from('mcp_studio_jobs').select('idempotency_key')
    .eq('user_id',userId).eq('generation_id',generation).eq('engine','seedance')
    .eq('duration',60).eq('format','film').abortSignal(AbortSignal.timeout(2000)).maybeSingle()
  if(job.error || !job.data?.idempotency_key || hash(job.data.idempotency_key)!==requestId) return
  const {openai} = await import('@/lib/openai')
  const audio = await openai.audio.speech.create({
    model:'tts-1-hd', input:spanish, speed:1, voice:'nova',
  },{maxRetries:0,timeout:18000})
  const bytes = new Uint8Array(await audio.arrayBuffer())
  if (!bytes.length) throw Error('No Spanish audio')
  const stored = await db.storage.from('voiceovers').upload(dubPath(generation),bytes,{contentType:'audio/mpeg',upsert:false})
  if(stored.error) throw Error('Spanish audio not stored')
}
