import { randomBytes } from 'node:crypto'
import { sameChoices, type HostScreening, type Screening, type Story } from './story'

// Local preview only. Keep the film locator and ballots on one server process.
// A production release needs durable, transactional storage and abuse controls.
const week = 7 * 24 * 60 * 60 * 1000
const secret = () => randomBytes(32).toString('hex')
type Invitation = {
  owner: string; token: string; film: string; media: string; show: Screening
  votes: Map<string, number>; audience: Set<string>
}

function pathText(s: unknown, max: number) {
  return typeof s === 'string' && s.trim() && s.length <= max && !/[\u0000-\u001f]/.test(s) ? s.trim() : ''
}
function readStory(data: Story) {
  if (!data || !['film','cartoon'].includes(data.kind) || !Array.isArray(data.paths) || data.paths.length !== 3) return
  const paths = data.paths.map(p => ({ title: pathText(p?.title,64), hint: pathText(p?.hint,300) }))
  if (!paths.every(p => p.title && p.hint) || new Set(paths.map(p => p.title)).size !== 3) return
  return { kind: data.kind, paths }
}
function totals(room: Invitation) {
  const counts = [0,0,0]
  for (const vote of room.votes.values()) counts[vote]++
  return counts
}
function hostView(room: Invitation): HostScreening {
  return { ...room.show, token:room.token, totals:totals(room) }
}

export class ScreeningRoom {
  private rooms = new Map<string, Invitation>()
  constructor(private readonly clock: () => number = Date.now) {}
  private active() {
    for (const [token,r] of this.rooms) if (r.show.expires <= this.clock()) this.rooms.delete(token)
    return this.rooms
  }
  private find(owner: string, film: string) {
    return [...this.active().values()].find(r => r.owner === owner && r.film === film)
  }
  status(owner: string, film: string) {
    const r = this.find(owner,film)
    return r ? hostView(r) : null
  }
  start(owner: string, film: string, media: string, name: string, story: Story) {
    const clean = readStory(story)
    const title = pathText(name,60)
    if (!clean || !title || !owner || !film || !media) return null
    const previous = this.find(owner,film)
    if (previous) return previous.show.title === title && sameChoices(previous.show,clean) ? hostView(previous) : null
    const room: Invitation = {
      owner, film, media, token:secret(), show:{ ...clean, title, id:secret().slice(0,24), expires:this.clock()+week },
      votes:new Map(), audience:new Set(),
    }
    this.rooms.set(room.token,room)
    return hostView(room)
  }
  revoke(owner: string, film: string, id: string) {
    const room = this.find(owner,film)
    return !!room && room.show.id === id && this.rooms.delete(room.token)
  }
  guest(token: string, browser: string, vote?: number): Screening | null {
    const room = this.active().get(token)
    if (!room || !browser) return null
    if (vote !== undefined) {
      if (!room.audience.has(browser) || !Number.isInteger(vote) || vote < 0 || vote > 2) return null
      if (!room.votes.has(browser)) room.votes.set(browser,vote)
    }
    room.audience.add(browser)
    const voted = room.votes.get(browser)
    return voted === undefined ? { ...room.show } : { ...room.show, voted, totals:totals(room) }
  }
  source(id: string, browser: string) {
    return [...this.active().values()].find(r => r.show.id === id && r.audience.has(browser))?.media ?? null
  }
}
