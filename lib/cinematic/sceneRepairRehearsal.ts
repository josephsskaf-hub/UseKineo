import { inspectSceneSequence } from './finalShotAudit'

// Rehearsal only. No renderer, queue, storage or payment dependency. Decisions
// use exact CFR frames and cut boundaries verified on the final assembled file.
// A planned timestamp, a low aggregate score or an untimed claim is insufficient.
type Shape = { width:number; height:number; fps:number; frames:number }
type Master = Shape & { revision:string; manual:boolean; attempts:number }
type Observation = {
  index:number; startFrame:number; endFrame:number
  verdict:'pass'|'identity'|'action'|'object'|'uncertain'
}
type Screening = { revision:string; source:'frames'; shots:readonly Observation[] }
type Block = { prompt:string; lines:readonly string[]; seconds:number }
type Replacement = Shape & {
  forRevision:string; candidate:string; index:number
  reviewedCandidate:string; subjectMatches:boolean; actionMatches:boolean
  propsMatch:boolean; entryMatches:boolean; exitMatches:boolean
}

const natural = (n:number) => Number.isSafeInteger(n) && n>0
const identifier = (v:string) => typeof v === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(v)
const stop = (reason:string) => ({mode:'review' as const,reason})

// A fragmented MP4 may hold the very first video frame longer because of
// audio encoder delay. Rebuilding timestamps as frame/fps would shift every
// cut. Accept only an observed integer cadence, optionally with that one
// initial offset. Supply presentation timestamps, not decode-order packets.
export function sourceFrameClock(shape:Shape, ticks:readonly number[], timescale:number) {
  if (!natural(timescale) || !natural(shape.fps) || !Array.isArray(ticks) ||
      ticks.length < 2 || ticks.length > 3600 || ticks.length !== shape.frames) return
  const step = timescale/shape.fps
  const first = ticks[0]
  const delay = ticks[1]-first-step
  if (!natural(step) || first < 0 || delay < 0 || delay > step) return
  for (let i=0; i<ticks.length; i++) {
    if (!Number.isSafeInteger(ticks[i]) || ticks[i] !== first+i*step+(i ? delay : 0)) return
  }
  return {timescale,first,step,delay}
}

export function rehearseSceneRepair(master:Master, blocks:readonly Block[], screening:Screening, replacement?:Replacement) {
  if (master.manual !== false || master.attempts !== 0 || !identifier(master.revision) ||
      screening.revision !== master.revision || screening.source !== 'frames') return stop('source')
  if (!natural(master.width) || !natural(master.height) || !natural(master.frames) ||
      ![24,25,30,50,60].includes(master.fps) || ![15,30,35,45,60].includes(master.frames/master.fps) ||
      !Array.isArray(blocks) || !blocks.length || blocks.length>4 || !Array.isArray(screening.shots)) return stop('format')
  let offset = 0, index = 0
  const faults:Observation[] = []
  for (const block of blocks) {
    if (!natural(block.seconds) || block.seconds>15) return stop('block')
    const plan = inspectSceneSequence(block.prompt,block.lines,block.seconds)
    if (!plan) return stop('timeline')
    for (const shot of plan) {
      if (shot.evidence !== 'aligned') return stop('script')
      const observed = screening.shots[index]
      if (!observed || observed.index !== index || observed.startFrame !== (offset+shot.start)*master.fps ||
          observed.endFrame !== (offset+shot.end)*master.fps) return stop('boundaries')
      if (observed.verdict !== 'pass') {
        if (!['identity','action','object'].includes(observed.verdict)) return stop('uncertain')
        faults.push(observed)
      }
      index++
    }
    offset += block.seconds
  }
  if (offset*master.fps !== master.frames || index !== screening.shots.length) return stop('coverage')
  if (!faults.length) return {mode:'keep' as const}
  if (faults.length !== 1 || index < 2) return stop('scope')
  const {startFrame:start,endFrame:end,index:target,verdict} = faults[0]
  const frames = end-start
  const cut = {index:target, start, end, frames, defect:verdict,
    anchorBefore:start>0 ? start-1 : null, anchorAfter:end<master.frames ? end : null}
  if (!replacement) return {mode:'preview' as const,cut}
  const r = replacement
  if (!identifier(r.candidate) || r.forRevision !== master.revision || r.candidate === master.revision ||
      r.candidate !== r.reviewedCandidate || r.index !== target) return stop('revision')
  if (r.width !== master.width || r.height !== master.height || r.fps !== master.fps || r.frames !== frames) return stop('length-or-format')
  if (![r.subjectMatches,r.actionMatches,r.propsMatch,r.entryMatches,r.exitMatches].every(v=>v===true)) return stop('review')
  // Half-open intervals. Never use the replacement soundtrack.
  return {mode:'simulation' as const,cut,audio:'original' as const,
    slices:[{source:'original',from:0,to:start},{source:'replacement',from:0,to:frames},
      {source:'original',from:end,to:master.frames}].filter(slice=>slice.from<slice.to)}
}
