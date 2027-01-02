import { textoRecusado3112 } from './recusaDoMotor2812'
import { cancelarReservaUmaVez3112, prazoVidu3112 } from './prazoVidu3112'
import { randomUUID } from 'node:crypto'
import { vincularVidu3112, transicaoMotor2912, type CinematicClaim } from './claim'
import { acertarTeto2912, usaTeto2912, type Motor2912 } from './motorCaiu2912'
import { corridaCabe3112, reservarEnvio0201 } from '@/lib/limiteCampanha3012'
import { gravarSeloDoFilmeGratis2511 } from '@/lib/kling4TrialBudget'
import { KLING4_TRIAL_TIMEOUT_MS } from '@/lib/kling4Trial'
import { decisaoNoPrazoDoKling4 } from '../kling4TrialReserva1911'
import type { Kling4TrialAdvance } from '../kling4TrialAsyncStatus'
import { consultarReserva3112, medirVidu3112 } from './envioVidu3112'
import { cabeEnvio3112, custoVidu3112, type MarcaVidu, type PedidoVidu } from './reservaVidu3112'
import { EnvioDoKling4Incerto, submitKling4DaQueda } from './geminiNaEsteira2511'
import { prazoFotos3112, fazFotosNaQueda2712, lerReservaGuardada2712, reservaComFotos2712 } from '@/lib/cinematic/soAFotoQueVai2712'
import { contaFotos3112 } from './custoFotos3112'
import type { Identidade3112 } from './tetoLongo3112'

type Args = Identidade3112 & { claim: CinematicClaim; now?: number }
export async function complementoVidu3112(a: Pick<Identidade3112, 'db' | 'userId' | 'generationId'>, m: Record<string, unknown>,
  conferir?: (limite: number) => boolean) {
  if (!usaTeto2912(m)) return true
  if (!await acertarTeto2912(a, 'reserve_race')) return false
  if (await corridaCabe3112(a.db, typeof m.country === 'string' ? m.country : null, a.generationId, Date.parse(String(m.primeiro_envio_3112 ?? m.submitted_at)), true, conferir)) return true
  await acertarTeto2912(a, 'cancelled_omni')
  return false
}

export async function fecharVidu3112(a: Args, v: MarcaVidu) {
  const marker = a.claim.response?.kling4_trial as Record<string, unknown>
  if (usaTeto2912(marker)) await acertarTeto2912(a, v.omni || v.kling ? 'both' : 'kling4')
  await medirVidu3112(a, v)
  await gravarSeloDoFilmeGratis2511(a.db, { userId: a.userId, jobId: a.generationId, marker })
}

export async function ultimoKling3112(a: Args, v: MarcaVidu, corrida?: Motor2912, omniPendente = !!corrida): Promise<Kling4TrialAdvance> {
  const { claim } = a, m = claim.response!.kling4_trial as Record<string, unknown>
  const now = a.now ?? Date.now()
  const pendente = { kind: 'pending' as const, claim }
  const trava = { ...v, troca: randomUUID(), troca_em: now }
  const dono = corrida ? await transicaoMotor2912(a, { ...corrida, vidu: trava }) : await vincularVidu3112(a, trava, now)
  if (!dono.ok) return pendente
  const k = m.kling4_reserva as PedidoVidu
  let limite = v.limiteMilliusd
  const pode = !!k && (v.omni > 0 ? cabeEnvio3112(v, 'kling') :
    await complementoVidu3112(a, m, limiteMilliusd => { limite = limiteMilliusd; return cabeEnvio3112({ ...v, limiteMilliusd }, 'kling') }))
  let input = k?.input, klingId: string | undefined, motivo = pode ? 'falha' : 'teto', conteudo = false
  if (pode) {
    const fotos = lerReservaGuardada2712(m.reserva_com_fotos_2712)
    const prazoFotos = fotos && prazoFotos3112(prazoVidu3112(claim.response) - (a.now ?? Date.now()), fotos.fotos.length,
      limite === undefined ? Infinity : limite - custoVidu3112({ ...v, kling: true }).cost_usd * 1000)
    if (fotos && prazoFotos) {
      try {
        const deps = (await import('./soAFotoQueVaiServer2712')).fotosNaQuedaDeVerdade2712({ userId: a.userId, casa: fotos.casa }, [], usaTeto2912(m) ? contaFotos3112(a, typeof m.country === 'string' ? m.country : null, 'queda') : undefined)
        input = reservaComFotos2712(input, fotos.com, await fazFotosNaQueda2712(fotos.fotos, deps, prazoFotos))
      } catch { /* conservar o pedido assinado sem fotos tardias */ }
    }
    if ((a.now ?? Date.now()) >= prazoVidu3112(claim.response)) motivo = 'prazo'
    else if (usaTeto2912(m) && !await reservarEnvio0201(a, 'kling_apos_vidu')) motivo = 'teto'
    else try { klingId = await submitKling4DaQueda(k.model, input, { apiKey: process.env.FAL_KEY ?? '' }) }
    catch (e) {
      conteudo = e instanceof EnvioDoKling4Incerto && e.conteudo
      motivo = e instanceof EnvioDoKling4Incerto && !e.ambiguo ? 'kling_recusado' : 'kling_incerto'
    }
  }
  const fim = custoVidu3112({ ...trava, fim: conteudo ? 'conteudo' : 'falha_tecnica', motivo, kling: !!klingId || motivo === 'kling_incerto' })
  const base = { ...a, claim: dono.claim }
  // O POST nunca se repete. Só a escrita do recibo pode ser repetida.
  const salvar = () => corrida && klingId
    ? transicaoMotor2912(base, { ...corrida, vidu: fim, kling: klingId, entradaKling: input, inicioKling: now })
    : corrida ? transicaoMotor2912(base, { ...corrida, vidu: fim, semKling: motivo, kling: undefined,
      ...(pode && { erroKling: conteudo ? 'content_policy_violation' : motivo }) },
      omniPendente || motivo === 'kling_incerto' ? {} : { reserva: 'corrida_sem_clipe' })
      : vincularVidu3112(base, fim, now, { klingId, entrada: input })
  let salvo = await salvar().catch(() => null)
  if (!salvo?.ok) salvo = await salvar().catch(() => null)
  if (!salvo?.ok) {
    // A rodada final pode ter fechado a assinatura durante o envio.
    if (klingId && (a.now ?? Date.now()) >= prazoVidu3112(claim.response))
      await cancelarReservaUmaVez3112(a, klingId, false, false).catch(() => false)
    return pendente
  }
  await fecharVidu3112({ ...a, claim: salvo.claim }, fim)
  if (klingId || omniPendente || motivo === 'kling_incerto') return { ...pendente, claim: salvo.claim }
  return corrida ? falhaCorridaVidu3112(salvo.claim) : falhou(salvo.claim, fim)
}

