// KINEO-ROTULOS-FALADOS-0812 — guardião de dois defeitos em que o RÓTULO do roteiro foi lido pela voz e saiu na legenda.
//
// Defeito 1 (filme de 08/12, 00:03–00:04): roteiro "HOOK: X. BODY: Y. PAYOFF: Z." → a narração disse "Body" e a legenda mostrou
// "BODY". HOOK e PAYOFF já saíam; o rótulo do MEIO não estava em nenhuma lista (lib/scriptParser.ts cleanNarration, via
// stripScriptMarkers no compose — o mesmo texto vai para a voz e para a legenda).
// Defeito 2 (filme de 07/12, 00:00–00:10): roteiro em turco com "ANLATICI:", "BABA:", "ELİF:", "EFE:" → o narrador leu os nomes.
// O dialogueSpeech só tira o papel quando a fala tem aspas, "!"/"?" ou pronome en/pt/es; fora do inglês a voz é uma só.
//
// Executa os módulos reais (transpilados, sem rede, sem custo). Prova com MUTANTES em memória: cada mutante desfaz um pedaço do
// conserto e o guardião tem de reprovar.
// Rodar: node scripts/test-rotulos-falados-0812.mjs
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(RAIZ)
const lf = (s) => String(s).replace(/\r\n/g, '\n')
const rd = (p) => lf(readFileSync(join(RAIZ, p), 'utf8'))

const PARSER = 'lib/scriptParser.ts'
const DIVISOR = 'lib/broll/scene-splitter.ts'
const FALA15 = 'lib/cinematic/fala15sGratis0212.ts'

// mutar: { 'lib/x.ts': (fonte) => fonteMudada }
function carrega(mutar = {}) {
  const L = createOfflineLoader({ source: (rel, text) => (mutar[rel] ? mutar[rel](lf(text)) : text) })
  return { P: L(PARSER), S: L(DIVISOR), F: L(FALA15) }
}

// ── os roteiros (textos de teste, sem dado de cliente) ──
const BODY_UMA_LINHA = 'HOOK: Have you ever wondered why cats purr? BODY: Scientists found the sound helps heal bones. PAYOFF: So your cat is a tiny doctor.'
const BODY_LINHAS = 'HOOK: Have you ever wondered why cats purr?\nBODY: Scientists found the sound helps heal bones.\nPAYOFF: So your cat is a tiny doctor.'
const ESPERADO_BODY = 'Have you ever wondered why cats purr? Scientists found the sound helps heal bones. So your cat is a tiny doctor.'
const BODY_SOZINHO = 'HOOK:\nWhy do cats purr?\nBODY:\nHer eyes were closed and her voice was soft.\nPAYOFF:\nCats heal.'
const BODY_FICHA = 'HOOK: Why do cats purr?\nBODY: Her eyes were closed and her voice was soft.\nPAYOFF: Cats heal.'
const TURCO = 'ANLATICI: Bir zamanlar küçük bir köyde bir aile yaşardı.\nBABA: Bugün pikniğe gidiyoruz çocuklar.\nELİF: Harika, ben de geliyorum!\nEFE: Topumu alayım mı baba?\nANLATICI: Ve hep birlikte yola çıktılar.'
const TURCO_ESPERADO = 'Bir zamanlar küçük bir köyde bir aile yaşardı. Bugün pikniğe gidiyoruz çocuklar. Harika, ben de geliyorum! Topumu alayım mı baba? Ve hep birlikte yola çıktılar.'
const TURCO_UMA_LINHA = 'BABA: Bugün pikniğe gidiyoruz çocuklar. ELİF: Harika bir fikir. EFE: Topumu alayım. ANLATICI: Ve yola çıktılar.'
const TURCO_UMA_LINHA_ESPERADO = 'Bugün pikniğe gidiyoruz çocuklar. Harika bir fikir. Topumu alayım. Ve yola çıktılar.'
const ROTULOS_TURCOS = /\b(?:BABA|ANLATICI|EFE)\b|ELİF/u

