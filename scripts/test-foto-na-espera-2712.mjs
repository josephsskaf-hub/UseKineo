// As fotos do próprio filme entram na tela de espera assim que passam na conferência, sem esperar o pedido voltar. Nada é gerado aqui.
// Rodar: node scripts/test-foto-na-espera-2712.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const ts = createRequire(import.meta.url)('typescript')
const le = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const F = {
  regra: le('lib/growth/fotosDaEspera2712.ts'), rota: le('app/api/film-preview/first/route.ts'), sala: le('components/fluxoA/Espera.tsx'), palco: le('components/premiere/Premiere.tsx'),
  tela: le('app/(dashboard)/generate/GenerateClient.tsx'), copia: le('components/fluxoA/useFluxoCopy.ts'), tempo: le('lib/renderWaitCopy.ts'), textos: le('lib/ui/fluxoACopy.json'), criador: le('app/api/generate-video-cinematic/route.ts'),
}
const js = src => ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true }, fileName: 'x.tsx' }).outputText
const carrega = (src, deps = {}, globais = {}) => {
  const m = { exports: {} }, g = { React: { createElement: (type, props, ...filhos) => ({ type, props: { ...props }, filhos: filhos.flat(9) }), Fragment: 'f' }, ...globais }, nomes = Object.keys(g)
  new Function('module', 'exports', 'require', ...nomes, js(src))(m, m.exports, d => { if (!(d in deps)) throw Error('dependência nova: ' + d); return deps[d] }, ...nomes.map(n => g[n]))
  return m.exports
}
const linha = (cena, url, estado_final = 'PASS') => ({ metadata: { cena, url_final: url, url_original: 'https://x.test/original.jpg', estado_final, veredito: 'PASS' } })
const U = n => `https://fal.media/${n}.jpg`

