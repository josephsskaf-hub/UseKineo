// O aviso de filme pronto que chega com a página fechada: a permissão inscreve na hora, o toque abre o filme e a tela só promete o que acontece.
// Junto: o ensaio do e-mail curto (só na conta da casa) e o nome limpo no próximo episódio.
// Rodar: node scripts/test-aviso-de-pronto-2712.mjs   (nada é enviado)
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const ts = createRequire(import.meta.url)('typescript')
const le = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const F = {
  inscricao: le('lib/inscricaoDoAviso2712.ts'), sw: le('public/sw.js'), toque: le('app/api/push/filme/route.ts'), regra: le('lib/growth/filmeProntoAviso0912.ts'),
  palco: le('components/premiere/Premiere.tsx'), faixa: le('components/EnablePushBanner.tsx'), sino: le('components/video/useReadyBeacon.ts'),
  caixinha: le('components/video/FilmReadyNotice1112.tsx'), tela: le('app/(dashboard)/generate/GenerateClient.tsx'),
  rota: le('app/api/compose/status/[renderId]/route.ts'), cron: le('app/api/cron/finish-stranded-renders/route.ts'), eventos: le('app/api/events/route.ts'),
  email: le('lib/growth/emailFilmePronto2412.ts'), link: le('lib/growth/emailFilmePronto.ts'), nome: le('lib/library/filmName2312.ts'), falante: le('lib/library/nomeSemFalante2412.ts'), rodape: le('lib/lifecycle/videoReadyFooter.ts'),
}
const js = src => ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React }, fileName: 'x.tsx' }).outputText
const carrega = (src, deps = {}, globais = {}) => {
  const m = { exports: {} }, nomes = Object.keys(globais)
  new Function('module', 'exports', 'require', ...nomes, js(src))(m, m.exports, d => { if (!(d in deps)) throw Error('dependência nova: ' + d); return deps[d] }, ...nomes.map(n => globais[n]))
  return m.exports
}
const espera = ms => new Promise(r => setTimeout(r, ms))

