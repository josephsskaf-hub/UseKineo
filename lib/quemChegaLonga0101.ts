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
  '(?:turns?|turned|aged) ' + en, en + '[ -]years?[ -]old',
  '(?:fez|faz|completa|completou|tem|tinha|de|aos) ' + pt + ' anos?', pt + ' anos? de idade',
  '(?:cumplio|cumple) ' + es, '(?:tiene|tenia|de) ' + es + ' anos?', es + ' anos? de edad',
  '(?:a|avait|aura|agee? de|fete ses|a fete ses|de) ' + fr + ' ans?',
  '(?:wird|wurde) ' + de, de + ' jahre? alt',
  '(?:compie|ha compiuto) ' + it, '(?:ha|aveva|di) ' + it + ' ann[oi]',
]
// Não leia o fim de um número composto como idade, por exemplo "twenty-ninth".
const idadeNaLargada = new RegExp('(?<![a-z0-9-])(?<!(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|decimo|vigesimo|trigesimo|vingt) )(?:' + aniversario.join('|') + ')(?![a-z0-9-])')
export function semAparenciaPorIdade0101(ideia: string) {
  return idadeNaLargada.test(ideia.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' '))
}

// Inícios de frase frequentes, calendário e lugares que também começam por maiúscula.
const comuns = new Set((
  'i a an the he she it they his her their this that then when as in on at after before but and from one two ' +
  'o os as um uma ele ela eles elas em no na de do da e el la los las un una ella en le les une il elle der die das ein eine er sie ' +
  'monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december ' +
  'segunda terça quarta quinta sexta sábado domingo janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro ' +
  'lunes martes miércoles jueves viernes enero febrero marzo mayo junio julio septiembre octubre noviembre diciembre ' +
  'lundi mardi mercredi jeudi vendredi samedi dimanche janvier février mars avril mai juin juillet août septembre octobre novembre décembre ' +
  'montag dienstag mittwoch donnerstag freitag samstag sonntag januar februar märz juni juli oktober dezember ' +
  'lunedì martedì mercoledì giovedì venerdì sabato domenica gennaio febbraio marzo aprile maggio giugno luglio settembre ottobre novembre dicembre ' +
  'paris london londres rome roma madrid barcelona berlin lisboa lisbon tokyo rio france england italy spain portugal brazil brasil ' +
  'central park street avenue square station city town market restaurant hotel cafe café'
).split(' '))

function nomes(texto: string) {
  const palavras = new Set<string>(), iniciais = new Set<string>(), proprios = new Set<string>()
  // Paulo e Francisco continuam sendo nomes fora do nome da cidade.
  const semCidades = texto.normalize('NFC').replace(/\b(?:s[ãa]o paulo|san francisco|los angeles|new york|nova york|nueva york)\b/giu, 'lugar')
  for (const frase of semCidades.split(/[.!?…\n]+/u)) {
    const termos = frase.match(/\p{L}[\p{L}\p{M}]*/gu) ?? []
    termos.forEach((termo, i) => {
      const chave = termo.toLowerCase()
      palavras.add(chave)
      if (!/^\p{Lu}/u.test(termo) || comuns.has(chave)) return
      if (i > 0 || iniciais.has(chave)) proprios.add(chave)
      else iniciais.add(chave)
    })
  }
  return { palavras, proprios }
}

export function trocouNome0101(ideia: string, campos: string[]) {
  const origem = nomes(ideia)
  if (!origem.proprios.size) return false
  const filme = nomes(campos.join('\n'))
  return [...origem.proprios].some(n => !filme.palavras.has(n)) &&
    [...filme.proprios].some(n => !origem.palavras.has(n))
}
