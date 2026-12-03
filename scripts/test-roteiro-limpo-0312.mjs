// KINEO-ROTEIRO-LIMPO-0312 — guardião dos dois defeitos de 02-03/12 (CEO: "causa antes do conserto").
//
// Defeito 1 (filme 0212-1726-93bfb28c, Omni 15 s, nota 4): o escritor ("Let AI structure") devolveu "**HOOK** [Pexels: …] …
// **PAYOFF** [Pexels: …] …"; o limpador da voz/legenda (lib/scriptParser.ts cleanNarration, via stripScriptMarkers no compose)
// não reconhecia o rótulo embrulhado em "**" e o narrador leu "HOOK" e "PAYOFF" (compose_submission_claim.narration no banco).
// Defeito 2 (vídeo d8040f98, H3, nota 1): "精緻3D Q版動畫 … 無對白、無文字。" — a régua do look não conhecia chinês (saiu fotorreal)
// e o aviso de "pedido sem fala" (pedidoMudo) também não. O Filme continua narrando: a esteira não tem filme público sem voz.
//
// Textos de cliente resumidos, sem dado pessoal (o endereço da loja saiu; o detalhe íntimo do pedido da academia saiu).
// Prova com MUTANTES em memória: cada mutante desfaz um pedaço do conserto e o guardião tem de reprovar.
// Rodar: node scripts/test-roteiro-limpo-0312.mjs
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import ts from 'typescript'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const rd = (p) => readFileSync(join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n')
const roda = (src) => { const js = ts.transpileModule(src, { compilerOptions: { module: 1, target: 9 } }).outputText; const exp = {}; vm.runInNewContext(js, { exports: exp, console, require: () => ({}) }); return exp }

const PARSER = rd('lib/scriptParser.ts')
const ESTILO = rd('lib/cinematic/sceneStyle.ts')
const MUDO = rd('lib/growth/pedidoMudo.ts')

// ── os textos reais (resumidos) ──
const ABELHAS_ESCRITOR = '**HOOK** [Pexels: bees taking off from Earth] What happens when bees fly through space?\n\n**PAYOFF** [Pexels: bees landing at the hive headquarters] After exploring the solar system, they land at the hive... where the best queens are waiting!'
const ABELHAS_JUNTO = 'HOOK What happens when bees fly through space? PAYOFF After exploring the solar system, they land at the hive... where the best queens are waiting!'
const ACADEMIA = '精緻3D Q版動畫。一位約25歲的亞洲年輕男性，穿黑色運動上衣，在明亮現代健身房舉啞鈴。運動後放下啞鈴，照鏡子，低頭查看，眼睛睜大，露出驚訝又疑惑的表情。帶有幽默感。鏡頭從中景緩慢推近。9:16直式，5秒，無對白、無文字。'

function casos(P, S, M) {
  const r = []
  const c = (nome, ok) => r.push([nome, Boolean(ok)])
  const voz = (t) => P.stripScriptMarkers(t)
  // Defeito 1 — o que a voz e a legenda recebem
  c('1.1 abelhas (saída do escritor): a voz não lê HOOK nem PAYOFF', !/\bHOOK\b|\bPAYOFF\b/i.test(voz(ABELHAS_ESCRITOR)) && /^What happens when bees fly through space\? After exploring/.test(voz(ABELHAS_ESCRITOR)))
  c('1.2 abelhas (como o banco guardou, numa linha): HOOK e PAYOFF saem, a fala fica', voz(ABELHAS_JUNTO) === 'What happens when bees fly through space? After exploring the solar system, they land at the hive... where the best queens are waiting!')
  c('1.3 parseUserScript (Use my script as is) devolve a mesma narração limpa', !/\bHOOK\b|\bPAYOFF\b/.test(P.parseUserScript(ABELHAS_ESCRITOR).narration))
  c('1.4 "**Hook:**" / "**Payoff:**" em caixa mista saem', voz('**Hook:** Bees fly.\n**Payoff:** They land.') === 'Bees fly. They land.')
  c('1.5 "[HOOK]" e "INTRO"/"OUTRO" soltos continuam saindo', voz('[HOOK] Bees fly. [PAYOFF] They land.') === 'Bees fly. They land.' && voz('INTRO\nThe bees fly.\nOUTRO\nFollow us.') === 'The bees fly. Follow us.')
  c('1.6 pt/es/fr/de: Gancho:, Desfecho:, Desenlace:, Accroche :, Aufhänger:', voz('Gancho: As abelhas voam.\nDesfecho: Elas pousam.') === 'As abelhas voam. Elas pousam.' && voz('Desenlace: Ellas aterrizan.') === 'Ellas aterrizan.' && voz('Accroche : Les abeilles volent.') === 'Les abeilles volent.' && voz('Aufhänger: Die Bienen fliegen.') === 'Die Bienen fliegen.')
  c('1.7 "SCENE 2 …" e "CTA: …" saem com a fala intacta', voz('SCENE 2 The bees arrive.') === 'The bees arrive.' && voz('CTA: Visit the hive today.') === 'Visit the hive today.')
  c('1.8 CJK sem espaço: "…。PAYOFF：…" sai (resgate tolerante)', P.salvageScriptNarration('HOOK：年輕男性在健身房。PAYOFF：他很驚訝。') === '年輕男性在健身房。他很驚訝。')
  c('1.9 palavra legítima no meio da frase fica: "the hook of the song", "a big payoff"', voz('It was a big payoff. Then the hook of the song came back.') === 'It was a big payoff. Then the hook of the song came back.')
  c('1.10 "click the CTA button" e "Payoff matters." ficam', voz('Click the CTA button now.') === 'Click the CTA button now.' && voz('Payoff matters. A big payoff comes.') === 'Payoff matters. A big payoff comes.')
  c('1.11 idempotente (limpar duas vezes = uma)', voz(voz(ABELHAS_ESCRITOR)) === voz(ABELHAS_ESCRITOR))
  c('1.12 rótulo na cabeça da linha sem fim de frase antes ("…together\\nPayoff: …", "…\\n**PAYOFF** …")', voz('The bees fly together\nPayoff: they land at the hive') === 'The bees fly together they land at the hive' && voz('The bees fly together\n**PAYOFF** they land at the hive') === 'The bees fly together they land at the hive')
  c('1.13 CJK com travessão colado: "。PAYOFF—他…" sai', P.salvageScriptNarration('年輕男性在健身房。PAYOFF—他很驚訝。') === '年輕男性在健身房。他很驚訝。')
  // 2ª volta — escrita sem caixa não é rótulo em maiúsculas; título sem rótulo
  c('1.14 "我用AI做了这个视频。" é fala (não some como rótulo)', voz('我用AI做了这个视频。') === '我用AI做了这个视频。')
  // A linha real inteira ainda cai por outra regra (FORMAT_SPEC_LINE: "9:16" derruba a linha toda) — fora desta volta; aqui, sem o "9:16".
  const ACADEMIA_SEM_FORMATO = ACADEMIA.replace('9:16直式，', '')
  c('1.15 o pedido "3D Q版…" colado como roteiro vira fala (era narração 0 no d8040f98)', P.parseUserScript(ACADEMIA_SEM_FORMATO).narration.startsWith('精緻3D Q版動畫'))
  c('1.16 linha árabe com "AI" é fala', voz('صنعت هذا الفيديو باستخدام AI في دقيقة.') === 'صنعت هذا الفيديو باستخدام AI في دقيقة.')
  c('1.17 rótulos de verdade em maiúsculas continuam saindo (HOOK, SCENE 2, CTA, "— MICRO REWARD 1 —", "THE TWIST")', voz('HOOK\nBees fly.\nSCENE 2\nThey land.\nCTA\n— MICRO REWARD 1 —\nTHE TWIST\nFollow us.') === 'Bees fly. They land. Follow us.')
  c('1.18 título: "**HOOK**  What happens…" → "What happens…"', P.tituloSemRotulo('**HOOK**  What happens when bees fly through space?') === 'What happens when bees fly through space?')
  c('1.19 título sem rótulo fica byte a byte (inclusive "**Bold**" e "The hook of the song")', P.tituloSemRotulo('The hook of the song that went viral') === 'The hook of the song that went viral' && P.tituloSemRotulo('**Bees** in space  ') === '**Bees** in space  ' && P.tituloSemRotulo('**HOOK**') === '**HOOK**')
  // Defeito 2 — estilo pelo texto e aviso de pedido sem fala
  c('2.1 academia (zh): o texto pede desenho → animated3d', S.deriveStyleAnchor(ACADEMIA).look === 'animated3d' && S.looksLikeDrawnRequest(ACADEMIA))
  c('2.2 zh simplificado, ja e ko também', S.looksLikeDrawnRequest('一个男孩在公园玩，3D卡通风格') && S.looksLikeDrawnRequest('猫が走るアニメーション') && S.looksLikeDrawnRequest('고양이 애니메이션'))
  c('2.3 negado logo antes não pede desenho: "真人實拍，不要動畫" / "无动画"', !S.looksLikeDrawnRequest('一位男性在健身房舉啞鈴，真人實拍，不要動畫。') && !S.looksLikeDrawnRequest('城市夜景，无动画效果') && S.deriveStyleAnchor('一位男性在健身房舉啞鈴，真人實拍，不要動畫。').look === 'photoreal')
  c('2.4 texto comum continua fotorreal (en e zh)', S.deriveStyleAnchor('A man lifts weights in a bright gym.').look === 'photoreal' && S.deriveStyleAnchor('一位男性在明亮的健身房舉啞鈴。').look === 'photoreal')
  c('2.5 academia: o aviso de pedido sem fala reconhece "無對白"', M.pedeVideoMudo(ACADEMIA))
  c('2.6 "no dialogue", "sem diálogo", "sans dialogue", "ohne Dialog", "无旁白" também', M.pedeVideoMudo('A cat jumps, no dialogue') && M.pedeVideoMudo('gato pulando, sem diálogo') && M.pedeVideoMudo('un chat saute, sans dialogue') && M.pedeVideoMudo('eine Katze springt, ohne Dialog') && M.pedeVideoMudo('小猫跳起来，无旁白'))
  c('2.7 pedido comum não dispara o aviso (en e zh)', !M.pedeVideoMudo('the secret life of vegetables, narrated by a broccoli') && !M.pedeVideoMudo('一位男性在健身房舉啞鈴，他說：加油！') && !M.pedeVideoMudo('a dialogue between two friends'))
  return r
}

let falhas = 0
const real = casos(roda(PARSER), roda(ESTILO), roda(MUDO))
for (const [n, ok] of real) { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${n}`); if (!ok) falhas++ }

// ── a fiação: os pontos por onde voz, legenda e look passam ──
const compose = rd('app/api/compose/route.ts')
const rota = rd('app/api/generate-video-cinematic/route.ts')
const trava = rd('lib/cinematic/elencoTrava.ts')
const gen = rd('app/(dashboard)/generate/GenerateClient.tsx')
const fio = [
  ['F1 compose passa a voz pelo stripScriptMarkers (voz e legenda)', /let voiceoverScript = stripScriptMarkers\(rawVoiceover\)/.test(compose)],
  ['F2 cleanNarration aplica o rótulo na linha e no texto juntado', /semRotuloDeEstruturaNaLinha\(\(lenient \? unwrapLineDecoration\(linha\) : linha\)\.replace\(INLINE_STAGE_PREFIX, ''\)\)/.test(PARSER) && /const limpo = semRotuloDeEstrutura\(kept/.test(PARSER)],
  ['F3 a rota decide o look pelo texto do pedido (deriveStyleAnchor(textoDoLook(prompt …)))', /deriveStyleAnchor\(\s*textoDoLook\(prompt, body\.original_idea\)/.test(rota)],
  ['F4 o pedido de desenho da ideia herda a lista da casa (zh entra junto)', /\.\.\.DRAWN_LOOK_PATTERNS\.filter\(/.test(trava)],
  ['F5 o Filme mostra o aviso de pedido sem fala', gen.includes("mode === 'cinematic_ai' && pedeVideoMudo(prompt)")],
  ['F6 o título do vídeo (compose/status persistCompletedVideo) passa pelo tituloSemRotulo', /const derivedTitle =\s*\n\s*tituloSemRotulo\(\(temaDoFilme\.split/.test(rd('app/api/compose/status/[renderId]/route.ts')) && /import \{ tituloSemRotulo \} from '@\/lib\/scriptParser'/.test(rd('app/api/compose/status/[renderId]/route.ts'))],
]
for (const [n, ok] of fio) { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${n}`); if (!ok) falhas++ }

