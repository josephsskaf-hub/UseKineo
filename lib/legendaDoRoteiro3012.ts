import { chaveDaPalavra, grafiaExibida, maiorSequenciaComum, marcarFimDeFraseDoRoteiro, tokensDoRoteiro, type PalavraComTempo } from './captionScriptSpelling'
import { falarNumerosParaTts, restaurarNumerosNaLegenda } from './falaNumeros'
import { salvageScriptNarration, stripScriptMarkers } from './scriptParser'

// Mesma limpeza e limite de generateTTS. Volta da forma falada à grafia de
// exibição só até o ponto que coube na síntese.
function textoDaVoz(roteiro: string, lingua: unknown): string {
  const limpo = stripScriptMarkers(roteiro) || salvageScriptNarration(roteiro)
  const { texto, trocas } = falarNumerosParaTts(limpo, lingua)
  if (texto.length <= 3800) return limpo
  let pos = 0, limite = 3800
  for (const t of trocas) {
    const i = limpo.indexOf(t.original, pos)
    if (i >= limite) break
    if (i + t.falado.length > limite) return limpo.slice(0, i) + t.falado.slice(0, limite - i)
    limite += t.original.length - t.falado.length
    pos = i + t.original.length
  }
  return limpo.slice(0, limite)
}

// O símbolo faz parte do valor. "25 percent" deve ocupar o trecho inteiro,
// mesmo se a língua não tiver expansão numérica em falaNumeros.
const chave = (s: string) => chaveDaPalavra(s) + (s.match(/[\p{Sc}%٪]/gu) ?? []).join('')
const ms = (t: number) => Math.round(1000 * t) / 1000

/** Só para a legenda de uma tomada própria. A montagem, inclusive seus cortes
 * e a conferência da voz, continua recebendo a lista anterior. Sem alinhamento
 * seguro, ou se já estava certo, undefined conserva o caminho anterior. */
export function legendaDoRoteiro3012(
  ouvidas: PalavraComTempo[] | undefined, roteiro: string, segundos: number, lingua: unknown,
  anterior: PalavraComTempo[] | undefined,
): PalavraComTempo[] | undefined {
  if (!anterior?.length || !ouvidas?.length || !Number.isFinite(segundos) || segundos <= 0) return
  const texto = textoDaVoz(roteiro, lingua).replace(/<\/?(?:phoneme|break|prosody|say-as)\b[^>]*>/gi, '')
    .replace(/\p{Extended_Pictographic}\uFE0F?/gu, '')
  const tokens = tokensDoRoteiro(texto).map(grafiaExibida).filter(t => chave(t))
  if (ouvidas.some((w, i) => !Number.isFinite(w.end) || !(w.start >= 0 && w.end >= w.start) || (i && w.start < ouvidas[i - 1].start))) return
  // Um instante sem duração não serve de âncora.
  const ws = restaurarNumerosNaLegenda(ouvidas, texto, lingua)?.filter(w => w.end > w.start && w.start < segundos && chave(w.word))
  if (!tokens.length || !ws?.length || tokens.length * ws.length > 1_000_000) return
  const a = tokens.map(chave), b = ws.map(w => chave(w.word))
  const repetida = a.some((t, i) => t === a[i - 1])
  if (!repetida && a.length === b.length && anterior.length === a.length &&
    anterior.every((w, i) => a[i] === b[i] && grafiaExibida(w.word) === tokens[i] && w.start === ws[i].start && w.end === ws[i].end)) return
  const pares = maiorSequenciaComum(a, b)
  if (a.join('') !== b.join('') && (pares.length * 2 < Math.min(a.length, b.length) ||
    (/[\p{Script=Han}\p{Script=Thai}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(texto) &&
      pares.length < 0.7 * Math.max(a.length, b.length)))) return

  // "30% pour demain" → "trente pour cent pour demain". Quando a
  // leitura do valor repete a preposição, prefira a que inicia o sufixo.
  for (let k = pares.length - 1; k >= 0; k--) {
    const [r, f] = pares[k], ultimo = (pares[k + 1]?.[1] ?? b.length) - 1
    if (r > 0 && /\p{N}/u.test(a[r - 1]) && (pares[k - 1]?.[0] ?? -1) < r - 1 &&
        f < ultimo && b[ultimo] === a[r]) pares[k][1] = ultimo
  }

  // Uma repetição permite mais de uma LCS. Desloque a lacuna para o
  // intervalo livre (ex.: a primeira de duas frases iguais ficou inaudível).
  const espaco = (j: number) => (ws[j]?.start ?? segundos) - (ws[j - 1]?.end ?? 0)
  for (let k = pares.length - 1; k >= 0; k--) {
    const [r, f] = pares[k], falta = (pares[k + 1]?.[0] ?? a.length) - r - 1
    if (!falta || (pares[k + 1]?.[1] ?? b.length) !== f + 1) continue
    let melhor = k + 1, maior = espaco(f + 1)
    for (let p = k; p >= 0 && pares[p][1] === f - k + p && pares[p][0] === r - k + p && a[pares[p][0] + falta] === b[pares[p][1]]; p--) {
      const livre = espaco(pares[p][1])
      if (livre > maior) { melhor = p; maior = livre }
    }
    for (let p = melhor; p <= k; p++) pares[p][0] += falta
  }

  const out: PalavraComTempo[] = []
  let ri = 0, fi = 0
  for (const [r, f] of [...pares, [a.length, b.length]]) {
    const nr = r - ri, nf = f - fi
    const unido = a.slice(ri, r).join('') === b.slice(fi, f).join('')
    const valor = nr > 0 && a.slice(ri, r).every(t => /[\p{N}\p{Sc}%٪]/u.test(t))
    if (!unido && (nr > 6 || nf > (valor ? 12 : 6))) return
    if (nr && nf && !unido && !valor && Math.max(nr, nf) > pares.length) return
    if (nr && nf === nr && !unido && !valor) {
      for (let i = 0; i < nr; i++) out.push({ ...ws[fi + i], word: tokens[ri + i] })
    } else if (nr) {
      // Composto, sigla ou número: o intervalo falado. Omissão pura:
      // apenas o espaço entre âncoras, até a duração medida na cauda.
      const prev = out[out.length - 1]
      let ini = nf ? ws[fi].start : prev?.end ?? 0
      let fim = Math.min(segundos, nf ? ws[f - 1].end : ws[f]?.start ?? segundos)
      if (!nf && fim - ini < nr * 0.001) {
        // Marcas contíguas: só há tempo repartindo a palavra da borda.
        if (prev) ini = prev.end = ms(prev.start + (fim - prev.start) / (nr + 1))
        else if (ws[f]) fim = ms(ws[f].end * nr / (nr + 1))
      }
      for (let i = 0; i < nr; i++) {
        const end = i + 1 === nr ? fim : ms(ini + (fim - ini) * (i + 1) / nr)
        out.push({ word: tokens[ri + i], start: i ? out[out.length - 1].end : ini, end,
          ...(i + 1 === nr && nf && ws[f - 1].sentenceEnd ? { sentenceEnd: true } : {}) })
      }
    }
    if (r < a.length) out.push({ ...ws[f], word: tokens[r] })
    ri = r + 1
    fi = f + 1
  }
  for (let i = 0; i < out.length; i++) {
    const w = out[i]
    w.start = Math.max(w.start, out[i - 1]?.end ?? 0)
    w.end = Math.min(w.end, segundos)
    if (!(w.end > w.start)) return
    w.doRoteiro = true
  }
  return marcarFimDeFraseDoRoteiro(out, texto)
}
