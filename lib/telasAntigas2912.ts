import { CLIENT_PAGES_2912 } from './create/molduraNova'
import { visitPage } from './visitPage'

const caminhos = new Set([
  ...CLIENT_PAGES_2912, '/checkout/guest', '/checkout/cancelled', '/account/keep-going',
  '/studio/create', '/studio/previa',
])
export function rotaAntiga(path: string) {
  if (!path.startsWith('/') || path.startsWith('//')) return '/…'
  const limpa = path.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/'
  return caminhos.has(limpa) ? limpa : limpa.startsWith('/go/') ? '/go/…' : visitPage(limpa) ?? '/…'
}

export const telasAntigas = [
  'erro', 'completar', 'sessao', 'troca', 'insistir', 'proximo', 'link',
  'opcoes', 'nota', 'trava', 'reserva', 'falha', 'acoes', 'sugestoes', 'lembrete',
  'demora', 'renovar', 'starter', 'cancelar', 'conta', 'acervo', 'hist', 'primeiro', 'videos',
  'carregar', 'aviso', 'baixar', 'abrir', 'expirou', 'studio', 'menu', 'beta', 'pagina', 'geral',
] as const
export type TelaAntiga = typeof telasAntigas[number]
const porCodigo = Object.fromEntries(telasAntigas.map(codigo => [codigo, true]))
export const ehTelaAntiga = (codigo: unknown): codigo is TelaAntiga => typeof codigo === 'string' && Object.prototype.hasOwnProperty.call(porCodigo, codigo)
