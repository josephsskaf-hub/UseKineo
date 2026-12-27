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
import { readFileSync, writeFileSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import ts from 'typescript'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const rd = (p) => readFileSync(join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n')
const roda = (src, req = (n) => (n === '@/lib/cinematic/estiloBlocos2412' ? roda(rd('lib/cinematic/estiloBlocos2412.ts')) : {})) => { /* KINEO-ESTILO-BLOCOS-2412 */ const js = ts.transpileModule(src, { compilerOptions: { module: 1, target: 9 } }).outputText; const exp = {}; vm.runInNewContext(js, { exports: exp, console, require: req }); return exp }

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
  // 3ª volta — revisão do Gemini (C:\kineo\docs\semana-3\REVISAO-PEDIDO-AC-1bfc68fab-0312.md), um bloco por achado
  // Achado 2 — rótulo com traço/travessão em caixa mista e rótulo sozinho na linha
  c('A2.1 "Hook - …", "Hook — …", "Payoff - …", "Scene 1 - …" saem', voz('Hook - What happens when bees fly?') === 'What happens when bees fly?' && voz('Hook — What happens when bees fly?') === 'What happens when bees fly?' && voz('Payoff - They land at the hive.') === 'They land at the hive.' && voz('Scene 1 - The bees launch into space.') === 'The bees launch into space.')
  const BEATS_TRACO = 'Hook - [Pexels: space] What happens?\n\nPayoff - [Pexels: hive] They land at the hive.'
  c('A2.2 roteiro com "Hook - [Pexels] …/Payoff - [Pexels] …": narração e 1º trecho sem rótulo (o "Payoff -" vazava no fim do 1º)', P.parseUserScript(BEATS_TRACO).narration === 'What happens? They land at the hive.' && P.parseUserScript(BEATS_TRACO).segments[0]?.voiceover === 'What happens?')
  c('A2.3 "Payoff" sozinho na linha, em caixa mista, sai no estrito', voz('What happens?\nPayoff\nThey land at the hive.') === 'What happens? They land at the hive.' && voz('What happens?\nHook:\nThey land.') === 'What happens? They land.')
  c('A2.4 fala legítima fica: "Hook-up culture…", "Intro music starts.", "The intro - it was long."', voz('Hook-up culture is changing fast.') === 'Hook-up culture is changing fast.' && voz('Intro music starts softly.') === 'Intro music starts softly.' && voz('The intro - it was long.') === 'The intro - it was long.')
  // Achado 3 — escrita com caixa (cirílico, grego) e sem caixa (árabe, hindi) com sigla latina é fala
  const COM_SIGLA = ['Маленький котёнок играет с AI роботом в парке.', 'NASA запустила новую ракету вчера.', 'Ο σκύλος παίζει με ένα AI ρομπότ.', 'मैंने AI से यह वीडियो बनाया।', 'صنعت هذا الفيديو باستخدام AI في دقيقة.', 'Кіт дивиться 3D мультфільм.']
  c('A3.1 ru/uk/el/hi/ar com "AI", "NASA", "3D" ficam inteiros', COM_SIGLA.every((t) => voz(t) === t))
  c('A3.2 latim só em maiúsculas continua rótulo: "AI COPILOT" some no estrito, "ATENÇÃO" e "THE TWIST" saem da fala', voz('AI COPILOT') === '' && voz('ATENÇÃO\nThe bees fly.') === 'The bees fly.' && voz('THE TWIST\nThe bees fly.') === 'The bees fly.')
  // Achado 4 — o título nasce da 1ª linha com fala, sem rótulo
  c('A4.1 título: "**HOOK**  What happens…" → "What happens…"', P.tituloDoTema('**HOOK**  What happens when bees fly through space?') === 'What happens when bees fly through space?')
  c('A4.2 rótulo em linha própria pula para a fala: "**HOOK**\\n…", "HOOK:\\n…", "[HOOK]\\n…", "Payoff\\n…"', ['**HOOK**\nWhat happens when bees fly?', 'HOOK:\nWhat happens when bees fly?', '[HOOK]\nWhat happens when bees fly?', 'Payoff\nWhat happens when bees fly?'].every((t) => P.tituloDoTema(t) === 'What happens when bees fly?'))
  const TITULO_ANTIGO = (tema) => (tema.split('\n').map((l) => l.trim()).find((l) => l.length > 0) ?? tema).replace(/\[[^\]]*\]/g, '').trim().slice(0, 120) || null
  const TEMAS_SEM_ROTULO = ['The hook of the song that went viral', '**Bees** in space  ', 'Volcanoes of Iceland\nsecond line', '  ', '', '[only a marker]', '[Pexels: x] Bees in space', 'A'.repeat(200), '精緻3D Q版動畫。一位男性', 'Ethan Cole finds himself standing alone']
  c('A4.3 tema sem rótulo: título idêntico à fórmula de antes (10 temas, inclusive vazio → null)', TEMAS_SEM_ROTULO.every((t) => P.tituloDoTema(t) === TITULO_ANTIGO(t)))
  // Defeito 2 — estilo pelo texto e aviso de pedido sem fala
  c('2.1 academia (zh): o texto pede desenho → animated3d', S.deriveStyleAnchor(ACADEMIA).look === 'animated3d' && S.looksLikeDrawnRequest(ACADEMIA))
  c('2.2 zh simplificado, ja e ko também', S.looksLikeDrawnRequest('一个男孩在公园玩，3D卡通风格') && S.looksLikeDrawnRequest('猫が走るアニメーション') && S.looksLikeDrawnRequest('고양이 애니메이션'))
  c('2.3 negado logo antes não pede desenho: "真人實拍，不要動畫" / "无动画"', !S.looksLikeDrawnRequest('一位男性在健身房舉啞鈴，真人實拍，不要動畫。') && !S.looksLikeDrawnRequest('城市夜景，无动画效果') && S.deriveStyleAnchor('一位男性在健身房舉啞鈴，真人實拍，不要動畫。').look === 'photoreal')
  c('2.4 texto comum continua fotorreal (en e zh)', S.deriveStyleAnchor('A man lifts weights in a bright gym.').look === 'photoreal' && S.deriveStyleAnchor('一位男性在明亮的健身房舉啞鈴。').look === 'photoreal')
  c('2.5 academia: o aviso de pedido sem fala reconhece "無對白"', M.pedeVideoMudo(ACADEMIA))
  c('2.6 "no dialogue", "sem diálogo", "sans dialogue", "ohne Dialog", "无旁白" também', M.pedeVideoMudo('A cat jumps, no dialogue') && M.pedeVideoMudo('gato pulando, sem diálogo') && M.pedeVideoMudo('un chat saute, sans dialogue') && M.pedeVideoMudo('eine Katze springt, ohne Dialog') && M.pedeVideoMudo('小猫跳起来，无旁白'))
  c('2.7 pedido comum não dispara o aviso (en e zh)', !M.pedeVideoMudo('the secret life of vegetables, narrated by a broccoli') && !M.pedeVideoMudo('一位男性在健身房舉啞鈴，他說：加油！') && !M.pedeVideoMudo('a dialogue between two friends'))
  // Achado 5 — negação CJK no look e falso positivo do aviso sem fala
  c('A5.1 negado em zh/ja/ko não pede desenho (7 frases do parecer)', ['真人实拍，不要3D动画', '这是纪录片，不是卡通动画', '写实风格，不要Q版动画', '実写映像、アニメではない', '実写映像、アニメじゃない', '실사 영상, 애니메이션이 아닌', '실사 다큐멘터리, 만화가 아닌'].every((t) => !S.looksLikeDrawnRequest(t) && S.deriveStyleAnchor(t).look === 'photoreal'))
  c('A5.2 não é negação: "非常可爱的卡通", "特别可爱的3D动画", "不是真人而是动画", "无比可爱的动画" pedem desenho', ['非常可爱的卡通风格', '特别可爱的3D动画', '不是真人而是动画', '无比可爱的动画'].every((t) => S.looksLikeDrawnRequest(t)))
  c('A5.3 narrativa chinesa não dispara o aviso sem fala (4 frases do parecer)', ['她没有说话，只是静静地看着窗外的雨。', '他低声说：不要说话，他们来了！', '会议开始前，他把手机调成静音。', '卓别林是1920年代最伟大的默片演员。'].every((t) => !M.pedeVideoMudo(t)))
  c('A5.4 pedido de faixa sem voz em zh continua disparando: 無對白, 无旁白, 纯音乐, 不要配音', M.pedeVideoMudo(ACADEMIA) && M.pedeVideoMudo('小猫跳起来，无旁白') && M.pedeVideoMudo('城市夜景，纯音乐') && M.pedeVideoMudo('产品展示，不要配音'))
  return r
}

