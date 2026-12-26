// KINEO-HERANCA-DO-PERSONAGEM-0612 [GEMINI-MAIS-TAREFAS-0612 · V2 · 06/12]:
// Transporte da ficha de personagem e da foto de referência do Filme 1 para o Episódio 2,
// atrás de chave DESLIGADA por padrão ('off' = 046aec7af byte a byte).
//
// Regras invioláveis:
//   1. Módulo PURO (sem rede, sem banco): 100% testável offline e com mutantes.
//   2. Segurança anti-IDOR: exige donoVideoUserId === solicitanteUserId (nunca aceita URL ou ficha enviada pelo cliente).
//   3. Validação estrita de URL HTTPS pública (bloqueia http://, file://, data:, localhost, IPs privados/link-local).
//   4. Limite operacional: até 2 referências por padrão (respeitando o teto 10 do schema fal
//      google/gemini-omni-flash/v1.2/reference-to-video — lido ao vivo em 06/12/2026).
//   5. Filmes antigos sem foto (character_reference_urls_not_persisted) herdam apenas a ficha textual, sem quebrar.
//   6. Nomes famosos/IP passam pelo higienizador (limparNome) antes de ir ao motor.
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import type { FilmQualitySnapshot } from '@/lib/filmComplete/qualityInheritance'
import type { ReferenciaOmni0612, PlanoOmniMultiBloco0612 } from '@/lib/cinematic/omniMultiBloco0612'

export type ModoHerancaPersonagem0612 = 'off' | 'internal' | 'public'

/** Chave própria da V2. Nasceu desligada; desde 26/12 vale na conta da casa. */
export const HERANCA_DO_PERSONAGEM_0612: ModoHerancaPersonagem0612 = 'internal' // TEMPORADA-2612: ligada na conta da casa, para medir o rosto do piloto nos episódios
export const HERANCA_DO_PERSONAGEM_0612_VERSAO = 'heranca_personagem_0612_v1'
/** Teto do schema oficial fal google/gemini-omni-flash/v1.2/reference-to-video (image_urls.maxItems = 10). */
export const OMNI_V12_MAX_IMAGE_URLS = 10
/** Teto operacional padrão da casa (mesmo de OMNI_MULTIBLOCO_0612 e REFERENCIA_UNICA_2411). */
export const HERANCA_MAX_REFERENCIAS_PADRAO = 2

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Porta da chave: 'off' sempre false; 'internal' exige conta da casa exata; 'public' libera para todos. */
export function herancaPersonagemAtiva0612(
  modo: ModoHerancaPersonagem0612 = HERANCA_DO_PERSONAGEM_0612,
  casaExata = false,
): boolean {
  if (modo === 'off') return false
  if (modo === 'public') return true
  return modo === 'internal' && casaExata === true
}

/** Extrai UUID válido de `series_parent_video_id` no corpo da requisição (ou null). */
export function lerSeriesParentVideoId0612(body: unknown): string | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null
  const raw = (body as Record<string, unknown>).series_parent_video_id
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  return UUID_RE.test(trimmed) ? trimmed : null
}

/** Valida URL HTTPS pública segura (rejeita http, file, data, localhost, IPv4 privado/loopback/link-local). */
export function ehUrlReferenciaSegura0612(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false
  const s = raw.trim()
  if (!s || s.length > 2048 || /\s/.test(s)) return false
  let parsed: URL
  try {
    parsed = new URL(s)
  } catch {
    return false
  }
  if (parsed.protocol !== 'https:') return false
  const host = parsed.hostname.toLowerCase()
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return false
  if (host === '::1' || host === '[::1]') return false
  if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host)) return false
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return false
  return host.includes('.')
}

export interface ReferenciaHerdada0612 extends ReferenciaOmni0612 {
  nome: string
  ehAnimal: boolean
  origemFoto: 'character_reference' | 'portrait_url'
}