function casos({ P, S, F }) {
  const r = []
  const c = (nome, ok) => r.push([nome, Boolean(ok)])
  const voz = (t) => P.stripScriptMarkers(t)
  const resgate = (t) => P.salvageScriptNarration(t)
  // Defeito 1 — BODY e os outros rótulos do meio
  c('1.1 BODY numa linha só: "X. BODY: Y" vira "X. Y" (voz e legenda)', voz(BODY_UMA_LINHA) === ESPERADO_BODY)
  c('1.2 BODY em linhas separadas', voz(BODY_LINHAS) === ESPERADO_BODY)
  c('1.3 o resgate tolerante também tira BODY', resgate(BODY_UMA_LINHA) === ESPERADO_BODY && resgate(BODY_LINHAS) === ESPERADO_BODY)
  c('1.4 parseUserScript ("Use my script as is"): narração e trechos sem BODY', (() => { const p = P.parseUserScript('[Pexels: cat] HOOK: Why? [Pexels: vet] BODY: Because. [Pexels: x] PAYOFF: Done.'); return p.narration === 'Why? Because. Done.' && p.segments.map((s) => s.voiceover).join('|') === 'Why?|Because.|Done.' })())
  c('1.5 "BODY:" sozinho na linha e "**Body:**" em caixa mista saem', voz(BODY_SOZINHO) === 'Why do cats purr? Her eyes were closed and her voice was soft. Cats heal.' && voz('**Hook:** Why?\n**Body:** Because.\n**CTA:** Follow.') === 'Why? Because. Follow.')
  c('1.6 "BODY: Her eyes… voice…" não some como ficha de personagem (a seção inteira sumia)', voz(BODY_FICHA) === 'Why do cats purr? Her eyes were closed and her voice was soft. Cats heal.')
  c('1.7 CORPO, DESENVOLVIMENTO, DESARROLLO e MIDDLE também saem', voz('GANCHO: Por que gatos ronronam?\nCORPO: Cientistas descobriram.\nDESFECHO: Seu gato é médico.') === 'Por que gatos ronronam? Cientistas descobriram. Seu gato é médico.' && voz('Desenvolvimento: A cura vem do som.') === 'A cura vem do som.' && voz('HOOK: ¿Por qué? DESARROLLO: Porque sí.') === '¿Por qué? Porque sí.' && voz('HOOK: Why? MIDDLE: Because.') === 'Why? Because.')
  c('1.8 "her body was found" e "The body of water" ficam intactos', voz('Her body was found near the river. The body of water was calm.') === 'Her body was found near the river. The body of water was calm.')
  c('1.9 "MIDDLE EAST" e "BODY COUNT" no meio do texto ficam (rótulo do meio exige separador)', voz('The war ended. MIDDLE EAST leaders met. BODY COUNT rose.') === 'The war ended. MIDDLE EAST leaders met. BODY COUNT rose.')
  c('1.10 HOOK e PAYOFF como antes', voz('HOOK: Bees fly. PAYOFF: They land.') === 'Bees fly. They land.' && voz('**HOOK** [Pexels: x] What happens?\n\n**PAYOFF** [Pexels: y] They land.') === 'What happens? They land.' && voz('It was a big payoff. Then the hook of the song came back.') === 'It was a big payoff. Then the hook of the song came back.')
  c('1.11 idempotente', voz(voz(BODY_UMA_LINHA)) === voz(BODY_UMA_LINHA) && voz(voz(TURCO)) === voz(TURCO))
  // Defeito 2 — rótulo de quem fala, em qualquer idioma
  c('2.1 turco com 4 rótulos em linhas: nenhum é lido, a fala fica inteira', voz(TURCO) === TURCO_ESPERADO && !ROTULOS_TURCOS.test(voz(TURCO)))
  c('2.2 turco numa linha só ("… çocuklar. ELİF: …")', voz(TURCO_UMA_LINHA) === TURCO_UMA_LINHA_ESPERADO)
  c('2.3 o resgate tolerante também tira os rótulos turcos', resgate(TURCO) === TURCO_ESPERADO && resgate(TURCO_UMA_LINHA) === TURCO_UMA_LINHA_ESPERADO)
  c('2.4 NARRATOR, NARRADOR, ÇOCUK, NIÑO, ÖĞRETMEN, JOÃO e "YOUNG SOLDIER (whispering)"', voz('NARRADOR: Era uma vez. NARRATOR: Once upon a time. ÇOCUK: Evet. NIÑO: Sí señor. ÖĞRETMEN: Sessiz olun. JOÃO: Vamos lá.') === 'Era uma vez. Once upon a time. Evet. Sí señor. Sessiz olun. Vamos lá.' && voz('YOUNG SOLDIER (whispering): He is still breathing.') === 'He is still breathing.')
  c('2.5 parseUserScript tira o papel turco da narração', P.parseUserScript(TURCO).narration === TURCO_ESPERADO)
  c('2.6 "Note: …" e "10:30" ficam', voz('Note: this happened at 10:30 in the morning.') === 'Note: this happened at 10:30 in the morning.' && voz('We met at 10:30 PM: nothing happened.') === 'We met at 10:30 PM: nothing happened.')
  c('2.7 palavra comum antes de dois-pontos em minúscula fica ("The answer: yes.", "Remember: …", "Dikkat: …")', voz('The answer: yes. Remember: always smile.') === 'The answer: yes. Remember: always smile.' && voz('Dikkat: köprü kapalı.') === 'Dikkat: köprü kapalı.')
  c('2.8 número fica: "TIP 1: …" (listicle) e URL "HTTPS://…" sem espaço', voz('TIP 1: Drink water every day.') === 'TIP 1: Drink water every day.' && voz('Visit HTTPS://USEKINEO.COM today.') === 'Visit HTTPS://USEKINEO.COM today.')
  c('2.9 uma letra só não é papel ("A: …")', voz('A: the first option wins.') === 'A: the first option wins.')
  c('2.10 rótulo de papel no meio da frase fica ("the code was ABC: done")', voz('The code was ABC: done for today.') === 'The code was ABC: done for today.')
  c('2.11 semRotuloDePapel exportada e idempotente', typeof P.semRotuloDePapel === 'function' && P.semRotuloDePapel('ELİF: Merhaba.') === 'Merhaba.' && P.semRotuloDePapel(P.semRotuloDePapel(TURCO_UMA_LINHA)) === P.semRotuloDePapel(TURCO_UMA_LINHA))
  c('2.12 fala com aspas segue como antes ("CAPTAIN: “Help me carry him.”")', voz('YOUNG SOLDIER: “He’s still alive!”\nCAPTAIN: “Help me carry him.”') === '“He’s still alive!” “Help me carry him.”')
  c('2.13 linha anterior sem ponto final: o papel da linha seguinte sai mesmo assim', voz('Bir zamanlar bir aile vardı\nBABA: Bugün pikniğe gidiyoruz') === 'Bir zamanlar bir aile vardı Bugün pikniğe gidiyoruz')
  // Divisor de cenas (B-roll) e o PAYOFF do filme de 15 s
  const cenas = S.splitScriptToScenes(BODY_LINHAS)
  c('3.1 divisor de cenas: "BODY:" abre cena própria e não fica colado no HOOK', cenas.length === 3 && cenas.map((s) => s.narration).join('|') === 'Have you ever wondered why cats purr?|Scientists found the sound helps heal bones.|So your cat is a tiny doctor.' && cenas[1].purpose === 'explanation')
  const cenasSemRotulo = S.splitScriptToScenes('HOOK: Why do cats purr?\nBody of water is calm.\nPAYOFF: Cats heal.')
  c('3.2 divisor: "Body of water…" no começo da linha continua fala da cena', cenasSemRotulo.length === 2 && cenasSemRotulo[0].narration.includes('Body of water is calm.'))
  c('3.3 filme de 15 s: "BODY:" depois do PAYOFF fecha o PAYOFF', JSON.stringify(F.frasesDoPayoff0212('HOOK: Why?\nPAYOFF: Cats heal bones.\nBODY: Extra notes here.')) === JSON.stringify(['Cats heal bones.']))
  c('3.4 filme de 15 s: "Body of water…" dentro do PAYOFF continua no PAYOFF', (F.frasesDoPayoff0212('HOOK: Why?\nPAYOFF: Cats heal bones.\nBody of water stays calm.') ?? []).join(' ').includes('Body of water stays calm.'))
  return r
}

