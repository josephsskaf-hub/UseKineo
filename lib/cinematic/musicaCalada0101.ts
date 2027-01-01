import { footageAdminClient } from '../userFootage'
import { ALVO_CALADO_0101, PICO_CALADO_0101 } from './somDeCena0101'
import { loudnorm2612 } from './volumeDaFala2612'
import { guardarFalaNivelada2612, segundosDoMp3PorQuadros2612, segundosDoSom2612 } from './volumeDaFalaGuardar2612'

// Medir só os quadros usados na montagem. O corpo e a entrada de uma mesma faixa
// podem ter volumes bem diferentes. Nunca publicar um corte de duração desconhecida.
export function trechoMusical0101(bytes: Buffer, inicio: number) {
  let de = -1, ate = -1
  const segundos = segundosDoMp3PorQuadros2612(bytes, (s, pos) => {
    if (de < 0 && s >= inicio) de = pos
    if (ate < 0 && s >= inicio + 15) ate = pos
  })
  if (segundos === null || de < 0 || segundos < inicio + 14.9) return null
  return bytes.subarray(de, ate < 0 ? bytes.length : ate)
}

// A música pode ser medida enquanto a cena ainda está em análise. Só o ganho
// depende de saber se a cena entrou. A reserva usa o que restar do mesmo prazo.
export function iniciarMusica0101(source: Record<string, unknown>, userId: string, nome: string, semMusica = false) {
  const limite = Date.now() + 12_000
  const controle = new AbortController()
  const iniciar = (url: string, inicio: number) =>
    prepararMusica(url, inicio, userId, nome, controle.signal).catch(() => null)
  const trilha = !semMusica && Array.isArray(source.elements) &&
    source.elements.find(e => e?.type === 'audio' && e.track === 8 && e.source && parseFloat(e.volume ?? '100%') > 0)
  const emCurso = trilha ? iniciar(trilha.source, trilha.trim_start ?? 0) : null
  return async function nivelarMusica0101(url: string, inicio: number, cena?: number) {
    if (semMusica) return null
    const restante = Math.max(0, limite - Date.now())
    if (!emCurso && !restante) return null
    const musica = emCurso ?? iniciar(url, inicio)
    // O armazenamento pode continuar pendente mesmo depois de cancelar as requisições.
    let timer: ReturnType<typeof setTimeout> | undefined
    const prazo = new Promise<null>(resolve => {
      if (!restante) return resolve(null)
      timer = setTimeout(() => resolve(null), cena === undefined ? restante : Math.min(restante, 5_000))
    })
    const faixa = await Promise.race([musica, prazo])
    clearTimeout(timer)
    if (!faixa) {
      controle.abort()
      return null
    }
    const alvo = cena === undefined ? ALVO_CALADO_0101 : cena - 12
    const ganho = Math.min(alvo - faixa.nivel, PICO_CALADO_0101 - faixa.pico, 20 * Math.log10(2))
    if (faixa.nivel + ganho < alvo - 0.5) return null
    return { source: faixa.source, volume: Math.floor(1000 * 10 ** (ganho / 20)) / 10 + '%' }
  }
}

async function prepararMusica(url: string, inicio: number, userId: string, nome: string, signal: AbortSignal) {
  const chave = process.env.FAL_KEY ?? process.env.FAL_API_KEY
  if (!chave || !/^https:\/\//.test(url) || !Number.isFinite(inicio) || inicio < 0) return null
  const res = await fetch(url, { signal, cache: 'no-store' })
  if (!res.ok || Number(res.headers.get('content-length')) > 12_000_000) return null
  const bytes = Buffer.from(await res.arrayBuffer())
  if (signal.aborted || bytes.length > 12_000_000) return null
  const trecho = trechoMusical0101(bytes, inicio)
  let entrada = url
  if (trecho && trecho.length !== bytes.length) {
    const bucket = footageAdminClient().storage.from('renders')
    const caminho = userId + '/' + nome + '-trecho.mp3'
    const { error } = await bucket.upload(caminho, trecho, { contentType: 'audio/mpeg', upsert: true })
    if (signal.aborted || error) return null
    entrada = bucket.getPublicUrl(caminho).data.publicUrl
  } else if (!trecho) {
    const som = segundosDoSom2612(bytes)
    if (!som || inicio !== 0 || Math.abs(som.segundos - 15) > 0.1) return null
  }
  const r = await loudnorm2612(entrada, chave, ALVO_CALADO_0101, PICO_CALADO_0101, signal)
  if (!r.ok) return null
  const d = await r.json(), nivel = d?.summary?.output_integrated, pico = d?.summary?.output_true_peak
  if (!Number.isFinite(nivel) || !Number.isFinite(pico) || pico < nivel || pico > 0 ||
      !Number.isFinite(d?.summary?.input_integrated) || !/^https:\/\//.test(d?.audio?.url)) return null
  if (signal.aborted) return null
  const arquivo = await guardarFalaNivelada2612({ userId, nome, origem: d.audio.url, signal })
  if (!arquivo || Math.abs(arquivo.segundos - 15) > 0.3) return null
  return { source: arquivo.url, nivel, pico }
}
