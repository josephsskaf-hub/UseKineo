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

/** Pergunta de tempos em tempos pelas fotos do pedido em andamento, até alguém parar ou o tempo acabar. Devolve como parar. Nunca lança. */
export function vigiaDasFotos2712(o: { geracao: () => string | null; recebe: (fotos: FotoDaEspera[], pedido: string, fora: string[]) => void; historia?: (h: Historia2912) => void; line?: boolean; semVoz?: boolean; cartoon?: boolean; ateOuvir?: boolean; antes?: number; busca?: typeof fetch; escondida?: () => boolean }): () => void {
  const parar = new AbortController(), comeco = Date.now()
  let recebida: string | undefined
  let foto: string | undefined, segunda: string | undefined
  let relogio: ReturnType<typeof setTimeout>
  const pergunta = async () => {
    if (o.line && Date.now() - comeco >= LIMITE_DAS_PERGUNTAS_MS) return
    // Aba escondida não tem quem veja: a pergunta espera a pessoa voltar.
    const g = (o.escondida ?? (() => typeof document !== 'undefined' && document.hidden))() ? null : o.geracao()
    const ouvir = (o.line || OUVE_A_HISTORIA_2912 !== 'off') && o.historia && recebida !== g
    try {
      const r = g && /^[0-9a-f-]{16,64}$/i.test(g) ? await (o.busca ?? fetch)(`/api/film-preview/first?g=${encodeURIComponent(g)}`, { cache: 'no-store', signal: parar.signal, ...(ouvir ? { headers: { 'X-Story-Preview': o.line ? 'line' : '1', ...(o.line && o.semVoz ? { 'X-Story-Unavailable': '1' } : {}) } } : {}) }) : null
      const j = r?.ok ? await r.json() as { fotos?: unknown; fora?: unknown; historia?: Historia2912; semHistoria?: boolean } : {}
      const lista = listaDeFotos2712(j.fotos), fora = Array.isArray(j.fora) ? j.fora.filter(endereco) : []
      if (g && !parar.signal.aborted && g === o.geracao()) {
        if (lista.length || fora.length) o.recebe(lista, g, fora)
        if (o.line) {
          if (lista.some(f => f.cena < 2)) foto = g
          if (lista.some(f => f.cena === 2)) segunda = g
          if (j.semHistoria === true) recebida = g
        }
        if (ouvir && j.historia?.geracao === g) {
          recebida = g
          o.historia?.(j.historia)
        }
        if (o.line && foto === g && (o.cartoon || segunda === g) && (!o.historia || recebida === g)) return
      }
    } catch { /* sem foto, a sala segue como estava */ }
    if (!(o.ateOuvir && recebida) && !parar.signal.aborted && Date.now() - comeco < LIMITE_DAS_PERGUNTAS_MS) relogio = setTimeout(pergunta, ENTRE_PERGUNTAS_MS)
  }
  // On Film the estimate replaces one photo poll, even when no picture arrives.
  const delay = o.line && !o.cartoon && !o.ateOuvir ? ENTRE_PERGUNTAS_MS : 0
  relogio = setTimeout(pergunta, (o.antes ?? ANTES_DE_PERGUNTAR_MS) + delay)
  return () => { parar.abort(); clearTimeout(relogio) }
}

const estimates = new Map<string, Promise<Record<string, number | null>>>()
export function medirEspera3112(id: string, motor: string, duration: number) {
  const key = id + '/' + duration
  const existing = estimates.get(key)
  if (existing) return existing
  const storage = 'kineo:estimate:' + key
  try {
    const saved = sessionStorage.getItem(storage)
    if (saved) return Promise.resolve(JSON.parse(saved) as Record<string, number | null>)
  } catch { /* in-memory cache remains available */ }
  const reading = fetch('/api/film-preview/wait?motor=' + encodeURIComponent(motor) + '&duration=' + duration)
    .then(res => res.ok ? res.json() : null)
    .then(data => {
      const motors: Record<string, number | null> = data?.motors ?? { [motor]: data?.seconds ?? null }
      try { sessionStorage.setItem(storage, JSON.stringify(motors)) } catch { /* optional */ }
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
