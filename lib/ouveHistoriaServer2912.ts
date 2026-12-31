import type { SupabaseClient } from '@supabase/supabase-js'
import { loadVerifiedCinematicClaim, verifyCinematicClaimRow } from '@/lib/cinematic/claim'
import { esperaAtiva3112, primeiraFrase3112, meioAtivo3112, segundaFrase3112, semCorte3112 } from '@/lib/espera3112'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { OUVE_A_HISTORIA_2912, type Historia2912 } from '@/lib/growth/fotosDaEspera2712'
import { vozAssinadaDoClaim } from '@/lib/vozDoFilmeCurto'
import { generoDoNarradorNoClaim } from '@/lib/narration/generoDoNarrador0112'
import { narrationLanguage, narrationTokens } from '@/lib/textLanguage'
import { salvageScriptNarration, stripScriptMarkers } from '@/lib/scriptParser'
import { chaveApertada2712 } from '@/lib/vozGemini2212'
import { tempoDaVozJusta2712 } from '@/lib/kling4TrialScript'
import { ritmoNaMontagem2612, vozSeraRegravada2612 } from '@/lib/vozDoFilmeLongo2612'

// O endereço, as palavras e os cortes nunca vêm do navegador. Tampouco basta
// encontrar um evento audio_no_clique: a reserva pode não ser a tomada assinada.
export async function historiaDoDono2912(db: SupabaseClient, secret: string, user: { id: string; email?: string }, geracao: string, line = false, snapshot?: { row: unknown; semHistoria?: boolean; singleClip?: boolean }): Promise<Historia2912 | null> {
  const terminal = () => {
    if (snapshot) snapshot.semHistoria = true
    return null
  }
  const casa = contaDaCasaExata(user.email)
  if (line ? !esperaAtiva3112(casa) : OUVE_A_HISTORIA_2912 === 'off' || (OUVE_A_HISTORIA_2912 === 'casa' && !casa)) return terminal()
  const lida = snapshot ? verifyCinematicClaimRow({ row: snapshot.row, secret, userId: user.id, generationId: geracao }) : await loadVerifiedCinematicClaim({ db, secret, userId: user.id, generationId: geracao })
  const c = lida.ok ? lida.claim : null, r = c?.response
  if (!c) return lida.ok ? null : terminal()
  if (c.userId !== user.id || c.generationId !== geracao) return terminal()
  if (!['done', 'settled'].includes(c.status)) return c.status === 'released' ? terminal() : null
  if (!r || r.generationId !== geracao || r.quality !== c.quality) return terminal()
  if (snapshot) snapshot.singleClip = c.falRequestIds?.length === 1
  if (snapshot?.semHistoria) return null
  const k = r.kling4_trial as { fala_2511?: unknown; narration_fit?: { reserva?: boolean }; fallback_response?: { clip_word_starts?: unknown } } | undefined
  if (c.quality !== 'cinematic_ai' || k?.fala_2511 || r.fala_longa_2412 || r.scene_engines || r.host_voice || r.kling4_paid ||
      r.avatar_url || r.avatar || r.use_cloned_voice || r.own_voiceover || r.user_voiceover_url || (!line && r.kids_cartoon) || r.kids_song) return terminal()
  const inicio = Date.parse(c.startedAt), language = narrationLanguage(r.language), voz = vozAssinadaDoClaim(r)
  if (!Number.isFinite(inicio) || !language || !voz || (!voz.speed && r.verbatim !== true) || typeof r.voiceover_script !== 'string') return terminal()
  const script = stripScriptMarkers(r.voiceover_script) || salvageScriptNarration(r.voiceover_script)
  if (!script) return terminal()
  const { vozClassicaAquecivel } = await import('@/lib/audioNoCliqueServer')
  const { lookupCachedVoiceover, clipSpeechAnchors, velocidadeDaPersonaNaTts1112 } = await import('@/lib/compose')
  const genero = generoDoNarradorNoClaim(r), speed = voz.speed ?? 1
  const identidade = vozClassicaAquecivel({ script, speed, vertical: voz.vertical, language, quality: c.quality, genero, reserva: k?.narration_fit?.reserva === true })
  if (!identidade) return terminal()
  const chave = tempoDaVozJusta2712(r) === null ? identidade.chave : chaveApertada2712(identidade.chave)
  const cache = await lookupCachedVoiceover(chave)
  if (!cache) return null // Audio may still be processing.
  if (!cache.words.length || !cache.voiceoverUrl.startsWith('https://') ||
      !cache.voiceoverUrl.endsWith('/voiceovers/cache/' + chave + '.mp3')) return terminal()
  const { audioDuration: duracao, words } = cache
  if (!Number.isFinite(duracao) || duracao <= 0.5 || words.some((w, i) => !w || typeof w.word !== 'string' || !w.word.trim() ||
      !Number.isFinite(w.start) || !Number.isFinite(w.end) || w.start < 0 || w.start > duracao || w.end < w.start || (i && w.start < words[i - 1].start))) return terminal()
  if (vozSeraRegravada2612({ roteiro: script, palavras: words, segundos: duracao, lingua: language, casa })) return terminal()
  if (r.omni_multibloco_0612 && ritmoNaMontagem2612({
    segundos: duracao, alvoSegundos: Number(r.duration), velocidade: speed, lingua: language, casa,
    persona: velocidadeDaPersonaNaTts1112(script, voz.vertical, 'cinematic', language, genero), pronta2912: r.narracao_pronta_2912 === true,
  }, Array.isArray(r.clip_seconds) ? r.clip_seconds : null) !== 1) return terminal()

  // Um clipe só pode conter várias fotos. Os inícios das cenas originais
  // continuam assinados em fallback_response mesmo depois de juntar os planos.
  const originais = k?.fallback_response?.clip_word_starts
  const cortes = Array.isArray(originais) && originais.length ? originais : r.clip_word_starts
  const narrationWords = narrationTokens(script)
  const wordStarts = Array.isArray(cortes) && cortes[0] === 0 && cortes.every((n, i) =>
    Number.isInteger(n) && n >= 0 && n < narrationWords.length && (!i || n > cortes[i - 1])) ? cortes : [0]
  const cenas = clipSpeechAnchors({ narrationWords, wordStarts, whisperWords: words, speechSeconds: duracao })
  const voice = { geracao, inicio, url: cache.voiceoverUrl, duracao, cenas, palavras: words.map(({ word, start, end }) => ({ word, start, end })) }
  if (!line) return voice
  // The signed sentence supplies a second ceiling when the transcription omits punctuation.
  const match = /^[^.!?…。！？؟۔।]+[.!?…。！？؟۔।]/u.exec(script.trim())
  const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  if (match && semCorte3112(script.trim().slice(0, match[0].length + 2))) return terminal()
  if (match) {
    const sentence = normalize(match[0])
    let prefix = ''
    for (const word of voice.palavras) {
      prefix += normalize(word.word)
      if (!sentence.startsWith(prefix)) return terminal()
      if (prefix === sentence) {
        if (!/[.!?…。！？؟۔।]/u.test(word.word)) word.word += match[0].slice(-1)
        break
      }
    }
  }
  const cut = primeiraFrase3112(voice)
  if (!cut) return terminal()
  const segunda = meioAtivo3112(casa) ? segundaFrase3112(voice, script) : null
  return { ...voice, ...(segunda ? { segunda: segunda.words } : {}), palavras: cut.words.map((w, i) => i === cut.words.length - 1
    ? { ...w, word: /[.!?…。！？؟۔।]/u.test(w.word) ? w.word : w.word + '…', end: cut.end } : w) }
}
