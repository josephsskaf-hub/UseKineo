import type { SupabaseClient } from '@supabase/supabase-js'
import type { FichaDePersonagem as Ficha } from './folhaDePersonagem'
import type { StyleAnchor } from './sceneStyle'
import { readFilmQualitySnapshot } from '@/lib/filmComplete/qualityInheritance'
import { loadSettledCinematicClaimForRender, type CinematicClaim } from './claim'
import { dialoguePair, namedCast } from './episodeCast'
import { extrairHerancaDoFilme1_0612, lerSeriesParentVideoId0612, type HerancaDoPersonagem0612 } from './herancaPersonagem0612'
import { folhaDoEpisodio3112 } from './folhaDoEpisodio3112'
import { negadoNaHistoria2612 } from './elencoDaIdeia2612'
import { roupaDaFicha2512 } from './quadroFalado2512'
import { roupaDoTexto2612 } from './aparenciaDaFolha2612'
import { vozesDaFalaLonga2412 } from './falaLonga30_2412'

type Modo = 'off' | 'internal' | 'public'
export const ROSTO_NO_EPISODIO_3112: 'off' | 'internal' | 'public' = 'internal'
export function origem3112(body: Record<string, unknown>, query: unknown, casa: boolean, modo: Modo = ROSTO_NO_EPISODIO_3112) {
  if (modo === 'off' || (modo === 'internal' && !casa) ||
      (body.como_cliente === true && (!casa || body.rosto_no_episodio_3112 !== true))) return null
  const ids = [body.series_text_parent, body.series_parent, body.series_parent_video_id, query]
    .filter(v => v != null && v !== '').map(v => lerSeriesParentVideoId0612({ series_parent_video_id: v })?.toLowerCase())
  return ids.length && ids.every(id => id === ids[0]) ? ids[0] ?? null : null
}

const chave = (name: string) => name.normalize('NFC').trim().toLowerCase()
const escapar = (name: string) => name.replace(/[.*+?^$()|[\]{}\\]/g, '\\$&')

// Keep the identity clauses even when clothing precedes hair or facial details.
function figurino(f: Ficha, text: string) {
  const name = new RegExp('(?<![\\p{L}\\p{N}])' + escapar(f.nome) + '(?![\\p{L}\\p{N}])' +
    '\\s*,?\\s*(?:(?:is|now|agora|está)\\s+)*(?:wearing|wears|dressed in|in|vestindo|veste|usa|usando|com|de)\\s+([^,;.\\n:\\[\\]"]{2,90})', 'iu')
  const piece = name.exec(text)?.[1]?.split(/\s+(?:and then|walks?|runs?|enters?|says?|smiles?|stands?|looks?|e então|entra|diz|corre|sorri|caminha)\b/i)[0].trim()
  if (!piece || !/^[\p{L}\p{N} ’'-]+$/u.test(piece) ||
      !/\b(?:shirts?|t-shirts?|coats?|jackets?|dresses|dress|gowns?|suits?|hoodies?|sweaters?|uniforms?|blazers?|jeans|pants|skirts?|robes?|capes?|hats?|scarves|scarf|boots?|armor|aprons?|raincoats?|camisetas?|camisas?|casacos?|jaquetas?|vestidos?|ternos?|uniformes?|blusas?|calças?|capas?|botas?|chapéus?|saias?|aventais|avental|moletom|roupas?)\b/i.test(piece)) return null
  const base = f.canonica.replace(/\b(?:wears|dressed in)\s+/i, 'wearing ')
  const range = roupaDoTexto2612(base)
  const current = roupaDaFicha2512(base, f.tipo)
  const old = current?.startsWith('wears ') ? current.slice(6) : ''
  return { piece, canonica: range ? base.slice(0, range[0]) + piece + base.slice(range[1])
    : old && base.includes(old) ? base.replace(old, piece)
    : base.replace(/^([^;]+)/, (_, first) => first + ', wearing ' + piece) }
}

export type Rosto3112 = {
  heranca: HerancaDoPersonagem0612
  vozes: Map<string, string>
  roupas: Map<string, string>
  folhas: Array<{ nome: string; copia: string }>
}

// Duets assign pitch by position. Read the actual VOICES header by name,
// even when the speaking order changes or one actor leaves.
function vozesDoFilme(claim: CinematicClaim, cast: Ficha[], styled: boolean) {
  const r = claim.response
  const input = Array.isArray(r?.scene_fal_inputs) ? r.scene_fal_inputs[0] : null
  const header = typeof input?.prompt === 'string' ? input.prompt.split('\n')[0].split(' VOICES: ')[1]?.split(' Only the lines')[0] : ''
  const long = r?.fala_longa_2412 ? vozesDaFalaLonga2412(cast, styled) : []
  const saved = Array.isArray(r?.vozes_episodio_3112) ? r.vozes_episodio_3112 : []
  const result = new Map<string, string>()
  cast.forEach((f, i) => {
    const savedVoice = saved.find(v => v?.nome === f.nome)?.voz
    const voice = typeof savedVoice === 'string' && /^speaks in a [a-z ,’'-]{1,200}$/i.test(savedVoice) ? savedVoice : header?.match(new RegExp('(?:^|\\. )' + escapar(f.nome) + " (speaks in a [a-z ,’'-]{1,200})\\.", 'i'))?.[1] ?? long[i]
    if (voice) result.set(chave(f.nome), voice)
  })
  return result
}