// ── mutantes: cada um desfaz um pedaço; o guardião tem de reprovar ──
const troca = (src, de, para) => { if (!src.includes(de)) throw new Error('mutante não aplicou: ' + de.slice(0, 60)); return src.split(de).join(para) }
const MUTANTES = [
  ['M1 sem a limpeza na cabeça da linha', () => [troca(PARSER, "semRotuloDeEstruturaNaLinha((lenient ? unwrapLineDecoration(linha) : linha).replace(INLINE_STAGE_PREFIX, ''))", "(lenient ? unwrapLineDecoration(linha) : linha).replace(INLINE_STAGE_PREFIX, '')"), ESTILO, MUDO]],
  ['M2 sem a limpeza do texto juntado', () => [troca(PARSER, 't = t.replace(ROTULO_MAIUSCULO_NO_MEIO_0312', 't = t.replace(/(?!)/g'), ESTILO, MUDO]],
  ['M3 rótulo com dois-pontos só em maiúsculas', () => [troca(PARSER, "[:：]\\s*[*_]{0,2}\\s*`, 'iu')", "[:：]\\s*[*_]{0,2}\\s*`, 'u')"), ESTILO, MUDO]],
  ['M4 rótulo no meio sem exigir fim de frase', () => [troca(PARSER, 'const FIM_DE_FRASE_0312 = String.raw`(^|[.!?…]["”’»)]?\\s+|[。！？]["”’»)」]?\\s*)`', 'const FIM_DE_FRASE_0312 = String.raw`(^|\\s+)`'), ESTILO, MUDO]],
  ['M5 CJK sem o separador colado ("：" sem espaço)', () => [troca(PARSER, 'const SEPARADOR_0312 = String.raw`(?:\\s*[:：\\-–—]\\s*|\\s+)(?=\\S)`', 'const SEPARADOR_0312 = String.raw`\\s*[:：\\-–—]?\\s+(?=\\S)`'), ESTILO, MUDO]],
  ['M10 isDroppableLine volta a derrubar escrita sem caixa', () => [troca(PARSER, " && !/\\p{Lo}/u.test(body)", ''), ESTILO, MUDO]],
  ['M11 isDroppableLine sem a regra de maiúsculas (rótulo vira fala)', () => [troca(PARSER, "return /[A-Z]/.test(body) && !/[a-z]/.test(body) && !/\\p{Lo}/u.test(body)", 'return false'), ESTILO, MUDO]],
  ['M12 título não passa pelo limpador', () => [troca(PARSER, 'const limpo = semRotuloDeEstruturaNaLinha(t)\n', 'const limpo = t\n'), ESTILO, MUDO]],
  ['M13 título limpa mesmo sem rótulo (trim sempre)', () => [troca(PARSER, 'return limpo === t || !limpo.trim() ? t : limpo.trim()', 'return limpo.trim()'), ESTILO, MUDO]],
  ['M6 sem o padrão zh/ja/ko do desenho', () => [PARSER, troca(ESTILO, '(?:動畫|动画|卡通|動漫|动漫|Q版|q版|アニメーション|アニメ|애니메이션|만화)', '(?:NUNCA_CASA_0312)'), MUDO]],
  ['M7 sem a negação colada do zh', () => [PARSER, troca(ESTILO, '(?<!不要|不用|无|無|没有|沒有|非|不是|别|別)', ''), MUDO]],
  ['M8 sem o aviso em chinês', () => [PARSER, ESTILO, troca(MUDO, ' || PEDE_MUDO_ZH_RE.test(t)', '')]],
  ['M9 sem o aviso "no dialogue"/"sem diálogo"', () => [PARSER, ESTILO, troca(MUDO, ' || PEDE_MUDO_MAIS_RE.test(t)', '')]],
]
for (const [nome, fazer] of MUTANTES) {
  let morto
  try {
    const [p, s, m] = fazer()
    morto = casos(roda(p), roda(s), roda(m)).some(([, ok]) => !ok)
  } catch (e) {
    morto = false
    console.log(`  FAIL ${nome}: ${e.message}`)
  }
  console.log(`  ${morto ? 'ok  ' : 'FAIL'} ${nome} — ${morto ? 'morto' : 'VIVO'}`)
  if (!morto) falhas++
}

console.log(falhas ? `\n${falhas} FALHA(S)` : `\nTUDO OK (${real.length} casos, ${fio.length} fios, ${MUTANTES.length} mutantes mortos)`)
process.exit(falhas ? 1 : 0)
