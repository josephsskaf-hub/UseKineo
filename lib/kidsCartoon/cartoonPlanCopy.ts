const copy = {
  en: {
    title: 'Choose a plan', story: 'Your cartoon', credit: 'credits', month: 'mo',
    episode: 'episode', episodes: 'episodes', upTo: 'Up to', per: 'per episode',
    go: 'Continue with', busy: 'Opening checkout…', compare: 'Compare all plans', back: 'Back to my cartoon',
    note: 'Renews monthly. Cancel anytime. Review the total at checkout, then return here to make your cartoon.',
    failure: 'Checkout didn’t open. Try again or compare all plans.',
    storage: 'Allow storage in this tab to keep your story through checkout. Then try again.',
    verify: 'Unable to verify your plan. Try again.',
  },
  es: {
    title: 'Elige un plan', story: 'Tu dibujo animado', credit: 'créditos', month: 'mes',
    episode: 'episodio', episodes: 'episodios', upTo: 'Hasta', per: 'por episodio',
    go: 'Continuar con', busy: 'Abriendo el pago…', compare: 'Comparar todos los planes', back: 'Volver a mi dibujo',
    note: 'Renovación mensual. Cancela cuando quieras. Revisa el total antes de pagar y vuelve para crear tu dibujo.',
    failure: 'No se abrió el pago. Vuelve a intentarlo o compara los planes.',
    storage: 'Permite el almacenamiento en esta pestaña para conservar tu historia. Luego vuelve a intentarlo.',
    verify: 'No se pudo verificar el plan. Vuelve a intentarlo.',
  },
  de: {
    title: 'Wähle einen Tarif', story: 'Dein Cartoon', credit: 'Credits', month: 'Monat',
    episode: 'Folge', episodes: 'Folgen', upTo: 'Bis zu', per: 'pro Folge',
    go: 'Weiter mit', busy: 'Zahlung wird geöffnet…', compare: 'Alle Tarife vergleichen', back: 'Zurück zu meinem Cartoon',
    note: 'Monatliche Verlängerung. Jederzeit kündbar. Prüfe den Gesamtpreis vor dem Bezahlen. Danach kannst du hier deinen Cartoon erstellen.',
    failure: 'Zahlung nicht geöffnet. Versuche es erneut oder vergleiche die Tarife.',
    storage: 'Erlaube das Speichern in diesem Tab, damit deine Geschichte erhalten bleibt. Versuche es dann erneut.',
    verify: 'Tarif konnte nicht geprüft werden. Versuche es erneut.',
  },
  fr: {
    title: 'Choisis ton forfait', story: 'Ton dessin animé', credit: 'crédits', month: 'mois',
    episode: 'épisode', episodes: 'épisodes', upTo: 'Jusqu’à', per: 'par épisode',
    go: 'Continuer avec', busy: 'Ouverture du paiement…', compare: 'Comparer les forfaits', back: 'Retour à mon dessin animé',
    note: 'Renouvellement mensuel. Résiliation à tout moment. Vérifie le total avant de payer, puis reviens créer ton dessin animé.',
    failure: 'Le paiement ne s’est pas ouvert. Réessaie ou compare les forfaits.',
    storage: 'Autorise le stockage dans cet onglet pour conserver ton histoire. Puis réessaie.',
    verify: 'Vérification du forfait impossible. Réessaie.',
  },
  it: {
    title: 'Scegli un piano', story: 'Il tuo cartone', credit: 'crediti', month: 'mese',
    episode: 'episodio', episodes: 'episodi', upTo: 'Fino a', per: 'per episodio',
    go: 'Continua con', busy: 'Apertura del pagamento…', compare: 'Confronta tutti i piani', back: 'Torna al mio cartone',
    note: 'Rinnovo mensile. Disdici quando vuoi. Controlla il totale prima di pagare e torna qui per creare il tuo cartone.',
    failure: 'Il pagamento non si è aperto. Riprova o confronta i piani.',
    storage: 'Consenti il salvataggio in questa scheda per conservare la storia. Poi riprova.',
    verify: 'Impossibile verificare il piano. Riprova.',
  },
  pt: {
    title: 'Escolha um plano', story: 'Seu desenho', credit: 'créditos', month: 'mês',
    episode: 'episódio', episodes: 'episódios', upTo: 'Até', per: 'por episódio',
    go: 'Continuar com', busy: 'Abrindo pagamento…', compare: 'Comparar todos os planos', back: 'Voltar ao meu desenho',
    note: 'Renovação mensal. Cancele quando quiser. Confira o total antes de pagar e volte aqui para criar seu desenho.',
    failure: 'O pagamento não abriu. Tente de novo ou compare os planos.',
    storage: 'Permita o armazenamento nesta aba para manter a história durante a compra. Depois, tente de novo.',
    verify: 'Não consegui verificar seu plano. Tente de novo.',
  },
}

export function cartoonPlanCopy(lang: string) {
  return lang === 'es' || lang === 'de' || lang === 'fr' || lang === 'it' || lang === 'pt' ? copy[lang] : copy.en
}
