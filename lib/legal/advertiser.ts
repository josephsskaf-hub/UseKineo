// KINEO-GOOGLE-FAXINA-1011 [fundador 10/11: "escrever no google… com dados, e motivos reais, sem erros"] — a identidade
// do anunciante (o que o revisor do Google Ads confere contra o perfil de pagamentos da conta 186-928-2523: pessoa
// física, Brasil, verificado em 20/07/2026).
//
// UMA fonte só: Terms, Privacy, /refund e os rodapés leem daqui. De propósito SEM rua, CEP, telefone ou CPF. Desde 09/12 (dono) a
// cidade de Miami entra AO LADO de São Paulo, só a cidade (o anunciante segue a pessoa física no Brasil). Guardião: scripts/test-google-faxina-1011.mjs.

/** Quem opera a Kineo: o nome do perfil de pagamentos do Google Ads. */
export const ADVERTISER_OPERATOR = 'Joseph Selim Skaf'
/** Cidade e país, só isso (sem rua/CEP). */
export const ADVERTISER_LOCATION = 'São Paulo, Brazil'
// KINEO-RODAPE-MIAMI-0912 [dono 09/12: "A, só Miami FL, não é LLC"]: a cidade nos EUA, só a cidade. São Paulo fica (é o que o
// Google Ads verificou); Miami entra ao lado, sem substituir. Pessoa física, sem LLC.
export const ADVERTISER_US_LOCATION = 'Miami, FL, USA'
/** As duas cidades juntas, para o /trust. */
export const ADVERTISER_LOCATIONS = `${ADVERTISER_LOCATION} and ${ADVERTISER_US_LOCATION}`
/** O e-mail de suporte que o site já usa (Terms, /support, /trust, rodapé). */
export const ADVERTISER_SUPPORT_EMAIL = 'support@usekineo.com'

/** A frase pública, igual em todas as superfícies. */
export const ADVERTISER_IDENTITY_LINE = `Kineo is operated by ${ADVERTISER_OPERATOR}, ${ADVERTISER_LOCATIONS}.`
