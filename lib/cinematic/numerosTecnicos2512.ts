// NUMEROS-TECNICOS-2512 [CEO 25/12: em 10 dias, 8 de 17 pedidos de personagens falando pararam por 'menor', e parte era só instrução do pedido: "Duration: 15 seconds", "Step 1", "Top 5 reasons"]
// — o número que é medida, rótulo ou contagem do FILME não é idade. Lista fechada, em inglês, espanhol, alemão, francês e italiano. Só o trecho técnico deixa de ser lido: a idade ao lado
// ("15 seconds. Ana, 15, sings") continua na frase. O perigo são as palavras que também são verbo ("a cashier aged 17 steps in", "a baker of 16 seconds the motion", "Ana, 16 tips the waiter"):
// essas só saem em posição segura. Fora destas formas o número fica e é lido como idade.
const N = '(?:\\d{1,3}|thirteen|fourteen|fifteen|sixteen|seventeen)'
const ANTES = '(?<![\\p{L}\\p{N}.,:$€£#-])'
const FIM = '(?![\\p{L}\\p{N}])'
/** Nunca antes de palavra de idade: "15 seconds old", "Part 12 year old baker", "Folge 12 Jahre". */
const NAO_IDADE = '(?![\\s-]*(?:(?:and\\s+(?:a\\s+half\\s+)?)?(?:years?|yrs?|months?|weeks?|days?)|old|of\\s+age|y\\.?\\s*\\/?\\s*o|a[ñn]os|ans|anni|jahre?|j[äa]?e?hrig\\p{L}*|anos)(?![\\p{L}]))'
/** Ligado a uma pessoa: "aged 17", "is 16", "turned 9", "of 16", "at 17", "tiene 15", "ist 14", "a 15 ans". */
const PESSOA = '(?<!(?<![\\p{L}])(?:of|at|is|was|am|are|be|being|aged?|turn(?:s|ed|ing)?|acts?|looks?|barely|nearly|almost|[\'’](?:s|m|re)|tiene|tengo|cumple|ist|bin|wird|wurde|has?|ha|compie|a|de|von|mit)\\s*)'
const COMECO = '(?<=(?:^|[\\n.;!?|()\\[\\]•*–—:]|(?:^|[\\n\\s])-)\\s*)'
const PONTO = '(?=\\s*(?:[.,;:!?|()\\[\\]\\n/•*–—-]|$))'

// ── 1. tempo. "seconds" é verbo ("16 seconds the motion"): em inglês, depois dele só vem pontuação ou uma palavra de lista; no começo da linha vem qualquer coisa ("5 sec The chef shouts")
const TEMPO_EN = '(?:seconds|secs?|minutes|mins?|hours|hrs?)'
const TEMPO = '(?:segundos|minutos|horas|segs?|sekunden|minuten|stunden|sek|secondes|heures|secondi|minuti|ore)'
const DEPOIS_DO_TEMPO = '(?=\\s*(?:[.,;:!?|()\\[\\]\\n/•*–—-]|$)|\\s+(?:long|total|max|maximum|min|minimum|each|per|left|later|after|before|until|and|or|in|into|for|to|from|of|with|when|while|then|only|vertical|horizontal|landscape|portrait|cinematic|video|film|movie|short|reel|clip|animation|cartoon|teaser|trailer|commercial|ad|pour|et|de|par|chaque)(?!\\p{L}))'
/** O tempo não pode estar ligado a uma pessoa ("a baker aged 16 seconds…"): depois de "is", "of" ou "at" só quando o que dura é o filme ("the video is 15 seconds", "a reel of 15 seconds", "At 5 seconds"). */
const DO_FILME = '(?:video|film|movie|reel|short|clip|cartoon|animation|ad|duration|length|time|total|maximum|minimum|limit|scene|hook|it|which|that|duraci[óo]n|dauer|dur[ée]e|durata|v[íi]deo|filme?)'
const TEMPO_LIVRE = '(?:' + PESSOA + '|(?<=(?<![\\p{L}])' + DO_FILME + '\\s+(?:(?:must|should|can|will|has\\s+to|needs\\s+to)\\s+be|is|of|de|von|di)\\s+(?:(?:about|exactly|only|just)\\s+)?)|(?<=(?:^|[\\n.;!?|()])\\s*at\\s+))'
// "15s": em "in her 10s" e "Ana, 15s," fica. Só no começo, depois de palavra de medida ou depois de vírgula de formato
const FORMATO = '(?:vertical|horizontal|landscape|portrait|square|video|film|reel|shorts?|tiktok|cinematic|format|duration|length|ratio|\\d:\\d{1,2}|[2-8]k|hd)'
const ANTES_DO_S = '(?<=(?:^|[\\n.;!?|()\\[\\]•*–—:]|' + FORMATO + '\\s*,|' + FORMATO + '|(?<![\\p{L}])(?:exactly|under|max|maximum|within|about|for|only|first|last|next|total|a|every))\\s*)'

