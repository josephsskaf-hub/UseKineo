// KINEO-CAIXA-UNICA-0411 [fundador 04/11: "1a"] — as regras puras da caixa única: quem a vê, qual motor e o pedido que ela monta.
import { linguaDoRoteiro } from '@/lib/linguaDoRoteiro' // KINEO-ROTEIRO-NA-LINGUA-0411
import { lerLingua2612 } from '@/lib/linguaDoTexto2612' // KINEO-LINGUA-DA-IDEIA-2612

import { voiceModeFields, type FilmVoiceMode } from '@/lib/cinematic/filmVoice2511'
import type { FilmLook } from '@/lib/cinematic/filmLook2511'
import { FILM_FUNCTIONAL_PARAMS } from '@/lib/create/arrivalParams'

export interface FilmeDaCaixa { id: string; title: string; engine: string; poster: string; /** KINEO-HOME-TOPO-0511 — o texto que o cartão põe na caixa; sem ele, o título. */ ideia?: string }

/** Entradas funcionais simples. Rastreio não decide a caixa. */
const SO_CHEGOU = /^(?:engine|ideia|example)$/

export function usarCaixaUnica(params: Record<string, string | string[] | undefined>): boolean {
  return Object.keys(params).every((k) => !FILM_FUNCTIONAL_PARAMS.has(k) || SO_CHEGOU.test(k))
}

const NOMES: Readonly<Record<string, string>> = { hollywood: 'Kling 4.0' }

/** O motor do pedido: o que a pessoa trouxe no link ou, sem escolha (e no Kineo 1, fora da entrada desde 29/09), o padrão. */
export function motorDaCaixa(engine: string | string[] | undefined): string {
  return typeof engine === 'string' && Object.hasOwn(NOMES, engine) ? engine : 'seedance'
}

/** Nome para a tela só quando a pessoa escolheu; null = "Auto". */
export function nomeDoMotorEscolhido(motor: string): string | null {
  return NOMES[motor] ?? null
}

export function campanhaDaCaixa(intent: string | string[] | undefined): string {
  return typeof intent === 'string' && /^[a-z0-9_-]{1,64}$/i.test(intent) ? intent : 'studio_simple'
}

/** O MESMO pedido do Generate do Studio completo (motor, texto, duração, modo, autoanalyze e studio; formato e língua só fora do padrão). */
export function pedidoDoStudioSimples(p: { motor: string; texto: string; duracao: number; formato: string; lingua: string; palavraPorPalavra: boolean; campanha: string; look?: FilmLook; publicFilm?: boolean; voiceMode?: FilmVoiceMode; hd1080?: boolean; inglesEscolhido?: boolean }): string {
  const q = new URLSearchParams({ engine: p.motor, prompt: p.texto, duration: String(p.duracao), script_mode: p.palavraPorPalavra ? 'verbatim' : 'ai', autoanalyze: '1', studio: '1', intent_campaign: p.campanha })
  if (p.formato !== '9:16') q.set('aspect', p.formato)
  const lingua = p.lingua === 'auto' ? linguaDoRoteiro({ hint: 'en', texto: p.texto, motor: p.motor }).language : p.lingua // KINEO-ROTEIRO-NA-LINGUA-0411 — sem escolha, a língua do texto
  if (lingua !== 'en' || (p.voiceMode === 'characters' && p.look && p.lingua === 'en')) q.set('language', lingua)
  if (p.inglesEscolhido && p.lingua === 'en' && !lerLingua2612(p.texto).ingles) q.set('language_chosen', '1') // KINEO-LINGUA-DA-IDEIA-2612 — texto noutra língua (ou em dúvida), filme em inglês porque a pessoa quis
  if (p.look) q.set('look', p.look)
  if (p.look && p.publicFilm) q.set('look_source', 'create_film')
  const { voice_mode } = voiceModeFields(p.voiceMode)
  if (voice_mode) q.set('voice_mode', voice_mode)
  if (p.hd1080) q.set('hd', '1080') // KINEO-HD1080-2412
  return `/studio/create?${q.toString()}`
}