export async function carregarRosto3112(a: {
  db: SupabaseClient; secret: string; user: string; parent: string; style: StyleAnchor
  aoValidar?: (claim: CinematicClaim, render: string) => void
  text: string; idea?: string | null; speakers?: readonly Ficha[]; sanitize: (s: string) => string; dry: boolean
}): Promise<Rosto3112 | null> {
  try {
    const { data, error } = await a.db.from('videos').select('id,user_id,status,published_via,render_id')
      .eq('id', a.parent).eq('user_id', a.user).eq('status', 'completed').maybeSingle()
    if (error || !data?.render_id || data.id !== a.parent || data.user_id !== a.user || data.status !== 'completed' ||
        !('published_via' in data) || data.published_via === 'quarantine') return null
    const receipt = await loadSettledCinematicClaimForRender({ db: a.db, secret: a.secret, userId: a.user, renderId: data.render_id })
    const claim = receipt.ok && receipt.claim
    if (!claim || claim.status !== 'settled' || claim.userId !== a.user || dialoguePair(claim, a.user) === 'minor') return null
    const snapshot = readFilmQualitySnapshot(claim.response?.quality_snapshot)
    if (!snapshot?.style || snapshot.style.look !== a.style.look || snapshot.sourceGenerationId !== claim.generationId) return null
    if (!claim.response?.kids_cartoon) a.aoValidar?.(claim, data.render_id)
    const selected = namedCast(claim, a.user, a.parent, a.text, a.sanitize, a.speakers)
    if (!selected) return null
    selected.fichas = selected.fichas.filter(f => !negadoNaHistoria2612(a.text, f.nome))
    if (!selected.fichas.length) return null
    // Check ambiguous URLs against the whole cast BEFORE selecting returning names.
    const source = extrairHerancaDoFilme1_0612({ origemVideoId: a.parent, donoVideoUserId: claim.userId,
      solicitanteUserId: a.user, snapshot: { ...snapshot, portraitUrl: null }, limparNome: a.sanitize, maxReferencias: 10 })
    if (!source) return null
    const roupas = new Map<string, string>()
    const fichas = selected.fichas.map(f => {
      const outfit = (a.idea && figurino(f, a.idea)) || figurino(f, a.text)
      if (!outfit) return f
      roupas.set(chave(f.nome), outfit.piece)
      return { ...f, canonica: outfit.canonica }
    })
    // Older judges recorded outcomes without actor names. Do not guess
    // which URL was rejected if the named list and the results disagree.
    const judge = claim.response?.kling4_juiz_da_folha as { folhas?: { serve: boolean }[] } | undefined
    const rejected = judge?.folhas?.some(f => f.serve !== true)
    const copies = await Promise.all(fichas.slice(0, 2).map(async f => {
      const ref = !rejected && source.referencias.find(r => chave(r.nome) === chave(f.nome) && r.origemFoto === 'character_reference')
      if (!ref) return null
      const file = await folhaDoEpisodio3112(a.db, a.user, ref.url, a.dry)
      return file && { ref: { ...ref, url: file.url, descricao: f.canonica }, copia: file.copia }
    }))
    const referencias = copies.flatMap(c => c ? [c.ref] : [])
    const heranca = { ...selected, fichas, style: snapshot.style, referencias, characterSheet: fichas.map(f => f.canonica).join('; '),
      temFotoReferencia: !!referencias.length, motivoSemFoto: referencias.length ? null : 'sem_folha_disponivel' }
    return { heranca, roupas, vozes: vozesDoFilme(claim, snapshot.characters, snapshot.style.look !== 'photoreal'),
      folhas: copies.flatMap(c => c ? [{ nome: c.ref.nome, copia: c.copia }] : []) }
  } catch { return null }
}

