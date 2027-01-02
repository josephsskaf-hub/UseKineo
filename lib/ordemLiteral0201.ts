import type { NarrationLanguage } from './narrationCatalog'

// Só uma frase inteira pode autorizar a remoção. Um verbo como “mudar”
// exige um complemento de escrita. “Parafrasear” já identifica o assunto.
const formas: Record<NarrationLanguage, RegExp> = {
  en: /(?:do not|don't) (?:change|alter|modify|edit|rewrite|reword|shorten|summari[sz]e|paraphrase) (?:(?:a|one|any|my|the|this|these|our) )?(?:(?:single|original|exact|own|written) )?(?:words?|lines?|text|script|story|narration|phrasing|wording|sentences?|way I (?:write|wrote it)|how I (?:write|wrote it))(?:(?: of| in) (?:my|the) (?:story|text|script))?|(?:do not|don't) (?:paraphrase|rewrite|reword|summari[sz]e)|(?:keep|use|read|say|narrate) (?:every (?:word|line)|(?:my|the|these|this|our) (?:(?:own|exact|original) )?(?:wording|words?|lines?|phrasing|text|story|script))(?: as written| verbatim| word for word)?|(?:read|say|narrate) (?:exactly as written|word[ -]for[ -]word|verbatim)/,
  pt: /n[aã]o (?:mude|altere|modifique|reescreva|parafraseie|resuma) (?:nada n[oa] )?(?:(?:nem |sequer )?(?:nenhuma|uma|um|o|a|as|esse|essa|este|esta) )?(?:(?:meu|minha|minhas) )?(?:s[oó] |[uú]nica )?(?:palavras?|falas?|texto|hist[oó]ria|roteiro|narra[çc][aã]o|frase|escrita|jeito de escrever|forma de escrever|modo de escrever)(?: sequer| do (?:meu )?texto| da (?:minha )?hist[oó]ria)?|n[aã]o (?:reescreva|parafraseie|resuma)|(?:use|mantenha|narre|leia) (?:(?:a|as|o) )?(?:(?:minhas?|meu) )?(?:próprias? )?(?:palavras?|falas?|texto|hist[oó]ria|roteiro)(?: exatas?| original| sem alterar| palavra por palavra)?|(?:leia|narre) (?:palavra por palavra|exatamente como (?:eu )?escrevi)/,
  es: /no (?:cambi(?:es?|ar)|modifi(?:ques?|car)|alter(?:es?|ar)|reescrib(?:as?|ir)|parafrase(?:es?|ar)|resum(?:as?|ir)) (?:ni )?(?:(?:una|la|el|las|mi|mis|ninguna) )?(?:sola )?(?:palabras?|líneas?|frases?|diálogos?|texto|historia|guion|guión|narración)(?: de mi historia| de mi texto)?|no (?:reescribas|parafrasees)|(?:usa|lee|mantén|narra) (?:mi|mis|el|la|las) (?:palabras|líneas?|frases?|texto|historia)|(?:lee|narra) palabra por palabra/,
  fr: /ne (?:change[sz]?|modifie[sz]?|reformule[sz]?|résume[sz]?) (?:pas |rien à |aucun )(?:(?:un|une|le|la|les|mes|mon|ma) )?(?:seul )?(?:mots?|texte|histoire|récit|phrases?|répliques?|lignes?)|(?:lis|garde(?:z)?) (?:ma|mes|mon) (?:répliques?|lignes?|texte|mots)|lis mot (?:pour|à) mot/,
  de: /(?:ändere|verändere|ändert) (?:kein einziges wort|kein wort|nichts am text|(?:den text|die geschichte|meine worte|meinen text|meine geschichte|meine zeilen?|meine sätze|meinen satz|meinen dialog) nicht)|(?:lies|übernimm) (?:meinen text|meine zeilen?) (?:wort für wort|wortwörtlich)/,
  it: /non (?:cambiare|modificare|riscrivere|parafrasare) (?:(?:neanche |nemmeno )?una (?:sola )?parola|il (?:mio )?testo|la (?:mia )?(?:storia|battuta|frase)|le (?:mie )?(?:parole|battute|frasi))|leggi parola per parola/,
  nl: /(?:verander|wijzig) (?:geen (?:enkel )?woord|(?:de tekst|mijn woorden|het verhaal|mijn tekst|mijn zinnen|mijn zin|mijn regels) niet)/,
  pl: /nie zmieniaj (?:ani (?:jednego )?słowa|żadnego słowa|tekstu|moich słów|mojej kwestii|moich kwestii|mojej wypowiedzi|historii)/,
  tr: /(?:tek bir kelimeyi|bir kelimeyi|metni|sözlerimi|repliğimi|repliklerimi|hikâyeyi|hikayeyi)(?: bile)? değiştirme/,
  ru: /не (?:меняй|меняйте|изменяй|изменяйте|переписывай|переписывайте|сокращай|сокращайте) (?:ни (?:одного )?слова|(?:мой )?текст|мои слова|мою реплику|мои реплики|мои строки|мою речь|историю)/,
  uk: /не змінюй(?:те)? (?:жодного слова|ні слова|текст|мої слова|мою репліку|мої репліки|історію)/,
  hi: /(?:एक भी शब्द|मेरे शब्द|मेरा संवाद|मेरे संवाद|मेरी पंक्तियाँ|पाठ) (?:मत बदलो|न बदलें|मत बदलना)/,
  bn: /(?:একটি শব্দও|একটিও শব্দ|লেখা|আমার সংলাপ) (?:বদলাবেন না|বদলাবে না|পরিবর্তন করবেন না)/,
  ar: /لا تغيّ?ر (?:كلمة واحدة|النص|كلماتي|كلامي|جملتي|جملي|حواري)/,
  ur: /(?:ایک لفظ بھی|میرے الفاظ|میرا مکالمہ|میرے مکالمے) (?:نہ بدلیں|مت بدلو)/,
  id: /jangan (?:ubah|mengubah) (?:satu kata pun|teksnya|kata-kata saya|dialog saya|kalimat saya)/,
  vi: /đừng (?:thay đổi|sửa) (?:một từ nào|lời tôi|lời thoại của tôi|câu thoại của tôi|văn bản)/,
  zh: /(?:请)?(?:不要改动?(?:一个字|原文|我的话|我的台词)|一个字也不要改|一字不改)/,
  yue: /唔好改(?:一個字|我嘅說話|我嘅對白|我嘅台詞|原文)|一個字都唔好改/,
  ja: /(?:一字一句|一文字も|原文を|(?:私の)?(?:セリフ|台詞)を)変えないで(?:ください)?/,
  ko: /(?:한 글자도|원문을|(?:제 |내 )?대사를) 바꾸지 마세요/,
  th: /อย่าเปลี่ยน(?:แม้แต่คำเดียว|ข้อความ|คำพูดของฉัน|บทพูดของฉัน)/,
  ro: /nu schimba (?:niciun cuvânt|nici măcar un cuvânt|textul|replica mea|replicile mele|povestea)/,
  el: /μην αλλάξεις (?:ούτε (?:μία |μια )?λέξη|το κείμενο|την ατάκα μου|τις ατάκες μου|τα λόγια μου|την ιστορία)/,
  cs: /neměň (?:ani (?:jedno )?slovo|text|moje slova|moji repliku|moje repliky)/,
  fi: /älä muuta (?:sanaakaan|yhtäkään sanaa|tekstiä|sanojani|repliikkiäni|repliikkejäni)/,
  bg: /не променяй (?:нито (?:една )?дума|текста|репликата ми|репликите ми|историята)/,
  da: /(?:ret|ændr) ikke (?:et (?:eneste )?ord|teksten|min replik|mine replikker)/,
  he: /אל תשנה (?:אפילו מילה אחת|מילה|את הטקסט|את השורה שלי|את השורות שלי|את המשפטים שלי)/,
  ms: /jangan ubah (?:satu perkataan pun|teks|kata-kata saya|dialog saya|ayat saya)/,
  sk: /nemeň (?:ani (?:jedno )?slovo|text|moje slová|moju repliku|moje repliky)/,
  sv: /ändra (?:inte ett (?:enda )?ord|inte texten|inte min replik|inte mina repliker|ingenting i texten)/,
  hr: /ne mijenjaj (?:ni (?:jednu )?riječ|tekst|moju repliku|moje replike|priču)/,
  hu: /(?:egyetlen szót se változtass meg|ne változtass meg egy szót sem|ne változtasd meg (?:a szöveget|a szövegemet|a soraimat|a mondatomat))/,
  no: /ikke endre (?:et (?:eneste )?ord|teksten|ordene mine|replikken min|replikkene mine)/,
  sl: /ne spreminjaj (?:niti ene besede|besedila|moje replike|mojih replik|mojih besed)/,
  ca: /no canviïs (?:ni una paraula|el text|la meva frase|les meves frases|les meves línies|les meves paraules)/,
  nn: /ikkje endre (?:eit (?:einaste )?ord|teksten|orda mine|replikken min|replikkane mine)/,
  af: /moenie (?:'n enkele woord|die teks|my woorde|my reëls|my dialoog) verander nie/,
}
const padrao = '^(?:' + Object.values(formas).map(re => re.source).join('|') + ')'
const ordemInteira = new RegExp(padrao + '$', 'iu')
const literalSemVerbo = /^(?:word[ -]for[ -]word|palavra por palavra|palabra por palabra|mot (?:à|pour) mot|wort für wort|parola per parola|дословно|слово в слово|一字一句)$/iu
const ordemSemLimite = new RegExp(padrao, 'iu')

// Um objeto concreto depois de um pedido de alteração pertence à cena.
// Complementos vagos ou mistos não autorizam apagar nem reescrever a frase.
const pedidoIncompleto = /^(?:(?:do not|don't) (?:change|alter|modify|edit|shorten)|n[aã]o (?:mude|altere|modifique)|no (?:cambies?|modifiques?)|ne (?:change[sz]?|modifie[sz]?) pas|non (?:cambiare|modificare)|не (?:меняй|меняйте|изменяй|изменяйте))(?!\p{L})/iu
const objeto = /^(?:(?:do not|don't) (?:change|alter|modify|shorten) (?:my|our|the|a|his|her|this|that|these|those|an)|n[aã]o (?:mude|altere|modifique) (?:[oa]s?|(?:[oa] )?meu|(?:a )?minha|um|uma|esse|essa|este|esta)|no (?:cambies?|modifiques?) (?:mi|el|la|un|una|este|esta)|ne (?:change[sz]?|modifie[sz]?) pas (?:mon|ma|le|la|la couleur de|les)|non (?:cambiare|modificare) (?:il|la|le)|не (?:меняй|меняйте|изменяй|изменяйте)) [\p{L}\p{M}'-]+(?: [\p{L}\p{M}'-]+)*$/iu
const escrita = /(?<!\p{L})(?:words?|lines?|text|wording|story|script|narration|writing|sentences?|phrasing|palavras?|falas?|texto|hist[oó]ria|frase|roteiro|escrita|narra[çc][aã]o|palabras?|líneas?|historia|répliques?|battut[ae]|реплик\p{L}*|mots?|texte|histoire|parol[ae]|testo|storia|слов\p{L}*|текст\p{L}*|истори\p{L}*)(?!\p{L})/iu

export function separarOrdem0201(ideia: string): string | null {
  let fala: string | undefined
  // A pontuação interna não encerra a fala citada. Preserve os índices do texto original.
  const citacoes = [...ideia.matchAll(/"[^"]*"|“[^”]*”|„[^“”]*[“”]|«[^»]*»|‹[^›]*›|「[^」]*」|『[^』]*』|(?<![\p{L}\p{N}])['‘][\s\S]*?['’](?![\p{L}\p{N}])/gu)]
  for (const trecho of ideia.matchAll(/[^.:：!！。।۔\r\n]+/gu)) {
    if (citacoes.some(c => trecho.index >= c.index && trecho.index < c.index + c[0].length)) continue
    // Depois de dois-pontos a frase pertence a quem a introduziu.
    if (/[:：]\s*$/u.test(ideia.slice(0, trecho.index))) continue
    const frase = trecho[0].normalize('NFC').replace(/\*\*|__/g, '').trim().replace(/\s+/gu, ' ').replace(/’/g, "'")
      .replace(/^(?:please|por favor|bitte|s'il vous plaît),? /iu, '')
    if (ordemInteira.test(frase) || literalSemVerbo.test(frase)) {
      const antes = ideia.slice(0, trecho.index).trim()
      const depois = ideia.slice(trecho.index + trecho[0].length).replace(/^[.:：!！。।۔]+/u, '').trim()
      if (!antes && !depois && literalSemVerbo.test(frase)) return null
      if (fala || (antes && depois)) return ideia
      fala = antes || depois || ideia
    } else if (ordemSemLimite.test(frase) || pedidoIncompleto.test(frase)) {
      if (!objeto.test(frase) || escrita.test(frase)) return ideia
    }
  }
  return fala ?? null
}
