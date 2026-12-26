// KINEO-REMONTAR-FIM-2612 — monta de novo um filme que já existe, com as peças do fim ligadas, para ver na tela antes de abrir para todos. O /api/compose não serve: cada geração só é montada uma
// vez, e o segundo pedido devolve o render antigo. Aqui o montador é o mesmo (buildCreatomateSource), com os clipes, a voz e a música que o filme já tem. Módulo sem rede: a rota lê e envia.
import { buildCreatomateSource, type ComposeInputs } from '@/lib/compose'
import { alinharGrafiaDoRoteiro } from '@/lib/captionScriptSpelling'
import { restaurarNumerosNaLegenda } from '@/lib/falaNumeros'
import { fimDaVoz2612, repartirFim2612, type FimDaVoz2612 } from '@/lib/fimDaVoz2612'
import { aceleracaoNaOrdem2612 } from '@/lib/cinematic/ordemDoFim2612'
import { claimEhMultiBloco0912 } from '@/lib/cinematic/reguaMultiBloco0912'
import { kling4TrialClipSecondsFromClaim, kling4TrialEngineFromClaim } from '@/lib/kling4TrialClaim'
import { narrationLanguage, type NarrationLanguage } from '@/lib/textLanguage'

type Obj = Record<string, unknown>
type Palavra = { word: string; start: number; end: number }
export type PecaDaTela2612 = { entra: number; dura: number; velocidade: string; do_arquivo: number }
export type Remontagem2612 = {
  source: Obj
  resumo: { antes: { duracao: number | null; pecas: PecaDaTela2612[]; legenda_do_fim: Array<[string, number, number]> }; agora: { duracao: number | null; pecas: PecaDaTela2612[]; legenda_do_fim: Array<[string, number, number]> }
    voz_segundos: number; voz_antes_segundos: number | null; sobra_depois_da_voz: number | null; ultima_palavra_acaba_em: number | null; voz_aceleraria: number; fim_da_voz: FimDaVoz2612; legenda: { motivo: string | null; palavras: number } }
}
export type RecusaDaRemontagem2612 = { recusa: 'sem_montagem_guardada' | 'sem_clipes' | 'sem_voz' | 'filme_falado_ou_avatar' | 'fingir_so_em_um_clipe' }

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null), https = (v: unknown): v is string => typeof v === 'string' && /^https:\/\//.test(v)
const elementos = (s: unknown): Obj[] => { const e = (s as { elements?: unknown } | null)?.elements; return Array.isArray(e) ? (e as Obj[]) : [] }
const audio = (s: unknown, trilha: number): Obj | undefined => elementos(s).find((e) => e.type === 'audio' && Number(e.track) === trilha && https(e.source))
const r2 = (v: number): number => Math.round(v * 100) / 100
const pecas = (s: unknown): PecaDaTela2612[] => elementos(s).filter((e) => e.type === 'video' && Number(e.track) === 2).map((e) => ({ entra: num(e.time) ?? 0, dura: num(e.duration) ?? 0, velocidade: typeof e.speed === 'string' ? e.speed : '100%', do_arquivo: num(e.trim_start) ?? 0 }))
const legenda = (s: unknown): Array<[string, number, number]> => elementos(s).filter((e) => e.type === 'text' && Number(e.track) === 5).sort((a, b) => (num(a.time) ?? 0) - (num(b.time) ?? 0)).slice(-6)
  .map((e) => [String(e.text ?? '').replace(/\[[^\]]*\]/g, '').slice(0, 60), num(e.time) ?? 0, num(e.duration) ?? 0])