// ── 2. contagem. NOME nunca é verbo; VERBO também é, e pede posição segura antes e nada de artigo ou pronome depois
const NOME = '(?:facts|characters|people|persons|adults|men|women|speakers|actors|things|ways|scenes|episodes|paragraphs|hashtags|images|photos|camera\\s+(?:angles|shots|moves|movements)|datos|razones|motivos|personajes|personas|palabras|l[ií]neas|escenas|consejos|formas|cosas|especias|frases|fakten|gr[üu]nde|figuren|charaktere|personen|w[öo]rter|worte|zeilen|szenen|tipps|dinge|gew[üu]rze|wege|s[äa]tze|faits|raisons|personnages|personnes|mots|lignes|sc[èe]nes|conseils|fa[çc]ons|choses|[ée]pices|phrases|fatti|ragioni|personaggi|persone|parole|righe|scene|consigli|modi|cose|spezie|frasi)'
const VERBO = '(?:reasons|acts|words|lines|angles|spices|tips|questions|sentences|shots|steps|parts|clips|slides|rules|cuts|signs|points)'
const ADJ = '(?:(?:simple|short|quick|easy|different|main|key|adult|spoken|real|surprising|secret|weird|crazy|cool|amazing|important|good|best|big|small|speaking|talking)\\s+)?'
const SEGURO = '(?:top|the|these|those|with|use|using|exactly|than|max|maximum|minimum|to|under|from|by|first|last|next|has|have|include|includes|give|share|list|show|write|explain|in|into|for|per|solo|s[óo]lo|nur|genau|seulement|exactement|esattamente|con|avec|usa|usar|benutze|utilise)'
const ANTES_DA_CONTAGEM = '(?<=(?:^|[\\n.;!?|()\\[\\]•*–—:]|(?:^|[\\n\\s])-)\\s*(?:(?:only|just|exactly|use|using|make|create|show|write|add|about|at\\s+most|at\\s+least|up\\s+to)\\s+){0,2}|(?<![\\p{L}])' + SEGURO + '\\s+)'
const SEM_OBJETO = '(?![^\\S\\n]+(?:the|an?|his|her|their|its|my|our|your|him|them|it|me|us|with|for\\s+a\\s+raise)(?!\\p{L}))'
const ANTES_DO_NOME = '(?<=(?:^|[\\n.;!?|()\\[\\]•*–—:]|(?:^|[\\n\\s])-)\\s*(?:(?:only|just|exactly|use|using|make|create|show|write|add|about|at\\s+most|at\\s+least|up\\s+to)\\s+){0,2}|(?<![\\p{L}])(?:' + SEGURO.slice(3, -1) + '|and|und|y|et|e|(?:with|use|using|has|have|are|features?|featuring|includes?)\\s+(?:only|just|exactly))\\s+)'

// ── 3. rótulo antes do número: "Episode 1 of 10", "Part 1 of a series", "Table number 9". Os que também são verbo ou gíria ("act 12", "take 9", "step") pedem começo E pontuação
const ROTULO = '(?:episode|ep\\.?|season|scene|chapter|part|clip|shot|section|slide|panel|reel|video|day|voice|speaker|character|actor|rule|tip|fact|reason|question|line|version|volume|vol\\.?|lesson|table(?:\\s+(?:number|no\\.?))?|page|micro[\\s-]+reward|reward|hook|beat|episodio|temporada|escena|parte|cap[ií]tulo|mesa\\s+n[úu]mero|folge|staffel|szene|teil|kapitel|tisch(?:\\s+nummer|nummer)|[ée]pisode|saison|sc[èe]ne|partie|chapitre|table\\s+num[ée]ro|puntata|stagione|scena|capitolo|tavolo\\s+numero)'
const ROTULO_VERBO = '(?:step|take|cut|paso|toma|schritt|[ée]tape|prise|passo|ripresa)'
const ATO = '(?:act|acto|akt|acte|atto)'
const DE_QUANTOS = '(?:\\s*(?:of|\\/|out\\s+of|de|von|sur|di)\\s*\\d{1,3}' + FIM + ')?' + NAO_IDADE

