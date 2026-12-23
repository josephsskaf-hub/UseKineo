// KINEO-CARTOON-DUAS-PORTAS-0612 [dono 06/12 17:33 "A, as duas portas" · CARTOON-PERSONAGEM-ESCOLHIDO-0612 · CARTOON-FICHA-PRONTA-OU-PROMPT-0612]:
// Obra atrás de chave DESLIGADA por padrão ('off' = 046aec7af byte a byte).
//
// As 4 garantias da obra:
//   1. Duas portas (Opção A):
//        · Porta 1 (personagem da casa escolhido): folha PRONTA aprovada no bucket público vai como referência
//          em TODOS os blocos (15 s e 35 s), sem redesenhar por filme.
//        · Porta 2 (sem personagem da casa): texto da pessoa gera UMA folha só, reutilizada em TODOS os blocos,
//          e devolvida como imagem do cartão "Your character".
//   2. Guarda anti-reprovado de identidade no Cartoon: quadro cujo crítico reprovou identidade/sujeito
//      (ex.: b5f37188 cena 4 [20,20] escolhida:'original' e cena 5 [30,20] fallback:'sem_folha') NUNCA vai
//      ao motor; troca por vizinha PASS com o protagonista ou remove o still para o motor seguir pela folha pronta.
//   3. Coadjuvante nunca ocupa o quadro sozinho no lugar do escolhido e nunca entra no slot 0 (<IMAGE_REF_0>).
//   4. Escritor não pode batizar personagem secundário com nome do elenco da casa (ex.: "Mia the squirrel").
//
// Módulo PURO (0 rede, 0 banco): 100% testável offline com mutantes.
import type { KidsCharacterId } from '@/lib/kidsCartoon/kidsCartoon'
import type { ReferenciaOmni0612 } from '@/lib/cinematic/omniMultiBloco0612'

export type ModoCartoonDuasPortas0612 = 'off' | 'internal' | 'public'

/** Chave própria da obra. NASCE DESLIGADA ('off') = 046aec7af byte a byte. */
export const CARTOON_DUAS_PORTAS_0612: ModoCartoonDuasPortas0612 = 'off'
export const CARTOON_DUAS_PORTAS_0612_VERSAO = 'cartoon_duas_portas_0612_v1'

/** Nomes reservados do elenco da casa (personagens públicos + Cora). Escritor nunca pode batizar secundário com outro nome daqui. */
export const CARTOON_NOMES_ELENCO_CASA_0612 = [
  'Leo',
  'Mia',
  'Dino',
  'Pip',
  'Bibi',
  'Ollie',
  'Preta',
  'Guilhermina',
  'Amora',
  'Cora',
  'Lumi',
  'Fynn',
  'Nori',
  'Tico',
  'Pipa',
  'Zuri',
  'Kiko',
  'Nina',
  'Orbit',
  'Yara',
  'Miso',
  'Bento',
  'Lila',
  'Theo',
  'Nimbo',
  'Otto',
  'Tilly',
] as const

export type TipoPersonagemCartoon0612 = 'humano' | 'animal' | 'criatura'

export const CARTOON_TIPO_POR_ID_0612: Record<KidsCharacterId, TipoPersonagemCartoon0612> = {
  leo: 'humano',
  mia: 'humano',
  dino: 'criatura',
  pip: 'animal',
  bibi: 'animal',
  ollie: 'animal',
  preta: 'animal',
  guilhermina: 'animal',
  amora: 'animal',
  cora: 'animal',
  lumi: 'animal',
  fynn: 'criatura',
  nori: 'animal',
  tico: 'criatura',
  pipa: 'criatura',
  zuri: 'animal',
  kiko: 'animal',
  nina: 'animal',
  orbit: 'criatura',
  yara: 'humano',
  miso: 'animal',
  bento: 'animal',
  lila: 'animal',
  theo: 'humano',
  nimbo: 'criatura',
  otto: 'criatura',
  tilly: 'humano',
}

/**
 * Catálogo de fichas prontas hospedadas em URL HTTPS pública do bucket da Kineo.
 * Nenhuma ficha foi gerada ou publicada nesta obra ($0 gasto): os slots ficam `null` até o upload
 * das 3 buldogues (C:\kineo-wt\_buldogues\front-*.png) e a geração aprovada das 6 restantes pela CEO/dono.
 */
