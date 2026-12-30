// A exceção de comparação é exclusiva da conta exata da sessão.
type Modo = 'off' | 'internal' | 'public'
export const ROTEIRO_COM_CENA_3012: 'off' | 'internal' | 'public' = 'internal'

export function cenaInteira3012(campo: unknown, casa: boolean, segundos: number, emBlocos: boolean, modo: Modo = ROTEIRO_COM_CENA_3012, comRegua = true): boolean {
  return segundos > 15 && emBlocos && (modo === 'public'
    ? !(casa && campo === false)
    : modo === 'internal' && casa && campo === true && comRegua)
}

// 150 + "Pexels: " cabe em ETIQUETA (episodeContinuity) e no editor de planos.
export const REGRA_DA_CENA_3012 = `FOOTAGE CUE RULES (one camera shot per section):
- Inside each [Pexels: ...] write ONE filmable English sentence, 12-22 words, at most 150 characters. Use a concrete present-tense action verb.
- Show who performs ONE visible action, where, with which object and, when relevant, the time of day. Use the character's NAME or the same role throughout. Give clothing or a distinctive trait only on first appearance. For an object alone, show what it does without adding a person.
- Show exactly what the voice says at that moment. For a number, an idea or "nobody knew", show its concrete consequence or the story's object. Never use generic scenery.
- Change action or location between consecutive shots and vary framing. The last shot closes the story with the actual outcome.
- Use the customer's own scene wording when supplied, translating faithfully into English if needed. No added people, brand names, readable text, signs with words, subtitles or logos.
- Never speak the cue. All spoken word budgets, narration and final answer rules apply ONLY to the voiceover.`

export const GUARDAR_CENAS_3012 = ' Keep each [Pexels: ...] exactly as written under its original header. Change only the spoken words.'

const secoes = ['HOOK', 'MICRO REWARD 1', 'MICRO REWARD 2', 'MICRO REWARD 3', 'ESCALATION', 'RHYTHM', 'PAYOFF']
const inicio = /^([ \t]*(HOOK|MICRO REWARD ?[123]|ESCALATION|RHYTHM|PAYOFF)[ \t]*(?:\([^)\r\n]*\))?[ \t]*:[ \t]*)(\[[ \t]*Pexels[ \t]*:[ \t]*([^\[\]\r\n]*)\])?/gim

// A marca pode vir dos dois lados do título. Para o parser da voz ela fica
// sempre depois, numa linha só. Não se move uma marca através de fala.
const titulo = String.raw`((?:HOOK|MICRO REWARD ?[123]|ESCALATION|RHYTHM|PAYOFF)[ \t]*(?:\([^)\r\n]*\))?[ \t]*(?::|(?=\r?$|\[)))`
const pista = String.raw`\[[ \t]*Pexels[ \t]*:[ \t]*([^\[\]]*)\]`
const antesDoTitulo = new RegExp('^[ \\t]*' + pista + '\\s*' + titulo, 'gim')
const depoisDoTitulo = new RegExp('^[ \\t]*' + titulo + '\\s*' + pista, 'gim')

export function ordenarCenas3012(texto: string): string {
  const juntar = (nome: string, plano: string) =>
    nome.trim().replace(/:?$/, ':') + ' [Pexels: ' + plano.replace(/\s+/g, ' ').trim() + ']'
  return texto.replace(antesDoTitulo, (_, plano, nome) => juntar(nome, plano))
    .replace(depoisDoTitulo, (_, nome, plano) => juntar(nome, plano))
    .replace(new RegExp('^[ \\t]*' + titulo + '[ \\t]*$', 'gim'), (_, nome) => nome.trim().replace(/:?$/, ':'))
}

function partes(texto: string) {
  return Array.from(ordenarCenas3012(texto).matchAll(inicio), m => ({
    nome: m[2].toUpperCase().replace(/REWARD(\d)/, 'REWARD $1'),
    marca: m[3] ?? '', plano: (m[4] ?? '').trim(),
  }))
}

export function temCenas3012(texto: string): boolean {
  const cenas = partes(texto)
  return cenas.length === secoes.length && cenas.every((p, i) => p.nome === secoes[i] && p.marca)
}

