import { createHash } from 'node:crypto'
import { contaDaCasaExata } from '@/lib/internalAccounts'

// Before the MCP job exists, narrow the experiment to the approved script.
// After generation use the authenticated birth record. No new provider requests.
const scriptDigest = 'be62e782a4e7b4a95a7f8876280b17c90bde7645971b7e659805a5102449fa27'
export function inRepairPilot(email: string | null | undefined, seconds: unknown, story: unknown) {
  return seconds === 60 && typeof story === 'string' && Date.now() < Date.parse('2026-12-14T09:00:00Z') &&
    contaDaCasaExata(email) && createHash('sha256').update(story.trim().replace(/\s+/g,' ')).digest('hex') === scriptDigest
}

const colour = 'red|black|white|yellow|blue|grey|gray|brown|green|golden|silver|purple|orange'
const nouns = 'cap|coat|jacket|scarf|hat|raincoat|door|key|gear|umbrella'
const change = /\b(?:changes?|without|different|takes? off|removes?|swaps?|discards?|puts? on|another|second|two|repaints?|transforms?)\b/i
const clothes = /^(cap|coat|jacket|scarf|hat|raincoat)$/

function canonical(story: string) {
  const items = new Map<string, Set<string>>()
  if (change.test(story)) return []
  for (const m of story.toLowerCase().matchAll(new RegExp('\\b('+colour+') ('+nouns+')\\b','g'))) {
    const values = items.get(m[2]) ?? new Set<string>()
    values.add(m[1])
    items.set(m[2], values)
  }
  return [...items].filter(([,v])=>v.size===1).map(([noun,v])=>({noun, value:[...v][0]+' '+noun}))
}

// Repair conflicting scene directions before still generation. Only fixed vocabulary
// can be copied into a direction. No rewriting speech, timing or the safety suffix.
export function repairDirections(prompts: string[], lines: string[], story: string) {
  const changed: number[] = []
  const traits = canonical(story)
  if (!traits.length || lines.length !== prompts.length) return changed
  const role = story.match(/\b(?:a|the) (baker|keeper|pilot|sailor|rider) in a \w+ (?:coat|jacket|raincoat)\b/i)?.[1]?.toLowerCase()
  const passage = story.match(/\bdoor opened onto a (?:tiny |warm |small )?(bakery|kitchen|workshop|library|cabin)\b/i)
  const room = passage?.[1]?.toLowerCase()
  let inside = false
  for (let i=0; i<prompts.length; i++) {
    const line=lines[i], original=prompts[i]
    const entered=room && new RegExp('\\b'+room+'\\b','i').test(line)
    const leaving=/\b(?:returns?|returned|outside|back onto|back to|leaves?|left|exits?|steps? out|stepped out)\b/i.test(line)
    if (entered) inside=true
    if (leaving) inside=false
    // Some verbatim scenes have no individual voiceover. Only anchor a lead named
    // explicitly in the visual direction then. Never infer a room from that text.
    const exactLine = !!line?.trim() && story.toLowerCase().includes(line.trim().toLowerCase())
    const namedLead = !!role && new RegExp('\\b'+role+'\\b','i').test(original)
    if (!original?.trim() || (!exactLine && !namedLead) ||
        change.test(line) || /\b(?:without|not wearing|no hat|no cap|removes?|takes? off|other man)\b/i.test(original)) continue
    let next=original
    const actor = role && new RegExp('\\b'+role+'\\b','i').test(original+' '+line)
    const anchors: string[]=[]
    for (const {noun,value} of traits) {
      const named=new RegExp('\\b'+noun+'\\b','i').test(line+' '+original)
      if (clothes.test(noun) ? !actor : !exactLine || !named) continue
      next=next.replace(new RegExp('\\b(?:'+colour+') '+noun+'\\b','gi'),value)
      if (actor && noun==='cap') next=next.replace(/\b(?:(?:white|black|grey|gray|brown) )?(?:chef(?:'s)? hat|toque|bowler hat|top hat|fedora|trilby|beanie|brimmed hat)\b/gi,value)
      if (!next.toLowerCase().includes(value)) anchors.push(value)
    }
    const hints:string[]=[]
    if (anchors.length) hints.push('Match visible details throughout this shot: '+anchors.join(', ')+'.')
    if (exactLine && inside && !entered && room && !original.includes('Stay inside the '+room)) {
      next=next.replace(/\b(?:on (?:the )?(?:station )?platform|in (?:the )?(?:train )?station)\b/gi,'inside the '+room)
      hints.push('Stay inside the '+room+' for the entire action.')
    }
    if (exactLine && leaving && !original.includes('Show the walk through the same doorway') && room && /\bback onto the platform\b/i.test(line)) hints.push('Show the walk through the same doorway onto the platform in one continuous shot.')
    const repaired=[...hints,next].join(' ')
    if (repaired!==original && repaired.length<=2100) { prompts[i]=repaired; changed.push(i) }
  }
  return changed
}

// Restore only unambiguous missing frames using unused footage immediately
// before the cut. Don't shift the end of any shot or replay a previously used clip.
type Clip = {type?:string; track?:number; time:number; duration:number; trim_start:number; source:string; volume?:string; speed?:unknown; playback_rate?:unknown; animations?:unknown; enter_transition?:unknown}
export function repairTinyGaps(source: Record<string,unknown>) {
  if (!Array.isArray(source.elements)) return 0
  const shots:Clip[]=source.elements.filter(e=>e?.track===2).sort((a,b)=>a.time-b.time)
  if (!shots.length || new Set(shots.map(s=>s.source)).size!==shots.length ||
    shots.some(s=>s.type!=='video'|| !s.source || !Number.isFinite(s.time)||s.time<0||!Number.isFinite(s.duration)||s.duration<=0)) return 0
  let end=0, fixes=0
  for (const s of shots) {
    const gap=Math.round((s.time-end)*1000)/1000
    const nextEnd=s.time+s.duration
    if (gap>=0.032 && gap<=0.12 && s.volume==='0%' && Number.isFinite(s.trim_start) && s.trim_start>=gap &&
        !s.enter_transition && !s.animations && s.speed===undefined && s.playback_rate===undefined) {
      s.trim_start=Number((s.trim_start-gap).toFixed(6))
      s.time=Number((s.time-gap).toFixed(6))
      s.duration=Number((s.duration+gap).toFixed(6))
      fixes++
    }
    end=Math.max(end,nextEnd)
  }
  return fixes
}
