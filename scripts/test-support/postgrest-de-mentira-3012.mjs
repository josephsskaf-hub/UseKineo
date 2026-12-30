// ASSINANTE-VOLTA-3012 — um PostgREST de mentira, em memória, com o que derruba rota de verdade: no máximo 1.000 linhas por resposta, chave primária, coluna que não existe,
// comparação com nulo que nunca é verdadeira, filtro em campo de JSON e lista grande demais no endereço. Só para teste.
import { randomUUID } from 'node:crypto'

/** As colunas que cada tabela tem no banco (só as que estas rotas podem tocar). Pedir outra é erro, como lá. */
const COLUNAS = {
  profiles: 'id name plan created_at email is_pro stripe_customer_id stripe_subscription_id video_credits reminder_sent_at paddle_subscription_id signup_country activation_nudge_sent_at video_rescue_sent_at paypal_subscription_id has_paid last_country signup_utm_source email_opted_out cap_hit_sent_at video_ready_sent_at credits_back_sent_at post_nudge_sent_at trial_status trial_ends_at stalled_rescue_sent_at dodo_subscription_id credit_rule',
  events: 'id user_id name metadata path session_id created_at',
  videos: 'id user_id title video_url thumbnail_url platform duration quality_mode credits_used topic script hashtags status created_at updated_at render_id final_video_url prompt duration_seconds thumb_url enhanced_url published_at published_via engine_used',
  apple_subscriptions: 'environment original_transaction_id user_id product_id plan yearly status expires_at grace_until',
  quality_receipts_2712: 'video_id user_id render_id credits returned_at',
  credit_debits: 'render_id user_id kind amount created_at refunded_at credit_rule',
  email_send_log: 'id sent_at kind priority user_id ok http_status yielded detail',
  checkout_abandoned: 'id user_id recovery_sent_at',
  trial_emails_log: 'user_id email_kind sent_at',
}
const CHAVE = { quality_receipts_2712: ['video_id'], credit_debits: ['render_id'], apple_subscriptions: ['environment', 'original_transaction_id'], trial_emails_log: ['user_id', 'email_kind'] }
const TETO = 1000, LISTA_MAXIMA = 500

