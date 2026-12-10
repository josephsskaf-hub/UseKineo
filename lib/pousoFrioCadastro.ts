// ═══ KINEO-VISITA-REAL-1012 — POUSO FRIO NA TELA DE CADASTRO ═══
// Dono 10/12: "colocar, tanto no admin quanto nas mensagens, o número real de pessoas que entram no site, e não robôs".
// MEDIDO EM 10/12 (só SELECT): pousos "humanos" direto em /signup subiram de 4–7/dia para 71 (09/12) e 86 (10/12, até
// 11:45). Desde 09/12 00:00: 158 pousos, 158 IPs diferentes, nenhum IP visto 3 dias antes ou depois, 0 conta, 44% de
// madrugada, 97% desktop, sem referrer, sem utm, sem origem. Varredura com User-Agent de navegador que `isLikelyBot`
// não pega.
// A REGRA: o pouso (1º evento da aba) cai em /signup ou /login sem NENHUMA origem (source, referrer_host e utm_source
// vazios). Gente chega à tela de cadastro vinda de uma página nossa (a sessão já existe, não há pouso ali) ou de um
// link com origem (e-mail, anúncio, parceiro).
// O CUSTO, MEDIDO: em 60 dias, 30 de 522 pousos frios em /signup e 9 de 280 em /login viraram conta. A conta continua
// contada (cadastro vem de profiles); só a visita daquela aba sai da conta de visitas. ~0,6 visita humana por dia
// contra ~80 robôs por dia.
// Só etiqueta: nunca barra, nunca apaga. O admin aplica a mesma regra ao que já está no banco (dias anteriores).
// Módulo PURO, sem import: o sink (lib/requestIdentity.ts) e os leitores do admin (funnel, fluxo por país, painel ao vivo)
// leem a MESMA regra daqui.
// Chave OFF = nenhum pouso frio marcado nem filtrado.
export const POUSO_FRIO_CADASTRO_1012 = true as boolean
export const BOT_REASON_POUSO_FRIO = 'pouso_frio_cadastro'

function semValor(valor: unknown): boolean {
  return valor === null || valor === undefined || (typeof valor === 'string' && valor.trim() === '')
}

/** Pouso direto na tela de cadastro/entrada sem nenhuma origem (path + metadata do pouso, gravado ou a gravar). */
export function ehPousoFrioCadastro(path: string | null | undefined, metadata: Record<string, unknown> | null | undefined): boolean {
  if (!POUSO_FRIO_CADASTRO_1012) return false
  if (typeof path !== 'string') return false
  const limpo = path.split(/[?#]/, 1)[0].replace(/\/+$/, '').toLowerCase()
  if (limpo !== '/signup' && limpo !== '/login') return false
  const m = metadata ?? {}
  return semValor(m.source) && semValor(m.referrer_host) && semValor(m.utm_source)
}

