// A virtual timer queue for offline loaders. Timers at the same deadline run in
// registration order. Flush promise callbacks before advancing to the next timer.
// The owner supplies the globals explicitly. Nothing patches the Node process.
export function virtualTimers(startMs = 0) {
  if (!Number.isFinite(startMs)) throw new TypeError('Invalid virtual time')
  const queue = new Map()
  let now = startMs, id = 0, running = false
  const globals = {
    Date: class extends Date {
      constructor(...args) { super(...(args.length ? args : [now])) }
      static now() { return now }
    },
    setTimeout(fn, ms = 0, ...args) {
      if (!Number.isFinite(ms) || ms < 0) throw new Error('Invalid virtual delay: ' + ms)
      queue.set(++id, { at: now + ms, invoke: () => fn(...args) })
      return id
    },
    clearTimeout(handle) { queue.delete(handle) },
  }
  async function run(start) {
    if (running) throw new Error('Use a separate clock for concurrent tests')
    running = true
    try {
      let finished = false, error, failed = false, result
      Promise.resolve(start()).then(value => { result = value; finished = true }, e => {
        error = e
        failed = finished = true
      })
      for (let steps = 0; ; steps++) {
        await new Promise(resolve => setImmediate(resolve))
        if (finished) {
          if (failed) throw error
          return result
        }
        if (!queue.size || steps >= 1000) throw new Error('Virtual clock stalled after ' + steps + ' steps')
        let next
        for (const [key, timer] of queue) {
          if (!next || timer.at < next.at) next = { ...timer, key }
        }
        queue.delete(next.key)
        now = next.at
        next.invoke()
      }
    } finally {
      queue.clear()
      running = false
    }
  }
  return { globals, run }
}
