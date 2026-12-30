// Só a idade da dupla desenhada. Não usar esta leitura para moderação, nomes ou falas.
import { adjetivo, dizFilhote2412, naoHumano2412 } from '@/lib/cinematic/bichoFala2412'
import { formaDeGente2512 } from '@/lib/cinematic/quemFala2512'
import { gente, GENTE, OFICIO, PARENTE, ROUPA } from '@/lib/cinematic/palavrasDaDupla3012'
import { impedimento3012 } from '@/lib/cinematic/leitorDaDupla3012'
import { mentionsMinor } from '@/lib/safety/moderationPolicy'

type Par = readonly { especie: string; nome?: string | null }[]
const formaHumana = (w: string) => formaDeGente2512(w) || /^(?:anime|manga|humanoids?|humans?|dolls?|puppets?|marionettes?|mannequins?|avatars?|androids?|cyborgs?|cosplay|costumed|mascots?|anthropomorphic|half-human|bonecas?)$/i.test(w)
const tamanho = /^(?:tiny|small|little|wee|young|younger|youngest)$/i
const filhote = (w: string) => dizFilhote2412(w) && naoHumano2412(w)?.grupo === 'animal'
const contexto = /\b(?:roman[ct]\w*|dates?|dating|crush\w*|lov\w*|kiss\w*|flirt\w*|couple\w*|marr\w*|wedding\w*|intima\w*|seduc\w*|sex\w*|sensual\w*|nud\w*|naked|undress\w*|bikini\w*|swimsuits?|lingerie|underwear|bod(?:y|ies)|physique|curves?|skin|chest|hips?|lips?|thighs?|waist|legs?|belly|bedroom)\b/i

// Vocabulário adicional da moderação e grafias disfarçadas. Nunca substitui as
// leituras originais (acentos, emoji, outras escritas, aniversários e séries).
export function sinalDePessoaMenor3012(t: string): boolean {
  const letras = t.normalize('NFKD').replace(/[\p{M}\p{Cf}]/gu, '').toLowerCase()
    .replace(/0/g, 'o').replace(/[1!]/g, 'i').replace(/3/g, 'e').replace(/[4@]/g, 'a').replace(/[5$]/g, 's').replace(/7/g, 't').replace(/ł/g, 'l')
  const junto = letras.replace(/[\W_]+/g, '')
  return mentionsMinor(t) || mentionsMinor(letras) ||
    /(?:girl|child|teen|toddler|kid|baby|underage|minor|youngster|youth|prepubescent|loli|shota|menina|menino|crianca|enfant|madchen)/.test(junto) ||
    /\bb[\W_]*o[\W_]*y|schoolboy|\btween\b/.test(letras) ||
    /\b(?:gurl|boi|brat|tot|lad|lass|yung|lil|junior|chica|chico|ladki|ladka)s?\b/.test(letras) ||
    /\b(?:\d+|n)[\s-]*(?:years?|yrs?)[\s-]*old\b|\b(?:grades?|graders?)\b/i.test(t)
}

// Conserva as posições. "baby" exige um substantivo animal explícito e "kid"
// exige cabrito. Só a contagem inicial de dois da MESMA espécie pode sair.
export function leituraDeIdade3012(ideia: string, par?: Par): string | null {
  if (par && (par.length !== 2 || !par.every(p => naoHumano2412(p.especie) && !formaHumana(p.especie)))) return null
  const ligado = (w: string) => !par || par.some(p => p.especie === w)
  const t = ideia.replace(/\b(baby|kid)[ -]+(?=([a-z]+(?: +[a-z]+){0,4}))/gi, (m, idade: string, resto: string) => {
    for (const w of resto.toLowerCase().split(/ +/)) {
      const animal = naoHumano2412(w)
      if (animal) return animal.grupo === 'animal' && ligado(animal.palavra) && (idade.toLowerCase() === 'baby' || animal.palavra === 'goat') ? ' '.repeat(m.length) : m
      if (!adjetivo(w)) break
    }
    return m
  }).replace(/^\s*2[ \t]+(?=([a-z]+)\b)/i, (m, w: string) => {
    const especie = naoHumano2412(w)?.palavra
    return especie && especie !== w.toLowerCase() && (!par || par.every(p => p.especie === especie)) ? ' '.repeat(m.length) : m
  })
  if (impedimento3012(t) || sinalDePessoaMenor3012(t) || contexto.test(ideia)) return null
  const ws = t.match(/\p{L}+/gu) ?? []
  for (const [i, palavra] of ws.entries()) {
    const w = palavra.toLowerCase()
    if (formaHumana(w) || (dizFilhote2412(w) && !tamanho.test(w) && !filhote(w))) return null
    if (!gente(w)) continue
    if (OFICIO.has(w) && ROUPA.has(ws[i+1]?.toLowerCase())) continue
    // O sufixo de um nome próprio pode parecer um ofício. Exigir o nome na ficha.
    if (/^[A-Z]/.test(palavra) && !GENTE.test(w) && !PARENTE.test(w) && !OFICIO.has(w) &&
      (!par || par.some(p => p.nome === palavra))) continue
    return null
  }
  return t
}

// Exclusivamente para a régua de filhote, depois das duas fichas conferidas.
export const semTamanhoOuFilhote3012 = (texto: string) =>
  texto.replace(/\p{L}+/gu, w => tamanho.test(w) || filhote(w) ? ' ' : w)
