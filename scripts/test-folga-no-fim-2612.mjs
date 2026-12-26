// KINEO-FOLGA-NO-FIM-2612 — guardião offline: todo filme narrado acaba 0,5 s depois da voz, com a imagem inteira e sem repetir o fim. Usa o montador real (lib/compose.ts). Zero rede.
//   A · filme de um clipe.  B · filme em blocos.  C · os outros caminhos e quem não muda.  M · contraprovas. Rodar: node scripts/test-folga-no-fim-2612.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/folgaNoFim2612.ts', COMPOSE = 'lib/compose.ts', CENA = 'lib/freeRedo/kling4Scene.ts'
const lf = (t) => t.replace(/\r\n/g, '\n').replace(/((?:FOLGA_NO_FIM|ORDEM_DO_FIM|BLOCO_PERDIDO|FIM_DA_VOZ)_2612: Modo\w+ = )'casa'/, "$1'public'") /* aqui se prova a peça ligada; quem prova o modo casa é test-fim-casa-2612 */
const muda = (rel, de, para) => ({ rel, de, para })
const carrega = (alvo, m) => createOfflineLoader({ source: (rel, texto) => { const t = lf(texto); if (!m || rel !== m.rel) return t; assert.equal(t.split(m.de).length, 2, 'alvo único: ' + m.de); return t.replace(m.de, () => m.para) } })(alvo)
const falas = (voz, n = Math.max(12, Math.round(voz * 2.6))) => Array.from({ length: n }, (_, k) => ({ word: `word${k}${(k + 1) % 9 === 0 ? '.' : ''}`, start: +((k * voz) / n).toFixed(3), end: +(((k + 0.9) * voz) / n).toFixed(3) }))
const filme = (voz, extra = {}) => ({ clipUrls: ['https://cdn.example/a.mp4'], voiceoverUrl: 'https://cdn.example/voz.mp3', voiceoverScript: falas(voz).map((w) => w.word).join(' '), sceneCaptions: ['A'], duration: 15, aspect: '9:16', quality: 'cinematic_ai', realAudioDuration: voz, whisperWords: falas(voz), kling4TrialEngine: 'kling4', seedanceShortFilm: false, musicUrl: 'https://cdn.example/m.mp3', ...extra })
const blocos = (clips, voz) => { const w = falas(voz); return filme(voz, { clipUrls: clips.map((_, i) => `https://cdn.example/b${i}.mp4`), clipSeconds: clips, clipSpeech: { narrationWords: w.map((x) => x.word), wordStarts: clips.map((_, i) => Math.round((i * w.length) / clips.length)) }, sceneCaptions: clips.map((_, i) => `B${i}`), duration: clips.reduce((a, b) => a + b, 0), kling4TrialEngine: null, omniMultiBloco: true }) }
const video = (s) => s.elements.filter((e) => e.type === 'video' && e.track === 2), voz4 = (s) => s.elements.filter((e) => e.type === 'audio' && e.track === 4)
const v = (e) => (e.speed ? Number.parseFloat(e.speed) / 100 : 1), puro = (x) => JSON.parse(JSON.stringify(x))

