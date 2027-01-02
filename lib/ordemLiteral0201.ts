import type { NarrationLanguage } from './narrationCatalog'

// Só uma frase inteira pode autorizar a remoção. Um verbo como “mudar”
// exige um complemento de escrita. “Parafrasear” já identifica o assunto.
const formas: Record<NarrationLanguage, RegExp> = {
  en: /(?:do not|don't) (?:change|alter|modify|edit|rewrite|reword|shorten|summari[sz]e|paraphrase) (?:(?:a|one|any|my|the|this|these|our) )?(?:(?:single|original|exact|own|written) )?(?:words?|text|script|story|narration|phrasing|wording|sentences?|way I (?:write|wrote it)|how I (?:write|wrote it))(?:(?: of| in) (?:my|the) (?:story|text|script))?|(?:do not|don't) (?:paraphrase|rewrite|reword|summari[sz]e)|(?:keep|use|read|say) (?:every word|(?:my|the|these) (?:(?:own|exact|original) )?(?:wording|words|phrasing|text|story|script))(?: as written| verbatim)?|(?:read |say )?(?:exactly as written|word[ -]for[ -]word|verbatim)|without (?:changing|altering|paraphrasing|rewording|editing) (?:a (?:single )?word|any words?|(?:my|the) (?:words?|text|wording|script))/,
  pt: /(?:n[aã]o (?:mude|altere|modifique|reescreva|parafraseie|resuma)|sem (?:mudar|alterar|modificar|resumir)) (?:nada n[oa] )?(?:(?:nem |sequer )?(?:nenhuma|uma|um|o|a|as|esse|essa|este|esta) )?(?:(?:meu|minha|minhas) )?(?:s[oó] |[uú]nica )?(?:palavras?|texto|hist[oó]ria|roteiro|narra[çc][aã]o|frase|escrita|jeito de escrever|forma de escrever|modo de escrever)(?: sequer| do (?:meu )?texto| da (?:minha )?hist[oó]ria)?|n[aã]o (?:reescreva|parafraseie|resuma)|(?:use|mantenha|leia) (?:as )?minhas (?:próprias )?palavras(?: exatas)?|palavra por palavra/,
  es: /(?:no (?:cambi(?:es?|ar)|modifi(?:ques?|car)|alter(?:es?|ar)|reescrib(?:as?|ir)|parafrase(?:es?|ar)|resum(?:as?|ir))|sin (?:cambiar|modificar|alterar|resumir)) (?:ni )?(?:(?:una|la|el|las|mi|mis|ninguna) )?(?:sola )?(?:palabras?|texto|historia|guion|guión|narración|frase)(?: de mi historia| de mi texto)?|no (?:reescribas|parafrasees)|(?:usa|lee) mis palabras|palabra por palabra/,
  fr: /ne (?:change[sz]?|modifie[sz]?|reformule[sz]?|résume[sz]?) (?:pas |rien à |aucun )(?:(?:un|une|le|la|les|mes|mon|ma) )?(?:seul )?(?:mots?|texte|histoire|récit|phrase)|sans (?:changer|modifier|reformuler) (?:un mot|le texte|les mots)|mot (?:pour|à) mot/,
  de: /(?:(?:bitte )?(?:ändere|verändere|ändert) (?:kein einziges wort|kein wort|nichts am text|(?:den text|die geschichte|meine worte|meinen text|meine geschichte) nicht)|(?:den text|die geschichte|meine worte) nicht (?:ändern|verändern|umschreiben|umformulieren|kürzen)|kein wort ändern|wort für wort|wortwörtlich)/,
  it: /non (?:cambiare|modificare|riscrivere|parafrasare) (?:(?:neanche |nemmeno )?una (?:sola )?parola|il (?:mio )?testo|la (?:mia )?storia|le (?:mie )?parole)|parola per parola/,
  nl: /(?:verander|wijzig) (?:geen (?:enkel )?woord|(?:de tekst|mijn woorden|het verhaal) niet)|woord voor woord/,
  pl: /nie zmieniaj (?:ani (?:jednego )?słowa|żadnego słowa|tekstu|moich słów|historii)|słowo w słowo/,
  tr: /(?:tek bir kelimeyi|bir kelimeyi|metni|sözlerimi|hikâyeyi|hikayeyi)(?: bile)? değiştirme|kelimesi kelimesine/,
  ru: /не (?:меняй|меняйте|изменяй|изменяйте|переписывай|переписывайте|сокращай|сокращайте) (?:ни (?:одного )?слова|(?:мой )?текст|мои слова|историю)|дословно|слово в слово/,
  uk: /не змінюй(?:те)? (?:жодного слова|ні слова|текст|мої слова|історію)/,
  hi: /(?:एक भी शब्द|मेरे शब्द|पाठ) (?:मत बदलो|न बदलें|मत बदलना)/,
  bn: /(?:একটি শব্দও|একটিও শব্দ|লেখা) (?:বদলাবেন না|বদলাবে না|পরিবর্তন করবেন না)/,
  ar: /لا تغيّر (?:كلمة واحدة|النص|كلماتي)|لا تغير (?:كلمة واحدة|النص|كلماتي)/,
  ur: /(?:ایک لفظ بھی|میرے الفاظ) (?:نہ بدلیں|مت بدلو)/,
  id: /jangan (?:ubah|mengubah) (?:satu kata pun|teksnya|kata-kata saya)/,
  vi: /đừng (?:thay đổi|sửa) (?:một từ nào|lời tôi|văn bản)/,
  zh: /(?:请)?(?:不要改动?(?:一个字|原文|我的话)|一个字也不要改|一字不改)/,
  yue: /唔好改(?:一個字|我嘅說話|原文)|一個字都唔好改/,
  ja: /(?:一字一句|一文字も|原文を)変えないで(?:ください)?/,
  ko: /(?:한 글자도|원문을) 바꾸지 마세요/,
  th: /อย่าเปลี่ยน(?:แม้แต่คำเดียว|ข้อความ|คำพูดของฉัน)/,
  ro: /nu schimba (?:niciun cuvânt|nici măcar un cuvânt|textul|povestea)/,
  el: /μην αλλάξεις (?:ούτε (?:μία |μια )?λέξη|το κείμενο|την ιστορία)/,
  cs: /neměň (?:ani (?:jedno )?slovo|text|moje slova)/,
  fi: /älä muuta (?:sanaakaan|yhtäkään sanaa|tekstiä|sanojani)/,
  bg: /не променяй (?:нито (?:една )?дума|текста|историята)/,
  da: /(?:ret|ændr) ikke (?:et (?:eneste )?ord|teksten)/,
  he: /אל תשנה (?:אפילו מילה אחת|מילה|את הטקסט)/,
  ms: /jangan ubah (?:satu perkataan pun|teks|kata-kata saya)/,
  sk: /nemeň (?:ani (?:jedno )?slovo|text|moje slová)/,
  sv: /ändra (?:inte ett (?:enda )?ord|inte texten|ingenting i texten)/,
  hr: /ne mijenjaj (?:ni (?:jednu )?riječ|tekst|priču)/,
  hu: /(?:egyetlen szót se változtass meg|ne változtass meg egy szót sem|ne változtasd meg a szöveget)/,
  no: /ikke endre (?:et (?:eneste )?ord|teksten|ordene mine)/,
  sl: /ne spreminjaj (?:niti ene besede|besedila|mojih besed)/,
  ca: /no canviïs (?:ni una paraula|el text|les meves paraules)/,
  nn: /ikkje endre (?:eit (?:einaste )?ord|teksten|orda mine)/,
  af: /moenie (?:'n enkele woord|die teks|my woorde) verander nie/,
}
const padrao = '^(?:' + Object.values(formas).map(re => re.source).join('|') + ')'
const ordemInteira = new RegExp(padrao + '$', 'iu')
const ordemSemLimite = new RegExp(padrao, 'iu')

// Um objeto concreto depois de um pedido de alteração pertence à cena.
// Complementos vagos ou mistos não autorizam apagar nem reescrever a frase.
const objeto = /^(?:(?:do not|don't) (?:change|alter|modify|shorten) (?:my|our|the|a|his|her|this|that|these|those|an)|n[aã]o (?:mude|altere|modifique) (?:[oa]s?|(?:[oa] )?meu|(?:a )?minha|um|uma|esse|essa|este|esta)|no (?:cambies?|modifiques?) (?:mi|el|la|un|una|este|esta)|ne (?:change[sz]?|modifie[sz]?) pas (?:mon|ma|le|la|la couleur de|les)|non (?:cambiare|modificare) (?:il|la|le)|не (?:меняй|меняйте|изменяй|изменяйте)) [\p{L}\p{M}'-]+(?: [\p{L}\p{M}'-]+)*$/iu
const escrita = /(?<!\p{L})(?:words?|text|wording|story|script|narration|writing|sentences?|phrasing|palavras?|texto|hist[oó]ria|frase|roteiro|escrita|narra[çc][aã]o|palabras?|historia|mots?|texte|histoire|parol[ae]|testo|storia|слов\p{L}*|текст\p{L}*|истори\p{L}*)(?!\p{L})/iu

export function separarOrdem0201(ideia: string, antiga: RegExp, literal: RegExp): string | null {
  let fala: string | undefined
  for (const trecho of ideia.matchAll(/[^.:：!！。।۔\r\n]+/gu)) {
    const frase = trecho[0].normalize('NFC').replace(/\*\*|__/g, '').trim().replace(/\s+/gu, ' ').replace(/’/g, "'")
      .replace(/^(?:please|por favor|bitte|s'il vous plaît),? /iu, '')
    if (ordemInteira.test(frase)) {
      const antes = ideia.slice(0, trecho.index).trim()
      const depois = ideia.slice(trecho.index + trecho[0].length).replace(/^[.:：!！。।۔]+/u, '').trim()
      if (fala || (antes && depois)) return ideia
      fala = antes || depois || ideia
    } else if (ordemSemLimite.test(frase) || antiga.test(frase) || literal.test(frase)) {
      if (!objeto.test(frase) || escrita.test(frase)) return ideia
    }
  }
  return fala ?? null
}
