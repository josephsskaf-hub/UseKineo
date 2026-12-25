import { useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'

// Só o texto novo desta home. O que o site já traduz continua saindo do dicionário de sempre.
// Russo, hebraico, holandês e polonês moram no dicionário deles (lib/ui/interface), que só baixa para quem escolhe a língua.
export const TEXTO_ZERO: Readonly<Record<string, readonly [es: string, de: string, fr: string, it: string]>> = {
  'A whale rises beside a sailor who stopped believing.': ['Una ballena emerge junto a un marinero que había dejado de creer.', 'Ein Wal taucht neben einem Seemann auf, der nicht mehr glaubte.', 'Une baleine surgit près d’un marin qui n’y croyait plus.', 'Una balena emerge accanto a un marinaio che non credeva più.'],
  'A tiger runs out of the winter forest, straight at you.': ['Un tigre sale corriendo del bosque invernal, directo hacia ti.', 'Ein Tiger stürmt aus dem Winterwald, direkt auf dich zu.', 'Un tigre jaillit de la forêt d’hiver, droit sur vous.', 'Una tigre esce di corsa dal bosco d’inverno, dritta verso di te.'],
  'The last astronaut walks toward a planet that should not be there.': ['El último astronauta camina hacia un planeta que no debería estar ahí.', 'Der letzte Astronaut geht auf einen Planeten zu, der nicht da sein dürfte.', 'Le dernier astronaute marche vers une planète qui ne devrait pas être là.', 'L’ultimo astronauta cammina verso un pianeta che non dovrebbe esserci.'],
  'The midnight train stops for one passenger.': ['El tren de medianoche se detiene por un solo pasajero.', 'Der Mitternachtszug hält für einen einzigen Fahrgast.', 'Le train de minuit s’arrête pour un seul passager.', 'Il treno di mezzanotte si ferma per un solo passeggero.'],
  'An old fisherman sees a light where no boat should be.': ['Un viejo pescador ve una luz donde no debería haber ningún barco.', 'Ein alter Fischer sieht ein Licht, wo kein Boot sein dürfte.', 'Un vieux pêcheur voit une lumière là où aucun bateau ne devrait être.', 'Un vecchio pescatore vede una luce dove non dovrebbe esserci nessuna barca.'],
  'After eleven years, a truck turns up her road.': ['Después de once años, una camioneta toma su camino.', 'Nach elf Jahren biegt ein Truck in ihre Straße ein.', 'Après onze ans, un pick-up s’engage sur son chemin.', 'Dopo undici anni, un pick-up imbocca la sua strada.'],
  'She was about to drive away when the upstairs light came on.': ['Estaba a punto de irse cuando se encendió la luz de arriba.', 'Sie wollte gerade losfahren, als oben das Licht anging.', 'Elle allait repartir quand la lumière de l’étage s’est allumée.', 'Stava per andarsene quando si è accesa la luce al piano di sopra.'],
  'Every night he waits for the same train. Tonight it stops.': ['Cada noche espera el mismo tren. Esta noche se detiene.', 'Jede Nacht wartet er auf denselben Zug. Heute hält er an.', 'Chaque nuit, il attend le même train. Ce soir, il s’arrête.', 'Ogni notte aspetta lo stesso treno. Stanotte si ferma.'],
  'A tiny dragon meets his very first flame.': ['Un dragoncito conoce su primera llama.', 'Ein kleiner Drache begegnet seiner allerersten Flamme.', 'Un petit dragon découvre sa toute première flamme.', 'Un draghetto incontra la sua prima fiamma.'],
  'A little fox crosses the night sky on a paper bird.': ['Un zorrito cruza el cielo nocturno en un pájaro de papel.', 'Ein kleiner Fuchs fliegt auf einem Papiervogel durch die Nacht.', 'Un petit renard traverse la nuit sur un oiseau de papier.', 'Una piccola volpe attraversa la notte su un uccello di carta.'],
  'An old robot finds the last green leaf in the world.': ['Un viejo robot encuentra la última hoja verde del mundo.', 'Ein alter Roboter findet das letzte grüne Blatt der Welt.', 'Un vieux robot trouve la dernière feuille verte du monde.', 'Un vecchio robot trova l’ultima foglia verde del mondo.'],
  'A girl with a lantern wakes the giant of the forest.': ['Una niña con un farol despierta al gigante del bosque.', 'Ein Mädchen mit Laterne weckt den Riesen des Waldes.', 'Une fillette à la lanterne réveille le géant de la forêt.', 'Una bambina con la lanterna sveglia il gigante del bosco.'],
  'Inside a ship as big as a city.': ['Dentro de un barco tan grande como una ciudad.', 'Im Inneren eines Schiffs, groß wie eine Stadt.', 'À l’intérieur d’un navire grand comme une ville.', 'Dentro una nave grande come una città.'],
  'Kineo AI Video Generator: turn an idea or script into a narrated AI film': ['Kineo, generador de video con IA: convierte una idea o un guion en una película narrada', 'Kineo KI-Videogenerator: aus einer Idee oder einem Skript wird ein erzählter Film', 'Kineo, générateur de vidéo IA : transformez une idée ou un script en film narré', 'Kineo, generatore di video IA: trasforma un’idea o un copione in un film narrato'],
  'Generate video': ['Generar video', 'Video erstellen', 'Générer la vidéo', 'Genera video'],
  'Type your idea': ['Escribe tu idea', 'Schreib deine Idee', 'Écrivez votre idée', 'Scrivi la tua idea'],
  'Your film idea or script': ['Tu idea de película o guion', 'Deine Filmidee oder dein Skript', 'Votre idée de film ou votre script', 'La tua idea di film o il copione'],
  'Your cartoon idea': ['Tu idea de dibujo animado', 'Deine Cartoon-Idee', 'Votre idée de dessin animé', 'La tua idea di cartone'],
  'Your idea': ['Tu idea', 'Deine Idee', 'Votre idée', 'La tua idea'],
  Realistic: ['Realista', 'Realistisch', 'Réaliste', 'Realistico'],
  Cartoon: ['Dibujo', 'Cartoon', 'Dessin animé', 'Cartone'],
  Create: ['Crear', 'Erstellen', 'Créer', 'Crea'],
  Watch: ['Ver', 'Ansehen', 'Regarder', 'Guarda'],
  'Pause the films': ['Pausar las películas', 'Filme anhalten', 'Mettre les films en pause', 'Metti in pausa i film'],
  'Play the films': ['Reproducir las películas', 'Filme abspielen', 'Lire les films', 'Riproduci i film'],
  Close: ['Cerrar', 'Schließen', 'Fermer', 'Chiudi'],
  'Choose a scene': ['Elige una escena', 'Szene wählen', 'Choisir une scène', 'Scegli una scena'],
  'From idea to posted Short in 3 steps.': ['De la idea al Short publicado en 3 pasos.', 'Von der Idee zum fertigen Short in 3 Schritten.', 'De l’idée au Short publié en 3 étapes.', 'Dall’idea allo Short pubblicato in 3 passi.'],
  'Type a topic': ['Escribe un tema', 'Thema eingeben', 'Écrivez un sujet', 'Scrivi un tema'],
  'One line, or paste your own script.': ['Una línea, o pega tu propio guion.', 'Eine Zeile, oder füge dein Skript ein.', 'Une ligne, ou collez votre script.', 'Una riga, oppure incolla il tuo copione.'],
  'Kineo builds it': ['Kineo lo crea', 'Kineo erstellt ihn', 'Kineo le crée', 'Kineo lo crea'],
  'Script, voiceover, footage and captions.': ['Guion, narración, escenas y subtítulos.', 'Skript, Stimme, Szenen und Untertitel.', 'Script, voix, images et sous-titres.', 'Copione, voce, scene e sottotitoli.'],
  'Download & post': ['Descarga y publica', 'Laden und posten', 'Téléchargez et publiez', 'Scarica e pubblica'],
  'Ready for YouTube, TikTok and Reels.': ['Listo para YouTube, TikTok y Reels.', 'Bereit für YouTube, TikTok und Reels.', 'Prêt pour YouTube, TikTok et Reels.', 'Pronto per YouTube, TikTok e Reels.'],
  'Made with Kineo': ['Hecho con Kineo', 'Mit Kineo gemacht', 'Fait avec Kineo', 'Fatto con Kineo'],
  'Create with Kineo': ['Crea con Kineo', 'Mit Kineo erstellen', 'Créer avec Kineo', 'Crea con Kineo'],
  Films: ['Películas', 'Filme', 'Films', 'Film'],
  Cartoons: ['Dibujos', 'Cartoons', 'Dessins animés', 'Cartoni'],
  'About Kineo': ['Sobre Kineo', 'Über Kineo', 'À propos de Kineo', 'Informazioni su Kineo'],
  'Comparisons, formats and questions': ['Comparaciones, formatos y preguntas', 'Vergleiche, Formate und Fragen', 'Comparatifs, formats et questions', 'Confronti, formati e domande'],
  'The next film is yours.': ['La próxima película es tuya.', 'Der nächste Film ist deiner.', 'Le prochain film est le vôtre.', 'Il prossimo film è tuo.'],
  'Guides and comparisons': ['Guías y comparaciones', 'Ratgeber und Vergleiche', 'Guides et comparatifs', 'Guide e confronti'],
  Affiliates: ['Afiliados', 'Partnerprogramm', 'Affiliation', 'Affiliati'],
  'Install Kineo': ['Instalar Kineo', 'Kineo installieren', 'Installer Kineo', 'Installa Kineo'],
  'Use this idea': ['Usar esta idea', 'Idee verwenden', 'Utiliser cette idée', 'Usa questa idea'],
  'Make a cartoon': ['Crear un dibujo', 'Cartoon erstellen', 'Créer un dessin animé', 'Crea un cartone'],
  'A narrated film from one idea or script': ['Una película narrada a partir de una idea o un guion', 'Ein erzählter Film aus einer Idee oder einem Skript', 'Un film narré à partir d’une idée ou d’un script', 'Un film narrato da un’idea o un copione'],
  'Turn one character into a series': ['Convierte un personaje en una serie', 'Mach aus einer Figur eine Serie', 'Faites d’un personnage une série', 'Trasforma un personaggio in una serie'],
  'Make films from the chat': ['Crea películas desde el chat', 'Filme direkt aus dem Chat', 'Créez des films depuis le chat', 'Crea film dalla chat'],
  'How many films a month?': ['¿Cuántas películas al mes?', 'Wie viele Filme im Monat?', 'Combien de films par mois ?', 'Quanti film al mese?'],
  Monthly: ['Mensual', 'Monatlich', 'Mensuel', 'Mensile'],
  Annual: ['Anual', 'Jährlich', 'Annuel', 'Annuale'],
  Billing: ['Facturación', 'Abrechnung', 'Facturation', 'Fatturazione'],
  'film a month': ['película al mes', 'Film im Monat', 'film par mois', 'film al mese'],
  'films a month': ['películas al mes', 'Filme im Monat', 'films par mois', 'film al mese'],
  'Film length': ['Duración de la película', 'Filmlänge', 'Durée du film', 'Durata del film'],
  '{s} s': ['{s} s', '{s} s', '{s} s', '{s} s'],
  '{s} seconds, {n} credits each': ['{s} segundos, {n} créditos cada una', 'je {s} Sekunden, {n} Credits', '{s} secondes, {n} crédits chacun', '{s} secondi, {n} crediti ciascuno'],
  '{s} seconds, {n} credits': ['{s} segundos, {n} créditos', '{s} Sekunden, {n} Credits', '{s} secondes, {n} crédits', '{s} secondi, {n} crediti'],
  '/year': ['/año', '/Jahr', '/an', '/anno'],
  'For your first AI videos.': ['Para tus primeros videos con IA.', 'Für deine ersten KI-Videos.', 'Pour vos premières vidéos IA.', 'Per i tuoi primi video IA.'],
  'For creators who post every week.': ['Para quienes publican cada semana.', 'Für alle, die jede Woche posten.', 'Pour ceux qui publient chaque semaine.', 'Per chi pubblica ogni settimana.'],
  'For brands, agencies and daily posting.': ['Para marcas, agencias y publicación diaria.', 'Für Marken, Agenturen und tägliche Posts.', 'Pour les marques, les agences et un rythme quotidien.', 'Per brand, agenzie e post quotidiani.'],
  '{n} credits every month.': ['{n} créditos cada mes.', '{n} Credits jeden Monat.', '{n} crédits chaque mois.', '{n} crediti ogni mese.'],
  'Select Starter': ['Elegir Starter', 'Starter wählen', 'Choisir Starter', 'Scegli Starter'],
  'Get Creator': ['Elegir Creator', 'Creator wählen', 'Choisir Creator', 'Scegli Creator'],
  'Select Studio': ['Elegir Studio', 'Studio wählen', 'Choisir Studio', 'Scegli Studio'],
  'Standard films, using the credits of each month. Cancel anytime.': ['Películas estándar, con los créditos de cada mes. Cancela cuando quieras.', 'Standardfilme, mit den Credits des Monats. Jederzeit kündbar.', 'Films standard, avec les crédits du mois. Annulez à tout moment.', 'Film standard, con i crediti del mese. Annulla quando vuoi.'],
}
const COLUNA: Readonly<Record<string, number>> = { es: 0, de: 1, fr: 2, it: 3 }

export function useTextoZero() {
  const idioma = useInterfaceLanguage()
  const copia = useUiCopy()
  return (en: string) => {
    const coluna = COLUNA[idioma]
    return (coluna === undefined ? undefined : TEXTO_ZERO[en]?.[coluna]) ?? copia(en)
  }
}