const offBase = carrega(COMPOSE, muda(MOD, "FOLGA_NO_FIM_2612: ModoFolgaNoFim2612 = 'public'", "FOLGA_NO_FIM_2612: ModoFolgaNoFim2612 = 'off'"))
function provar(m) {
  const C = carrega(COMPOSE, m), monta = (e) => C.buildCreatomateSource(e), F9 = carrega('lib/filmes/faceless15.ts', m)
  // A — as vozes medidas em filmes reais: 15,312 e 15,336 acabavam em 15,4 com o fim do clipe tocado de novo aos 15 s
  for (const voz of [14.55, 14.664, 15, 15.04, 15.312, 15.336, 15.5]) {
    const s = monta(filme(voz)), cl = video(s)
    assert.ok(s.duration >= voz + 0.5 - 1e-6 && s.duration <= voz + 0.65, `voz ${voz}: ${s.duration}`)
    assert.equal(cl.length, 1, `voz ${voz}: uma peça só`); assert.equal(cl[0].time, 0); assert.ok(cl[0].duration >= s.duration - 0.001, 'a imagem cobre o filme')
    assert.ok(v(cl[0]) * cl[0].duration <= 15.0001 && v(cl[0]) * cl[0].duration > 14.95, `voz ${voz}: usa o clipe todo, nunca um quadro além (${v(cl[0]) * cl[0].duration})`)
    assert.equal(voz4(s).length, 1); assert.equal(voz4(s)[0].duration, voz, 'a voz toca inteira'); assert.equal(voz4(s)[0].speed, undefined, 'e na velocidade dela')
    assert.deepEqual(puro(F9.cortesDaTrilha2(s.elements)), [], 'sem corte no fim: o efeito de transição não cai na última palavra')
    const musica = s.elements.find((e) => e.type === 'audio' && e.track === 8); if (musica) assert.ok(musica.duration >= s.duration - 0.001, 'a trilha vai até o fim')
  }
  // clipe que nasceu maior (16 a 20 s) e voz que passa dele; voz muito maior: o caminho de antes, sem sumir imagem
  { const s = monta(filme(17.8, { kling4TrialClipSeconds: 18 })), cl = video(s); assert.ok(s.duration >= 18.3 && cl.length === 1 && v(cl[0]) * cl[0].duration <= 18.0001) }
  { const s = monta(filme(19.5)), cl = video(s); assert.ok(s.duration >= 20 && cl.length > 1 && cl.every((e) => !e.speed), 'abaixo de 80 %: a sobra de antes'); assert.ok(cl.at(-1).time + cl.at(-1).duration >= s.duration - 0.06) }
  // B — em blocos: voz que cabia raspando ganha a folga; a que passava também; cada bloco uma vez, sem quadro além do arquivo
  for (const [clips, voz] of [[[15, 15], 29.5], [[15, 15], 29.68], [[15, 15, 15], 49.224], [[15, 15, 15], 53.424], [[15, 15, 15, 15], 59.2]]) {
    const s = monta(blocos(clips, voz)), cl = video(s)
    assert.ok(s.duration >= voz + 0.5 - 0.002 && s.duration <= voz + 0.7, `blocos ${voz}: ${s.duration}`); assert.equal(cl.length, clips.length)
    assert.ok(cl.every((e, i) => e.trim_start + e.duration * v(e) <= clips[i] + 0.002) && cl.at(-1).time + cl.at(-1).duration >= s.duration - 0.001)
  }
  // a folga não atrasa a entrada de bloco nenhum: em 29,1 s com a 2ª fala aos 14,3 s o corte ia para 14,76 s
  for (const [clips, voz, corte] of [[[15, 15], 29.1, 14.3], [[15, 15], 29.1, 13.2], [[15, 15], 28.9, 14.9], [[15, 15], 27, 12], [[12, 12, 11], 33.9, 11.5], [[15, 15, 15], 44.1, 14.2]]) {
    const e = blocos(clips, voz), n = e.whisperWords.length, k = Math.round((corte / voz) * n); e.clipSpeech = { ...e.clipSpeech, wordStarts: clips.map((_, i) => i * k) }
    const entra = (C2) => { const cl = video(C2.buildCreatomateSource(e)); return clips.map((_, i) => cl.find((x) => x.source.endsWith(`b${i}.mp4`)).time) }, a = entra(offBase), d = entra(C), falas = C.clipSpeechAnchors({ narrationWords: e.clipSpeech.narrationWords, wordStarts: e.clipSpeech.wordStarts, whisperWords: e.whisperWords, speechSeconds: voz })
    d.forEach((t, i) => assert.ok(t <= Math.max(a[i], i ? falas[i] : 0) + 0.03, `blocos ${voz}/${corte}: o bloco ${i} entrava em ${a[i]} e entra em ${t}`))
    const s = monta(e); assert.ok(s.duration >= voz + 0.5 - 0.002 && video(s).every((x) => v(x) >= 0.8))
  }
  // clipes assinados fora do Gemini em blocos (Kling 2.5): a folga não traz o primeiro clipe de volta no fim; voz que já passava da imagem continua no reuso de antes
  for (const [clips, voz] of [[[15, 15], 29.5], [[5, 5, 5], 14.4], [[5, 5, 10], 19.3]]) { const s = monta({ ...blocos(clips, voz), omniMultiBloco: false }), cl = video(s); assert.equal(cl.length, clips.length, `assinados ${voz}`); assert.ok(s.duration >= voz + 0.5 - 0.002 && cl.every((e, i) => e.source.endsWith(`b${i}.mp4`) && e.trim_start + e.duration * v(e) <= clips[i] + 0.002)) }
  { const e = { ...blocos([5, 5, 5], 20), omniMultiBloco: false }, s = monta(e); assert.ok(s.duration >= 20.5 && video(s).length > 3 && video(s).every((x) => !x.speed)) }
  // C — três clipes curtos (o caminho clássico) também ganham a folga
  { const s = monta(filme(15.2, { clipUrls: ['a', 'b', 'c'].map((x) => `https://cdn.example/${x}.mp4`), kling4TrialEngine: null, seedanceShortFilm: true })); assert.ok(s.duration >= 15.7, String(s.duration)); assert.equal(new Set(video(s).map((e) => e.source)).size, video(s).length, 'nenhum clipe volta') }
  // quem não muda: voz que já deixa folga, voz não medida, avatar, filme falado
  const off = carrega(COMPOSE, muda(MOD, "FOLGA_NO_FIM_2612: ModoFolgaNoFim2612 = 'public'", "FOLGA_NO_FIM_2612: ModoFolgaNoFim2612 = 'off'"))
  const igual = (nome, e) => assert.deepEqual(puro(monta(e)), puro(off.buildCreatomateSource(e)), nome)
  igual('voz de 14,4', filme(14.4)); igual('voz de 10,4', filme(10.416)); igual('blocos com folga', blocos([15, 15], 27)); igual('voz sem medida', filme(15.3, { realAudioDuration: 0 }))
  igual('filme falado', filme(15.3, { falaDoMotor: true })); igual('avatar', filme(15.3, { avatarUrl: 'https://cdn.example/rosto.mp4', kling4TrialEngine: null }))
  // desligada: o de antes
  { const s = off.buildCreatomateSource(filme(15.312)); assert.equal(s.duration, 15.4); assert.equal(video(s).length, 2) }
  // R — a troca de uma cena no filme desacelerado: o clipe segue do ponto certo, a cena nova entra na velocidade dela e o fim não volta à abertura
  { const R = carrega(CENA, m), CL = 'https://cdn.example/a.mp4', NOVA = 'https://cdn.example/nova.mp4', OMNI = 'google/gemini-omni-flash/v1.2/image-to-video'
    const claim = { userId: 'u', engine: 'seedance', quality: 'cinematic_ai', generationId: 'g', status: 'settled', falModels: [OMNI], authorizedCompletedUrls: [CL], response: { duration: 15, quality: 'cinematic_ai', aspect: '9:16', kling4_trial: { version: 'kling4_trial_2810', engine_used: 'kling4', country: 'US', scene_plan: [[0, 4], [4, 6], [10, 5]].map(([a, d], i) => ({ start_seconds: a, duration_seconds: d, prompt: `Shot ${i}: a red fox carries a lantern through a misty forest.`, text: 'x', still_url: 'https://cdn.example/s.jpg' })) } } }
    const s = puro(monta(filme(15.312))), T = s.duration, vel = v(video(s)[0]), cenas = R.cenasDoTrialParaPortao2212(claim, s); assert.equal(cenas.length, 3, 'as três cenas continuam consertáveis'); assert.deepEqual(puro(cenas.map((x) => x.seconds)), [5, 10, 5], 'compra o tamanho planejado: 4, 6 e 5 s')
    { const cinco = { ...claim, response: { ...claim.response, kling4_trial: { ...claim.response.kling4_trial, scene_plan: claim.response.kling4_trial.scene_plan.map((p, i) => ({ ...p, start_seconds: i * 5, duration_seconds: 5 })) } } }; assert.deepEqual(puro(R.cenasDoTrialParaPortao2212(cinco, puro(monta(filme(15)))).map((x) => x.seconds)), [5, 5, 5], '5/5/5 com voz de 15 s') }
    assert.ok(Math.abs(cenas[1].interval.start - 4 / vel) < 1e-4 && Math.abs(cenas[2].interval.start + cenas[2].interval.duration - T) < 1e-4)
    for (const k of [0, 1, 2]) {
      const { source: novo, trocados } = R.emendarCenaKling4(s, cenas[k], NOVA), cl = video(novo).sort((a, b) => a.time - b.time); assert.equal(trocados, 1)
      assert.ok(cl.every((e, i) => i === 0 ? e.time === 0 : Math.abs(e.time - cl[i - 1].time - cl[i - 1].duration) < 1e-3) && Math.abs(cl.at(-1).time + cl.at(-1).duration - T) < 1e-3, 'sem buraco')
      for (const e of cl) if (e.source === NOVA) { assert.equal(v(e), vel, 'na velocidade do filme'); assert.equal(e.trim_start, 0); assert.ok(e.duration * vel <= cenas[k].seconds + 0.001, 'cabe no clipe comprado') } else { assert.ok(Math.abs(e.trim_start - e.time * vel) < 1e-3, 'o clipe segue do ponto certo'); assert.ok(e.trim_start + e.duration * vel <= 15.001) }
      assert.equal(cl.filter((e) => e.source === NOVA).length, 1); assert.equal(R.cenasDoTrialParaPortao2212(claim, novo).length, 3, 'e todas ainda podem ser consertadas')
    } }
  const F = carrega(MOD, m); assert.equal(F.totalComFolga2612(15, null), 15); assert.equal(F.totalComFolga2612(15, NaN), 15); assert.equal(F.totalComFolga2612(15, 14.5), 15); assert.equal(F.velocidadeDoClipe2612(15, 15), null); assert.equal(F.velocidadeDoClipe2612(18.8, 15), null)
}
provar()
// a rota: só o filme em blocos escreve o evento da imagem lenta
assert.ok(lf(fs.readFileSync('app/api/compose/route.ts', 'utf8')).includes('if (velocidade2412 !== null && (multiBlocoNaMontagem0912 || emBlocos2612)'))
const MUTANTES = [
  muda(MOD, "FOLGA_NO_FIM_2612: ModoFolgaNoFim2612 = 'public'", "FOLGA_NO_FIM_2612: ModoFolgaNoFim2612 = 'off'"), muda(MOD, 'FOLGA_2612 = 0.5', 'FOLGA_2612 = 0.2'), muda(MOD, 'Math.floor((clipe / total) * 1000)', 'Math.ceil((clipe / total) * 1000)'), muda(MOD, 'v >= VELOCIDADE_MINIMA_2612 ? v : null', 'v'),
  muda(COMPOSE, 'if (!hasAvatar && !falaDoMotorAtiva) totalDuration = totalComFolga2612(', 'if (!falaDoMotorAtiva) totalDuration = totalComFolga2612('), muda(COMPOSE, 'if (!hasAvatar && !falaDoMotorAtiva) totalDuration = totalComFolga2612(', 'if (!hasAvatar) totalDuration = totalComFolga2612('),
  muda(COMPOSE, 'masterDuration === realAudioDuration ? masterDuration : null', 'masterDuration'), muda(COMPOSE, '...(totalDuration > semFolga2612 ? { respiro: 0 } : {})', ''), muda(COMPOSE, "...(k4Lento2612 !== null ? { speed: `${Math.round(k4Lento2612 * 1000) / 10}%` } : {})", ''), muda(COMPOSE, 'const k4Inteiro = k4Lento2612 !== null ? totalDuration : ', 'const k4Inteiro = '),
  muda(CENA, 'if (!slow) return { start, duration }', 'return { start, duration }'), muda(CENA, 'if (v < 1) { if (b - a > EPS) next.push(', 'if (false) { if (b - a > EPS) next.push('), muda(CENA, '? duration + tail : num(p.duration_seconds)) <= 5', '? duration + tail : duration) <= 5'), muda(COMPOSE, 'velocidadeMaxima: velocidadeMaxima2612, ', ''), muda(COMPOSE, '(omniMultiBloco === true || soAFolga2612)', 'omniMultiBloco === true'), muda(COMPOSE, ' && semFolga2612 <= (duracaoUtilFilmagemOmni0612(clipSeconds) ?? 0)', ''), muda(MOD, 'total - limites[i] +', 'total - 0 * limites[i] +'), muda(CENA, 'near(start + duration, 15) ? end : ', ''), muda(CENA, '(list.some(s => speedOf(s.item) < 1) ? until : 15)', '15'),
]
const vivos = []
MUTANTES.forEach((m, i) => { try { provar(m); vivos.push(i) } catch (e) { if (/alvo único/.test(String(e?.message))) throw e } })
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: folga no fim (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