export interface HerancaDoPersonagem0612 {
  versao: string
  origemVideoId: string
  sourceGenerationId: string
  fichas: FichaDePersonagem[]
  characterSheet: string | null
  style: FilmQualitySnapshot['style']
  referencias: ReferenciaHerdada0612[]
  temFotoReferencia: boolean
  motivoSemFoto: string | null
}

/**
 * Extrai ficha(s) de personagem + foto(s) de referência do Filme 1 para o Episódio 2.
 * Exige donoVideoUserId === solicitanteUserId (trava anti-IDOR).
 */
export function extrairHerancaDoFilme1_0612(args: {
  origemVideoId: string
  donoVideoUserId: string
  solicitanteUserId: string
  snapshot: FilmQualitySnapshot | null | undefined
  maxReferencias?: number
  limparNome?: (nome: string) => string
}): HerancaDoPersonagem0612 | null {
  if (!UUID_RE.test(args.origemVideoId)) return null
  if (!args.donoVideoUserId || !args.solicitanteUserId || args.donoVideoUserId !== args.solicitanteUserId) {
    return null
  }
  const snap = args.snapshot
  if (!snap) return null

  const teto = Math.max(1, Math.min(OMNI_V12_MAX_IMAGE_URLS, Math.floor(args.maxReferencias ?? HERANCA_MAX_REFERENCIAS_PADRAO)))
  const limpar = (s: string) => {
    const base = String(s ?? '').replace(/\s+/g, ' ').trim()
    if (!base) return ''
    return args.limparNome ? String(args.limparNome(base) ?? '').replace(/\s+/g, ' ').trim() : base
  }

  const fichas: FichaDePersonagem[] = []
  const chaveNome = (s: string) => s.normalize('NFC').toLowerCase().trim().replace(/\s+/g,' ')
  const nomesVistos = new Set<string>()
  const originais = new Map<string,string>()
  const ambiguos = new Set<string>()
  for (const f of snap.characters ?? []) {
    const nomeLimpo = limpar(f.nome)
    const canonicaLimpa = limpar(f.canonica)
    if (!nomeLimpo || !canonicaLimpa) continue
    const chave = chaveNome(nomeLimpo)
    if (nomesVistos.has(chave)) {
      ambiguos.add(chave)
      continue
    }
    originais.set(chave,chaveNome(f.nome))
    nomesVistos.add(chave)
    fichas.push({ ...f, nome: nomeLimpo, nucleo: limpar(f.nucleo) || nomeLimpo, canonica: canonicaLimpa })
  }

  const referencias: ReferenciaHerdada0612[] = []
  const urlsVistas = new Set<string>()
  // A reference belongs to one named character. Never attach the first actor's
  // description to an unknown name, a shared photo or a sanitization collision.
  const fotos = snap.characterReferences ?? []
  const porNome = new Map<string,string>()
  const porFoto = new Map<string,string>()
  for (const ref of fotos) {
    if (!ehUrlReferenciaSegura0612(ref.url)) continue
    const chave = chaveNome(limpar(ref.nome))
    const url = ref.url.trim()
    const anterior = porFoto.get(url)
    if (anterior !== undefined && anterior !== chave) {
      ambiguos.add(chave)
      ambiguos.add(anterior)
    }
    if (porNome.has(chave) && porNome.get(chave) !== url) ambiguos.add(chave)
    porNome.set(chave,url)
    porFoto.set(url,chave)
  }
  const adicionarRef = (nomeRaw: string, urlRaw: unknown, origemFoto: ReferenciaHerdada0612['origemFoto']) => {
    if (referencias.length >= teto) return
    if (!ehUrlReferenciaSegura0612(urlRaw)) return
    const url = urlRaw.trim()
    if (urlsVistas.has(url)) return
    const nome = limpar(nomeRaw)
    if (!nome) return
    const chave = chaveNome(nome)
    if (ambiguos.has(chave) || originais.get(chave) !== chaveNome(nomeRaw)) return
    const fichaObj = fichas.find(f => chaveNome(f.nome) === chave)
    if (!fichaObj) return
    urlsVistas.add(url)
    referencias.push({
      nome,
      url,
      tipo: fichaObj.tipo,
      descricao: fichaObj.canonica,
      ehAnimal: fichaObj.tipo !== 'humano',
      origemFoto,
    })
  }

  for (const ref of fotos) adicionarRef(ref.nome, ref.url, 'character_reference')
  if (!fotos.length && snap.portraitUrl) {
    const protagonistas = fichas.filter(f => f.protagonista)
    const protagonista = protagonistas.length === 1 ? protagonistas[0] : fichas.length === 1 ? fichas[0] : null
    if (protagonista) {
      const original = originais.get(chaveNome(protagonista.nome))
      const fonte = snap.characters?.find(f => chaveNome(f.nome) === original)
      if (fonte) adicionarRef(fonte.nome, snap.portraitUrl, 'portrait_url')
    }
  }

  const characterSheet = snap.characterSheet ? limpar(snap.characterSheet) : (fichas.map((f) => f.canonica).join('; ') || null)
  if (fichas.length === 0 && referencias.length === 0 && !characterSheet) {
    return null
  }

  return {
    versao: HERANCA_DO_PERSONAGEM_0612_VERSAO,
    origemVideoId: args.origemVideoId,
    sourceGenerationId: snap.sourceGenerationId,
    fichas,
    characterSheet,
    style: snap.style ?? null,
    referencias,
    temFotoReferencia: referencias.length > 0,
    motivoSemFoto: referencias.length > 0
      ? null
      : (snap.missing?.includes('character_reference_urls_not_persisted')
          ? 'filme_1_legado_sem_url_de_folha_persistida'
          : 'filme_1_sem_foto_de_referencia_aprovada'),
  }
}

