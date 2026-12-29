import { visitPage } from './visitPage'

const caminhos = new Set(['/checkout/guest', '/checkout/cancelled', '/account/keep-going', '/v2', '/audio', '/animate', '/avatar', '/templates', '/viral-now', '/channel', '/studio/create'])
export function rotaAntiga(path: string) {
  const limpa = path.split(/[?#]/, 1)[0]
  return caminhos.has(limpa) ? limpa : limpa.startsWith('/go/') ? '/go/…' : visitPage(limpa) ?? '/…'
}

export const telasAntigas = [
  'form', 'boas', 'planos', 'retomar', 'saldo', 'erro', 'fala', 'completar', 'sessao', 'troca',
  'limite', 'oferta', 'episodio', 'insistir', 'cota', 'saida', 'inicio', 'previa', 'gratis', 'recentes',
  'serie', 'proximo', 'ideia', 'link', 'midia', 'texto', 'motor', 'custo', 'entrada', 'espera',
  'opcoes', 'nota', 'recon', 'andando', 'pronto', 'trava', 'recusa', 'reserva', 'falha', 'postar',
  'acoes', 'comprar', 'sugestoes', 'pacote', 'lembrete', 'diario', 'sucesso', 'avulso', 'volta', 'alternativa',
  'demora', 'renovar', 'starter', 'cancelar', 'conta', 'acervo', 'hist', 'estorno', 'primeiro', 'videos',
  'carregar', 'aviso', 'baixar', 'abrir', 'expirou', 'studio', 'menu', 'beta', 'pagina', 'geral',
] as const
export type TelaAntiga = typeof telasAntigas[number]
const porCodigo = Object.fromEntries(telasAntigas.map(codigo => [codigo, true]))
export const ehTelaAntiga = (codigo: unknown): codigo is TelaAntiga => typeof codigo === 'string' && Object.prototype.hasOwnProperty.call(porCodigo, codigo)
