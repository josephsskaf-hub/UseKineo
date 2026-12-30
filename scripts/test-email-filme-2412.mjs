// O aviso de filme pronto com nome, quadro e link do próprio filme. Desligado, os e-mails de hoje saem byte a byte.
// Rodar: node scripts/test-email-filme-2412.mjs   (nada é enviado)
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { semCreditoVitrine2612 } from './test-support/desfaz-credito-vitrine-2612.mjs' // KINEO-CREDITO-VITRINE-2612
const require = createRequire(import.meta.url), ts = require('typescript')
const le = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const F = {
  novo: le('lib/growth/emailFilmePronto2412.ts'), link: le('lib/growth/emailFilmePronto.ts'), nome: le('lib/library/filmName2312.ts'), falante: le('lib/library/nomeSemFalante2412.ts'),
  rota: le('app/api/compose/status/[renderId]/route.ts'), cron: le('app/api/cron/finish-stranded-renders/route.ts'),
  clique: le('app/api/email/filme-pronto/route.ts'), painel: le('app/api/admin/film-ready-delivery/route.ts'),
}
const carrega = (src, deps = {}) => {
  const m = { exports: {} }
  new Function('module', 'exports', 'require', ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(m, m.exports, d => { if (!(d in deps)) throw Error('dependência nova: ' + d); return deps[d] })
  return m.exports
}
const APP = 'https://site.test', ID = '33333332-3333-4333-8333-333333333332', QUADRO = 'https://bucket.test/q.jpg', MP4 = 'https://bucket.test/f.mp4'
/** O e-mail de hoje da rota de entrega, como estava antes desta peça. */
const HOJE = 'f98ece92077bf8a3fed93899caf6fd17e659f12d11dab48342144ceeb38d460f' // 45 · sem a recompensa por avaliação
function modelo(rota) {
  const ini = '            const html = `', i = rota.indexOf(ini)
  assert.ok(i > 0)
  return rota.slice(i + ini.length, rota.indexOf('`\n', i + ini.length + 1))
}

async function confere(a) {
  const link = carrega(a.link), nome = carrega(a.nome, { './nomeSemFalante2412': carrega(a.falante) })
  const casa = { contaDaCasaExata: e => e === 'casa@site.test' }
  const m = carrega(a.novo, { '@/lib/internalAccounts': casa, '@/lib/growth/emailFilmePronto': link, '@/lib/library/filmName2312': nome })

  // Ligado para todos com o sim do dono (24/12). 'off' devolve o e-mail anterior a todos.
  assert.equal(m.EMAIL_FILME_2412_MODO, 'all')
  assert.deepEqual(['casa@site.test', 'cliente@site.test'].map(e => m.emailFilme2412Ligado(e)), [true, true])
  assert.deepEqual(['casa@site.test', 'cliente@site.test', null].map(e => m.emailFilme2412Ligado(e, 'off')), [false, false, false])
  assert.deepEqual(['casa@site.test', 'cliente@site.test'].map(e => m.emailFilme2412Ligado(e, 'internal')), [true, false])
  assert.equal(m.emailFilme2412Ligado('cliente@site.test', 'all'), true)

  const base = { appUrl: APP, videoId: ID, title: 'The whale and the last sailor', frameUrl: QUADRO, rawUrl: MP4, depois: '<i>oferta de hoje</i>', depoisTexto: 'oferta de hoje' }
  const e = m.emailFilme2412(base), href = `${APP}/api/email/filme-pronto?v=${ID}&to=library`, hrefHtml = href.replace('&', '&amp;')
  assert.equal(e.subject, 'Your film is ready: The whale and the last sailor')
  assert.ok(e.html.includes(`<a href="${hrefHtml}" style="display:block;text-decoration:none;"><img src="${QUADRO}" alt="The whale and the last sailor"`), 'o quadro abre o filme')
  assert.ok(new RegExp(`<a href="${hrefHtml.replace(/[?.]/g, '\\$&')}"[^>]*>Watch your film</a>`).test(e.html))
  assert.ok(e.html.includes(`<a href="${MP4}"`) && e.html.includes('<i>oferta de hoje</i>'))
  assert.ok(e.text.includes(href) && e.text.includes(MP4) && e.text.includes('oferta de hoje'))
  assert.doesNotMatch(e.html + e.text, /Short/)

  // Pedido inteiro no lugar do título: o nome curto da Library. Sem nome: nada é inventado.
  const pedido = m.emailFilme2412({ ...base, title: 'Create a 15-second video about a fox who paints the night sky. Use slow music and warm light everywhere please' })
  assert.equal(pedido.subject, 'Your film is ready: A fox who paints the night sky')
  assert.ok(m.emailFilme2412({ ...base, title: 'x'.repeat(400) }).subject.length <= 85)
  assert.equal(m.emailFilme2412({ ...base, title: 'Untitled film', topic: null }).subject, 'Your film is ready to watch')
  assert.equal(m.emailFilme2412({ ...base, title: 'Olho\r\nBcc: x@y.z' }).subject.includes('\n'), false)
  // Texto da pessoa nunca vira código no e-mail; endereço estranho some.
  const mau = m.emailFilme2412({ ...base, title: '<script>x</script> "a" & b', frameUrl: 'https://x.test/a"onerror="y', rawUrl: 'javascript:alert(1)' })
  assert.ok(!mau.html.includes('<script>') && !mau.html.includes('onerror') && !mau.html.includes('javascript:') && !mau.text.includes('javascript:'))
  assert.ok(!m.emailFilme2412({ ...base, frameUrl: null }).html.includes('<img'), 'sem quadro, sem imagem quebrada')
  // Sem filme para abrir, vale o e-mail de hoje.
  assert.equal(m.emailFilme2412({ ...base, videoId: null }), null)
  assert.equal(m.emailFilme2412({ ...base, videoId: '"><b>' }), null)

  // Os blocos de hoje saem do e-mail de hoje já montado: tudo depois do botão, sem o topo antigo.
  const linha = '<p>or <a href="x">download the file</a></p>'
  assert.equal(m.depoisDoBotaoDeHoje(`<div><h1>topo</h1><a href="y">Watch</a>${linha}<div>oferta</div><p>voto</p></div>`, linha), '<div>oferta</div><p>voto</p>')
  assert.equal(m.depoisDoBotaoDeHoje('<div><a>Watch</a><i>oferta</i></div>', ''), '<i>oferta</i>')
  assert.equal(m.depoisDoBotaoDeHoje('outra coisa', linha), null)
  assert.equal(m.emailFilme2412({ ...base, depois: null }), null, 'sem os blocos de hoje, vai o e-mail de hoje')

  assert.equal(await m.idDoEnvio(new Response('{"id":"49a3999c-0ce1-4ea6-ab68-afcd6dc2e794"}')), '49a3999c-0ce1-4ea6-ab68-afcd6dc2e794')
  for (const r of [new Response('nada'), new Response('{}'), null]) assert.equal(await m.idDoEnvio(r), null)

  // O clique: só "library" muda o destino; os e-mails já enviados seguem para a revelação.
  assert.equal(link.emailFilmeHref(APP, ID), `${APP}/api/email/filme-pronto?v=${ID}`)
  assert.equal(link.emailFilmeNaLibrary(ID), `/library?v=${ID}&utm_source=video_ready_email&utm_medium=email&utm_campaign=film_ready`)
  assert.deepEqual(['library', 'https://mau.test', '', null].map(link.emailFilmeParaValido), ['library', null, null, null])
  const { NextRequest } = { NextRequest: class { constructor(u) { this.nextUrl = new URL(u); this.headers = new Headers({ 'user-agent': 'Mozilla/5.0' }) } } }
  for (const logado of [true, false]) {
    const eventos = []
    const rota = carrega(a.clique, {
      'next/server': { NextRequest, NextResponse: { redirect: u => String(u) } }, 'next/headers': { cookies: () => ({ get: () => undefined }) },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: logado ? { id: 'u' } : null } }) } }) },
      '@/lib/serverEvents': { writeServerEvent: async x => eventos.push(x) }, '@/lib/authRedirect': carrega(le('lib/authRedirect.ts')), '@/lib/growth/emailFilmePronto': link,
    })
    const abre = async q => rota.GET(new NextRequest(`${APP}/api/email/filme-pronto?${q}`))
    const destino = async q => { const u = new URL(await abre(q)); return logado ? u.pathname + u.search : (assert.equal(u.pathname, '/login'), u.searchParams.get('redirect')) }
    assert.equal(await destino(`v=${ID}&to=library`), link.emailFilmeNaLibrary(ID), 'com ou sem login, o filme não se perde')
    assert.deepEqual([eventos[0].metadata.to, eventos[0].metadata.reveal, eventos[0].metadata.video_id], ['library', false, ID])
    assert.ok((await destino(`v=${ID}`)).startsWith('/studio/film-ready?v='))
    assert.equal(eventos[1].metadata.reveal, true)
  }

  // A rota de entrega: o e-mail de hoje intacto, os mesmos blocos no novo, e o id do envio guardado.
  assert.doesNotMatch(modelo(a.rota), /\+25 credits|theresanaiforthat/i)
  assert.equal(createHash('sha256').update(modelo(semCreditoVitrine2612(a.rota, 'app/api/compose/status/[renderId]/route.ts'))).digest('hex'), HOJE) // KINEO-CREDITO-VITRINE-2612 — o presente por opinião pela regra da conta; a carta que sai é provada em test-credito-vitrine-2612
  assert.match(a.rota, /const novo2412 = emailFilme2412Ligado\(user\.email\) \? emailFilme2412\(\{[\s\S]{0,420}frameUrl: finalThumbUrl[\s\S]{0,120}depois: depoisDoBotaoDeHoje\(html, filmeBotao\.secondaryHtml\)/)
  assert.match(a.rota, /from: FROM_EMAIL,\n\s+to: \[user\.email\],\n\s+\.\.\.\(novo2412 \?\? \{ subject: '⚡ Your Short is ready to download!', html \}\),\n/)
  assert.match(a.rota, /resend_id: resendId,\n\s+video_id: shareVideoId,\n\s+email_version: chave \? VOLTA_EMAIL_3012 : novo2412 \? EMAIL_FILME_2412_VERSAO : null,/)
  // O cron: as duas reservas, com o de hoje quando desligado.
  assert.match(a.cron, /if \(!emailFilme2412Ligado\(email\)\) return null/)
  assert.equal(a.cron.split('{ db: admin, renderId }, novo2412)').length, 3)
  assert.match(a.cron, /subject: novo\?\.mail\?\.subject \?\? subject,\n\s+text: \(novo\?\.mail\?\.text \?\? text\) \+ emailFooterText\(userId\),\n\s+html: novo\?\.mail\?\.html \?\? html,/)
  assert.equal(a.cron.split("= await sendEmail(email, userId, 'Your video is ready 🎬', readyText(").length, 3)
  assert.equal(a.cron.split('resend_id: novo2412.resendId ?? null, email_version: novo2412.mail ?').length, 3)
  assert.equal(a.cron.split('final_video_url, thumbnail_url, title').length, 3)
  // A leitura de entrega só conta.
  assert.match(a.painel, /if \(!user \|\| !isAdminEmail\(user\.email\)\) return reply\(null, 403\)/)
  assert.doesNotMatch(a.painel, /\.(insert|update|upsert|delete)\(|method:/)
}

await confere(F)
const troca = (f, de, para) => a => { assert.ok(a[f].includes(de), de); return { ...a, [f]: a[f].replace(de, () => para) } }
const estraga = [
  ['desligado sem querer', troca('novo', "EmailFilme2412Modo = 'all'\n", "EmailFilme2412Modo = 'off'\n")],
  ['a casa vira todo mundo', troca('novo', "(modo === 'internal' && contaDaCasaExata(email))", "modo === 'internal'")],
  ['assunto sem o nome', troca('novo', 'const subject = nome ? `Your film is ready: ${nome}`', 'const subject = nome ? `Your film is ready`')],
  ['título da pessoa sem escapar', troca('novo', "color:#eef1f3;\">${html(titulo)}</h1>", "color:#eef1f3;\">${titulo}</h1>")],
  ['endereço qualquer', troca('novo', '/^https:\\/\\/[^\\s"\'<>]+$/.test(raw)', 'true')],
  ['some a oferta de hoje', troca('novo', '${input.depois}', '')],
  ['sem filme, link quebrado', troca('novo', '!videoIdValido(input.videoId) || ', '')],
  ['destino de fora', troca('link', "return raw === 'library' ? 'library' : null", 'return raw as EmailFilmePara')],
  ['a Library sem o filme', troca('link', 'new URLSearchParams({ v: videoId, utm_source: EMAIL_FILME_UTM_SOURCE, utm_medium: \'email\', utm_campaign: \'film_ready\' }).toString()}`\n}\n\n/** O link', 'new URLSearchParams({ utm_source: EMAIL_FILME_UTM_SOURCE }).toString()}`\n}\n\n/** O link')],
  ['sem login perde o filme', troca('clique', 'encodeURIComponent(destino)', "encodeURIComponent('/library')")],
  ['o e-mail de hoje mudou', troca('rota', 'Your Short is ready! ⚡</h1>', 'Your film is ready</h1>')],
  ['o bloco de hoje mudou', troca('rota', '+25 credits', '+30 credits')],
  ['o novo vai para todos na rota', troca('rota', 'emailFilme2412Ligado(user.email) ?', 'true ?')],
  ['o novo vai para todos no cron', troca('cron', 'if (!emailFilme2412Ligado(email)) return null', '')],
  ['a entrega deixa de ser guardada', troca('rota', 'resend_id: resendId', 'resend_id: null')],
  ['qualquer conta lê o painel', troca('painel', '|| !isAdminEmail(user.email)', '')],
]
for (const [nome, f] of estraga) await assert.rejects(async () => confere(f(F)), undefined, `não pegou: ${nome}`)
console.log(`E-mail de filme pronto: desligado e igual ao de hoje; ligado, abre o próprio filme · ${estraga.length} defeitos plantados e pegos.`)
