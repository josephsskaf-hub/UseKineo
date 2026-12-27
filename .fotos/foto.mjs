// Fotos do site de verdade, montado, com a pessoa dentro e a pergunta do navegador aberta. node foto.mjs <pasta de saída>
import { execFileSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import https from 'node:https'
import os from 'node:os'
import path from 'node:path'
const saida = process.argv[2], SITE = 'https://www.usekineo.com', dorme = (ms) => new Promise((r) => setTimeout(r, ms)), relato = []; fs.mkdirSync(saida, { recursive: true })
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), daqui = Math.floor(Date.now() / 1000) + 86400 * 7, U = '11111111-1111-4111-8111-111111111111'
const sessao = { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: U, role: 'authenticated', aud: 'authenticated', exp: daqui, email: 'cliente@exemplo.test' })}.x`, token_type: 'bearer', expires_in: 604800, expires_at: daqui, refresh_token: 'r', user: { id: U, aud: 'authenticated', role: 'authenticated', email: 'cliente@exemplo.test', app_metadata: {}, user_metadata: {} } }
const CENAS = [
  { nome: 'planos-1920-usou-75-de-150', w: 1920, h: 1080, escala: 1, pessoa: { usou: 75, dias: 20 }, confirma: true },
  { nome: 'planos-1920-usou-tudo', w: 1920, h: 1080, escala: 1, pessoa: { usou: 150, dias: 20 } },
  { nome: 'planos-390-usou-75-de-150', w: 390, h: 844, escala: 2, pessoa: { usou: 75, dias: 20 }, confirma: true },
  { nome: 'planos-390-usou-tudo', w: 390, h: 844, escala: 2, pessoa: { usou: 150, dias: 20 } },
  { nome: 'planos-1920-mais-creditos-que-dias', w: 1920, h: 1080, escala: 1, pessoa: { usou: 30, dias: 15 } },
]
// o navegador fala https com o nome do site, e este intermediário entrega ao site montado aqui dentro
const chaves = fs.mkdtempSync(path.join(os.tmpdir(), 'tls-')); execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', chaves + '/k.pem', '-out', chaves + '/c.pem', '-days', '2', '-subj', '/CN=www.usekineo.com'], { stdio: 'ignore' })
const intermedio = https.createServer({ key: fs.readFileSync(chaves + '/k.pem'), cert: fs.readFileSync(chaves + '/c.pem') }, (req, res) => { const q = http.request({ host: '127.0.0.1', port: 3000, path: req.url, method: req.method, headers: { ...req.headers, 'x-forwarded-proto': 'https', 'x-forwarded-host': 'www.usekineo.com', 'x-vercel-ip-country': 'US' } }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res) }); q.on('error', (e) => { res.writeHead(502); res.end(String(e)) }); req.pipe(q) }).listen(3443)
for (const [i, c] of CENAS.entries()) {
  await fetch('http://127.0.0.1:54321/__pessoa', { method: 'POST', body: JSON.stringify(c.pessoa) })
  const tela = ':' + (90 + i), porta = 9400 + i, X = spawn('Xvfb', [tela, '-screen', '0', `${c.w * c.escala}x${c.h * c.escala}x24`, '-nolisten', 'tcp'], { stdio: 'ignore' }); await dorme(1200)
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'foto-')), G = spawn('google-chrome', ['--no-first-run', '--no-default-browser-check', '--user-data-dir=' + perfil, '--remote-debugging-port=' + porta, '--remote-allow-origins=*', '--window-position=0,0', `--window-size=${c.w},${c.h}`, '--force-device-scale-factor=' + c.escala, '--host-resolver-rules=MAP www.usekineo.com:443 127.0.0.1:3443', '--ignore-certificate-errors', '--test-type', '--disable-features=LocalNetworkAccessChecks,Translate', '--lang=en-US', '--kiosk', '--password-store=basic', '--no-sandbox', 'about:blank'], { env: { ...process.env, DISPLAY: tela, LANG: 'en_US.UTF-8' }, stdio: 'ignore' })
  const r = { cena: c.nome }; relato.push(r)
  try {
    let alvo; for (let k = 0; k < 60 && !alvo; k++) { await dorme(500); try { alvo = (await (await fetch(`http://127.0.0.1:${porta}/json`)).json()).find((t) => t.type === 'page') } catch {} }
    const ws = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise((ok) => (ws.onopen = ok)); let n = 0, pergunta = null; const esp = new Map(), erros = []
    ws.onmessage = (m) => { const j = JSON.parse(m.data); if (j.id) { esp.get(j.id)?.(j.result ?? j); return } if (j.method === 'Page.javascriptDialogOpening') pergunta = j.params.message; if (j.method === 'Runtime.exceptionThrown') erros.push(String(j.params.exceptionDetails.exception?.description ?? j.params.exceptionDetails.text).slice(0, 200)) }
    const cmd = (method, params = {}) => new Promise((ok) => { const id = ++n; esp.set(id, ok); ws.send(JSON.stringify({ id, method, params })) }), av = async (e) => (await cmd('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.value
    await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Network.enable'); await cmd('Network.setCookie', { name: 'sb-127-auth-token', value: 'base64-' + b64(sessao), url: SITE, path: '/' })
    if (c.w < 700) { await cmd('Emulation.setDeviceMetricsOverride', { width: c.w, height: c.h, deviceScaleFactor: c.escala, mobile: true }); await cmd('Emulation.setTouchEmulationEnabled', { enabled: true }) }
    await cmd('Page.navigate', { url: SITE + '/pricing' }); const BOTAO = `[...document.querySelectorAll('button')].find((b) => /^Switch to Studio$/.test((b.innerText || '').trim()) && b.offsetParent)`
    let ok = false; for (let k = 0; k < 90 && !ok; k++) { await dorme(500); ok = await av(`!!(${BOTAO}) && document.readyState === 'complete'`) } r.botao = !!ok; if (!ok) { r.texto = String(await av('document.body.innerText.slice(0, 1500)')); r.endereco = await av('location.href') }
    await dorme(2500); r.larguras = await av('[innerWidth, document.documentElement.scrollWidth, devicePixelRatio].join()'); await av(`(${BOTAO})?.scrollIntoView({ block: 'center' })`); await dorme(1500)
    const antes = await cmd('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(saida, c.nome + '-antes.png'), Buffer.from(antes.data, 'base64'))
    await av(`setTimeout(() => (${BOTAO})?.click(), 200), 1`); for (let k = 0; k < 40 && !pergunta; k++) await dorme(500); await dorme(1500); r.pergunta = pergunta
    execFileSync('import', ['-display', tela, '-window', 'root', path.join(saida, c.nome + '.png')])
    await cmd('Page.handleJavaScriptDialog', { accept: !!c.confirma })
    if (c.confirma) { await dorme(6000); const e = await (await fetch('http://127.0.0.1:54321/__estado')).json(); r.depois = { plano: e.perfil.plan, creditos: e.perfil.video_credits, pagou: e.sub.latest_invoice.total, linhas: e.sub.latest_invoice.lines.data.map((l) => [l.type, l.amount]), esperando: e.esperando.length }; const d = await cmd('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(saida, c.nome + '-depois.png'), Buffer.from(d.data, 'base64')) }
    r.erros = erros.slice(0, 4); ws.close()
  } catch (e) { r.falhou = String(e?.stack ?? e).slice(0, 400) }
  G.kill('SIGKILL'); X.kill('SIGKILL'); await dorme(500)
}
fs.writeFileSync(path.join(saida, 'relato.json'), JSON.stringify(relato, null, 1)); console.log(JSON.stringify(relato, null, 1)); intermedio.close(); process.exit(0)