export function falhaCorridaVidu3112(claim: CinematicClaim): Kling4TrialAdvance {
  const m = claim.response?.kling4_trial as { motor_2912?: Motor2912; gemini_queda?: { sem_kling4?: string }; fallback_started?: boolean } | undefined
  const motor = m?.motor_2912, v = motor?.vidu, chance = motor?.segundaChance
  if (!v?.fim || motor?.vencedor || !motor || m?.fallback_started || m?.gemini_queda?.sem_kling4 !== 'corrida_sem_clipe' ||
      v.motivo === 'incerto' || v.motivo === 'kling_incerto' || claim.authorizedCompletedUrls[0] ||
      chance?.estado === 'enviando' || chance?.estado === 'incerto') return { kind: 'pending', claim }
  const motores = [{ motor: 'omni', erro: motor.erroOmni ?? (chance ? 'http_5xx' : 'falhou') }]
  if (v.vidu || v.recusaVidu || v.motivo === 'recusado') motores.push({ motor: 'vidu_q4',
    erro: v.recusaVidu || !motor.erroKling && v.fim === 'conteudo' ? 'content_policy_violation' : v.id ? 'falhou' : 'recusado' })
  if (motor.erroKling || v.kling) motores.push({ motor: 'kling4', erro: motor.erroKling ?? 'falhou' })
  if (chance && chance.estado !== 'espera') motores.push({ motor: 'omni_3', erro: motor.erroTerceiro ?? chance.estado })
  return { ...falhou(claim, v, motor), motores }
}

function falhou(claim: CinematicClaim, v: MarcaVidu, motor?: Motor2912): Kling4TrialAdvance {
  const m = claim.response?.kling4_trial as { gemini_queda?: { motivo?: string; erro?: string } } | undefined
  const conteudo = textoRecusado3112(motor ? [motor.erroOmni, motor.erroTerceiro] : m?.gemini_queda,
    !!v.recusaVidu || v.fim === 'conteudo' || motor?.erroKling === 'content_policy_violation')
  return { kind: 'fallback_empty', claim, falhaKling: { requestId: claim.falRequestIds[0]!, model: claim.falModels[0] },
    ...(conteudo && { motivo: 'conteudo' as const }) }
}

export async function acompanharVidu3112(a: Args, v: MarcaVidu): Promise<Kling4TrialAdvance> {
  const { claim } = a, id = claim.falRequestIds[0]!, now = a.now ?? Date.now()
  const pendente = { kind: 'pending' as const, claim }
  if (claim.authorizedCompletedUrls[0]) return { kind: 'kling_done', claim, url: claim.authorizedCompletedUrls[0] }
  if (v.motivo === 'incerto' || v.motivo === 'kling_incerto' || v.troca && !v.fim) return pendente
  if (v.fim) return falhou(claim, v)
  if (v.id !== id) return pendente
  const p = await consultarReserva3112(id, now - v.inicio, true)
  const prazo = now - v.inicio >= KLING4_TRIAL_TIMEOUT_MS && decisaoNoPrazoDoKling4({
    status: p.status, temUrl: !!p.url, idadeMs: now - v.inicio, prazoMs: KLING4_TRIAL_TIMEOUT_MS }) === 'timeout'
  if (p.status === 'failed' && !p.cancelado) return ultimoKling3112(a, p.motivo ? { ...v, recusaVidu: true } : v)
  if (!p.url && !p.motivo && !p.cancelado &&
      (!prazo || !p.vivo || !await cancelarReservaUmaVez3112(a, id, true).catch(() => false))) return pendente
  const fim: MarcaVidu = { ...v, fim: p.url ? 'ok' : p.motivo ?? 'falha_tecnica', ...(prazo && { motivo: 'prazo' }) }
  const salvo = await vincularVidu3112(a, fim, now, { url: p.url ?? undefined })
  if (!salvo.ok) return pendente
  await fecharVidu3112({ ...a, claim: salvo.claim }, fim)
  return p.url ? { kind: 'kling_done', claim: salvo.claim, url: p.url } : falhou(salvo.claim, fim)
}
