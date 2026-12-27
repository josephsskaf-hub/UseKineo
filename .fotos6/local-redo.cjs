// Pré-carregar só no Next de prova, depois da montagem. Recusar conexões TCP de saída fora do loopback.
const net = require('node:net')
const connect = net.Socket.prototype.connect
net.Socket.prototype.connect = function (...args) {
  const first = Array.isArray(args[0]) ? args[0][0] : args[0]
  const target = typeof first === 'number' ? { host: typeof args[1] === 'string' ? args[1] : 'localhost' } : first
  if (target && typeof target === 'object' && !target.path &&
      !['127.0.0.1', '::1', 'localhost'].includes(target.host || target.hostname || 'localhost')) {
    throw new Error('A prova local recusou uma conexão externa')
  }
  return connect.apply(this, args)
}
