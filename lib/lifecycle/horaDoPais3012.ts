// ASSINANTE-VOLTA-3012 — que horas são para esta pessoa, pelo fuso principal do país dela. Serve para uma mensagem pessoal não chegar de madrugada.
// Países com vários fusos usam o da maior parte da população (Estados Unidos e Canadá: costa leste). País fora da lista, ou sem país: não se sabe a hora, e ninguém espera.
const FUSO_DO_PAIS: Readonly<Record<string, string>> = {
  // Américas
  US: 'America/New_York', CA: 'America/Toronto', MX: 'America/Mexico_City', BR: 'America/Sao_Paulo', AR: 'America/Argentina/Buenos_Aires', CO: 'America/Bogota',
  CL: 'America/Santiago', PE: 'America/Lima', EC: 'America/Guayaquil', VE: 'America/Caracas', BO: 'America/La_Paz', UY: 'America/Montevideo', PY: 'America/Asuncion',
  CR: 'America/Costa_Rica', PA: 'America/Panama', GT: 'America/Guatemala', SV: 'America/El_Salvador', HN: 'America/Tegucigalpa', DO: 'America/Santo_Domingo',
  PR: 'America/Puerto_Rico', JM: 'America/Jamaica', TT: 'America/Port_of_Spain',
  // Europa
  GB: 'Europe/London', IE: 'Europe/Dublin', PT: 'Europe/Lisbon', ES: 'Europe/Madrid', FR: 'Europe/Paris', DE: 'Europe/Berlin', NL: 'Europe/Amsterdam', BE: 'Europe/Brussels',
  LU: 'Europe/Luxembourg', CH: 'Europe/Zurich', AT: 'Europe/Vienna', IT: 'Europe/Rome', MT: 'Europe/Malta', SE: 'Europe/Stockholm', NO: 'Europe/Oslo', DK: 'Europe/Copenhagen',
  FI: 'Europe/Helsinki', IS: 'Atlantic/Reykjavik', EE: 'Europe/Tallinn', LV: 'Europe/Riga', LT: 'Europe/Vilnius', PL: 'Europe/Warsaw', CZ: 'Europe/Prague', SK: 'Europe/Bratislava',
  HU: 'Europe/Budapest', RO: 'Europe/Bucharest', BG: 'Europe/Sofia', GR: 'Europe/Athens', CY: 'Asia/Nicosia', HR: 'Europe/Zagreb', SI: 'Europe/Ljubljana', RS: 'Europe/Belgrade',
  BA: 'Europe/Sarajevo', ME: 'Europe/Podgorica', MK: 'Europe/Skopje', AL: 'Europe/Tirane', MD: 'Europe/Chisinau', UA: 'Europe/Kyiv', BY: 'Europe/Minsk', RU: 'Europe/Moscow', TR: 'Europe/Istanbul',
  // Oriente Médio e Ásia
  IL: 'Asia/Jerusalem', PS: 'Asia/Hebron', JO: 'Asia/Amman', LB: 'Asia/Beirut', SY: 'Asia/Damascus', IQ: 'Asia/Baghdad', IR: 'Asia/Tehran', SA: 'Asia/Riyadh', YE: 'Asia/Aden',
  AE: 'Asia/Dubai', QA: 'Asia/Qatar', KW: 'Asia/Kuwait', BH: 'Asia/Bahrain', OM: 'Asia/Muscat', GE: 'Asia/Tbilisi', AM: 'Asia/Yerevan', AZ: 'Asia/Baku', KZ: 'Asia/Almaty',
  UZ: 'Asia/Tashkent', KG: 'Asia/Bishkek', TJ: 'Asia/Dushanbe', AF: 'Asia/Kabul', PK: 'Asia/Karachi', IN: 'Asia/Kolkata', BD: 'Asia/Dhaka', LK: 'Asia/Colombo', NP: 'Asia/Kathmandu',
  MM: 'Asia/Yangon', TH: 'Asia/Bangkok', VN: 'Asia/Ho_Chi_Minh', KH: 'Asia/Phnom_Penh', MY: 'Asia/Kuala_Lumpur', SG: 'Asia/Singapore', ID: 'Asia/Jakarta', PH: 'Asia/Manila',
  CN: 'Asia/Shanghai', HK: 'Asia/Hong_Kong', TW: 'Asia/Taipei', JP: 'Asia/Tokyo', KR: 'Asia/Seoul', MN: 'Asia/Ulaanbaatar',
  // África
  ZA: 'Africa/Johannesburg', NG: 'Africa/Lagos', GH: 'Africa/Accra', KE: 'Africa/Nairobi', TZ: 'Africa/Dar_es_Salaam', UG: 'Africa/Kampala', RW: 'Africa/Kigali', ET: 'Africa/Addis_Ababa',
  EG: 'Africa/Cairo', MA: 'Africa/Casablanca', DZ: 'Africa/Algiers', TN: 'Africa/Tunis', LY: 'Africa/Tripoli', SD: 'Africa/Khartoum', SN: 'Africa/Dakar', CI: 'Africa/Abidjan',
  CM: 'Africa/Douala', CD: 'Africa/Kinshasa', AO: 'Africa/Luanda', ZM: 'Africa/Lusaka', ZW: 'Africa/Harare', MZ: 'Africa/Maputo', BW: 'Africa/Gaborone', NA: 'Africa/Windhoek', MU: 'Indian/Mauritius',
  // Oceania
  AU: 'Australia/Sydney', NZ: 'Pacific/Auckland',
}
export const PAISES_COM_FUSO: readonly string[] = Object.keys(FUSO_DO_PAIS)

/** A hora cheia (0 a 23) no país, já com horário de verão. null = país desconhecido. */
export function horaNoPais(pais: unknown, quandoMs: number): number | null {
  const sigla = typeof pais === 'string' ? pais.trim().toUpperCase() : ''
  if (!Object.hasOwn(FUSO_DO_PAIS, sigla) || !Number.isFinite(quandoMs)) return null
  const hora = Number(new Intl.DateTimeFormat('en-GB', { timeZone: FUSO_DO_PAIS[sigla], hour: '2-digit', hourCycle: 'h23' }).format(new Date(quandoMs)))
  return Number.isInteger(hora) ? hora : null
}

export const NOITE_COMECA = 22
export const NOITE_ACABA = 8
/** Das 22h às 8h no país da pessoa. Sem saber o país, não é noite. */
export function noiteNoPais(pais: unknown, quandoMs: number): boolean {
  const hora = horaNoPais(pais, quandoMs)
  return hora !== null && (hora >= NOITE_COMECA || hora < NOITE_ACABA)
}