export function elenco3112(r: Rosto3112, atuais: readonly Ficha[]) {
  const cast = atuais.map(f => {
    const old = r.heranca.fichas.find(h => chave(h.nome) === chave(f.nome))
    return old ? { ...old, protagonista: f.protagonista } : f
  })
  for (const old of r.heranca.fichas) if (!cast.some(f => chave(f.nome) === chave(old.nome))) cast.push({ ...old, protagonista: !cast.length })
  return cast
}

export function vozes3112(r: Rosto3112, cast: readonly ({ nome?: string } | null)[], defaults: string[]) {
  return defaults.map((v, i) => r.vozes.get(chave(cast[i]?.nome ?? '')) ?? v)
}

export function relato3112(r: Rosto3112 | null, fotos?: import('./quadrosDoFilme3112').Fotos3112 | null) {
  const folhas = r?.folhas ?? []
  const fonte = folhas.length ? 'folha' : fotos?.fonte ?? 'nada'
  const contagens = { fonte, quantidade: folhas.length || fotos?.previstas || fotos?.urls.length || 0, fichas: r?.heranca.fichas.length ?? 0, folhas: folhas.length,
    copiadas: folhas.filter(f => f.copia === 'feita').length, existentes: folhas.filter(f => f.copia === 'existente').length,
    previstas: folhas.filter(f => f.copia === 'prevista').length }
  return { contagens, ensaio: { ...contagens, pedido_foto: null as string | null, pedidos_foto: [] as string[], extracao_prevista: !!fotos?.previstas, veio_do_filme_anterior: !!r || !!fotos, referencias: folhas, nomes: r?.heranca.fichas.map(f => f.nome) ?? [] } }
}

export function vestirReferencia3112(r: Rosto3112, ref: import('./referenciaUnica2411').ReferenciaUnica2411) {
  for (const [i, actor] of [ref, ref.segundo].entries()) {
    if (!actor) continue
    const outfit = r.roupas.get(chave(actor.nomes[0]))
    if (outfit) actor.frase = 'Keep face and hair from @Image' + (i + 1) + '. Wear ' + outfit + '.'
  }
}

export function referencias3112(r: Rosto3112, atuais: readonly { nome: string; url: string }[] = [], recusadas = new Set<string>()) {
  const refs: import('./omniMultiBloco0612').ReferenciaOmni0612[] = []
  const seen = new Set<string>()
  for (const ref of [...r.heranca.referencias, ...atuais]) {
    const name = chave(ref.nome)
    if (!/^https:\/\/[^\s]+$/i.test(ref.url) || recusadas.has(ref.nome) || seen.has(name) || refs.some(f => f.url === ref.url)) continue
    const ficha = r.heranca.fichas.find(f => chave(f.nome) === name)
    refs.push({ url: ref.url, tipo: ficha?.tipo, descricao: ficha?.canonica ?? ref.nome,
      episodio3112: { roupa: r.roupas.get(name) } })
    seen.add(name)
    if (refs.length === 2) break
  }
  return refs
}