export const CARTOON_FICHAS_PRONTAS_0612: Readonly<Record<KidsCharacterId, string | null>> = {
  leo: null,
  mia: null,
  dino: null,
  pip: null,
  bibi: null,
  ollie: null,
  preta: null,
  guilhermina: null,
  amora: null,
  cora: null,
  lumi: null,
  fynn: null,
  nori: null,
  tico: null,
  pipa: null,
  zuri: null,
  kiko: null,
  nina: null,
  orbit: null,
  yara: null,
  miso: null,
  bento: null,
  lila: null,
  theo: null,
  nimbo: null,
  otto: null,
  tilly: null,
}

/** Porta da chave: 'off' sempre false; 'internal' exige conta da casa exata; 'public' libera para todos. */
export function cartoonDuasPortasAtivo0612(
  modo: ModoCartoonDuasPortas0612 = CARTOON_DUAS_PORTAS_0612,
  casaExata = false,
): boolean {
  if (modo === 'off') return false
  if (modo === 'public') return true
  return modo === 'internal' && casaExata === true
}

/** Valida URL HTTPS pública segura (bloqueia http, file, data, localhost, .local, .internal e IPv4 privados). */
export function ehUrlFichaProntaSegura0612(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false
  const s = raw.trim()
  if (!s || s.length > 2048 || /\s/.test(s)) return false
  let u: URL
  try {
    u = new URL(s)
  } catch {
    return false
  }
  if (u.protocol !== 'https:') return false
  const host = u.hostname.toLowerCase()
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return false
  if (host === '::1' || host === '[::1]') return false
  if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host)) return false
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return false
  return host.includes('.')
}

/** Retorna a URL HTTPS validada da ficha pronta de um personagem da casa (ou null se ainda pendente/inválida). */
export function fichaProntaDoPersonagemCartoon0612(
  characterId: KidsCharacterId | null | undefined,
  catalogo: Readonly<Partial<Record<KidsCharacterId, string | null>>> = CARTOON_FICHAS_PRONTAS_0612,
): string | null {
  if (!characterId) return null
  const raw = catalogo[characterId]
  return ehUrlFichaProntaSegura0612(raw) ? raw.trim() : null
}

export interface ResolucaoPortaCartoon0612 {
  versao: string
  ativa: boolean
  porta: 'personagem_da_casa' | 'prompt_do_usuario'
  characterId: KidsCharacterId | null
  usarFolhaPronta: boolean
  urlFolhaPronta: string | null
  precisaGerarFolha: boolean
  maxFolhasGeradas: 0 | 1
  reutilizarEmTodosOsBlocos: true
  motivoFallback: string | null
}

/**
 * Resolve a Opção A (duas portas):
 *   - Porta 1: personagem da casa escolhido -> usa ficha pronta do bucket (0 geração por filme) quando publicada.
 *   - Porta 2: sem personagem da casa -> gera 1 única folha a partir do texto do usuário, mesma em todos os blocos.
 */
export function resolverPortaCartoon0612(args: {
  modo?: ModoCartoonDuasPortas0612
  casaExata?: boolean
  characterId?: KidsCharacterId | null
  catalogo?: Readonly<Partial<Record<KidsCharacterId, string | null>>>
}): ResolucaoPortaCartoon0612 | null {
  const ativa = cartoonDuasPortasAtivo0612(args.modo ?? CARTOON_DUAS_PORTAS_0612, args.casaExata === true)
  if (!ativa) return null

  const id = args.characterId ?? null
  if (id) {
    const url = fichaProntaDoPersonagemCartoon0612(id, args.catalogo ?? CARTOON_FICHAS_PRONTAS_0612)
    if (url) {
      return {
        versao: CARTOON_DUAS_PORTAS_0612_VERSAO,
        ativa: true,
        porta: 'personagem_da_casa',
        characterId: id,
        usarFolhaPronta: true,
        urlFolhaPronta: url,
        precisaGerarFolha: false,
        maxFolhasGeradas: 0,
        reutilizarEmTodosOsBlocos: true,
        motivoFallback: null,
      }
    }
    return {
      versao: CARTOON_DUAS_PORTAS_0612_VERSAO,
      ativa: true,
      porta: 'personagem_da_casa',
      characterId: id,
      usarFolhaPronta: false,
      urlFolhaPronta: null,
      precisaGerarFolha: true,
      maxFolhasGeradas: 1,
      reutilizarEmTodosOsBlocos: true,
      motivoFallback: 'ficha_pronta_pendente_no_bucket',
    }
  }

  return {
    versao: CARTOON_DUAS_PORTAS_0612_VERSAO,
    ativa: true,
    porta: 'prompt_do_usuario',
    characterId: null,
    usarFolhaPronta: false,
    urlFolhaPronta: null,
    precisaGerarFolha: true,
    maxFolhasGeradas: 1,
    reutilizarEmTodosOsBlocos: true,
    motivoFallback: null,
  }
}

