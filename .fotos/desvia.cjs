// carregado antes do site (NODE_OPTIONS --require): o que iria para api.stripe.com vai para a Stripe de mentira. Outros endereços da Stripe são recusados.
const https = require('node:https'), http = require('node:http'), de = https.request
https.request = function (o, ...resto) {
  const host = String((typeof o === 'string' ? new URL(o).host : o?.host ?? o?.hostname) ?? '')
  if (host === 'api.stripe.com') { const r = http.request({ ...o, host: '127.0.0.1', hostname: '127.0.0.1', port: 54322, protocol: 'http:', agent: undefined }, ...resto); r.on('socket', (s) => s.on('connect', () => s.emit('secureConnect'))); return r } // a biblioteca da Stripe só escreve depois deste sinal
  if (/stripe\.com$/.test(host)) throw new Error('sem rede para ' + host)
  return de.call(this, o, ...resto)
}
