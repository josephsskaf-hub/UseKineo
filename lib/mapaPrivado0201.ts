import { createClient } from '@supabase/supabase-js'
import { assinar0712, conferirAssinatura0712 } from './copiaLimpa0712'
import { dentroDoPrazo0201, lerMapa0201, trechosMapa0201, type Mapa0201 } from './mapaDoCenario0201'

// A conta e a impressão do roteiro vêm do servidor. O evento não contém o cenário.
function arquivo(user: string, sha: string | null) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY, url = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!key || !url || !user || !sha) return
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const id = assinar0712(key, ['mapa-0201', user, sha])
  return { pasta: db.storage.from('fontes-limpas'), caminho: 'mapas-0201/' + id + '.json', key }
}

export async function guardarMapa0201(user: string, sha: string | null, mapa: Mapa0201) {
  const inicio = Date.now()
  const salvo = await dentroDoPrazo0201(900, async () => {
    const a = arquivo(user, sha)
    if (!a) return false
    const dados = JSON.stringify(mapa)
    const assinatura = assinar0712(a.key, [a.caminho, dados])
    // Não trocar o cenário de um filme anterior que ainda pode ser reenviado.
    const { error } = await a.pasta.upload(a.caminho, JSON.stringify({ dados, assinatura }),
      { contentType: 'application/json', upsert: false, cacheControl: '0' })
    if (!error) return true
    if (!/duplicate|already exists/i.test(error.message)) return false
    return JSON.stringify(await buscarMapa0201(user, sha)) === dados
  })
  return { objetos: mapa.props.length, motivo: salvo ? 'ok' : 'indisponivel', ms: Date.now() - inicio }
}

export async function buscarMapa0201(user: string, sha: string | null) {
  return dentroDoPrazo0201(1200, async () => {
    const a = arquivo(user, sha)
    if (!a) return
    const { data, error } = await a.pasta.download(a.caminho)
    if (error || !data || data.size > 16384) return
    const { dados, assinatura } = JSON.parse(await data.text())
    if (typeof dados !== 'string' || !conferirAssinatura0712(a.key, [a.caminho, dados], assinatura)) return
    return lerMapa0201(JSON.parse(dados))
  })
}

// Só o pedido de reenvio precisa recompor os trechos. O registro de envio
// conserva o restante do prompt, inclusive a descrição sonora da reserva.
export function reservarMapa0201(resposta: Record<string, unknown>, mapa: Mapa0201, sha: string) {
  const partes = trechosMapa0201(mapa)
  const tirar = (s: string) => partes.reduce((t, p, i) => p ? t.replace(p, () => '{{set:' + sha + ':' + i + '}}') : t, s)
  const entradas = resposta.scene_fal_inputs
  if (Array.isArray(entradas)) resposta.scene_fal_inputs = entradas.map(e =>
    typeof e?.prompt === 'string' && e.prompt.includes('THE SET:') ? { ...e, prompt: tirar(e.prompt) } : e)
  const marca = resposta.kling4_trial as Record<string, unknown> | undefined
  if (typeof marca?.prompt_vidu_0101 === 'string') marca.prompt_vidu_0101 = tirar(marca.prompt_vidu_0101)
}

export async function reporMapa0201<T>(user: string, entrada: T): Promise<T> {
  const prompt = (entrada as { prompt?: unknown } | null)?.prompt
  if (typeof prompt !== 'string') return entrada
  const ref = /\{\{set:([a-f0-9]{64}):0\}\}/.exec(prompt)
  if (!ref) return entrada
  const mapa = await buscarMapa0201(user, ref[1])
  const partes = mapa ? trechosMapa0201(mapa) : []
  return { ...entrada, prompt: prompt.replace(/\{\{set:([a-f0-9]{64}):(\d)\}\}/g,
    (_, sha, i) => sha === ref[1] ? partes[Number(i)] ?? '' : '') }
}
