const net = require('node:net')
net.Socket.prototype.connect = () => { throw Error('OFFLINE_FIXTURE') }
globalThis.fetch=async()=>{throw Error('OFFLINE_FIXTURE')}
for (const m of ['log','error','warn']) {
  const orig=console[m].bind(console)
  console[m]=(...args)=>{
    const label = args.filter(a=>typeof a==='string').join(' ')
    if (/✗|✖|❌|FALH|\bFAIL|not ok|AssertionError|Error:/.test(label)&&!/^\s*(✓|✔|ok\b|PASS|\[ok\]|OK\b)/.test(label)) {
      orig('CHECK_AT',new Error().stack.split('\n').filter(l=>l.includes(process.env.CHECK_FILE+':')).map(l=>l.match(/:(\d+):\d+\)?$/)?.[1]).filter(Boolean).slice(0,4).join('/'))
    }
    return orig(...args)
  }
}