/** `fonte` = a montagem guardada do filme; `nascimento` = o registro assinado (response) e os clipes prontos; `voz` = a voz guardada do roteiro, na velocidade normal. Sem ela, a da montagem, sem palavras. */
export function remontar2612(a: { fonte: unknown; nascimento: { response: Obj | null; clipes: unknown }; voz: { url: string; segundos: number; palavras: Palavra[] } | null; narracao: string; lingua: unknown; /** só no filme de um clipe: monta como se a voz durasse isto, para ver a imagem mais lenta */ fingirVoz?: number | null }): Remontagem2612 | RecusaDaRemontagem2612 {
  const response = a.nascimento.response, vozAntes = audio(a.fonte, 4)
  if (!elementos(a.fonte).length || !response) return { recusa: 'sem_montagem_guardada' }
  if (!vozAntes) return { recusa: 'filme_falado_ou_avatar' }
  const clipUrls = Array.isArray(a.nascimento.clipes) ? a.nascimento.clipes.filter(https) : []
  if (!clipUrls.length || clipUrls.length !== (a.nascimento.clipes as unknown[]).length) return { recusa: 'sem_clipes' }
  const fingir = a.fingirVoz ?? null
  if (fingir !== null && !(clipUrls.length === 1 && fingir >= 14.5 && fingir <= 18)) return { recusa: 'fingir_so_em_um_clipe' }
  const daVoz = a.voz ?? (num(vozAntes.duration) ? { url: String(vozAntes.source), segundos: num(vozAntes.duration)!, palavras: [] } : null)
  if (!daVoz || !(daVoz.segundos > 3)) return { recusa: 'sem_voz' }
  const voz = fingir !== null && fingir > daVoz.segundos ? { ...daVoz, segundos: fingir } : daVoz
  const lingua = (narrationLanguage(a.lingua) ?? 'en') as NarrationLanguage, emBlocos = claimEhMultiBloco0912(response)
  const segundosDosClipes = Array.isArray(response.clip_seconds) && response.clip_seconds.length === clipUrls.length && response.clip_seconds.every((x) => typeof x === 'number') ? (response.clip_seconds as number[]) : null
  const inicios = Array.isArray(response.clip_word_starts) && response.clip_word_starts.length === clipUrls.length ? (response.clip_word_starts as number[]) : null
  // a mesma ordem da rota: o fim da legenda, depois os números e a grafia do roteiro
  const conserto = repartirFim2612(a.narracao, voz.palavras, voz.segundos, 'public'), comNumeros = restaurarNumerosNaLegenda(conserto.palavras, a.narracao, lingua)
  const palavras = comNumeros?.length ? alinharGrafiaDoRoteiro(comNumeros, a.narracao).words : undefined
  const entrada: ComposeInputs = {
    clipUrls, clipSeconds: segundosDosClipes, clipSpeech: segundosDosClipes && inicios ? { narrationWords: a.narracao.split(/\s+/).filter(Boolean), wordStarts: inicios } : null,
    voiceoverUrl: voz.url, voiceoverScript: a.narracao, captionLanguage: lingua, sceneCaptions: Array.isArray(response.scene_captions) ? (response.scene_captions as string[]) : [],
    duration: num(response.duration) ?? 30, aspect: response.aspect === '16:9' ? '16:9' : '9:16', quality: 'cinematic_ai', realAudioDuration: voz.segundos, whisperWords: palavras,
    fimDaCasa2612: true, omniMultiBloco: emBlocos, kling4TrialEngine: kling4TrialEngineFromClaim(response), kling4TrialClipSeconds: kling4TrialClipSecondsFromClaim(response),
    musicUrl: (audio(a.fonte, 8)?.source as string | undefined) ?? null, watermark: false,
  }
  const source = buildCreatomateSource(entrada), duracao = num(source.duration), acelera = emBlocos ? aceleracaoNaOrdem2612({ vozSegundos: voz.segundos, blocos: segundosDosClipes, modo: 'public' }) : null
  return { source, resumo: {
    antes: { duracao: num((a.fonte as Obj).duration), pecas: pecas(a.fonte), legenda_do_fim: legenda(a.fonte) }, agora: { duracao, pecas: pecas(source), legenda_do_fim: legenda(source) },
    voz_segundos: r2(voz.segundos), voz_antes_segundos: num(vozAntes.duration), sobra_depois_da_voz: duracao === null ? null : r2(duracao - voz.segundos), ultima_palavra_acaba_em: palavras?.at(-1)?.end ?? null,
    voz_aceleraria: acelera?.fator ?? 1, fim_da_voz: fimDaVoz2612(a.narracao, voz.palavras, voz.segundos, lingua), legenda: { motivo: conserto.motivo, palavras: conserto.quantas },
  } }
}
