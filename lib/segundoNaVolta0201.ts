// A decisão por e-mail é exclusiva do servidor. O cliente só consulta se a chave estiver ligada.
export const SEGUNDO_NA_VOLTA_0201 = 'internal' as 'off' | 'internal' | 'public'
export const segundoAberto = () => SEGUNDO_NA_VOLTA_0201 !== 'off'
