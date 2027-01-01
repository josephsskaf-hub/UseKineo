// ROTEIRO-LONGO-2312 — o roteiro próprio que não cabe: a tela decide no clique, com a régua do servidor, e oferece uma saída real.
//   A. a decisão (textos de 140, 80 e 50 s; saldo; sem pontuação; árabe e urdu; indicação de cena);
//   B. a frase do servidor quando nenhuma duração cabe;
//   C. a parte 2 guardada (dono, filme certo, prazo, esquecer);
//   D. as telas param antes de navegar ou de chamar a rede; textos nas línguas da tela;
//   E. contraprovas: cada regra quebrada tem de ser pega.
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import vm from 'node:vm'
import ts from 'typescript'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const jiti = require('jiti')(join(RAIZ, 'scripts', 'x.js'), { alias: { '@': RAIZ }, interopDefault: true, cache: false, requireCache: true })
const ler = p => readFileSync(join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n')
const mod = p => jiti(join(RAIZ, p))
let ok = 0; const falhas = []
const checa = (n, c) => { if (c) ok++; else falhas.push(n) }

const deps = {
  '@/lib/contadorVoz': mod('lib/contadorVoz.ts'), '@/lib/durationFollowsScript': mod('lib/durationFollowsScript.ts'),
  '@/lib/narrationFit': mod('lib/narrationFit.ts'), '@/lib/scriptParser': mod('lib/scriptParser.ts'), '@/lib/create/falaDoFilmeGratis': mod('lib/create/falaDoFilmeGratis.ts'), '@/lib/create/vozDeVerdade2512': mod('lib/create/vozDeVerdade2512.ts'),
}
const CV = deps['@/lib/contadorVoz'], DFS = deps['@/lib/durationFollowsScript']
function carrega(src) {
  const exp = {}
  vm.runInNewContext(ts.transpileModule(src, { compilerOptions: { module: 1, target: 9 } }).outputText, { exports: exp, require: n => deps[n] ?? {}, Uint8Array })
  return exp
}
const fonte = ler('lib/create/roteiroLongo.ts')
const OPCOES = [15, 30, 35, 45, 60]
const custo = s => mod('lib/credits/engineCost.ts').creditCostForDuration('cinematic_ai', true, s)
const nu = t => t.replace(/\s+/g, ' ').trim()
const fala = (t, d, language = 'en') => CV.falaNaReguaDaTela(t, CV.reguaDoServidorNaTela({ engine: 'seedance', script: t, language, seconds: d }))
/** Frases de 10 palavras até a fala passar do alvo. */
function texto(segundos, { base = i => `The old lighthouse keeper number ${i} walked down to the shore`, fim = '.', language = 'en' } = {}) {
  let t = ''
  for (let i = 1; fala(t || 'a', 60, language) < segundos; i++) t += (t ? ' ' : '') + base(i) + fim
  return t
}

function provas(L) {
  const pede = (script, duration, extra = {}) => L.limiteDoRoteiro({ script, engine: 'seedance', language: 'en', duration, opcoes: OPCOES, saldo: 427, custo, ...extra })
  const r = []
  const c = (n, v) => r.push([n, Boolean(v)])
  const inteiro = (l, t) => l?.tipo === 'divide' && nu(l.parte1 + ' ' + l.parte2) === nu(t)

  const t140 = texto(140), a = pede(t140, 60)
  c('140 s pedindo 60: divide em 60 s', a?.tipo === 'divide' && a.segundos === 60)
  c('140 s: nada do texto se perde', inteiro(a, t140))
  c('140 s: a parte 1 acaba em fim de frase', /\.$/.test(a?.parte1 ?? ''))
  c('140 s: a parte 1 passa na recusa do servidor', a && DFS.recusaPorFalaMaior1112({ speechSeconds: fala(a.parte1, 60), requestedSeconds: 60, duracoes: OPCOES }) === null)
  c('140 s: a parte 1 enche a duração', a && fala(a.parte1, 60) >= 60 * 0.85)
  c('140 s: o preço é o do código', a?.creditos === custo(60))
  c('140 s: diz o tempo real', a && Math.abs(a.falaSegundos - 140) <= 6)
  const w = t140.split(/\s+/).slice(0, a?.palavrasQueCabem ?? 0).join(' ')
  c('140 s: as palavras que a tela diz que cabem, cabem', a?.palavrasQueCabem > 50 && pede(w, 60) === null)

  const t80 = texto(80), b = pede(t80, 60)
  c('80 s pedindo 60: divide (a tela não oferece 90)', b?.tipo === 'divide' && b.segundos === 60 && inteiro(b, t80))
  c('80 s: a parte 2 também enche um filme', b && OPCOES.some(d => fala(b.parte2, d) >= d * 0.75) && fala(b.parte2, 15) >= 11)
  const c90 = pede(t80, 60, { opcoes: [...OPCOES, 90] })
  c('80 s com 90 na lista: oferece 90', c90?.tipo === 'sobe' && c90.segundos === 90 && c90.creditos === custo(90))

  const t50 = texto(50)
  c('50 s pedindo 60: segue sem aviso', pede(t50, 60) === null)
  const d = pede(t50, 35)
  c('50 s pedindo 35: um clique para a duração maior', d?.tipo === 'sobe' && d.segundos > 35 && d.segundos <= 60 && fala(t50, d.segundos) <= d.segundos * 1.25)
  c('50 s pedindo 35: encurtar à mão usa a duração escolhida', d?.cabemEm === 35)

  const semPonto = texto(140, { fim: '' }), e = pede(semPonto, 60)
  c('sem pontuação: corta entre palavras, sem perder nada', inteiro(e, semPonto) && fala(e.parte1, 60) <= 75)

  for (const [language, base, fim] of [
    ['ar', i => `مشى حارس المنارة القديم رقم ${i} نحو الشاطئ في الليل`, '؟'],
    ['ur', i => `پرانے مینار کا محافظ نمبر ${i} رات کو ساحل کی طرف گیا`, '۔'],
  ]) {
    const t = texto(140, { base, fim, language }), l = pede(t, 60, { language })
    c(`${language}: corta no fim da frase da língua`, inteiro(l, t) && l.parte1.endsWith(fim))
  }

  const so35 = pede(t140, 60, { saldo: custo(35) })
  c('saldo que só paga 35: a parte 1 sai em 35, com esse preço', so35?.tipo === 'divide' && so35.segundos === 35 && so35.creditos === custo(35) && so35.motivo === 'saldo' && inteiro(so35, t140))
  for (const pedida of [15, 45, 60]) {
    const semSaldo = pede(t140, pedida, { saldo: 0 })
    c(`saldo que não paga duração nenhuma (${pedida} s): não diz que o saldo cobre`, semSaldo?.tipo === 'divide' && semSaldo.segundos === pedida && semSaldo.motivo === (pedida === 60 ? 'maximo' : null))
  }
  c('saldo que paga tudo: a frase é a do filme mais longo', pede(t140, 60, { saldo: 9999 })?.motivo === 'maximo')
  const so60 = pede(t80, 60, { opcoes: [...OPCOES, 90], saldo: custo(60) })
  c('saldo que só paga 60: não oferece 90', so60?.tipo === 'divide' && so60.segundos === 60)

  const cenas = Array.from({ length: 14 }, (_, i) => `Visual: a wide shot. The camera moves slowly. Rain falls\nThe old lighthouse keeper number ${i} walked down to the shore and waited there for the last boat of the night.`).join('\n')
  const f = pede(cenas, 60)
  c('indicação de cena: a voz diz as mesmas palavras nas duas partes', f?.tipo === 'divide' && CV.narracaoDoContador(f.parte1).words + CV.narracaoDoContador(f.parte2).words === CV.narracaoDoContador(cenas).words)
  const sigla = texto(140, { base: i => `Agent ${i} met Dr. Smith near the U.S. embassy at 3.5 miles` }), g = pede(sigla, 60)
  c('abreviação não é fim de frase', g && !/(Dr|U\.S)\.$/.test(g.parte1) && inteiro(g, sigla))
  const medido = pede(t50, 60, { falaDoServidor: 80 })
  c('a medida do servidor manda quando a da tela dizia que cabia', medido?.tipo === 'divide' && medido.falaSegundos === 80)
  return r
}
for (const [n, v] of provas(carrega(fonte))) checa('A ' + n, v)

// B
const semSaida = DFS.recusaPorFalaMaior1112({ speechSeconds: 160, requestedSeconds: 60, duracoes: [15, 35, 60, 90] })
checa('B 160 s: o servidor sabe que nenhuma cabe', semSaida?.nenhumaCabe === true && semSaida.precisa === 90)
const semBotao = { falaSegundos: semSaida.falaSegundos, pedida: 60 }, frase = DFS.mensagemDaRecusaPorFalaMaior1112(semSaida.precisa, semBotao)
checa('B a frase diz o tempo, o filme pedido e que nada foi cobrado, sem mandar escolher', /160 s/.test(frase) && /60 s film/.test(frase) && /Nothing was charged/.test(frase) && !/choose|90/i.test(frase))
checa('B 60 s cabe e a tela oferece: a frase de sempre', DFS.mensagemDaRecusaPorFalaMaior1112(60).startsWith('Your script needs about 60 s — choose 60 s'))
const rota = ler('app/api/generate-video-cinematic/route.ts')
checa('B a rota usa a frase nova e só sugere duração que cabe', rota.includes('const temBotao2312 = !recusa1112.nenhumaCabe && recusa1112.precisa <= MAX_NEW_FILM_SECONDS') && rota.includes('temBotao2312 ? undefined : {') && rota.includes('...(temBotao2312 ? { suggestedDuration: recusa1112.precisa } :'))

// C
{
  const caixa = new Map()
  globalThis.localStorage = { getItem: k => caixa.get(k) ?? null, setItem: (k, v) => caixa.set(k, String(v)), removeItem: k => caixa.delete(k) }
  const P = mod('lib/create/parte2DoRoteiro.ts')
  const draft = { text: 'The second half. It ends here.', engine: 'seedance', duration: 60, aspect: '9:16', language: 'auto', verbatim: true, dialogue: null }
  checa('C sem conta, não guarda (e a tela não corta o texto)', P.guardarParte2(null, 'Part one.', draft) === false)
  checa('C guarda e devolve à mesma conta', P.guardarParte2('a', 'Part one.', draft) && P.parte2Guardada('a')?.text === draft.text && P.parte2Guardada('b') === null)
  checa('C só acompanha o filme da parte 1', P.parte2DoFilme('a', 'Part one.\n\n[camera: fast FPV drone fly-through shot]')?.text === draft.text && P.parte2DoFilme('a', 'Another film.') === null && P.parte2DoFilme('a', undefined) === null)
  P.esquecerParte2('a', 'Another film.'); checa('C outro texto não apaga', P.parte2Guardada('a') !== null)
  const agora = Date.now; Date.now = () => agora() + 8 * 24 * 3600_000; checa('C vence em 7 dias', P.parte2Guardada('a') === null); Date.now = agora
  P.esquecerParte2('a', draft.text); checa('C gerar a parte 2 a consome', P.parte2Guardada('a') === null)
}

// D
const G = ler('app/(dashboard)/generate/GenerateClient.tsx'), S = ler('app/(dashboard)/studio/StudioClient.tsx'), F = ler('components/studio/StudioSimples.tsx')
const antes = (src, inicio, a, b) => { const i = src.indexOf(inicio), x = src.indexOf(a, i), y = src.indexOf(b, i); return i > 0 && x > i && y > x }
// Só a revisão da voz pode preceder a medida do roteiro literal.
const semRevisao = G.replace('await calado0101.revisar(ideia, alvoAnalise, atual, tentativa0101)', 'null')
checa('D /studio/create para antes das demais chamadas', antes(semRevisao, '  async function handleAnalyze(', "abrirRoteiroLongo(limite, texto, 'studio_create', pronta ? aprovada.roteiro : undefined); return", 'await '))
checa('D /studio para antes de navegar', antes(S, '  const generate = () => {', 'setRoteiroLongo(limiteDoTexto); return', 'router.push(`/studio/create?'))
checa('D Film para antes de navegar', antes(F, '  async function gerarComReferencias(', 'setLongo({ limite: limiteDoTexto', 'const destino = pedidoComOrigem(pedidoDoStudioSimples('))
checa('D a recusa do servidor abre o mesmo aviso antes da falha', antes(G, "data?.reason === 'script_too_long_for_duration'", "'server_refusal'); return", "'cinematic_dispatch_not_ok'"))
checa('D sem guardar a parte 2, nenhuma tela corta o texto', [G, S, F].every(x => /&& !guardarParte2\(/.test(x)))
checa('D a cortina não cobre o aviso', G.includes("!roteiroLongo && !falaGratis && !(caixaDoRoteiro && phase === 'idle')"))
// D, executando as funções reais da tela
{
  const ts = require('typescript')
  const funcao = (nome, escopo) => {
    const i = G.search(new RegExp('\\n  (async )?function ' + nome + '\\(')), codigo = G.slice(i + 1, G.indexOf('\n  }\n', i) + 5)
    return new Function(...Object.keys(escopo), ts.transpileModule(codigo, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText + '; return ' + nome)(...Object.values(escopo))
  }
  const inteiro = 'The keeper walked down to the shore.\n\nHe waited for the boat.  '.repeat(40), visto = [], ref = () => ({ current: true }), nada = () => {}
  const parar = funcao('pararNaCaixa', { duracaoConfirmadaRef: ref(), generationInFlightRef: ref(), approvedCompletionRef: ref(), activationAutoGenerateRef: ref(), onboardingAutoGenerateRef: ref(), studioAutoFirePendingRef: ref(), structuredScriptRef: ref(), setPrompt: t => visto.push(t), setScriptMode: nada, setError: nada, setPhase: p => visto.push(p) })
  parar(inteiro)
  checa('D o aviso devolve o texto inteiro, letra por letra, e para', visto.length === 2 && visto[0] === inteiro && visto[1] === 'idle')

  const eventos = [], trackEvent = (n, m) => { eventos.push([n, m]) }, ID = '11111111-2222-4333-8444-555555555555'
  const convite = { shareText: 'x', rewardCredits: 1, inviteUrl: 'https://example.invalid/?ref=' + ID }
  const janela = globalThis.window; globalThis.window = { prompt: nada }
  await funcao('handleCopyPrivateReferral', { privateReferral: convite, PRIVATE_FILE_SHARE_REFERRAL_VARIANT: 'v', trackEvent, navigator: { clipboard: { writeText: async () => {} } }, setPrivateReferralCopied: nada, setTimeout: nada, publicVideoId: ID })()
  const abriu = funcao('abrirParte2', { parte2DoFilme: () => ({}), initialUserId: 'a', lastFastRenderRef: { current: { topic: 'x' } }, trackEvent, handleReset: nada, router: { push: nada }, publicVideoId: ID })()
  globalThis.window = janela
  checa('D copiar o convite e abrir a parte 2 não mandam id de vídeo', abriu === true && eventos.length === 4 && !JSON.stringify(eventos).includes(ID) && !JSON.stringify(eventos).includes('video_id'))

  const inicio = G.indexOf("    (porta === 'pedido' || (editorNovo && !avancado && (phase === 'scripting' || phase === 'analyzing'))) &&\n    (autoanalyzeSaldo === null ||"), condicao = G.slice(inicio, G.indexOf('\n  ) {\n', inicio))
  const base = { porta: 'pedido', avancado: false, searchParams: { get: () => '1' }, phase: 'idle', editorParent: null, editorNovo: false, autoanalyzeSaldo: null, studioAutoFirePendingRef: { current: true }, error: null, showUpgradeModal: false, engineFit: null, aindaNoForno: null, dialogueEditHint: '', semDialogo: null, roteiroLongo: null, falaGratis: null, caixaDoRoteiro: false }
  const cortina = mudou => { const e = { ...base, ...mudou }; return new Function(...Object.keys(e), ts.transpileModule('return Boolean(' + condicao + ')', { compilerOptions: { target: ts.ScriptTarget.ES2020, removeComments: true } }).outputText)(...Object.values(e)) }
  // A duração do clique vence a do endereço, mesmo com o endereço velho, e o filme sai uma vez.
  const iEfeito = G.indexOf("useEffect(() => {\n    if (phase !== 'options') return\n"), efeito = G.slice(iEfeito + 'useEffect('.length, G.indexOf('\n  }, [phase, mode, aiEngine, duration])', iEfeito) + 4)
  const umClique = (codigo, confirmada) => {
    const feito = [], memo = new Map([['kineo:studio:go:v1', JSON.stringify({ t: Date.now() })]]), escolha = { current: confirmada }
    let duration = 60
    const fora = { ...base, hasPaid: false, isStarter: false, isCreator: false, isStudio: false, filmsDelivered: 0, outroPedidoRef: { current: false }, phase: 'options', duration, mode: 'cinematic_ai', aiEngine: 'seedance', kineo1Shown: false, scriptMode: 'verbatim', legacyDurationNeedsReview: false, SEEDANCE_SHORT_SECONDS: 15,
      searchParams: { get: k => ({ studio: '1', engine: 'seedance', duration: '35' })[k] ?? null }, confirmouNaRevisaoRef: { current: 0 }, studioOneClickFiredRef: { current: false }, studioAutoFirePendingRef: { current: true },
      verbatimOrderHoldRef: { current: false }, freeFilmDownshiftRef: { current: false }, duracaoConfirmadaRef: escolha, motorDaUrl: e => e, isPublicFilmEngine: () => true, capNewFilmDuration: d => d, supportedDurationsFor: () => [15, 30, 35, 45, 60],
      setMode: nada, setAiEngine: nada, setDuration: d => feito.push(d), handleGenerateGuarded: () => feito.push('filme'), trackEvent: nada, setVerbatimOrderHeldTick: nada,
      sessionStorage: { getItem: k => memo.get(k) ?? null, removeItem: k => memo.delete(k) } }
    const roda = new Function(...Object.keys(fora), ts.transpileModule('const f = ' + codigo, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText + '; f(); f()')
    roda(...Object.values(fora))
    return { feito: feito.join(), limpa: escolha.current === null }
  }
  const certo = umClique(efeito, 60)
  checa('D a duração confirmada no aviso sai, e uma vez só', certo.feito === 'filme' && certo.limpa)
  checa('D sem aviso, o endereço continua mandando', umClique(efeito, null).feito.startsWith('35'))
  const semRef = efeito.replace('duracaoConfirmadaRef.current !== null ? duracaoConfirmadaRef.current : ', '')
  checa('D pega: o endereço velho desfaz a escolha', semRef !== efeito && umClique(semRef, 60).feito.startsWith('35'))
  checa('D o clique grava a escolha; outra análise e outra parada a apagam', G.includes('setDuration(segundos)\n    duracaoConfirmadaRef.current = segundos\n') && G.includes('if (opts?.targetSeconds !== duracaoConfirmadaRef.current) duracaoConfirmadaRef.current = null'))
  checa('D a cortina aparece enquanto o filme é preparado', ['idle', 'analyzing', 'scripting', 'options'].every(phase => cortina({ phase })) && ['analyzing', 'scripting', 'options'].every(phase => cortina({ phase, caixaDoRoteiro: true })))
  checa('D quem chega por um link de um clique vê a mesma cortina enquanto o roteiro é escrito, e só então', ['analyzing', 'scripting'].every(phase => cortina({ phase, porta: 'editar', editorNovo: true })) && !cortina({ phase: 'idle', porta: 'editar', editorNovo: true }) && !cortina({ phase: 'scripting', porta: 'avancado', editorNovo: true, avancado: true }))
  checa('D a cortina sai para cada aviso e para a caixa', [{ autoanalyzeSaldo: 'saldo_falhou' }, { semDialogo: {} }, { roteiroLongo: {} }, { falaGratis: {} }, { caixaDoRoteiro: true }, { engineFit: {} }, { aindaNoForno: {} }, { dialogueEditHint: 'Add about 5 more spoken words.' }, { error: 'x' }, { showUpgradeModal: true }].every(m => !cortina(m)))
}
const textos = JSON.parse(ler('lib/ui/roteiroLongoCopy.json'))
const marcas = t => [...t.matchAll(/\{\w+\}/g)].map(m => m[0]).sort().join()
checa('D textos nas línguas da tela, com os mesmos números', mod('lib/ui/interfaceLanguage.ts').menuLanguages().map(o => o.code).every(l => textos[l] && Object.keys(textos.en).every(k => textos[l][k] && marcas(textos[l][k]) === marcas(textos.en[k]))))
checa('D nenhum preço digitado', !/\d+\s*(credits|créditos|Credits|crédits|crediti)/.test(JSON.stringify(textos)))

// E
const mutante = (n, de, para, de2 = '', para2 = '') => {
  if (!fonte.includes(de) || !fonte.includes(de2)) return falhas.push('E mutante sem alvo: ' + n)
  let r; try { r = provas(carrega((de2 ? fonte.replace(de2, () => para2) : fonte).replaceAll(de, para))) } catch { r = [['', false]] }
  checa('E pega: ' + n, r.some(([, v]) => !v))
}
mutante('diz que o saldo cobre quando não cobre', "pagas.length && d === pagas[pagas.length - 1] ? 'saldo' : null", "'saldo'")
mutante('ignora o saldo', 'p.saldo === null || p.custo(d) <= p.saldo', 'true')
mutante('corta em qualquer lugar', 'return [frases, ', 'return [')
mutante('perde a parte 2', 'resto = texto.slice(i).trimStart()', 'resto = texto.slice(i + 9).trimStart()')
mutante('ignora a pontuação do árabe e do urdu', '؟۔', '')
mutante('corta no meio da indicação de cena', ' !== falado) return []', ' < 0) return []', '=== falado ? resto :', '=== falado || resto ? resto :')
mutante('abreviação vira fim de frase', '!ABREVIACAO.test(', '!/zzz/.test(')
mutante('ignora a medida do servidor', 'doServidor > 0 ? doServidor / estimada : 1', '1')

const t0 = performance.now(); carrega(fonte).limiteDoRoteiro({ script: texto(170), engine: 'seedance', language: 'en', duration: 60, opcoes: OPCOES, saldo: 427, custo }); const ms = performance.now() - t0
checa('F a decisão é imediata (< 400 ms)', ms < 400)
console.log(`test-roteiro-longo-2312: ${ok} ok, ${falhas.length} falhas, decisão em ${Math.round(ms)} ms`)
for (const f of falhas) console.log('  ✗ ' + f)
process.exit(falhas.length ? 1 : 0)