// Não confia na ordem de colchetes avulsos. Nunca desloca um plano para a fala vizinha.
export function preservarCenas3012(original: string, novo: string, tentativa = false): string | null {
  novo = ordenarCenas3012(novo)
  if (tentativa && !problemasDeCena3012(novo).length) return novo
  const antes = partes(original), depois = partes(novo)
  if (!antes.length || antes.length !== depois.length || antes.some((p, i) => p.nome !== depois[i].nome)) return null
  let i = 0, anterior = ''
  const resultado = novo.replace(inicio, (linha, prefixo, _nome, marca) => {
    const a = antes[i], b = depois[i++]
    const boa = tentativa && b.marca.length <= 162 && !conferirPlano3012(b.plano, anterior)
    const usar = boa ? b : a
    anterior = usar.plano
    const guardar = usar.marca
    return guardar ? prefixo + guardar + (marca ? '' : ' ') : linha
  })
  return (resultado.match(/\[\s*pexels\b/gi) ?? []).length === partes(resultado).filter(p => p.marca).length ? resultado : null
}

// Heurística em inglês, sem juiz remoto. Flexões regulares e alguns verbos irregulares.
// Não basta terminar em "s" ou "ing" (mountains, glass, lighting, building).
const verbos = new Set<string>()
for (const v of `blink chisel mend patch paddle sneeze spill stitch tip vanish carve deliver descend dry hoist inspect knead lead measure mount nudge peek plunge shape slice sprinkle stamp sweep test thread throw toss tuck uncover unwrap weigh wrap adjust aim anchor approach arrange attach bake balance bend bite blow board bounce break brush build burn burst bury carry catch chase circle clap clean climb close collect connect cover crack crawl cross crush cut dance dig dip disappear dive drag draw drift drink drive drop eat emerge enter escape examine fall fasten feed fill find fit fix flash flee flip float flow fly fold follow freeze gather give glide glow grab grind grow guide hammer hand hang hide hit hold hug jump kick kneel knock land lay lean leave lift light load lock look lower mark melt move open pack paint pass peel pick pierce place plant point pour press pull push put raise reach release remove repair reveal ride rise roll rotate rub run sail save scatter scoop scrape seal set shake shine shoot show shut sink sit slide slip smash smile snap spin splash split spread squeeze stack stand stare step stir stop stretch strike swim swing take tap tear tie tilt touch trace track turn twist unfold unlock unroll untie walk wash watch wave weave wipe write zip`.split(' ')) {
  // Formas ambíguas como "morning light" e "a wooden board" não provam ação.
  if (!/^(?:anchor|board|brush|clean|close|cover|crack|drift|drink|drop|fall|flash|glow|hammer|hand|light|lock|look|mark|open|paint|plant|press|roll|seal|set|show|smile|stand|wave|watch)$/.test(v)) verbos.add(v)
  verbos.add(/[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ies' : v + (/(?:s|sh|ch|x|o)$/.test(v) ? 'es' : 's'))
  verbos.add(v.replace(/e$/, '') + 'ing')
}
for (const v of 'running swimming spinning digging dropping cutting grabbing sitting stepping stopping tying untying laid ran took held fell flew threw slid broke caught'.split(' ')) verbos.add(v)
const letras = /\b(?:on[- ]screen (?:words?|titles?|numbers?|message)|(?:sign|poster|label|banner|card|board) (?:reading|saying|displaying)|text|captions?|subtitles?|lettering|logos?|slogans?|typography|title cards?|title overlays?|written words?|readable (?:letters?|signs?|words?|labels?)|(?:sign|screen|poster|label|banner|card|board)\s+(?:says|reads|displays|shows)|words?\s+(?:appear|flash|on|across)|texto na tela|legendas?)\b/i

export function conferirPlano3012(plano: string, anterior = ''): string | null {
  const limpar = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? []
  const palavras = limpar(plano)
  if (palavras.length < 10) return 'too short'
  if (palavras.length > 26 || plano.length > 150) return 'too long'
  if (letras.test(plano) || /\b(?:inscription|headlines?|watermarks?|lettered|placard|billboard|reads? aloud|(?:reads?|says?|spells? out|written)\s+["“'])/i.test(plano)) return 'readable text'
  if (palavras.join(' ') === limpar(anterior).join(' ')) return 'repeated shot'
  if (!palavras.slice(1).some(p => verbos.has(p))) return 'no visible action verb'
  return null
}

export function problemasDeCena3012(roteiro: string): string[] {
  const cenas = partes(roteiro)
  if (cenas.length !== secoes.length || cenas.some((p, i) => p.nome !== secoes[i])
    || (roteiro.match(/\[\s*pexels\b/gi) ?? []).length > secoes.length) return ['expected one shot per section in order']
  return cenas.flatMap((p, i) => {
    const erro = p.marca.length > 162 ? 'too long' : conferirPlano3012(p.plano, cenas[i - 1]?.plano)
    return erro ? [p.nome + ': ' + erro] : []
  })
}

// A correção empresta apenas os colchetes. Nem um caractere da nova fala é aproveitado.
export function corrigirCenas3012(roteiro: string, resposta: string): string | null {
  if (!temCenas3012(resposta)) return null
  const problemas = problemasDeCena3012(roteiro)
  const antes = partes(roteiro)
  if (antes.length !== secoes.length || antes.some((p, i) => p.nome !== secoes[i])) return null
  let i = 0
  // Nem a fala nem as marcas boas pertencem à nova tentativa.
  const fonte = ordenarCenas3012(resposta).replace(inicio, (linha, prefixo) => {
    const p = antes[i++]
    return !problemas.some(e => e.startsWith(p.nome + ':')) ? prefixo + p.marca : linha
  })
  const corrigido = preservarCenas3012(fonte, roteiro)
  return corrigido && !problemasDeCena3012(corrigido).length ? corrigido : null
}
