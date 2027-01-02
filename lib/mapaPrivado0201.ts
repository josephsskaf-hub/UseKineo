import { createClient } from '@supabase/supabase-js'
import { assinar0712, conferirAssinatura0712 } from './copiaLimpa0712'
import { dentroDoPrazo0201, lerMapa0201, trechosMapa0201, type Mapa0201 } from './mapaDoCenario0201'
import { projetarFoto0201 } from './mapaLido0201'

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
export function reservarMapa0201(resposta: Record<string, unknown>, mapa: Mapa0201, sha: string, linhas?: number[][]) {
  const partes = trechosMapa0201(mapa)
  // O quadro escolhido pode mudar de filme para filme. Só índices e contagens,
  // sem outra escrita no armazenamento e sem alterar o mapa do roteiro.
  const foto = linhas ? ':' + linhas.map(r=>r.join('.')).join('-') : ''
  const tirar = (s: string) => partes.reduce((t, p, i) => p ? t.replace(p, () => '{{set:' + sha + ':' + i + (i ? '' : foto) + '}}') : t, s)
  const entradas = resposta.scene_fal_inputs
  if (Array.isArray(entradas)) resposta.scene_fal_inputs = entradas.map(e =>
    typeof e?.prompt === 'string' && e.prompt.includes('THE SET:') ? { ...e, prompt: tirar(e.prompt) } : e)
  const marca = resposta.kling4_trial as Record<string, unknown> | undefined
  if (typeof marca?.prompt_vidu_0101 === 'string') marca.prompt_vidu_0101 = tirar(marca.prompt_vidu_0101)
}

export async function reporMapa0201<T>(user: string, entrada: T): Promise<T> {
  const prompt = (entrada as { prompt?: unknown } | null)?.prompt
  if (typeof prompt !== 'string') return entrada
  const ref = /\{\{set:([a-f0-9]{64}):0(?::([\d.-]{1,400}))?\}\}/.exec(prompt)
  if (!ref) return entrada
  let mapa = await buscarMapa0201(user, ref[1])
  if (mapa && ref[2]) {
    const linhas = ref[2].split('-').map(r=>r.split('.').map(Number))
    if (linhas.length<=12 && linhas.every(r=>r.length===7 && r[0]<mapa!.props.length+1+Number(!!mapa!.present) &&
        r.every(n=>Number.isInteger(n) && n>=0 && n<=900))) mapa = projetarFoto0201(mapa, linhas)
  }
  const partes = mapa ? trechosMapa0201(mapa) : []
  return { ...entrada, prompt: prompt.replace(/\{\{set:([a-f0-9]{64}):(\d)(?::[\d.-]{1,400})?\}\}/g,
    (_, sha, i) => sha === ref[1] ? partes[Number(i)] ?? '' : '') }
}