/**
 * Combina as referências herdadas do Filme 1 com eventuais referências atuais do Episódio 2,
 * priorizando as do Filme 1, sem duplicar URLs e respeitando o limite operacional/schema.
 */
export function combinarReferenciasEpisodio2_0612(
  heranca: HerancaDoPersonagem0612 | null | undefined,
  atuais: readonly ReferenciaOmni0612[] | null | undefined,
  maxReferencias = HERANCA_MAX_REFERENCIAS_PADRAO,
): ReferenciaOmni0612[] {
  const teto = Math.max(1, Math.min(OMNI_V12_MAX_IMAGE_URLS, Math.floor(maxReferencias)))
  const out: ReferenciaOmni0612[] = []
  const urls = new Set<string>()
  const descricoes = new Set<string>()
  const push = (r: ReferenciaOmni0612 & { nome?: string }) => {
    if (out.length >= teto) return
    if (!ehUrlReferenciaSegura0612(r.url)) return
    const u = r.url.trim()
    const chave = String(r.nome ?? r.descricao ?? '').trim().toLowerCase()
    if (urls.has(u) || (chave && descricoes.has(chave))) return
    urls.add(u)
    if (chave) descricoes.add(chave)
    out.push({
      url: u,
      ...(r.tipo ? { tipo: r.tipo } : {}),
      ...(r.descricao ? { descricao: r.descricao } : r.nome ? { descricao: r.nome } : {}),
    })
  }
  for (const r of heranca?.referencias ?? []) push(r)
  for (const r of atuais ?? []) push(r)
  return out
}