/**
 * Monta a lista de referências para o Gemini Omni (15 s e todos os 3 blocos de 35 s).
 * Regra inviolável:
 *   - Slot 0 (<IMAGE_REF_0>) é SEMPRE o protagonista escolhido (ficha pronta na Porta 1 ou folha única na Porta 2).
 *   - Coadjuvante com folha própria entra no máximo no slot 1 (<IMAGE_REF_1>) e NUNCA toma o slot 0.
 */
export function referenciasCartoonParaBlocos0612(args: {
  protagonistaUrl: string | null | undefined
  protagonistaNome: string
  protagonistaDescricao?: string | null
  protagonistaTipo?: TipoPersonagemCartoon0612
  secundario?: { url: string | null | undefined; nome: string; descricao?: string | null; tipo?: TipoPersonagemCartoon0612 } | null
}): ReferenciaOmni0612[] {
  const out: ReferenciaOmni0612[] = []
  if (!ehUrlFichaProntaSegura0612(args.protagonistaUrl)) return out
  const urlProt = args.protagonistaUrl.trim()
  out.push({
    url: urlProt,
    tipo: args.protagonistaTipo ?? 'animal',
    descricao: (args.protagonistaDescricao ?? args.protagonistaNome).trim(),
  })
  if (args.secundario && ehUrlFichaProntaSegura0612(args.secundario.url)) {
    const urlSec = args.secundario.url.trim()
    if (urlSec !== urlProt) {
      out.push({
        url: urlSec,
        tipo: args.secundario.tipo ?? 'animal',
        descricao: (args.secundario.descricao ?? args.secundario.nome).trim(),
      })
    }
  }
  return out
}

// ── Guarda anti-reprovado de identidade no Cartoon ───────────────────────────────────────────────────────────────

export interface RelatoCenaCartoonParaGuarda0612 {
  cenaIndice: number
  stillUrl: string | null
  veredito: 'PASS' | 'FAIL' | 'ERRO' | 'PULADO' | null
  problemas?: readonly string[]
  escolhida?: 'original' | 'regerada' | null
  fallbackSemFolha?: boolean
  vereditoSemFolha?: 'PASS' | 'FAIL' | 'ERRO' | 'PULADO' | null
  contemProtagonista?: boolean
  coadjuvanteSozinho?: boolean
}

export interface DecisaoQuadroCartoon0612 {
  cena: number
  acao: 'mantido_pass' | 'trocado_por_vizinha_pass' | 'removido_usar_folha_pronta' | 'sem_still'
  urlFinal: string | null
  motivoBloqueio: string | null
  vizinhaCena?: number
}

export interface ResultadoGuardaIdentidadeCartoon0612 {
  versao: string
  stillsFinais: Array<string | null>
  bloqueados: number
  trocadosPorVizinha: number
  removidosParaFolhaPronta: number
  decisoes: DecisaoQuadroCartoon0612[]
}

const PROBLEMAS_IDENTIDADE_CARTOON = new Set(['identidade', 'sujeito', 'estilo'])

function cenaReprovadaPorIdentidadeCartoon(c: RelatoCenaCartoonParaGuarda0612): string | null {
  if (!c.stillUrl) return null
  if (c.coadjuvanteSozinho === true) return 'coadjuvante_sozinho_sem_escolhido'
  if (c.fallbackSemFolha === true && c.vereditoSemFolha !== 'PASS') return 'fallback_sem_folha_nao_aprovado'
  if (c.veredito === 'FAIL') {
    const temProblemaId = (c.problemas ?? []).some((p) => PROBLEMAS_IDENTIDADE_CARTOON.has(String(p).toLowerCase()))
    if (temProblemaId || c.escolhida === 'original') return 'critico_reprovou_identidade_ou_estilo'
    return 'critico_reprovou_quadro'
  }
  return null
}

