// A ponte https entre o iPhone simulado e o site montado: o nome do site e o do banco chegam aqui, com a pessoa já dentro, e a página aperta sozinha o botão "Switch to Studio". sudo node ponte.mjs <pasta dos certificados> <registro>
import fs from 'node:fs'
import http from 'node:http'
import https from 'node:https'
const [, , certs, registro] = process.argv, b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), daqui = Math.floor(Date.now() / 1000) + 86400 * 7, U = '11111111-1111-4111-8111-111111111111'
const sessao = { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: U, role: 'authenticated', aud: 'authenticated', exp: daqui, email: 'cliente@exemplo.test' })}.x`, token_type: 'bearer', expires_in: 604800, expires_at: daqui, refresh_token: 'r', user: { id: U, aud: 'authenticated', role: 'authenticated', email: 'cliente@exemplo.test', app_metadata: {}, user_metadata: {} } }
const NOME = 'sb-banco-auth-token', VALOR = 'base64-' + b64(sessao), aperta = `<script>(function(){var n=0,t=setInterval(function(){var b=[].slice.call(document.querySelectorAll('button')).filter(function(x){return /^Switch to Studio$/.test((x.innerText||'').trim())&&x.offsetParent})[0];if(!b||document.readyState!=='complete'){if(++n>120)clearInterval(t);return}clearInterval(t);setTimeout(function(){b.scrollIntoView({block:'center'});setTimeout(function(){b.click()},1500)},3000)},500)})()</script>`
https.createServer({ key: fs.readFileSync(certs + '/k.pem'), cert: fs.readFileSync(certs + '/cheia.pem') }, (req, res) => {
  const banco = /^banco\./.test(req.headers.host ?? ''), pagina = !banco && req.url.split('?')[0] === '/pricing' && !req.headers.rsc, cookie = String(req.headers.cookie ?? ''); fs.appendFileSync(registro, `${req.method} ${req.headers.host}${req.url.slice(0, 120)}\n`)
  const q = http.request({ host: '127.0.0.1', port: banco ? 54321 : 3000, path: req.url, method: req.method, headers: { ...req.headers, 'accept-encoding': 'identity', ...(banco ? {} : { cookie: cookie.includes(NOME) ? cookie : [cookie, `${NOME}=${VALOR}`].filter(Boolean).join('; '), 'x-forwarded-proto': 'https', 'x-forwarded-host': 'www.usekineo.com', 'x-vercel-ip-country': 'US' }) } }, (r) => {
    const h = { ...r.headers }; for (const k of ['content-security-policy', 'strict-transport-security']) delete h[k]
    if (!pagina) { res.writeHead(r.statusCode, h); return r.pipe(res) }
    let t = ''; r.setEncoding('utf8'); r.on('data', (d) => (t += d)); r.on('end', () => { for (const k of ['content-length', 'transfer-encoding', 'content-encoding']) delete h[k]; h['set-cookie'] = [].concat(h['set-cookie'] ?? [], `${NOME}=${VALOR}; Path=/; Secure; SameSite=Lax`); res.writeHead(r.statusCode, h); res.end(t.includes('</body>') ? t.replace('</body>', () => aperta + '</body>') : t + aperta) })
  }); q.on('error', (e) => { res.writeHead(502); res.end(String(e)) }); req.pipe(q)
}).listen(443, () => console.log('ponte pronta'))