async function confere(a) {
  // ── 1. A inscrição: só com permissão, uma por navegador, com prazo, e nunca derruba a tela.
  const navegador = ({ permissao = 'granted', antiga = null, falha = null, resposta = true, suporta = true } = {}) => {
    const feito = []
    const reg = { pushManager: {
      getSubscription: async () => antiga,
      subscribe: async o => { feito.push(['subscribe', o]); if (falha === 'subscribe') throw Error('negado'); return { toJSON: () => ({ endpoint: 'https://push.test/nova' }) } },
    } }
    const serviceWorker = { register: async u => { feito.push(['register', u]); return reg }, ready: falha === 'nunca' ? new Promise(() => {}) : Promise.resolve(reg) }
    const Notification = { permission: permissao }
    return { feito, globais: {
      window: suporta ? { PushManager: 1, Notification } : { Notification }, navigator: suporta ? { serviceWorker } : {}, Notification, atob: s => Buffer.from(s, 'base64').toString('binary'),
      fetch: async (u, o) => { feito.push(['fetch', u, o]); if (falha === 'rede') throw Error('rede'); return { ok: resposta } }, setTimeout, Promise, Uint8Array, JSON,
    } }
  }
  const CHAVE = { '@/lib/pushPublicKey': { VAPID_PUBLIC_KEY: 'BAAB_-9' } }
  const roda = async (o, prazo) => { const n = navegador(o); return { ok: await carrega(a.inscricao, CHAVE, n.globais).inscreverAviso2712(prazo), feito: n.feito } }
  const certa = await roda()
  assert.equal(certa.ok, true)
  assert.deepEqual(certa.feito.map(x => x[0]), ['register', 'subscribe', 'fetch'])
  assert.equal(certa.feito[0][1], '/sw.js')
  assert.equal(certa.feito[1][1].userVisibleOnly, true)
  assert.deepEqual([...certa.feito[1][1].applicationServerKey], [...Buffer.from('BAAB_-9', 'base64url')])
  assert.deepEqual([certa.feito[2][1], certa.feito[2][2].method, JSON.parse(certa.feito[2][2].body).endpoint, certa.feito[2][2].keepalive], ['/api/push/subscribe', 'POST', 'https://push.test/nova', true])
  const repetida = await roda({ antiga: { toJSON: () => ({ endpoint: 'https://push.test/antiga' }) } })
  assert.ok(repetida.ok && !repetida.feito.some(x => x[0] === 'subscribe') && repetida.feito.at(-1)[2].body.includes('antiga'), 'quem já tem inscrição a mantém')
  for (const permissao of ['default', 'denied']) { const r = await roda({ permissao }); assert.deepEqual([r.ok, r.feito], [false, []], 'sem permissão, nada acontece: ' + permissao) }
  assert.deepEqual([(await roda({ suporta: false })).ok, (await roda({ suporta: false })).feito], [false, []])
  for (const falha of ['subscribe', 'rede']) assert.equal((await roda({ falha })).ok, false, falha)
  assert.equal((await roda({ resposta: false })).ok, false, 'o servidor recusou')
  assert.equal(await Promise.race([roda({ falha: 'nunca' }, 30).then(r => r.ok), espera(500).then(() => 'travou')]), false, 'a tela não fica esperando')

  { const n = navegador(), m = carrega(a.inscricao, CHAVE, n.globais), juntas = await Promise.all([m.inscreverAviso2712(), m.inscreverAviso2712()])
    assert.deepEqual([juntas, n.feito.filter(x => x[0] === 'fetch').length], [[true, true], 1], 'dois pedidos ao mesmo tempo, uma inscrição')
    assert.ok(await m.inscreverAviso2712() && n.feito.filter(x => x[0] === 'fetch').length === 2, 'depois de pronta, pode inscrever de novo') }

  // ── 2. O que a tela promete.
  const { estadoDoConvite } = carrega(a.regra)
  assert.deepEqual([['default', false], ['default', true], ['granted', false], ['granted', true], ['denied', false], ['unsupported', false]].map(x => estadoDoConvite(...x)), ['convite', 'nada', 'ligado', 'ligado', 'aba', 'aba'])
  assert.equal(estadoDoConvite('granted', false, false), 'aba', 'permissão sem inscrição: não promete avisar')
  assert.equal(estadoDoConvite('default', false, false), 'convite')
  assert.match(a.palco, /const estado = estadoDoConvite\(perm, declined, inscrito\)/)
  assert.match(a.palco, /const \[inscrito, setInscrito\] = useState\(false\)/, 'a confirmação só aparece depois que o servidor guardou')
  assert.match(a.palco, /const ok = await inscreverAviso2712\(\)\n\s+setInscrito\(ok\)/)
  // No clique: pede, mede a resposta e inscreve na hora. Quem já tinha dado a permissão é inscrito ao abrir a espera.
  assert.match(a.palco, /Notification\.requestPermission\(\)\) as Perm[\s\S]{0,260}'premiere_notify_opted'[^\n]*\n\s+if \(next === 'granted'\) await inscrever\(true\)/)
  assert.match(a.palco, /const confere = \(\) => \{ const agora = readPerm\(\); setPerm\(agora\); if \(agora === 'granted'\) void inscrever\(false\) \}\n\s+confere\(\); setDeclined\(readDeclined\(\)\)/)
  assert.match(a.palco, /if \(vivo\) \{ estado = s; s\.addEventListener\('change', confere\) \}[\s\S]{0,80}return \(\) => \{ vivo = false; estado\?\.removeEventListener\('change', confere\) \}/, 'a resposta dada na caixinha chega à sala aberta')
  assert.equal(a.palco.split('Notification.requestPermission(').length, 2, 'a permissão só é pedida no clique da pessoa')
  // A caixinha antes de gerar também inscreve, e só com o sim. O convite da espera só vem depois que o pedido foi aceito (regra de 21/12).
  const marca = async (permissao, marcada = true) => {
    const feito = [], estados = []
    const quando = []
    const m = carrega(a.caixinha.slice(0, a.caixinha.indexOf('/** Open for a newly completed render')), {
      react: { useState: v => { const i = estados.push(v) - 1; return [estados[i] = i === 1 ? marcada : v, x => { estados[i] = x }] }, useEffect: f => quando.push(f), useId() {}, useRef() {} }, 'react/jsx-runtime': { jsx() {}, jsxs() {} },
      '@/components/InterfaceLanguage': {}, '@/lib/analytics': {}, '@/lib/filmReadySignal1312': {}, './film-ready-notice-1112.css': {}, '@/lib/inscricaoDoAviso2712': { inscreverAviso2712: async () => { feito.push('inscreve') } },
    }, { React: { createElement() {} }, Notification: { permission: 'default', requestPermission: async () => { feito.push('pede'); return permissao } } })
    m.useFilmReadyPermission().requestOnGenerate()
    await espera(5)
    return feito
  }
  assert.deepEqual([await marca('granted'), await marca('denied'), await marca('default'), await marca('granted', false)], [['pede', 'inscreve'], ['pede'], ['pede'], []])
  assert.match(a.tela, /notify=\{Boolean\(initialUserId && generationAttemptRef\.current && !pendingFilm\)\}/)
  // Uma inscrição só no site: a faixa antiga usa a mesma.
  assert.ok(a.faixa.includes("from '@/lib/inscricaoDoAviso2712'") && !/pushManager|serviceWorker\.register|VAPID/.test(a.faixa))
  assert.match(a.faixa, /if \(Notification\.permission === 'granted'\) \{[\s\S]{0,120}void inscreverAviso2712\(\)\n\s+return/)

  // ── 3. O aviso e o toque.
  const abre = async (dado) => {
    const ouve = {}, feito = []
    const self = {
      addEventListener: (n, f) => { ouve[n] = f }, skipWaiting() {}, clients: { claim: async () => {}, matchAll: async () => { feito.push('mexe nas abas'); return [] }, openWindow: async u => { feito.push('abre ' + u) } },
      registration: { showNotification: async (t, o) => { feito.push([t, o]) } },
    }
    new Function('self', a.sw)(self)
    const fila = []
    ouve.push({ data: dado ? { json: () => dado } : null, waitUntil: p => fila.push(p) })
    await Promise.all(fila.splice(0))
    const [titulo, o] = feito.shift()
    ouve.notificationclick({ notification: { data: o.data, close: () => feito.push('fecha') }, waitUntil: p => fila.push(p) })
    await Promise.all(fila)
    return { titulo, o, feito }
  }
  const toque = await abre()
  assert.deepEqual([toque.titulo, toque.o.data.url, toque.feito], ['🎬 Your film is ready', '/api/push/filme', ['fecha', 'abre /api/push/filme']], 'abre o filme em página própria e não mexe nas abas da pessoa')
  assert.deepEqual((await abre({ title: 'T', url: '/x' })).feito, ['fecha', 'abre /x'])
  const etiqueta = a.sw.match(/tag: '([^']+)'/)[1]
  assert.ok(a.sino.includes(`tag: '${etiqueta}'`), 'a aba e o servidor avisam uma vez só')

  // ── 4. A rota do toque: o filme mais novo da própria conta, e o caminho não se perde sem login.
  const ID = '33333332-3333-4333-8333-333333333332'
  const toca = async ({ logado = true, filme = { id: ID }, quebra = null } = {}) => {
    const filtros = [], medidos = []
    const consulta = { select: c => (filtros.push(['select', c]), consulta), eq: (c, v) => (filtros.push([c, v]), consulta), gte: (c, v) => (filtros.push(['gte ' + c, v]), consulta), order: (c, o) => (filtros.push(['order ' + c, o.ascending]), consulta), limit: n => (filtros.push(['limit', n]), consulta), maybeSingle: async () => { if (quebra === 'banco') throw Error('fora'); return { data: filme } } }
    const m = carrega(a.toque, {
      'next/server': { NextResponse: { redirect: (u, s) => ({ u: new URL(u), s }) } }, 'next/headers': { cookies: () => ({ get: () => undefined }) },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: logado ? { id: 'dona' } : null } }) }, from: t => (filtros.push(['from', t]), consulta) }) },
      '@/lib/serverEvents': { writeServerEvent: async e => { if (quebra === 'medida') throw Error('fora'); medidos.push(e) } }, '@/lib/growth/filmeProntoAviso0912': carrega(a.regra),
    })
    return { ...(await m.GET({ nextUrl: new URL('https://site.test/api/push/filme') })), filtros, medidos }
  }
  const dela = await toca()
  assert.deepEqual([dela.s, dela.u.pathname, dela.u.searchParams.get('v'), dela.u.searchParams.get('utm_source')], [302, '/studio/film-ready', ID, 'film_ready_push'])
  assert.deepEqual(dela.filtros.filter(x => x[0] === 'user_id' || x[0] === 'status' || x[0] === 'order created_at'), [['user_id', 'dona'], ['status', 'completed'], ['order created_at', false]])
  assert.ok(Math.abs(Date.now() - 3 * 864e5 - Date.parse(dela.filtros.find(x => x[0] === 'gte created_at')[1])) < 60_000)
  assert.deepEqual([dela.medidos[0].name, dela.medidos[0].userId, dela.medidos[0].metadata], ['film_ready_push_clicked', 'dona', { video_id: ID, signed_in: true }])
  assert.equal((await toca({ filme: null })).u.pathname, '/library')
  assert.equal((await toca({ quebra: 'banco' })).u.pathname, '/library')
  assert.equal((await toca({ quebra: 'medida' })).u.pathname, '/studio/film-ready')
  const fora = await toca({ logado: false })
  assert.equal(fora.u.pathname, '/login')
  assert.ok(fora.u.searchParams.get('redirect').startsWith('/library?') && !fora.filtros.length, 'sem conta, nenhum filme é procurado')
  // O navegador não cunha os dois registros, e o envio é medido.
  const servidor = a.eventos.slice(a.eventos.indexOf('SERVER_ONLY_EVENTS = new Set(['), a.eventos.indexOf('])', a.eventos.indexOf('SERVER_ONLY_EVENTS = new Set([')))
  for (const e of ['film_ready_push_sent', 'film_ready_push_clicked']) assert.ok(servidor.includes(`'${e}'`), e)
  assert.match(a.rota, /const \{ sent, gone \} = await sendPushToSubscriptions\(subs\)[\s\S]{0,420}await writeServerEvent\(\{ name: 'film_ready_push_sent', userId: user\.id, [^\n]*devices: subs\.length, sent, gone: gone\.length \} \}\)/)

  // ── 5. O e-mail curto: ensaio só na conta da casa. Para o cliente, o e-mail de antes, igual.
  const link = carrega(a.link), nome = carrega(a.nome, { './nomeSemFalante2412': carrega(a.falante) })
  const m = carrega(a.email, { '@/lib/internalAccounts': { contaDaCasaExata: e => e === 'casa@site.test' }, '@/lib/growth/emailFilmePronto': link, '@/lib/library/filmName2312': nome })
  const quem = (modo) => [['casa@site.test', true], ['cliente@site.test', false], ['cliente@site.test', true], [null, false]].map(([e, s]) => m.avisoCurto2712Ligado(e, s, modo))
  assert.deepEqual(quem(undefined), [true, false, false, false])
  assert.deepEqual(quem('off'), [false, false, false, false])
  assert.deepEqual(quem('all').slice(0, 3), [false, true, false], 'aberto, vale para quem não assina')
  const base = { appUrl: 'https://site.test', videoId: ID, title: 'The whale', frameUrl: 'https://b.test/q.jpg', rawUrl: 'https://b.test/f.mp4', depois: '<i>blocos</i>', depoisTexto: 'blocos' }
  const cheio = m.emailFilme2412(base), curto = m.emailFilme2412({ ...base, curto: true, rodape: '<u>sair</u>' })
  assert.equal(JSON.stringify(m.emailFilme2412({ ...base, curto: false })), JSON.stringify(cheio))
  assert.ok(cheio.html.includes('<i>blocos</i>') && cheio.text.includes('blocos') && !/just reply/i.test(cheio.html + cheio.text))
  assert.ok(!/blocos/.test(curto.html + curto.text) && curto.html.includes('<u>sair</u>') && /Just reply to this email/i.test(curto.html) && /Just reply to this email/i.test(curto.text))
  assert.equal(curto.subject, cheio.subject)
  assert.equal(curto.html.split('to=library').length, cheio.html.split('to=library').length, 'o quadro e o botão seguem')
  assert.doesNotMatch(curto.html + curto.text, /\$|plan|credit|offer/i)
  assert.ok(m.emailFilme2412({ ...base, curto: true, depois: null }) && !m.emailFilme2412({ ...base, curto: true, videoId: null }))
  assert.match(a.rota, /const curto2712 = Boolean\(shareVideoId\) && avisoCurto2712Ligado\(user\.email, readyEmailIsSubscriber\)/)
  assert.match(a.rota, /depoisTexto: film15Offer\?\.text, curto: curto2712,/)
  assert.match(a.rota, /if \(curto2712\) \{\n\s+motivoPack = 'aviso_curto'[^\n]*\n\s+\} else if \(!pkUrl \|\| !pkKey\) \{/)
  assert.equal(a.cron.split('avisoCurto2712Ligado(email, readyIsSubscriber(prof))').length, 5)

  // ── 6. O próximo episódio diz o nome do filme, nunca a marcação do roteiro.
  for (const [t, n] of [
    ['HOOK (0-4s): [Pexels: a girl on a gray beach] Every morning, the sea brings a letter.', 'Every morning, the sea brings a letter'],
    ['SCENE 1 (0–5 seconds) - A fox paints the sky.', 'A fox paints the sky'], ['Hook: The last lighthouse', 'The last lighthouse'],
    ['Hook (the pirate) sails again', 'Hook (the pirate) sails again'], ['Scene 7: the return', 'The return'],
  ]) assert.equal(nome.nomeDoFilme({ title: '', topic: t }), n, t)
  assert.match(a.rodape, />Episode 2: \$\{esc\(nomeDoFilme\(\{ title: '', topic \}\) \|\| 'your next film'\)\} &rarr;</)
  assert.match(a.rodape, /buildSeriesContinuationEmailUrl\(appUrl, tema, source, \{/, 'o link leva o tema de antes')
}

await confere(F)
const troca = (f, de, para) => a => { assert.ok(a[f].includes(de), de); return { ...a, [f]: a[f].replace(de, () => para) } }
const estraga = [
  ['inscreve sem permissão', troca('inscricao', " || Notification.permission !== 'granted'", '')],
  ['a inscrição derruba a tela', troca('inscricao', '  } catch {\n    return false\n  }', '  } finally {\n  }')],
  ['a tela espera para sempre', troca('inscricao', 'Promise.race([emAndamento, new Promise<boolean>((r) => setTimeout(() => r(false), prazoMs))])', 'emAndamento')],
  ['duas inscrições ao mesmo tempo', troca('inscricao', 'emAndamento ??= inscrever()', 'emAndamento = inscrever()')],
  ['diz que inscreveu sem o servidor guardar', troca('inscricao', 'return res.ok', 'return true')],
  ['troca a inscrição de quem já tem', troca('inscricao', 'await reg.pushManager.getSubscription() ??', '')],
  ['o pedido morre com a página', troca('inscricao', '    keepalive: true,\n', '')],
  ['promete avisar sem inscrição', troca('regra', "return inscrito ? 'ligado' : 'aba'", "return 'ligado'")],
  ['o clique não inscreve', troca('palco', "          if (next === 'granted') await inscrever(true)\n", '')],
  ['a permissão antiga não inscreve', troca('palco', " if (agora === 'granted') void inscrever(false) }", ' }')],
  ['a sala não percebe o sim dado na caixinha', troca('palco', "s.addEventListener('change', confere)", '')],
  ['a caixinha pede e não inscreve', troca('caixinha', "if (permission === 'granted') void inscreverAviso2712()", '')],
  ['a caixinha inscreve sem o sim', troca('caixinha', "if (permission === 'granted') void inscreverAviso2712()", 'void inscreverAviso2712()')],
  ['o convite promete antes do aceite', troca('tela', 'generationAttemptRef.current && !pendingFilm)}', 'generationAttemptRef.current)}')],
  ['a falha não chega à tela', troca('palco', 'setInscrito(ok)', 'setInscrito(true)')],
  ['confirma antes de o servidor guardar', troca('palco', '[inscrito, setInscrito] = useState(false)', '[inscrito, setInscrito] = useState(true)')],
  ['a faixa antiga volta a ter a própria inscrição', troca('faixa', 'void inscreverAviso2712()', 'void navigator.serviceWorker.register("/sw.js")')],
  ['o toque abre a lista antiga', troca('sw', "let url = '/api/push/filme'", "let url = '/history'")],
  ['o toque mexe em aba aberta', troca('sw', 'event.waitUntil(self.clients.openWindow(url))', 'event.waitUntil(self.clients.matchAll().then((l) => l.length ? l[0].navigate(url) : self.clients.openWindow(url)))')],
  ['dois avisos do mesmo filme', troca('sino', "tag: 'video-ready',", "tag: 'kineo-render-ready',")],
  ['o filme de outra conta', troca('toque', ".eq('user_id', userId)", '')],
  ['filme que ainda não terminou', troca('toque', ".eq('status', 'completed')", '')],
  ['o filme mais velho', troca('toque', 'ascending: false', 'ascending: true')],
  ['sem banco, erro na cara', troca('toque', "  } catch { /* sem leitura: a Library mostra o mais novo primeiro */ }", '  } finally { /* nada */ }')],
  ['a medida derruba o caminho', troca('toque', "  } catch { /* o contador é enfeite; o caminho até o filme não é */ }", '  } finally { /* nada */ }')],
  ['sem login, a home', troca('toque', '`/login?redirect=${encodeURIComponent(destino)}`', "'/login'")],
  ['o navegador cunha o clique', troca('eventos', "'film_ready_push_sent', 'film_ready_push_clicked',", '')],
  ['o envio sem medida', troca('rota', "await writeServerEvent({ name: 'film_ready_push_sent'", "void ({ name: 'film_ready_push_sent'")],
  ['o e-mail curto para o cliente', troca('email', "AVISO_CURTO_2712: EmailFilme2412Modo = 'internal'", "AVISO_CURTO_2712: EmailFilme2412Modo = 'all'")],
  ['o curto com os blocos', troca('email', '${input.rodape ?? \'\'}` : input.depois}', '${input.rodape ?? \'\'}${input.depois}` : input.depois}')],
  ['o curto sem o rodapé da lei', troca('email', "${input.rodape ?? ''}", '')],
  ['o assinante perde o próximo episódio', troca('email', "modo === 'all' && !assinante", "modo === 'all'")],
  ['a marcação volta ao e-mail', troca('rodape', "esc(nomeDoFilme({ title: '', topic }) || 'your next film')", 'esc(tema)')],
  ['o tempo entre parênteses fica no nome', troca('nome', '(?:\\s*\\(\\s*\\d{1,3}[^()]{0,20}\\))?', '')],
]
for (const [nome, f] of estraga) await assert.rejects(async () => confere(f(F)), undefined, `não pegou: ${nome}`)
console.log(`ok: aviso de filme pronto (${estraga.length}/${estraga.length} contraprovas reprovadas)`)