const raiz = (coluna) => coluna.split('->')[0]
function valor(linha, coluna) {
  if (!coluna.includes('->')) return linha[coluna] ?? null
  const partes = coluna.split(/->>?/), texto = /->>[^>]*$/.test(coluna)
  let v = linha[partes[0]]
  for (const p of partes.slice(1)) v = v == null ? null : v[p]
  return v == null ? null : texto ? (typeof v === 'string' ? v : JSON.stringify(v)) : v
}
const data = (v) => (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) ? Date.parse(v) : v)
const comparavel = (a, b) => { const x = data(a), y = data(b); return typeof x === typeof y ? [x, y] : [String(a), String(b)] }
function confere(linha, coluna, op, alvo) {
  const v = valor(linha, coluna)
  if (op === 'is') return alvo === null || alvo === 'null' ? v === null : v === (alvo === true || alvo === 'true')
  if (v === null) return false
  if (op === 'eq' || op === 'neq') { const [a, b] = comparavel(v, alvo); return (a === b || String(v) === String(alvo)) === (op === 'eq') }
  if (op === 'in') return alvo.some((x) => String(x) === String(v))
  if (op === 'like') return new RegExp('^' + String(alvo).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*') + '$').test(String(v))
  const [a, b] = comparavel(v, alvo)
  if (op === 'gt') return a > b
  if (op === 'gte') return a >= b
  if (op === 'lt') return a < b
  if (op === 'lte') return a <= b
  throw new Error('operador que o teste não conhece: ' + op)
}

export class BancoDeMentira3012 {
  /** `agora` = o relógio do teste: é a hora que o banco põe em created_at. */
  constructor(agora = () => Date.now()) { this.agora = agora; this.t = Object.fromEntries(Object.keys(COLUNAS).map((k) => [k, []])); this.escritas = []; this.leituras = []; this.falha = () => null; this.trancadas = new Set() }
  auth = { admin: { getUserById: async (id) => ({ data: { user: { id, banned_until: this.trancadas.has(id) ? '2099-01-01T00:00:00Z' : null } }, error: null }) } }
  from(tabela) {
    const eu = this, colunas = COLUNAS[tabela]?.split(' ')
    if (!colunas) throw new Error('tabela que o teste não conhece: ' + tabela)
    const filtros = [], usadas = [], ordem = []
    let acao = 'select', dados = null, pedidas = null, faixa = null, corte = null, um = false, exige = false, conta = false, so = false
    const usa = (c) => { usadas.push(raiz(c)) }
    const roda = async () => {
      await null // a resposta nunca vem no mesmo instante: é o que deixa duas rodadas se cruzarem
      const erro = eu.falha({ tabela, acao, dados })
      if (erro === 'lanca') throw new TypeError('fetch failed')
      if (erro) return { data: null, error: { message: 'down', ...erro }, count: null }
      const falta = [...usadas, ...(pedidas ?? [])].find((c) => c !== '*' && !colunas.includes(c))
      if (falta) return { data: null, error: { code: '42703', message: `column ${tabela}.${falta} does not exist` }, count: null }
      const passa = (l) => filtros.every((f) => f(l)), linhas = eu.t[tabela]
      const mostra = (l) => (!pedidas || pedidas.includes('*') ? structuredClone(l) : Object.fromEntries(pedidas.map((c) => [c, structuredClone(l[c] ?? null)])))
      const sai = (ls) => {
        if (um) return ls.length > 1 || (exige && ls.length === 0) ? { data: null, error: { code: 'PGRST116', message: `${ls.length} rows` } } : { data: ls[0] ? mostra(ls[0]) : null, error: null }
        return { data: so ? null : ls.map(mostra), error: null }
      }
      if (acao === 'select') {
        eu.leituras.push(tabela)
        let ls = linhas.filter(passa)
        const total = ls.length
        for (const [c, sobe] of [...ordem].reverse()) ls = [...ls].sort((a, b) => { const [x, y] = [data(valor(a, c)), data(valor(b, c))]; return (x === y ? 0 : x === null ? 1 : y === null ? -1 : x < y ? -1 : 1) * (sobe ? 1 : -1) })
        if (faixa) ls = ls.slice(faixa[0], faixa[1] + 1)
        if (corte !== null) ls = ls.slice(0, corte)
        return { ...sai(ls.slice(0, TETO)), count: conta ? total : null }
      }
      if (acao === 'insert') {
        const novas = (Array.isArray(dados) ? dados : [dados]).map((d) => ({ ...(colunas.includes('id') && tabela !== 'email_send_log' ? { id: randomUUID() } : {}), ...(colunas.includes('created_at') ? { created_at: new Date(eu.agora()).toISOString() } : {}), ...(tabela === 'email_send_log' ? { id: linhas.length + 1, sent_at: new Date(eu.agora()).toISOString() } : {}), ...structuredClone(d) }))
        const estranha = novas.flatMap(Object.keys).find((c) => !colunas.includes(c))
        if (estranha) return { data: null, error: { code: 'PGRST204', message: 'column ' + estranha }, count: null }
        const chave = CHAVE[tabela] ?? ['id']
        if (novas.some((n) => linhas.some((l) => chave.every((c) => l[c] === n[c])))) return { data: null, error: { code: '23505', message: 'duplicate key value' }, count: null }
        linhas.push(...novas)
        eu.escritas.push({ tabela, acao, linhas: structuredClone(novas) })
        return { ...(pedidas ? sai(novas) : { data: null, error: null }), count: null }
      }
      const alvo = linhas.filter(passa)
      if (acao === 'update') for (const l of alvo) Object.assign(l, structuredClone(dados))
      else eu.t[tabela] = linhas.filter((l) => !alvo.includes(l))
      if (alvo.length) eu.escritas.push({ tabela, acao, linhas: structuredClone(alvo) })
      return { ...(pedidas ? sai(alvo) : { data: null, error: null }), count: null }
    }
    const filtro = (op) => (c, v) => { usa(c); if (op === 'in' && v.length > LISTA_MAXIMA) throw new Error(`lista de ${v.length} valores no endereço: o servidor recusa`); filtros.push((l) => confere(l, c, op, v)); return q }
    const q = {
      select(c = '*', o = {}) { pedidas = c.split(',').map((x) => x.trim()); conta = o.count === 'exact'; so = o.head === true; return q },
      insert(d) { acao = 'insert'; dados = d; return q }, update(d) { acao = 'update'; dados = d; return q }, delete() { acao = 'delete'; return q },
      eq: filtro('eq'), neq: filtro('neq'), in: filtro('in'), gt: filtro('gt'), gte: filtro('gte'), lt: filtro('lt'), lte: filtro('lte'), is: filtro('is'), like: filtro('like'),
      not(c, op, v) { usa(c); filtros.push((l) => (op !== 'is' && valor(l, c) === null ? false : !confere(l, c, op, v))); return q },
      contains(c, o) { usa(c); filtros.push((l) => Object.entries(o).every(([k, v]) => l[c]?.[k] === v)); return q },
      or(s) { const partes = s.split(',').map((p) => { const [c, ...r] = p.split('.'); usa(c); const nega = r[0] === 'not'; if (nega) r.shift(); const [op, ...v] = r; return (l) => (nega && op !== 'is' && valor(l, c) === null ? false : confere(l, c, op, v.join('.')) !== nega) }); filtros.push((l) => partes.some((f) => f(l))); return q },
      order(c, o = {}) { usa(c); ordem.push([c, o.ascending !== false]); return q },
      range(a, b) { faixa = [a, b]; return q }, limit(n) { corte = n; return q },
      maybeSingle() { um = true; return q }, single() { um = exige = true; return q },
      then(ok, ko) { return roda().then(ok, ko) },
    }
    return q
  }
}

/** A Resend de mentira: guarda cada chave de idempotência por 24 h e, repetida, devolve a mesma resposta sem mandar de novo. `responde` decide o desfecho de cada pedido. */
export class ResendDeMentira3012 {
  constructor(agora = () => Date.now()) { this.agora = agora; this.pedidos = []; this.entregues = []; this.chaves = new Map(); this.responde = () => 'ok' }
  async envia(init) {
    await null
    const corpo = JSON.parse(init.body), chave = init.headers['Idempotency-Key'] ?? null, antes = chave ? this.chaves.get(chave) : null
    this.pedidos.push({ corpo, chave, headers: init.headers, em: this.agora() })
    if (antes && this.agora() - antes.em < 24 * 3600_000) return antes.corpo === init.body ? { ok: true, status: 200, json: async () => ({ id: antes.id }) } : { ok: false, status: 409, json: async () => ({ name: 'invalid_idempotent_request' }) }
    const desfecho = this.responde({ corpo, chave })
    if (desfecho === 'lanca') throw new TypeError('fetch failed')
    if (typeof desfecho === 'number') return { ok: false, status: desfecho, json: async () => ({ name: 'error' }) }
    const id = randomUUID()
    this.entregues.push({ id, ...corpo, chave })
    if (chave) this.chaves.set(chave, { em: this.agora(), corpo: init.body, id })
    if (desfecho === 'entrega_e_lanca') throw new TypeError('timeout') // saiu, e a resposta se perdeu no caminho
    return { ok: true, status: 200, json: async () => ({ id }) }
  }
}