// Local series planner. Work from the same approved episode for every return,
// never a generated closing still. Select before applying a two-image cap so
// the third actor can appear alone without inheriting the first two photos.
// An explicit redesign or a missing/ambiguous reference needs a human choice.
export function referenciasDaCena(args: Parameters<typeof extrairHerancaDoFilme1_0612>[0], cena: {
  revisaoAprovada: string; nomes: readonly string[]; editada: boolean
}) {
  if (cena.editada !== false || !cena.revisaoAprovada ||
      args.snapshot?.sourceGenerationId !== cena.revisaoAprovada) return {status:'revisar' as const}
  const key = (s:string)=>s.normalize('NFC').toLowerCase().trim().replace(/\s+/g,' ')
  const names = cena.nomes.map(key)
  if (!names.length || names.some(n=>!n) || new Set(names).size !== names.length) return {status:'revisar' as const}
  const cap = args.maxReferencias ?? HERANCA_MAX_REFERENCIAS_PADRAO
  if (!Number.isSafeInteger(cap) || cap < 1 || cap > HERANCA_MAX_REFERENCIAS_PADRAO ||
      names.length > cap) return {status:'limite' as const}
  const source = extrairHerancaDoFilme1_0612({...args,maxReferencias:OMNI_V12_MAX_IMAGE_URLS})
  if (!source) return {status:'revisar' as const}
  const selected: ReferenciaHerdada0612[] = []
  for (const name of names) {
    const ref = source.referencias.find(r=>key(r.nome) === name)
    if (!ref || ref.origemFoto !== 'character_reference') return {status:'revisar' as const}
    selected.push(ref)
  }
  return {status:'planejado' as const, referencias:selected}
}

export interface RelatoEnsaioHeranca0612 {
  versao: string
  chave: ModoHerancaPersonagem0612
  ativa: boolean
  origem_video_id: string
  source_generation_id: string
  fichas_herdadas: Array<{ nome: string; tipo: string; protagonista: boolean; canonica: string }>
  referencias_herdadas: Array<{ nome: string; url: string; eh_animal: boolean; origem_foto: string }>
  tem_foto_referencia: boolean
  motivo_sem_foto: string | null
  motor_recebe_foto_do_filme_1: boolean
  blocos_com_referencia_do_filme_1: number
  custo_extra_usd: 0
}

/**
 * Monta o relatório estruturado de prova em ensaio seco (`dry_run: true`, $0)
 * comprovando que ficha + foto do Filme 1 chegam ao payload do motor no Episódio 2.
 */
export function relatoEnsaioHeranca0612(args: {
  chave?: ModoHerancaPersonagem0612
  heranca: HerancaDoPersonagem0612 | null
  planoMultiBloco?: PlanoOmniMultiBloco0612 | null
  imageUrlsNoMotor?: readonly string[] | null
}): RelatoEnsaioHeranca0612 | null {
  const h = args.heranca
  if (!h) return null
  const urlsFilme1 = new Set(h.referencias.map((r) => r.url))
  let blocosComRef = 0
  if (args.planoMultiBloco) {
    for (const b of args.planoMultiBloco.blocos) {
      const imgs = Array.isArray(b.input.image_urls) ? b.input.image_urls : []
      if (imgs.some((u) => typeof u === 'string' && urlsFilme1.has(u))) blocosComRef++
    }
  }
  const motorRecebe = blocosComRef > 0
    || (Array.isArray(args.imageUrlsNoMotor) && args.imageUrlsNoMotor.some((u) => urlsFilme1.has(u)))
  return {
    versao: HERANCA_DO_PERSONAGEM_0612_VERSAO,
    chave: args.chave ?? HERANCA_DO_PERSONAGEM_0612,
    ativa: true,
    origem_video_id: h.origemVideoId,
    source_generation_id: h.sourceGenerationId,
    fichas_herdadas: h.fichas.map((f) => ({ nome: f.nome, tipo: f.tipo, protagonista: f.protagonista, canonica: f.canonica })),
    referencias_herdadas: h.referencias.map((r) => ({ nome: r.nome, url: r.url, eh_animal: r.ehAnimal === true, origem_foto: r.origemFoto })),
    tem_foto_referencia: h.temFotoReferencia,
    motivo_sem_foto: h.motivoSemFoto,
    motor_recebe_foto_do_filme_1: motorRecebe,
    blocos_com_referencia_do_filme_1: blocosComRef,
    custo_extra_usd: 0,
  }
}
