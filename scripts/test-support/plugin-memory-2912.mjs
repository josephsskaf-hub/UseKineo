// Minimal PostgREST and ledger double. Interleave SQL commands, never the
// uniqueness check and the insert that it guards.
import assert from 'node:assert/strict'
import { setImmediate } from 'node:timers/promises'

export function pluginMemory() {
  const tables = { profiles: [], events: [], videos: [], mcp_studio_jobs: [], mcp_oauth_tokens: [], credit_debits: [] }
  const now = () => new Date(Date.now()).toISOString()
  let sequence = 0
  const read = (row, column) => {
    const [name, key] = column.split('->>')
    return key ? String(row[name]?.[key]) : row[name] ?? null
  }
  function from(table) {
    const rows = tables[table]
    assert.ok(rows, 'Unexpected table ' + table)
    const filters = []
    let fields, head, one, order, insert, update, remove, limit = Infinity
    const run = async () => {
      await setImmediate()
      let found
      if (insert) {
        if (insert.id && rows.some(row => row.id === insert.id)) return {error: {code:'23505',message:'duplicate id'}}
        if (table === 'mcp_studio_jobs' && rows.some(row => row.user_id === insert.user_id &&
            (row.generation_id === insert.generation_id || (insert.idempotency_key && row.idempotency_key === insert.idempotency_key)))) {
          return { error: { code: '23505', message: 'duplicate key' } }
        }
        const added = { id: 'row-' + sequence++, created_at: now(), ...structuredClone(insert) }
        rows.push(added)
        if (!fields) return { error: null }
        found = [added]
      } else found = rows.filter(row => filters.every(match => match(row)))
      if (head) return { count: found.length, error: null }
      if (order) found.sort((a, b) => String(b[order]).localeCompare(String(a[order])))
      found = found.slice(0, limit)
      if (update) found.forEach(r => Object.assign(r, structuredClone(update)))
      if (remove) found.forEach(r => rows.splice(rows.indexOf(r), 1))
      if (one && found.length > 1) return { data: null, error: { message: 'not unique' } }
      // Like PostgREST: a JSON field comes back under its own key.
      const result = found.map(row => fields ? Object.fromEntries(fields.map(k => [k.split('->>').pop(), read(row, k)])) : row)
      return { data: structuredClone(one ? result[0] ?? null : result), error: null }
    }
    return {
      select(columns, opts) { fields = columns.split(',').map(s => s.trim()); head = opts?.head; return this },
      eq(column, value) { filters.push(row => read(row, column) === value); return this },
      is(column, value) { return this.eq(column, value) },
      gte(column, value) { filters.push(row => read(row, column) >= value); return this },
      lt(column, value) { filters.push(row => read(row, column) < value); return this },
      like(column, value) {
        assert.equal(value, 'cinematic-%')
        filters.push(row => read(row, column)?.startsWith('cinematic-'))
        return this
      },
      in(column, values) { filters.push(row => values.includes(read(row, column))); return this },
      order(column) { order = column; return this },
      limit(n) { limit = n; return this },
      insert(value) { insert = value; return this },
      update(value) { update = value; return this },
      delete() { remove = true; return this },
      maybeSingle() { one = true; return this },
      single() { one = true; return this },
      then(ok, fail) { return run().then(ok, fail) },
    }
  }
  const profile = id => tables.profiles.find(r => r.id === id)
  const rpcCalls = []
  async function rpc(name, { p_render, p_cost, p_user }) {
    rpcCalls.push(name)
    const debit = tables.credit_debits.find(d => d.render_id === p_render)
    if (name === 'debit_video_credits_service') {
      const account = profile(p_user)
      if (!debit) {
        assert.ok(p_cost > 0 && account.video_credits >= p_cost)
        account.video_credits -= p_cost
        tables.credit_debits.push({ user_id: p_user, render_id: p_render, amount: p_cost, kind: 'video', created_at: now(), refunded_at: null })
      }
      return { data: account.video_credits, error: null }
    }
    assert.equal(name, 'refund_render_credits')
    if (!debit || debit.refunded_at) return { data: 0, error: null }
    debit.refunded_at = now()
    profile(debit.user_id).video_credits += debit.amount
    return { data: debit.amount, error: null }
  }
  return { db: { from, rpc, auth: { admin: { getUserById: async id => ({ data: { user: { id } }, error: null }) } } }, tables, rpcCalls, profile, now, events: [], posts: [], user: null }
}