async function confere(a) {
  const R = carrega(a.regra)
  // ── A escolha das fotos.
  assert.deepEqual(R.fotosAprovadas2712([linha(3, U('c')), linha('1', U('a')), linha(2, U('b'))]), [{ cena: 1, url: U('a') }, { cena: 2, url: U('b') }, { cena: 3, url: U('c') }], 'na ordem da história')
  assert.deepEqual(R.fotosAprovadas2712([linha(1, U('velha')), linha(1, U('nova'))]), [{ cena: 1, url: U('nova') }], 'a cena refeita usa a mais nova')
  assert.deepEqual(R.fotosAprovadas2712([linha(1, U('boa')), linha(1, U('ruim'), 'BEST_FAIL')]), [{ cena: 1, url: U('boa') }], 'a reprovada não entra nem apaga a boa')
  assert.deepEqual(R.fotosAprovadas2712([linha(1, U('x'), 'ERRO'), linha(0, U('x')), linha(1.5, U('x')), linha('dois', U('x')), linha(2, 'http://fal.media/a.jpg'), linha(2, 'https://fal.media/a" onerror="x'), linha(2, null), {}, { metadata: null }, { metadata: 'x' }]), [])
  assert.equal(R.fotosAprovadas2712([1, 2, 3, 4, 5, 6].map(n => linha(n, U(n)))).length, 4)
  assert.deepEqual(R.listaDeFotos2712([{ cena: 2, url: U('b') }, { cena: 1, url: U('a') }, { cena: 3, url: 'javascript:alert(1)' }, null, 'x']), [{ cena: 1, url: U('a') }, { cena: 2, url: U('b') }])
  for (const x of [undefined, null, {}, 'x', 7]) assert.deepEqual(R.listaDeFotos2712(x), [])
  // Só aparece a que a conferência de segurança liberou; a anterior fica até a nova ser liberada.
  const v1 = R.juntaFotos2712([], [{ cena: 1, url: U('a') }]), v2 = R.juntaFotos2712(v1, [{ cena: 1, url: U('a2') }, { cena: 2, url: U('b') }])
  assert.equal(R.juntaFotos2712(v2, [{ cena: 1, url: U('a2') }]), v2, 'nada novo, a mesma lista')
  assert.deepEqual(R.fotosNitidas2712(v2, {}), [])
  assert.deepEqual(R.fotosNitidas2712(v2, { [U('a')]: true, [U('a2')]: false }), [{ cena: 1, url: U('a') }])
  assert.deepEqual(R.fotosNitidas2712(v2, { [U('a')]: true, [U('a2')]: true, [U('b')]: true }), [{ cena: 1, url: U('a2') }, { cena: 2, url: U('b') }])

  // ── As perguntas ao servidor.
  const relogio = () => { let agora = 0, id = 0; const fila = new Map(); return { agora: () => agora, set: (f, ms) => { fila.set(++id, { f, em: agora + ms }); return id }, limpa: i => fila.delete(i), async anda(ms) { const fim = agora + ms; for (;;) { const p = [...fila].filter(([, x]) => x.em <= fim).sort((x, y) => x[1].em - y[1].em)[0]; if (!p) break; fila.delete(p[0]); agora = p[1].em; p[1].f(); for (let k = 0; k < 12; k++) await null } agora = fim }, vazia: () => fila.size === 0 } }
  const vigia = async ({ antes, geracao = () => 'g1', responde = async () => ({ ok: true, json: async () => ({ fotos: [{ cena: 1, url: U('a') }] }) }), passos }) => {
    const r = relogio(), pedidos = [], veio = []
    const V = carrega(a.regra, {}, { setTimeout: r.set, clearTimeout: r.limpa, Date: { now: r.agora } })
    const para = V.vigiaDasFotos2712({ geracao, recebe: f => veio.push(f), antes, busca: async (u, o) => { pedidos.push({ u, em: r.agora(), sinal: o.signal, cache: o.cache }); return responde(pedidos.length) } })
    await passos(r, para, veio)
    return { pedidos, veio, r }
  }
  const comum = await vigia({ passos: async (r, para) => { await r.anda(19_900); await r.anda(20_000); para(); await r.anda(60_000) } })
  assert.equal(comum.pedidos[0].em, 20_000, 'antes disso a foto nem existe')
  assert.ok(comum.pedidos.length >= 4 && comum.pedidos.length <= 6 && comum.r.vazia(), 'para quando mandam parar')
  assert.equal(comum.pedidos[0].u, '/api/film-preview/first?g=g1')
  assert.ok(comum.pedidos[0].cache === 'no-store' && comum.pedidos[0].sinal.aborted)
  assert.deepEqual(comum.veio[0], [{ cena: 1, url: U('a') }])
  assert.equal((await vigia({ antes: 0, passos: async (r, para) => { await r.anda(10); para() } })).pedidos.length, 1, 'quem volta a um filme em andamento pergunta na hora')
  const longa = await vigia({ passos: async r => { await r.anda(900_000) } })
  assert.ok(longa.r.vazia() && longa.pedidos.at(-1).em <= 184_000, 'não pergunta para sempre')
  assert.equal((await vigia({ geracao: () => null, passos: async (r, para) => { await r.anda(40_000); para() } })).pedidos.length, 0)
  for (const responde of [async () => { throw Error('rede') }, async () => ({ ok: false, json: async () => ({ fotos: [{ cena: 1, url: U('a') }] }) }), async () => ({ ok: true, json: async () => { throw Error('corpo') } })]) {
    const x = await vigia({ responde, passos: async (r, para) => { await r.anda(33_000); para() } })
    assert.ok(x.veio.length === 0 && x.pedidos.length >= 3, 'falha não derruba nem para')
  }
  let g = 'g1'
  assert.equal((await vigia({ geracao: () => g, responde: async () => { g = 'g2'; return { ok: true, json: async () => ({ fotos: [{ cena: 1, url: U('a') }] }) } }, passos: async (r, para) => { await r.anda(21_000); para() } })).veio.length, 0, 'foto do pedido anterior não entra no novo')

  // ── A rota: só quem fez o pedido lê, e só leitura.
  const pede = async ({ q = 'g=11111111-2222-4333-8444-555555555555', user = { id: 'dona' }, linhas = [linha(1, U('a'))], erro = null, env = true } = {}) => {
    const filtros = []
    const c = { select: x => (filtros.push(['select', x]), c), eq: (k, v) => (filtros.push([k, v]), c), order: (k, o) => (filtros.push(['order', k, o.ascending]), c), limit: async n => (filtros.push(['limit', n]), { data: linhas, error: erro }) }
    const m = carrega(a.rota, {
      'next/server': { NextResponse: { json: (b, o) => ({ b, s: o.status, h: o.headers }) } }, '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user } }) } }) },
      '@supabase/supabase-js': { createClient: () => ({ from: t => (filtros.push(['from', t]), c) }) }, '@/lib/growth/fotosDaEspera2712': R,
    }, { process: { env: env ? { NEXT_PUBLIC_SUPABASE_URL: 'u', SUPABASE_SERVICE_ROLE_KEY: 'k' } : {} } })
    return { ...(await m.GET({ nextUrl: new URL('https://site.test/api/film-preview/first?' + q) })), filtros }
  }
  const certa = await pede()
  assert.deepEqual([certa.s, certa.b], [200, { fotos: [{ cena: 1, url: U('a') }] }])
  assert.match(certa.h['Cache-Control'], /private, no-store/)
  assert.deepEqual(certa.filtros.filter(x => ['from', 'session_id', 'user_id', 'name', 'order'].includes(x[0])), [['from', 'events'], ['session_id', '11111111-2222-4333-8444-555555555555'], ['user_id', 'dona'], ['name', 'cinematic_still_critic'], ['order', 'created_at', true]])
  for (const [o, s] of [[{ user: null }, 401], [{ q: '' }, 400], [{ q: 'g=curto' }, 400], [{ q: 'g=1111111122224333844455555555%27--' }, 400], [{ env: false }, 503], [{ erro: { message: 'x' } }, 503]]) { const x = await pede(o); assert.deepEqual([x.s, x.b.fotos], [s, []]); if (s < 500) assert.equal(x.filtros.length, 0) }
  assert.doesNotMatch(a.rota, /\.(insert|update|upsert|delete|rpc)\(/)
  // O registro que a rota lê é o do criador do filme, com a geração na sessão.
  assert.ok(a.criador.split("name: STILL_CRITIC_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId").length >= 4)

  // ── A sala: as fotos enquanto mostram mais do que ela mostraria.
  const copia = carrega(a.copia, { '@/components/InterfaceLanguage': { useInterfaceLanguage: () => 'en', useUiCopy: () => en => en }, '@/lib/ui/fluxoACopy.json': { __esModule: true, default: JSON.parse(a.textos) } })
  const { EsperaNoFluxo } = carrega(a.sala, { './useFluxoCopy': copia, './Palco': { Cartas: 'C', LugarDoAviso: 'L', tamanhoDoTexto: () => 'g' }, '@/lib/renderWaitCopy': carrega(a.tempo), '@/lib/growth/fotosDaEspera2712': R })
  const cartas = (itens, fotos, proteger = true) => { let c; const anda = n => { if (n?.type === 'C') c = n.props.cartas; n?.filhos?.forEach(anda) }; anda(EsperaNoFluxo({ frase: 'Filming', titulo: 'The lighthouse', itens, prontas: itens.filter(i => i.status === 'ready').length, limpa: i => Boolean(i.posterLimpo && i.posterUrl), proteger, aviso: null, rotulo: 'R', ...(fotos ? { fotos } : {}) })); return c }
  const tres = [1, 2, 3].map(n => ({ cena: n, url: U(n) })), item = (o = {}) => ({ key: 's0', label: 'Scene 1', status: 'working', url: null, posterUrl: null, ...o })
  assert.deepEqual(cartas([], tres).map(c => [c.id, c.imagem, c.borrada, c.selo, c.video, c.texto]), [1, 2, 3].map(n => [`foto-${n}`, U(n), false, `Scene ${n}`, undefined, undefined]))
  assert.deepEqual(cartas([]).map(c => [c.id, c.texto]), [['filme', 'The lighthouse']], 'sem foto, a carta com o nome, como antes')
  assert.equal(cartas([item()], tres).length, 3, 'o pedido voltou sem foto: a história continua na tela')
  assert.equal(cartas([item({ posterUrl: U('a'), posterLimpo: true })], tres).length, 3)
  assert.equal(cartas([item({ posterUrl: U('a'), posterLimpo: false })], tres.slice(0, 1))[0].id, 'foto-1', 'a capa borrada dá lugar à foto liberada')
  assert.deepEqual(cartas([item({ posterUrl: U('a'), posterLimpo: true })], tres.slice(0, 1)).map(c => c.id), ['s0'], 'a mesma coisa não troca de lugar')
  const varias = [1, 2, 3, 4].map(n => item({ key: 's' + n, posterUrl: U('k' + n), posterLimpo: true }))
  assert.deepEqual(cartas(varias, tres).map(c => c.id), ['s1', 's2', 's3', 's4'])
  assert.equal(cartas([item({ status: 'ready', url: 'https://b.test/c.mp4' })], tres).length, 3, 'clipe ainda borrado não derruba as fotos')
  assert.deepEqual(cartas([item({ status: 'ready', url: 'https://b.test/c.mp4' })], tres, false).map(c => c.id), ['s0'], 'clipe nítido vale mais que foto')
  assert.equal(JSON.stringify(cartas(varias, [])), JSON.stringify(cartas(varias)))

  // ── A ligação na tela do filme.
  assert.match(a.tela, /const esperandoFoto = FOTOS_DA_ESPERA_2712 && mode === 'cinematic_ai' && !avatarImageUrl && Boolean\(initialUserId\) && \(phase === 'generating' \|\| phase === 'fal_polling'\)/)
  assert.match(a.tela, /if \(!esperandoFoto\) return\n\s+setFotosDaEspera\(\(a\) => \(a\.length \? \[\] : a\)\)\n[^\n]*\n\s+return vigiaDasFotos2712\(\{ geracao: \(\) => generationAttemptRef\.current, recebe: \(fotos\) => setFotosDaEspera\(\(a\) => juntaFotos2712\(a, fotos\)\), antes: phase === 'generating' \? undefined : 0 \}\)\n\s+\}, \[esperandoFoto\]\)/)
  assert.match(a.tela, /const novas = \[\.\.\.\(sceneAnchorsRef\.current \?\? \[\]\), \.\.\.fotosDaEspera\.map\(\(f\) => f\.url\)\]\.filter\(/, 'as fotos passam pela mesma conferência das capas')
  assert.match(a.tela, /\}, \[phase, falRequestIds, capasVersao, fotosDaEspera\]\)/)
  assert.match(a.tela, /const fotosNaSala = fotosNitidas2712\(fotosDaEspera, capasConferidas\)/)
  assert.match(a.tela, /items=\{premiereItems\}\n\s+fotos=\{fotosNaSala\}/)
  assert.match(a.tela, /\?\.posterUrl \?\? fotosNaSala\[0\]\?\.url \?\? null/)
  assert.match(a.palco, /podeSair=\{props\.canLeave\} fotos=\{fotos\}>/)
  assert.match(a.palco, /'premiere_first_picture', \{ surface, seconds: Math\.round\(\(Date\.now\(\) - shownAt\.current\) \/ 1000\), pictures: fotos\.length, from: fotos\.length \? 'early' : comCapa \? 'cover' : 'clip' \}\), fotos\.length > 0 \|\| comCapa \|\| ready > 0\)/)
}