let falhas = 0
const real = casos(carrega())
for (const [n, ok] of real) { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${n}`); if (!ok) falhas++ }

// ── a fiação: voz e legenda passam pela mesma limpeza ──
const FONTE = rd(PARSER)
const fio = [
  ['F1 compose passa a voz pelo stripScriptMarkers (voz e legenda)', /let voiceoverScript = stripScriptMarkers\(rawVoiceover\)/.test(rd('app/api/compose/route.ts'))],
  ['F2 cleanNarration tira o papel em cada linha e no texto juntado', FONTE.includes('const stripped = semRotuloDePapel(semEstrutura)') && FONTE.includes('const semPapel = semRotuloDePapel(limpo)') && FONTE.includes('return semPapel // KINEO-ROTULOS-FALADOS-0812')],
  ['F3 stripScriptMarkers e salvageScriptNarration continuam no cleanNarration', /export function stripScriptMarkers\(raw: string\): string \{\n  return cleanNarration\(/.test(FONTE) && /export function salvageScriptNarration\(raw: string\): string \{\n  return cleanNarration\(/.test(FONTE)],
]
for (const [n, ok] of fio) { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${n}`); if (!ok) falhas++ }

// ── mutantes: cada um desfaz um pedaço; o guardião tem de reprovar ──
const troca = (de, para) => (src) => { if (!src.includes(de)) throw new Error('mutante não aplicou: ' + de.slice(0, 70)); return src.split(de).join(para) }
const MUTANTES = [
  ['M1 tirar BODY da lista do meio', { [PARSER]: troca('const ROTULO_MEIO_0812 = String.raw`body|corpo|', 'const ROTULO_MEIO_0812 = String.raw`corpo|') }],
  ['M2 sem o rótulo do meio na lista de estrutura', { [PARSER]: troca('|${ROTULO_MEIO_0812}`', '`') }],
  ['M3 deixar o rótulo turco passar (nenhum papel é papel)', { [PARSER]: troca('const ehPapel0812 = (papel: string) => (papel.match(/\\p{Lu}/gu) ?? []).length >= 2', 'const ehPapel0812 = (papel: string) => papel.length < 0') }],
  ['M4 papel só em ASCII (ELİF, ÇOCUK passam)', { [PARSER]: troca('const PAPEL_MAIUSCULO_0812 = String.raw`\\p{Lu}[\\p{Lu}\\p{M}\'’.\\-]{0,24}(?:\\s+\\p{Lu}[\\p{Lu}\\p{M}\'’.\\-]{0,24}){0,2}`', 'const PAPEL_MAIUSCULO_0812 = String.raw`[A-Z][A-Z\'’.\\-]{0,24}(?:\\s+[A-Z][A-Z\'’.\\-]{0,24}){0,2}`') }],
  ['M5 sem o papel depois de fim de frase', { [PARSER]: troca("      .replace(ROTULO_DE_PAPEL_NO_MEIO_0812, (tudo: string, fim: string, papel: string) => (ehPapel0812(papel) ? fim : tudo))", '') }],
  ['M6 sem o papel na cabeça de cada linha', { [PARSER]: troca('const stripped = semRotuloDePapel(semEstrutura)', 'const stripped = semEstrutura') }],
  ['M7 remover também a palavra "body" minúscula', { [PARSER]: troca("const semPapel = semRotuloDePapel(limpo).replace(/\\s{2,}/g, ' ').trim()", "const semPapel = semRotuloDePapel(limpo).replace(/\\bbody\\b\\s*/gi, '').replace(/\\s{2,}/g, ' ').trim()") }],
  ['M8 papel em qualquer caixa ("Note:" some)', { [PARSER]: troca('${PAPEL_MAIUSCULO_0812})[*_]{0,2}${DOIS_PONTOS_DE_PAPEL_0812}`, \'u\')', '${PAPEL_MAIUSCULO_0812})[*_]{0,2}${DOIS_PONTOS_DE_PAPEL_0812}`, \'iu\')') }],
  ['M9 papel com número ("TIP 1:" perde a numeração)', { [PARSER]: troca("\\p{Lu}[\\p{Lu}\\p{M}'’.\\-]{0,24}(?:\\s+\\p{Lu}[\\p{Lu}\\p{M}'’.\\-]{0,24}){0,2}", "\\p{Lu}[\\p{Lu}\\p{M}\\p{N}'’.\\-]{0,24}(?:\\s+[\\p{Lu}\\p{N}][\\p{Lu}\\p{M}\\p{N}'’.\\-]{0,24}){0,2}") }],
  ['M10 rótulo do meio também sem separador (lista em maiúsculas)', { [PARSER]: troca('ESCENA\\s*\\d+|GANCHO|DESFECHO|', 'ESCENA\\s*\\d+|BODY|MIDDLE|GANCHO|DESFECHO|') }],
  ['M11 sem a trava "BODY: … voice …" não é ficha', { [PARSER]: troca('  if (BEAT_MEIO_0812.test(u)) return false', '') }],
  ['M12 divisor sem a quebra no rótulo do meio', { [DIVISOR]: troca('.flatMap((p) => p.split(QUEBRA_NO_MEIO_0812))', '') }],
  ['M13 divisor com rótulo do meio em qualquer caixa', { [DIVISOR]: troca("const QUEBRA_NO_MEIO_0812 = /\\n(?=(?:BODY|CORPO|MIDDLE|DESENVOLVIMENTO|DESARROLLO|CUERPO)\\s*(?:\\([^)\\n]*\\))?\\s*[:：\\-–—])/", "const QUEBRA_NO_MEIO_0812 = /\\n(?=(?:BODY|CORPO|MIDDLE|DESENVOLVIMENTO|DESARROLLO|CUERPO)\\b)/i") }],
  ['M14 filme de 15 s sem o cabeçalho do meio', { [FALA15]: troca(' ?? linha.match(CABECALHO_MEIO_0812)', '') }],
]
for (const [nome, mutar] of MUTANTES) {
  let morto
  try {
    morto = casos(carrega(mutar)).some(([, ok]) => !ok)
  } catch (e) {
    morto = false
    console.log(`  FAIL ${nome}: ${e.message}`)
  }
  console.log(`  ${morto ? 'ok  ' : 'FAIL'} ${nome} — ${morto ? 'morto' : 'VIVO'}`)
  if (!morto) falhas++
}

console.log(falhas ? `\n${falhas} FALHA(S)` : `\nTUDO OK (${real.length} casos, ${fio.length} fios, ${MUTANTES.length} mutantes mortos)`)
process.exit(falhas ? 1 : 0)