/**
 * No Cartoon, quadro reprovado por identidade (ou fallback sem folha não aprovado, ou coadjuvante sozinho)
 * NUNCA vai ao motor:
 *   1. Procura a cena vizinha mais próxima com veredito === 'PASS' e com o protagonista escolhido (sem reusar a mesma 2x);
 *   2. Se não houver vizinha PASS disponível, zera o still (`null`) para o motor renderizar direto a partir
 *      da folha pronta (`reference-to-video`).
 */
export function filtrarQuadrosReprovadosIdentidadeCartoon0612(args: {
  ativo?: boolean
  cenas: readonly RelatoCenaCartoonParaGuarda0612[]
}): ResultadoGuardaIdentidadeCartoon0612 {
  const ativo = args.ativo ?? true
  if (!ativo) {
    return {
      versao: CARTOON_DUAS_PORTAS_0612_VERSAO,
      stillsFinais: args.cenas.map((c) => c.stillUrl),
      bloqueados: 0,
      trocadosPorVizinha: 0,
      removidosParaFolhaPronta: 0,
      decisoes: args.cenas.map((c) => ({
        cena: c.cenaIndice + 1,
        acao: c.stillUrl ? 'mantido_pass' : 'sem_still',
        urlFinal: c.stillUrl,
        motivoBloqueio: null,
      })),
    }
  }

  const aprovadas = args.cenas.filter(
    (c) =>
      c.stillUrl &&
      ehUrlFichaProntaSegura0612(c.stillUrl) &&
      c.veredito === 'PASS' &&
      c.coadjuvanteSozinho !== true &&
      c.contemProtagonista !== false &&
      !(c.fallbackSemFolha === true && c.vereditoSemFolha !== 'PASS'),
  )
  const vizinhasUsadas = new Set<string>()
  const stillsFinais: Array<string | null> = []
  const decisoes: DecisaoQuadroCartoon0612[] = []
  let bloqueados = 0
  let trocadosPorVizinha = 0
  let removidosParaFolhaPronta = 0

  for (const c of args.cenas) {
    if (!c.stillUrl) {
      stillsFinais.push(null)
      decisoes.push({ cena: c.cenaIndice + 1, acao: 'sem_still', urlFinal: null, motivoBloqueio: null })
      continue
    }
    const motivo = cenaReprovadaPorIdentidadeCartoon(c)
    if (!motivo) {
      stillsFinais.push(c.stillUrl)
      decisoes.push({ cena: c.cenaIndice + 1, acao: 'mantido_pass', urlFinal: c.stillUrl, motivoBloqueio: null })
      continue
    }

    bloqueados++
    const candidatas = aprovadas
      .filter((a) => a.cenaIndice !== c.cenaIndice && a.stillUrl && !vizinhasUsadas.has(a.stillUrl))
      .sort((a, b) => Math.abs(a.cenaIndice - c.cenaIndice) - Math.abs(b.cenaIndice - c.cenaIndice))
    const vizinha = candidatas[0]
    if (vizinha?.stillUrl) {
      vizinhasUsadas.add(vizinha.stillUrl)
      trocadosPorVizinha++
      stillsFinais.push(vizinha.stillUrl)
      decisoes.push({
        cena: c.cenaIndice + 1,
        acao: 'trocado_por_vizinha_pass',
        urlFinal: vizinha.stillUrl,
        motivoBloqueio: motivo,
        vizinhaCena: vizinha.cenaIndice + 1,
      })
    } else {
      removidosParaFolhaPronta++
      stillsFinais.push(null)
      decisoes.push({
        cena: c.cenaIndice + 1,
        acao: 'removido_usar_folha_pronta',
        urlFinal: null,
        motivoBloqueio: motivo,
      })
    }
  }

  return {
    versao: CARTOON_DUAS_PORTAS_0612_VERSAO,
    stillsFinais,
    bloqueados,
    trocadosPorVizinha,
    removidosParaFolhaPronta,
    decisoes,
  }
}

/**
 * Impede que um coadjuvante inventado ocupe a cena sozinho sem o personagem escolhido:
 * garante que o nome e a ficha do escolhido estejam presentes na cena.
 */
