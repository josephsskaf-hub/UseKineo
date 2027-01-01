// FOTO-NA-ESPERA-2712 — as fotos do próprio filme entram na tela de espera assim que passam na conferência, sem esperar o pedido inteiro voltar.
// O servidor já registra cada foto aprovada com o número da cena; aqui se escolhe o que a tela mostra. Módulo puro.
export const FOTOS_DA_ESPERA_2712 = true as boolean
/** A primeira foto fica pronta bem antes do pedido voltar. Antes disso não há o que perguntar; depois do limite, a sala segue sem ela. */
export const ANTES_DE_PERGUNTAR_MS = 20_000
export const ENTRE_PERGUNTAS_MS = 4_000
export const LIMITE_DAS_PERGUNTAS_MS = 180_000
const MAXIMO = 4

// Aberto a todos em 30/12/2026 e recolhido em 31/12: quem ouvia a prévia até o fim saía antes de o filme ficar pronto.
export const OUVE_A_HISTORIA_2912 = 'casa' as 'off' | 'casa' | 'public'
export type Historia2912 = {
  geracao: string; inicio: number; url: string; duracao: number
  segunda?: { word: string; start: number; end: number }[]
  palavras: { word: string; start: number; end: number }[]
  cenas: number[] // segundo de entrada de cada cena, começando na 1
}

/** `cena` 0 é o retrato do personagem, pronto antes das cenas (SO-A-FOTO-QUE-VAI-2712): entra na frente, e sai como as outras se o filme não for mostrar aquele rosto. */
export type FotoDaEspera = { cena: number; url: string }