await confere(F)
const troca = (f, de, para) => a => { assert.ok(a[f].includes(de), de); return { ...a, [f]: a[f].replace(de, () => para) } }
const estraga = [
  ['foto reprovada na tela', troca('regra', "m.estado_final === 'PASS' && ", '')],
  ['a cena velha no lugar da nova', troca('regra', 'porCena.set(cena, m.url_final)', 'porCena.has(cena) || porCena.set(cena, m.url_final)')],
  ['endereço qualquer', troca('regra', '/^https:\\/\\/[^\\s"\'<>\\\\]+$/.test(x)', 'true')],
  ['fora de ordem', troca('regra', '.sort(([a], [b]) => a - b)', '')],
  ['foto sem conferência de segurança', troca('regra', 'if (conferidas[f.url] === true) ', '')],
  ['a tela se redesenha à toa', troca('regra', ': vistas as FotoDaEspera[]', ': [...vistas]')],
  ['some com a cena filmada nítida', troca('regra', '!itens.some((i) => i.clipeNitido) && ', '')],
  ['troca a capa pela mesma foto', troca('regra', 'fotos > itens.filter', 'fotos >= itens.filter')],
  ['pergunta cedo demais', troca('regra', 'ANTES_DE_PERGUNTAR_MS = 20_000', 'ANTES_DE_PERGUNTAR_MS = 1_000')],
  ['pergunta para sempre', troca('regra', ' && Date.now() - comeco < LIMITE_DAS_PERGUNTAS_MS', '')],
  ['não para', troca('regra', 'parar.abort(); clearTimeout(relogio)', '')],
  ['foto do pedido anterior', troca('regra', ' && g === o.geracao()', '')],
  ['uma falha encerra as perguntas', troca('regra', '} catch { /* sem foto, a sala segue como estava */ }', '} catch { return }')],
  ['lê o pedido de outra pessoa', troca('rota', ".eq('user_id', user.id)", '')],
  ['lê sem entrar na conta', troca('rota', 'if (!user) return diz([], 401)', '')],
  ['aceita qualquer texto no endereço', troca('rota', '!/^[0-9a-f-]{16,64}$/i.test(g)', 'false')],
  ['fica guardada no caminho', troca('rota', 'private, no-store, max-age=0', 'public, max-age=60')],
  ['a sala ignora as fotos', troca('sala', 'cartas.splice(0, cartas.length, ...fotos.map', 'void (fotos.map')],
  ['clipe borrado derruba as fotos', troca('sala', "clipeNitido: !proteger && i.status === 'ready'", "clipeNitido: i.status === 'ready'")],
  ['a capa borrada conta como nítida', troca('sala', 'capaNitida: Boolean(i.posterUrl) && (!proteger || limpa(i))', 'capaNitida: Boolean(i.posterUrl)')],
  ['a tela não pergunta', troca('tela', 'return vigiaDasFotos2712(', 'void (')],
  ['a foto pula a conferência', troca('tela', ', ...fotosDaEspera.map((f) => f.url)]', ']')],
  ['a conferência não roda com foto nova', troca('tela', 'capasVersao, fotosDaEspera])', 'capasVersao])')],
  ['a sala não recebe', troca('palco', ' fotos={fotos}>', '>')],
]
for (const [nome, f] of estraga) await assert.rejects(async () => confere(f(F)), undefined, `não pegou: ${nome}`)
console.log(`ok: foto na espera (${estraga.length}/${estraga.length} contraprovas reprovadas)`)