export function garantirEscolhidoNoPlanoCartoon0612(
  promptCena: string,
  protagonistaNome: string,
  fichaProtagonista: string,
): { prompt: string; corrigido: boolean } {
  const p = String(promptCena ?? '').trim()
  const nome = String(protagonistaNome ?? '').trim()
  if (!p || !nome) return { prompt: p, corrigido: false }
  const esc = nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const citaEscolhido = new RegExp(`(?<![\\p{L}\\p{N}])${esc}(?![\\p{L}\\p{N}])`, 'iu').test(p)
  if (citaEscolhido) return { prompt: p, corrigido: false }
  const ficha = String(fichaProtagonista ?? nome).trim()
  return {
    prompt: `${ficha} is clearly visible in the foreground of this scene. ${p}`,
    corrigido: true,
  }
}

// ── Guarda anti-choque de nome no escritor do Cartoon ────────────────────────────────────────────────────────────

const B_NOME = String.raw`(?<![\p{L}\p{N}])`
const E_NOME = String.raw`(?![\p{L}\p{N}])`

/** Lista de nomes reservados do elenco da casa PROIBIDOS para personagens secundários (todos exceto o escolhido). */
export function nomesProibidosParaSecundarioCartoon0612(escolhidoNomeOuId: string | null | undefined): string[] {
  const alvo = String(escolhidoNomeOuId ?? '').trim().toLowerCase()
  return CARTOON_NOMES_ELENCO_CASA_0612.filter((n) => n.toLowerCase() !== alvo)
}

/** Instrução para o `system` do escritor proibindo batizar coadjuvante com nome do elenco da casa. */
export function instrucaoSemChoqueDeNomeCartoon0612(escolhidoNomeOuId: string | null | undefined): string {
  const proibidos = nomesProibidosParaSecundarioCartoon0612(escolhidoNomeOuId)
  if (proibidos.length === 0) return ''
  return `Never name any secondary or new character using any of these reserved house cast names: ${proibidos.join(', ')}. Use a completely different name if a friend appears.`
}

/**
 * Detecta se a história gerada pelo escritor batizou algum personagem secundário com nome do elenco da casa
 * (ex.: "Mia the squirrel" numa história da Cora ou do Leo). Usa fronteira de palavra Unicode (sem falsos positivos).
 */
export function detectarChoqueDeNomeCartoon0612(
  historia: string | null | undefined,
  escolhidoNomeOuId: string | null | undefined,
): { colisao: boolean; nomesColididos: string[] } {
  const txt = String(historia ?? '').normalize('NFC')
  if (!txt.trim()) return { colisao: false, nomesColididos: [] }
  const proibidos = nomesProibidosParaSecundarioCartoon0612(escolhidoNomeOuId)
  const achados: string[] = []
  for (const nome of proibidos) {
    const esc = nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    if (new RegExp(`${B_NOME}${esc}${E_NOME}`, 'iu').test(txt)) {
      achados.push(nome)
    }
  }
  return { colisao: achados.length > 0, nomesColididos: achados }
}

export interface RelatoEnsaioCartoonDuasPortas0612 {
  versao: string
  chave: ModoCartoonDuasPortas0612
  porta: 'personagem_da_casa' | 'prompt_do_usuario'
  character_id: KidsCharacterId | null
  usar_folha_pronta: boolean
  url_folha_pronta: string | null
  motivo_fallback: string | null
  choque_de_nome: { colisao: boolean; nomes_colididos: string[] }
  blocos_com_ficha_pronta: number
  custo_extra_usd: 0
}

export function relatoEnsaioCartoonDuasPortas0612(args: {
  chave?: ModoCartoonDuasPortas0612
  resolucao: ResolucaoPortaCartoon0612 | null
  historia: string
  blocosComFichaPronta?: number
}): RelatoEnsaioCartoonDuasPortas0612 | null {
  if (!args.resolucao) return null
  const choque = detectarChoqueDeNomeCartoon0612(args.historia, args.resolucao.characterId)
  return {
    versao: CARTOON_DUAS_PORTAS_0612_VERSAO,
    chave: args.chave ?? CARTOON_DUAS_PORTAS_0612,
    porta: args.resolucao.porta,
    character_id: args.resolucao.characterId,
    usar_folha_pronta: args.resolucao.usarFolhaPronta,
    url_folha_pronta: args.resolucao.urlFolhaPronta,
    motivo_fallback: args.resolucao.motivoFallback,
    choque_de_nome: { colisao: choque.colisao, nomes_colididos: choque.nomesColididos },
    blocos_com_ficha_pronta: args.blocosComFichaPronta ?? 0,
    custo_extra_usd: 0,
  }
}