let falhas = 0
const real = casos(roda(PARSER), roda(ESTILO), roda(MUDO))
for (const [n, ok] of real) { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${n}`); if (!ok) falhas++ }

// ── a fiação: os pontos por onde voz, legenda e look passam ──
const compose = rd('app/api/compose/route.ts')
const rota = rd('app/api/generate-video-cinematic/route.ts')
const trava = rd('lib/cinematic/textoDoLook2712.ts') // ESTILO-MOSTRADO-2712: a lista mora no arquivo pequeno, que elencoTrava reexporta
const gen = rd('app/(dashboard)/generate/GenerateClient.tsx')
// achado 1: o harness que executa persistCompletedVideo (test-pedido-certo-2710) tem de sair verde; o mutante roda uma cópia mudada.
const pedidoCertoVerde = (muta) => {
  const orig = join(RAIZ, 'scripts/test-pedido-certo-2710.mjs')
  let alvo = orig
  if (muta) { alvo = join(RAIZ, 'scripts/.tmp-pedido-certo-mutante-0312.mjs'); writeFileSync(alvo, muta(readFileSync(orig, 'utf8'))) }
  try { execFileSync(process.execPath, [alvo], { stdio: 'pipe' }); return true } catch { return false } finally { if (muta) rmSync(alvo, { force: true }) }
}
const fio = [
  ['F1 compose passa a voz pelo stripScriptMarkers (voz e legenda)', /let voiceoverScript = stripScriptMarkers\(rawVoiceover\)/.test(compose)],
  ['F2 cleanNarration aplica o rótulo na linha e no texto juntado', /semRotuloDeEstruturaNaLinha\(\(lenient \? unwrapLineDecoration\(linha\) : linha\)\.replace\(INLINE_STAGE_PREFIX, ''\)\)/.test(PARSER) && /const limpo = semRotuloDeEstrutura\(kept/.test(PARSER)],
  ['F3 a rota decide o look pelo texto do pedido (deriveStyleAnchor(textoDoLook(prompt …)))', /deriveStyleAnchor\(\s*textoDoLook\(prompt, body\.original_idea, typeof pedidoTodo2512 === 'undefined' \? null : pedidoTodo2512\)/.test(rota)],
  ['F4 o pedido de desenho da ideia herda a lista da casa (zh entra junto)', /\.\.\.DRAWN_LOOK_PATTERNS\.filter\(/.test(trava)],
  ['F5 o Filme mostra o aviso de pedido sem fala', gen.includes("mode === 'cinematic_ai' && pedeVideoMudo(prompt)")],
  ['F6 o título do vídeo (compose/status persistCompletedVideo) nasce do tituloDoTema', /const derivedTitle = tituloDoTema\(temaDoFilme\)/.test(rd('app/api/compose/status/[renderId]/route.ts')) && /import \{ tituloDoTema \} from '@\/lib\/scriptParser'/.test(rd('app/api/compose/status/[renderId]/route.ts'))],
  ['F7 (achado 1) scripts/test-pedido-certo-2710.mjs, que executa persistCompletedVideo, sai verde', pedidoCertoVerde(null)],
]
for (const [n, ok] of fio) { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${n}`); if (!ok) falhas++ }

