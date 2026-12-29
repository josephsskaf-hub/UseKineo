import { visitPage } from './visitPage'

const caminhos = new Set(['/checkout/guest', '/checkout/cancelled', '/account/keep-going', '/v2', '/audio', '/animate', '/avatar', '/templates', '/viral-now', '/channel', '/studio/create'])
export function rotaAntiga(path: string) {
  const limpa = path.split(/[?#]/, 1)[0]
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
