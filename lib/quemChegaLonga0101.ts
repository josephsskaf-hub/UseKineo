// Só escolhe a primeira escrita. A leitura de idade e as travas continuam independentes.
const numero = '(?:1[0-7]|[1-9])'
const cardinal = (palavras: string) => '(?:' + numero + '|' + palavras + ')'
const en = cardinal('one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen')
const pt = cardinal('um|dois|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|catorze|quatorze|quinze|dez[ea]sseis|dez[ea]ssete')
const es = cardinal('un|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieciseis|diecisiete')
const fr = cardinal('un|deux|trois|quatre|cinq|six|sept|huit|neuf|dix[ -]sept|dix|onze|douze|treize|quatorze|quinze|seize')
const de = cardinal('eins?|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn|elf|zwolf|dreizehn|vierzehn|funfzehn|sechzehn|siebzehn')
const it = cardinal('un|uno|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|tredici|quattordici|quindici|sedici|diciassette')
const aniversario = [
  numero + '(?:st|nd|rd|th|er|eme|e|\\.?(?:º|°|o)|\\.)? (?:birthday|aniversario|cumpleanos|anniversaire|geburtstag|compleanno)',
  '(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth) birthday',
  '(?:primeiro|segundo|terceiro|quarto|quinto|sexto|setimo|oitavo|nono|decimo(?: ?(?:primeiro|segundo|terceiro|quarto|quinto|sexto|setimo))?|undecimo|duodecimo) aniversario',
  '(?:primero?|segundo|tercero?|cuarto|quinto|sexto|septimo|octavo|noveno|decimo(?: ?(?:primero?|segundo|tercero?|cuarto|quinto|sexto|septimo))?|undecimo|duodecimo) cumpleanos',
  '(?:premier|second|deuxieme|troisieme|quatrieme|cinquieme|sixieme|septieme|huitieme|neuvieme|dixieme|onzieme|douzieme|treizieme|quatorzieme|quinzieme|seizieme|dix[ -]septieme) anniversaire',
  '(?:ers|zwei|drit|vier|funf|sechs|sieb(?:en)?|ach|neun|zehn|elf|zwolf|dreizehn|vierzehn|funfzehn|sechzehn|siebzehn)te[nrm]? geburtstag',
  '(?:primo|secondo|terzo|quarto|quinto|sesto|settimo|ottavo|nono|decimo|undicesimo|dodicesimo|tredicesimo|quattordicesimo|quindicesimo|sedicesimo|diciassettesimo) compleanno',
  '(?:turns?|turned|turning|aged|(?:at )?(?:the )?age(?: of)?) ' + en, en + '[ -]years?[ -]old',
  '(?:fez|faz|completa|completou|tem|tinha|de|aos) ' + pt + ' anos?', pt + ' anos? de idade',
  '(?:cumplio|cumple) ' + es, '(?:tiene|tenia|de|con|a los|desde los) ' + es + ' anos?', es + ' anos? de edad',
  '(?:(?<!il y )a|avait|aura|agee? de|fete ses|a fete ses|de) ' + fr + ' ans?',
  '(?:wird|wurde) ' + de, de + ' jahre? alt', 'mit ' + de + ' jahren',
  '(?:compie|ha compiuto) ' + it, '(?:ha|aveva|di) ' + it + ' ann[oi]',
]
// Não leia o fim de um número composto como idade, por exemplo "twenty-ninth".
const idadeNaLargada = new RegExp('(?<![a-z0-9-])(?<!(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|decimo|vigesimo|trigesimo|vingt) )(?:' + aniversario.join('|') + ')(?![a-z0-9-])')
export function semAparenciaPorIdade0101(ideia: string) {
  return idadeNaLargada.test(ideia.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' '))
}