// ── mutantes: cada um desfaz um pedaço; o guardião tem de reprovar ──
const troca = (src, de, para) => { if (!src.includes(de)) throw new Error('mutante não aplicou: ' + de.slice(0, 60)); return src.split(de).join(para) }
const MUTANTES = [
  ['M1 sem a limpeza na cabeça da linha', () => [troca(PARSER, "semRotuloDeEstruturaNaLinha((lenient ? unwrapLineDecoration(linha) : linha).replace(INLINE_STAGE_PREFIX, ''))", "(lenient ? unwrapLineDecoration(linha) : linha).replace(INLINE_STAGE_PREFIX, '')"), ESTILO, MUDO]],
  ['M2 sem a limpeza do texto juntado', () => [troca(PARSER, 't = t.replace(ROTULO_MAIUSCULO_NO_MEIO_0312', 't = t.replace(/(?!)/g'), ESTILO, MUDO]],
  ['M3 rótulo com separador só em maiúsculas', () => [troca(PARSER, "${SEPARADOR_MISTO_0312}\\s*[*_]{0,2}\\s*`, 'iu')", "${SEPARADOR_MISTO_0312}\\s*[*_]{0,2}\\s*`, 'u')"), ESTILO, MUDO]],
  ['M4 rótulo no meio sem exigir fim de frase', () => [troca(PARSER, 'const FIM_DE_FRASE_0312 = String.raw`(^|[.!?…]["”’»)]?\\s+|[。！？]["”’»)」]?\\s*)`', 'const FIM_DE_FRASE_0312 = String.raw`(^|\\s+)`'), ESTILO, MUDO]],
  // M5: desde a 3ª volta o separador colado também é pego pelo SEPARADOR_MISTO_0312; mudar só o SEPARADOR_0312 é mutante equivalente (provado: 7 entradas, saída igual). O mutante tira o colado das duas regras.
  ['M5 CJK sem o separador colado ("："/"—" sem espaço) nas duas regras', () => [troca(troca(PARSER, 'const SEPARADOR_MISTO_0312 = String.raw`(?:\\s*[:：]|\\s+[\\-–—]|\\s*[–—])`', 'const SEPARADOR_MISTO_0312 = String.raw`(?:\\s*[:：]\\s+|\\s+[\\-–—]\\s+)`'), 'const SEPARADOR_0312 = String.raw`(?:\\s*[:：\\-–—]\\s*|\\s+)(?=\\S)`', 'const SEPARADOR_0312 = String.raw`\\s*[:：\\-–—]?\\s+(?=\\S)`'), ESTILO, MUDO]],
  ['M6 sem o padrão zh/ja/ko do desenho', () => [PARSER, troca(ESTILO, "const DESENHO_CJK_0312 = '(?:動畫|动画|卡通|動漫|动漫|Q版|q版|アニメーション|アニメ|애니메이션|만화)'", "const DESENHO_CJK_0312 = '(?:NUNCA_CASA_0312)'"), MUDO]],
  ['M8 sem o aviso em chinês', () => [PARSER, ESTILO, troca(MUDO, ' || PEDE_MUDO_ZH_RE.test(t)', '')]],
  ['M9 sem o aviso "no dialogue"/"sem diálogo"', () => [PARSER, ESTILO, troca(MUDO, ' || PEDE_MUDO_MAIS_RE.test(t)', '')]],
  ['M10 isDroppableLine volta a derrubar escrita sem caixa (sem \\p{Lo})', () => [troca(PARSER, '!/[\\p{Ll}\\p{Lo}]/u.test(body)', '!/[\\p{Ll}]/u.test(body)'), ESTILO, MUDO]],
  ['M11 isDroppableLine sem a regra de maiúsculas (rótulo vira fala)', () => [troca(PARSER, 'return /[A-Z]/.test(body) && !/[\\p{Ll}\\p{Lo}]/u.test(body)', 'return false'), ESTILO, MUDO]],
  ['MA2a separador misto só com dois-pontos (achado 2)', () => [troca(PARSER, 'const SEPARADOR_MISTO_0312 = String.raw`(?:\\s*[:：]|\\s+[\\-–—]|\\s*[–—])`', 'const SEPARADOR_MISTO_0312 = String.raw`(?:\\s*[:：])`'), ESTILO, MUDO]],
  ['MA2b sem o descarte do rótulo sozinho na linha (achado 2)', () => [troca(PARSER, '    if (soRotuloDeEstrutura(lenient ? unwrapLineDecoration(linha) : linha)) continue', ''), ESTILO, MUDO]],
  ['MA3 a regra da 2ª volta (só ASCII + \\p{Lo}) volta: cirílico/grego com sigla somem (achado 3)', () => [troca(PARSER, '!/[\\p{Ll}\\p{Lo}]/u.test(body)', '!/[a-z]/.test(body) && !/\\p{Lo}/u.test(body)'), ESTILO, MUDO]],
  ['MA4a título só da 1ª linha (achado 4)', () => [troca(PARSER, '    if (!semMarcador || soRotuloDeEstrutura(semMarcador)) continue\n    const limpo = semRotuloDeEstruturaNaLinha(semMarcador).trim()\n    if (limpo) return limpo.slice(0, 120)\n', '    const limpo = semRotuloDeEstruturaNaLinha(semMarcador).trim()\n    return (limpo || semMarcador).slice(0, 120) || null\n'), ESTILO, MUDO]],
  ['MA4b título sem pular a linha que é só rótulo (achado 4)', () => [troca(PARSER, '    if (!semMarcador || soRotuloDeEstrutura(semMarcador)) continue\n', '    if (!semMarcador) continue\n'), ESTILO, MUDO]],
  ['MA5a sem a janela negada CJK antes (achado 5)', () => [PARSER, troca(ESTILO, ".replace(NEGADO_CJK_ANTES_0312, ' ')", ''), MUDO]],
  ['MA5b sem a janela negada ja/ko depois (achado 5)', () => [PARSER, troca(ESTILO, ".replace(NEGADO_CJK_DEPOIS_0312, ' ')", ''), MUDO]],
  ['MA5c "非常" volta a negar (achado 5)', () => [PARSER, troca(ESTILO, '非(?!常)', '非'), MUDO]],
  ['MA5d a janela não para em 而 (achado 5)', () => [PARSER, troca(ESTILO, '[^\\n，。、,.!?！？;；而但却卻]{0,8}', '[^\\n，。、,.!?！？;；]{0,8}'), MUDO]],
  ['MA5e aviso zh volta a casar "说话"/"静音"/"默片" (achado 5)', () => [PARSER, ESTILO, troca(MUDO, '(?:對白|对白|旁白|配音|人聲|人声|台詞|台词|口播|解說|解说)|無對話|无对话|無聲(?:視頻|影片|影像)|无声(?:视频|影片|影像)|純音樂|纯音乐/u', '(?:對白|对白|對話|对话|旁白|配音|人聲|人声|台詞|台词|說話|说话|講話|讲话)|靜音|静音|默片/u')]],
]
// MA1 (achado 1): o harness do test-pedido-certo-2710 sem o tituloDoTema injetado tem de ficar vermelho (cópia temporária em scripts/).
{
  const morto = !pedidoCertoVerde((src) => troca(src, ', tituloDoTema: TITULO_DO_TEMA', ''))
  console.log(`  ${morto ? 'ok  ' : 'FAIL'} MA1 test-pedido-certo-2710 sem o tituloDoTema no harness — ${morto ? 'morto' : 'VIVO'}`)
  if (!morto) falhas++
}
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

console.log(falhas ? `\n${falhas} FALHA(S)` : `\nTUDO OK (${real.length} casos, ${fio.length} fios, ${MUTANTES.length + 1} mutantes mortos)`)
process.exit(falhas ? 1 : 0)
