// O pedaço do PostgREST que a fila da temporada usa, em memória, com as funções da migração (a de verdade é provada num Postgres).
export class Banco {
  t = { season_orders: [], season_runs: [], credit_debits: [], events: [], videos: [], profiles: [] }; ilegivel = new Set(); faltando = new Set(); escritas = 0
  from(nome) {
    const eu = this, filtros = []; let acao = 'select', dados = null, ordem = [], corte = null, um = false
    const linhas = () => { let l = eu.t[nome].filter(x => filtros.every(f => f(x))); for (const [c, asc, nulo] of [...ordem].reverse()) l = [...l].sort((a, b) => (a[c] == null ? (nulo ? -1 : 1) : b[c] == null ? (nulo ? 1 : -1) : a[c] < b[c] ? -1 : a[c] > b[c] ? 1 : 0) * (asc ? 1 : -1)); return corte ? l.slice(corte[0], corte[1] + 1) : l }
    const valor = (x, c) => c.includes('->>') ? x[c.split('->>')[0]]?.[c.split('->>')[1]] : x[c]
    const roda = () => {
      if (eu.faltando.has(nome)) return { data: null, error: { code: '42P01', message: 'missing' } }
      if (acao === 'select') { if (eu.ilegivel.has(nome)) return { data: null, error: { message: 'down' } }; const l = linhas().map(x => ({ ...x })); return { data: um ? l[0] ?? null : l, error: null } }
      eu.escritas++
      if (acao === 'insert') { const x = { ...dados }; eu.t[nome].push(x); return { data: um ? { ...x } : [{ ...x }], error: null } }
      const l = eu.t[nome].filter(x => filtros.every(f => f(x))); for (const x of l) Object.assign(x, dados); return { data: l.map(x => ({ id: x.id })), error: null }
    }
    const q = { select() { return q }, insert(d) { acao = 'insert'; dados = d; return q }, update(d) { acao = 'update'; dados = d; return q }, eq(c, v) { filtros.push(x => valor(x, c) === v); return q }, in(c, v) { filtros.push(x => v.includes(valor(x, c))); return q }, gt(c, v) { filtros.push(x => valor(x, c) > v); return q },
      or(s) { const ate = /lte\.(.+)$/.exec(s)[1]; filtros.push(x => x.next_run_at == null || x.next_run_at <= ate); return q }, order(c, o = {}) { ordem.push([c, o.ascending !== false, o.nullsFirst]); return q }, limit(n) { corte = [0, n - 1]; return q }, range(a, b) { corte = [a, b]; return q }, maybeSingle() { um = true; return q }, then(ok, ko) { return Promise.resolve(roda()).then(ok, ko) } }
    return q
  }
  VIVAS = ['pending', 'dispatched', 'parked', 'stuck']; n = 0
  async rpc(nome, a) {
    if (this.ilegivel.has(nome)) return { data: null, error: { message: 'down' } }
    this.escritas++; const erro = m => ({ data: null, error: { message: m } }), R = this.t.season_runs, r = R.find(x => x.id === a.p_run), o = this.t.season_orders.find(x => x.id === (a.p_order ?? r?.order_id))
    if (nome === 'season_open_run_2612') { const eps = R.filter(x => x.order_id === o.id && x.episode === a.p_episode), pronto = eps.find(x => x.status === 'delivered'), take = !pronto ? 1 : pronto.take === 1 && pronto.remake_requested_at ? 2 : null
      if (o.status !== 'active') return erro('season_order_not_active'); if (a.p_episode < 1 || a.p_episode > o.episodes_open) return erro('season_episode_out_of_order'); if (!take || eps.some(x => this.VIVAS.includes(x.status))) return erro('season_episode_busy'); if (eps.filter(x => x.take === take && x.status === 'failed').length >= 3) return erro('season_attempts_exhausted: 1')
      if (R.filter(x => x.order_id === o.id && x.status === 'failed' && x.reserve === 'charged').length > o.losses_max) return erro('season_losses_exhausted: 1'); const id = `30000000-0000-4000-8000-${String(++this.n).padStart(12, '0')}`
      const x = { id, order_id: o.id, user_id: o.user_id, episode: a.p_episode, take, attempt: 1 + Math.max(0, ...eps.map(y => y.attempt)), status: 'pending', generation_id: 'serie-season-' + id, resume_generation_id: null, reserve: 'reserved', credits: o.credits_per_episode, charge_ref: null, script: null, render_id: null, video_id: null, remake_requested_at: null, error: null, started_at: new Date(this.agora()).toISOString(), dispatched_at: null, parked_at: null }; R.push(x); return { data: { ...x }, error: null } }
    if (nome === 'season_charge_run_2612') { if (r.reserve === 'charged' && r.charge_ref === a.p_render) return { data: 0, error: null }; if (r.reserve !== 'reserved') return erro('season_run_not_chargeable'); r.reserve = 'charged'; r.charge_ref = a.p_render; this.t.credit_debits.push({ render_id: a.p_render, user_id: a.p_user, refunded_at: null }); return { data: 0, error: null } }
    if (nome === 'season_close_run_2612') { if (!this.VIVAS.includes(r.status) || (r.reserve === 'charged' && !(a.p_lost && r.status === 'stuck'))) return { data: false, error: null }; Object.assign(r, { status: 'failed', error: a.p_error, reserve: r.reserve === 'reserved' ? 'released' : r.reserve }); const eps = R.filter(x => x.order_id === o.id && x.episode === r.episode), pr = eps.find(x => x.status === 'delivered'); if (r.take === 2 && eps.filter(x => x.take === 2 && x.status === 'failed').length >= 3 && pr) { pr.remake_requested_at = null; o.remakes_used--; if (o.episodes_delivered >= o.episodes_total) { o.status = 'completed'; o.next_run_at = null } } return { data: true, error: null } }
    if (nome === 'season_deliver_run_2612') { if (r.reserve !== 'charged') return erro('season_run_not_charged'); if (r.take === 2) Object.assign(R.find(x => x.order_id === o.id && x.episode === r.episode && x.status === 'delivered'), { status: 'replaced', remake_requested_at: null }); Object.assign(r, { status: 'delivered', video_id: a.p_video, error: null }); const n = R.filter(x => x.order_id === o.id && x.status === 'delivered').length; o.episodes_delivered = n; if (!o.face_video_id && r.episode === 1) { o.face_video_id = a.p_video; o.face_owner_id = r.user_id } if (n >= o.episodes_total) o.status = 'completed'; o.next_run_at = n >= o.episodes_total ? null : new Date(this.agora()).toISOString(); return { data: n, error: null } }
    return erro('no function ' + nome)
  }
  agora = () => Date.now()
}