const re = (s: string): RegExp => new RegExp(s, 'giu')
export const NUMEROS_TECNICOS_2512: readonly RegExp[] = [
  re(COMECO + '(?:(?:at|after|from|in|for)\\s+)?' + N + '\\s*' + TEMPO_EN + FIM + NAO_IDADE + '(?!\\s+(?:the|an?|his|her|their)\\s+(?:motion|idea|plan|proposal)(?!\\p{L}))'),
  re(ANTES + TEMPO_LIVRE + N + '\\s*' + TEMPO_EN + FIM + NAO_IDADE + DEPOIS_DO_TEMPO),
  re(ANTES + TEMPO_LIVRE + N + '\\s*' + TEMPO + FIM + NAO_IDADE + '(?![^\\S\\n]+(?:the|an?|his|her|their)(?!\\p{L}))'),
  re(ANTES_DO_S + '\\d{1,3}s' + FIM + NAO_IDADE + PONTO),
  re('(?<![\\p{L}\\p{N}])' + ROTULO + '\\s*#?\\s*\\d{1,3}' + FIM + '(?=\\s*(?:of|\\/|out\\s+of|de|von|sur|di)\\s*\\d{1,3}' + FIM + ')' + DE_QUANTOS),
  re('(?<![\\p{L}\\p{N}])' + ROTULO + '\\s*#?\\s*\\d{1,3}(?![\\p{N}\\p{L}%])' + NAO_IDADE + '(?:' + PONTO + '|(?=\\s+(?:of|from|de|von|du|di)\\s+(?:an?|the|my|our|this|una?|la|el|einer?|der|une|le|del|della)(?!\\p{L})))'),
  re(COMECO + ROTULO + '\\s*#?\\s*\\d{1,3}(?![\\p{N}\\p{L}%])' + NAO_IDADE),
  re(COMECO + ROTULO_VERBO + '\\s*#?\\s*\\d{1,2}(?![\\p{N}\\p{L}%])' + DE_QUANTOS + PONTO),
  re(COMECO + ATO + '\\s*#?\\s*[1-5](?![\\p{N}\\p{L}%])' + NAO_IDADE + PONTO),
  re('(?:' + COMECO + '|(?<=(?<![\\p{L}])(?:the|my|your|our|las?|los|die|les?|i|le)\\s+))top\\s+\\d{1,3}(?=\\s+\\p{L}*[^s\\s]s' + FIM + '|\\s+(?:gr[üu]nde|fakten|tipps|dinge|motivi|ragioni|fatti|cose|consigli)' + FIM + '|\\s*(?:[.:|\\n]|$))' + NAO_IDADE),
  re(ANTES + PESSOA + ANTES_DO_NOME + N + '\\s+' + ADJ + NOME + FIM),
  re(ANTES + PESSOA + ANTES_DA_CONTAGEM + N + '\\s+' + ADJ + VERBO + FIM + SEM_OBJETO),
  re(ANTES + PESSOA + N + '\\s+' + ADJ + VERBO + '(?=\\s+(?:each|per|max|maximum|total|in\\s+total|long|or\\s+less)(?!\\p{L}))'), // "4 lines each"
  re(ANTES + TEMPO_LIVRE + '1\\s+(?:second|minute|min|sec|hour)' + FIM + NAO_IDADE + DEPOIS_DO_TEMPO), // "Pause for 1 second"
  re(ANTES + PESSOA.replace('|a|de|', '|de|') + N + '[\\s-]+(?:second|minute|hour)\\s+(?:pause|delay|silence|hook|intro|outro|break|timer|countdown|wait|walk|drive|speech|limit)' + FIM), // "a 2 second pause"
  re(ANTES + '1\\s+(?:adult\\s+)?(?:camera|character|person|speaker|scene|location|shot|voice)' + FIM), // "Use 1 camera"
  re(ANTES + '\\d{1,3}\\s*(?:mm|fps|px|db|hz)' + FIM), // "Lens 14mm"
  re('(?<![\\p{L}\\p{N}])(?:#|no\\.\\s*|number\\s+)1' + FIM + NAO_IDADE + '(?=\\s+\\p{L})'), // "#1 chef"
  re(ANTES + PESSOA + '[1-5][\\s-]+stars?(?=\\s+(?:review|rating|hotel|restaurant|service)' + FIM + ')'),
  re('(?<=(?<![\\p{L}])count(?:s|ed|ing)?\\s+(?:down\\s+)?(?:to|from)\\s+)\\d{1,3}' + FIM + NAO_IDADE), // "He counts to 3"
]
/** Itens numerados ("1. The chef shouts", "2) The waiter cries"): só quando o texto começa mesmo uma lista, com o item 1 no começo de uma linha. */
export const semItensNumerados2512 = (t: string): string => /(?:^|\n)[^\S\n]*1[.)/](?=\s)/u.test(t) ? t.replace(/(^|\n)[^\S\n]*\d{1,2}[.)/](?=\s)/gu, '$1') : t