const endereco = (x: unknown): x is string => typeof x === 'string' && x.length < 2048 && /^https:\/\/[^\s"'<>\\]+$/.test(x)
const numero = (x: unknown): number | null => { const n = typeof x === 'number' ? x : typeof x === 'string' && /^\d{1,2}$/.test(x) ? Number(x) : NaN; return Number.isInteger(n) && n >= 0 && n <= 40 ? n : null }

/** Uma foto por cena, na ordem da história: só a que passou na conferência; se a cena foi refeita, a mais nova. A que ainda será refeita com a ficha do
 *  personagem não entra: o rosto dela pode não ser o do filme. Se a refeita for descartada, a primeira volta a valer: é ela que o filme usa.
 *  `fora`: as que já apareceram e saíram do filme. `linhas` vem da mais velha para a mais nova. */
export function fotosAprovadas2712(linhas: readonly { metadata?: unknown }[]): { fotos: FotoDaEspera[]; fora: string[] } {
  const cenas = new Map<number, { url: string; seraRefeita: boolean }[]>(), fora = new Set<string>(), refeitaCaiu = new Set<number>()
  for (const l of linhas) {
    const m = (l?.metadata && typeof l.metadata === 'object' ? l.metadata : {}) as Record<string, unknown>, cena = numero(m.cena)
    if (cena === null || !endereco(m.url_final)) continue
    if (m.estado_final === 'DESCARTADA') { fora.add(m.url_final); refeitaCaiu.add(cena) }
    if (cena === 0 && m.refaz_com_ficha === true) continue
    if (m.estado_final === 'PASS') { fora.delete(m.url_final); cenas.set(cena, [...(cenas.get(cena) ?? []), { url: m.url_final, seraRefeita: m.refaz_com_ficha === true }]) }
  }
  const porCena = new Map<number, string>()
  for (const [cena, dela] of cenas) {
    const boa = dela.filter((f) => !fora.has(f.url) && (!f.seraRefeita || refeitaCaiu.has(cena))).pop()
    if (boa) porCena.set(cena, boa.url)
  }
  return { fotos: emOrdem(porCena), fora: [...fora] }
}
const emOrdem = (porCena: Map<number, string>): FotoDaEspera[] => [...porCena].sort(([a], [b]) => a - b).slice(0, MAXIMO).map(([cena, url]) => ({ cena, url }))

/** O que a tela recebeu do servidor, conferido de novo. */
export function listaDeFotos2712(x: unknown): FotoDaEspera[] {
  const porCena = new Map<number, string>()
  for (const f of Array.isArray(x) ? x : []) {
    const o = (f && typeof f === 'object' ? f : {}) as Record<string, unknown>, cena = numero(o.cena)
    if (cena !== null && endereco(o.url)) porCena.set(cena, o.url)
  }
  return emOrdem(porCena)
}
/** As fotos que já chegaram, sempre de um pedido só. */
export type FotosDoPedido = { pedido: string | null; vistas: readonly FotoDaEspera[] }
export const SEM_FOTOS_2712: FotosDoPedido = { pedido: null, vistas: [] }
/** Acrescenta as novas e tira as que saíram do filme; pedido novo começa do zero. Nada mudou = o mesmo objeto, e a tela não se redesenha. */
export function juntaFotos2712(antes: FotosDoPedido, pedido: string, novas: readonly FotoDaEspera[], fora: readonly string[] = []): FotosDoPedido {
  const deste = antes.pedido === pedido ? antes.vistas : [], vistas = deste.filter((v) => !fora.includes(v.url)), faltam = novas.filter((n) => !vistas.some((v) => v.url === n.url && v.cena === n.cena))
  return faltam.length || vistas.length !== deste.length || antes.pedido !== pedido ? { pedido, vistas: [...vistas, ...faltam] } : antes
}
/** As que a pessoa pode ver: de cada cena, a mais nova que a conferência de segurança liberou. A anterior fica até a nova ser liberada. */
export function fotosNitidas2712(vistas: readonly FotoDaEspera[], conferidas: Readonly<Record<string, boolean>>): FotoDaEspera[] {
  const porCena = new Map<number, string>()
  for (const f of vistas) if (conferidas[f.url] === true) porCena.set(f.cena, f.url)
  return emOrdem(porCena)
}

/** As fotos valem enquanto mostram mais do que a sala mostraria: um clipe nítido vale mais que elas; um clipe ainda borrado, não. */
export function mostraAsFotos2712(fotos: number, itens: readonly { capaNitida: boolean; clipeNitido: boolean }[]): boolean {
  return fotos > 0 && !itens.some((i) => i.clipeNitido) && fotos > itens.filter((i) => i.capaNitida).length
}

type Snapshot3112 = {
  requests?: number; started?: number; recovered?: boolean; single?: boolean
  photos?: FotoDaEspera[]; voice?: Historia2912; silent?: boolean
}
const mediaKey = (id: string) => 'kineo:photo-reads:' + id
function snapshot3112(id: string): Snapshot3112 {
  try { return JSON.parse(sessionStorage.getItem(mediaKey(id)) || '{}') ?? {} } catch { return {} }
}
function save3112(id: string, fields: Snapshot3112) {
  try { sessionStorage.setItem(mediaKey(id), JSON.stringify({ ...snapshot3112(id), ...fields })) } catch { /* optional */ }
}
export function forget3112(id: string) {
  try { sessionStorage.removeItem(mediaKey(id)) } catch { /* optional */ }
}
export function confirmed3112(id: string, vistas: readonly FotoDaEspera[], checked: Readonly<Record<string, boolean>>) {
  save3112(id, { photos: fotosNitidas2712(vistas, checked) })
}
export function restorePhotos3112(id: string) {
  const photos = listaDeFotos2712(snapshot3112(id).photos)
  return { photos, checked: Object.fromEntries(photos.map(p => [p.url, true])) as Record<string, boolean> }
}

// Reserve the cold clock query budget until its response arrives.
const costs = new Map<string, number>()
function rememberCost(id: string, cost: number) {
  if (costs.size >= 32) costs.delete(costs.keys().next().value!)
  costs.set(id, cost)
}

function photoBudget(id: string, cartoon: boolean) {
  const limit = cartoon ? 8 : 15
  return limit - (costs.get(id) ?? 6)
}

/** Pergunta de tempos em tempos pelas fotos do pedido em andamento, até alguém parar ou o tempo acabar. Devolve como parar. Nunca lança. */
export function vigiaDasFotos2712(o: { geracao: () => string | null; recebe: (fotos: FotoDaEspera[], pedido: string, fora: string[]) => void; historia?: (h: Historia2912) => void; line?: boolean; semVoz?: boolean; cartoon?: boolean; ateOuvir?: boolean; antes?: number; busca?: typeof fetch; escondida?: () => boolean }): () => void {
  const parar = new AbortController(), comeco = Date.now()
  let recebida: string | undefined
  let foto: string | undefined, segunda: string | undefined, single: string | undefined
  let current: string | null = null, requests = 0, started = comeco
  let relogio: ReturnType<typeof setTimeout>
  let hidden = !!o.line && typeof document !== 'undefined' && document.hidden
  let recovered = false, busy = false
  function resume(g: string) {
    current = g
    const saved = snapshot3112(g)
    requests = saved.requests ?? 0
    started = saved.started ?? comeco
    recovered = !!saved.recovered
    const photos = listaDeFotos2712(saved.photos)
    if (photos.some(f => f.cena < 2)) foto = g
    if (photos.some(f => f.cena === 2)) segunda = g
    if (saved.single) single = g
    if (saved.silent) recebida = g
    if (saved.voice?.geracao === g && Array.isArray(saved.voice.palavras) && endereco(saved.voice.url)) {
      recebida = g
      o.historia?.(saved.voice)
    }
  }
  const complete = (g: string) => foto === g && (o.cartoon || single === g || segunda === g) && (!o.historia || recebida === g)
  const initial = o.line && o.geracao()
  if (initial) resume(initial)
  const pergunta = async () => {
    if (parar.signal.aborted || busy) return
    const away = (o.escondida ?? (() => typeof document !== 'undefined' && document.hidden))()
    const g = away ? null : o.geracao()
    if (o.line && away) hidden = true
    if (o.line && g) {
      if (current !== g) resume(g)
      if (requests >= photoBudget(g, !!o.cartoon)) return
      if (Date.now() - started >= 90_000) {
        if (!hidden || recovered || snapshot3112(g).photos?.length) return
        recovered = true
      } else if (complete(g) || (o.ateOuvir && recebida === g)) return
      hidden = false
      requests++
      save3112(g, { requests, started, recovered })
    }
    busy = true
    const ouvir = (o.line || OUVE_A_HISTORIA_2912 !== 'off') && o.historia && recebida !== g
    try {
      const r = g && /^[0-9a-f-]{16,64}$/i.test(g) ? await (o.busca ?? fetch)(`/api/film-preview/first?g=${encodeURIComponent(g)}`, { cache: 'no-store', signal: parar.signal, ...(ouvir ? { headers: { 'X-Story-Preview': o.line ? 'line' : '1', ...(o.line && o.semVoz ? { 'X-Story-Unavailable': '1' } : {}) } } : {}) }) : null
      const j = r?.ok ? await r.json() as { fotos?: unknown; fora?: unknown; historia?: Historia2912; semHistoria?: boolean; singleClip?: boolean } : {}
      const lista = listaDeFotos2712(j.fotos), fora = Array.isArray(j.fora) ? j.fora.filter(endereco) : []
      if (g && !parar.signal.aborted && g === o.geracao()) {
        if (lista.length || fora.length) o.recebe(lista, g, fora)
        if (o.line) {
          if (lista.some(f => f.cena < 2)) foto = g
          if (lista.some(f => f.cena === 2)) segunda = g
          if (j.singleClip || j.semHistoria || j.historia?.geracao === g) save3112(g, {
            ...(j.singleClip ? { single: true } : {}), ...(j.semHistoria ? { silent: true } : {}),
            ...(j.historia?.geracao === g ? { voice: j.historia } : {}),
          })
          if (j.singleClip === true) single = g
          if (j.semHistoria === true) recebida = g
        }
        if (ouvir && j.historia?.geracao === g) {
          recebida = g
          o.historia?.(j.historia)
        }
        if (o.line && complete(g)) return
      }
    } catch { /* sem foto, a sala segue como estava */ } finally { busy = false }
    let interval = ENTRE_PERGUNTAS_MS
    if (o.line && g) {
      const left = photoBudget(g, !!o.cartoon) - requests
      if (left <= 0) return
      if (o.cartoon && left === 1) interval = Math.max(interval, 60_000 - (Date.now() - started))
      if (!o.cartoon && left <= 3) interval = 12_000
    }
    if (!(o.ateOuvir && recebida) && !parar.signal.aborted && Date.now() - comeco < LIMITE_DAS_PERGUNTAS_MS) relogio = setTimeout(pergunta, interval)
  }
  // On Film the estimate replaces one photo poll, even when no picture arrives.
  // Whoever comes back to a film under way asks at once: its pictures exist.
  const delay = o.line && !o.cartoon && !o.ateOuvir && o.antes === undefined ? ENTRE_PERGUNTAS_MS : 0
  relogio = setTimeout(pergunta, (o.antes ?? ANTES_DE_PERGUNTAR_MS) + delay)
  function visibility() {
    if (document.hidden) hidden = true
    else if (hidden && !busy && Date.now() - started >= 90_000) { clearTimeout(relogio); void pergunta() }
  }
  if (o.line && typeof document !== 'undefined') document.addEventListener('visibilitychange', visibility)
  return () => { parar.abort(); clearTimeout(relogio); if (o.line && typeof document !== 'undefined') document.removeEventListener('visibilitychange', visibility) }
}

const estimates = new Map<string, Promise<Record<string, number | null>>>()
export function medirEspera3112(id: string, motor: string, duration: number) {
  const key = id + '/' + duration
  const existing = estimates.get(key)
  if (existing) return existing
  const storage = 'kineo:estimate:' + key
  try {
    const saved = sessionStorage.getItem(storage)
    if (saved) {
      const value = JSON.parse(saved)
      if (value.motors) {
        rememberCost(id, value.cost)
        return Promise.resolve(value.motors as Record<string, number | null>)
      }
    }
  } catch { /* in-memory cache remains available */ }
  const reading = fetch('/api/film-preview/wait?motor=' + encodeURIComponent(motor) + '&duration=' + duration)
    .then(res => res.ok ? res.json() : null)
    .then(data => {
      const motors: Record<string, number | null> = data?.motors ?? { [motor]: data?.seconds ?? null }
      const cost = data?.reads === 0 ? 0 : 6
      rememberCost(id, cost)
      try { sessionStorage.setItem(storage, JSON.stringify({ motors, cost })) } catch { /* optional */ }
      return motors
    })
    .catch(() => ({}))
  if (estimates.size >= 32) estimates.delete(estimates.keys().next().value!)
  estimates.set(key, reading)
  return reading
}

export async function carregarVoz3112(voice: Historia2912, signal: AbortSignal) {
  const res = await fetch(voice.url, { signal })
  if (!res.ok) throw Error()
  return res.arrayBuffer()
}
