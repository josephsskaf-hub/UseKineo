// Dez histórias inventadas para ler a linha final. [imagem, fala, rótulo]: 'detalhe' = a coisa ou a parte do corpo é o assunto; 'acao' = corpo que age;
// 'ambiente' = o lugar ou a luz é o assunto; 'plano' = a imagem já diz o enquadramento. muda = a última imagem é em outro lugar que a primeira.
const e = (nome, aparencia) => ({ nome, aparencia })
export const HISTORIAS_2612 = [
  { id: 'relojoeiro', ideia: 'Tomas is an old clockmaker with a grey beard. He wears a brown apron.', elenco: [e('Tomas', 'an old man with a grey beard')], muda: false, partes: [
    ['Tomas leans over a workbench in his clock shop at night', 'Every night Tomas stays late in the shop.', 'acao'], ['Tomas walks along a wall of ticking clocks', 'He listens to every clock on the wall.', 'acao'],
    ['close-up of Tomas squinting at a brass pocket watch', 'One of them has stopped.', 'plano'], ['Tomas picks up a brass pocket watch from the workbench', 'He lifts it, and it is warm.', 'acao'],
    ['every lamp in the clock shop goes dark around Tomas', 'Then the lights go out.', 'ambiente'], ['Tomas slowly turns toward the front door of the clock shop', 'Someone is knocking.', 'acao'],
    ['Tomas stands still in his clock shop at night, holding a brass pocket watch', 'And the watch begins to tick.', 'acao']] },
  { id: 'padeira', ideia: 'Ida is a baker, 60 years old, with white hair in a bun. She wears a blue apron.', elenco: [e('Ida', 'a woman of 60 with white hair in a bun')], muda: true, partes: [
    ['Ida kneads bread dough on a wooden table in a small bakery', 'Ida has baked the same bread for forty years.', 'acao'], ['Ida opens a hot oven and pulls out a loaf', 'One loaf is always for him.', 'acao'],
    ['a single loaf of bread wrapped in a white cloth', 'She wraps it and waits.', 'detalhe'], ['Ida looks out of the bakery window at the empty street', 'Today he does not come.', 'acao'],
    ['Ida hurries through a snowy park with a loaf under her arm', 'So she goes looking for him.', 'acao'], ['Ida sits on a frozen bench in a snowy park beside an old man', 'He was waiting for her on their bench.', 'acao']] },
  { id: 'mergulhador', ideia: 'Kai is a diver, 28 years old, with a shaved head and a black wetsuit.', elenco: [e('Kai', 'a man of 28 with a shaved head')], muda: false, partes: [
    ['Kai swims down along a coral wall in deep blue water', 'At thirty meters the light turns blue.', 'acao'], ['an enormous sunken ship appears in the dark water', 'Then the ship appears.', 'ambiente'],
    ['Kai grabs a rusted railing and pulls himself inside the ship', 'Nobody has been inside since 1951.', 'acao'], ['a silver ring resting in white sand', 'On the floor there is a ring.', 'detalhe'],
    ['Kai reaches for the silver ring with a gloved hand', 'He reaches for it.', 'acao'], ['a shadow passes over the sunken ship and the water goes dark', 'And something above him moves.', 'ambiente']] },
  { id: 'garrafa', ideia: 'Lena finds a blue glass bottle by the river. Lena is 12, with two blond braids and a yellow raincoat.', elenco: [e('Lena', 'a girl of 12 with two blond braids')], muda: false, partes: [
    ['Lena bends down on a river bank and lifts a blue glass bottle', 'Lena finds a bottle in the river.', 'acao'], ['a tiny folded note inside a blue glass bottle', 'There is a note inside.', 'detalhe'],
    ['Lena runs along the river bank past stacked boxes and old bottles', 'She runs to tell her brother.', 'acao'], ['seen from behind, Lena climbs a wooden fence', 'But the fence is locked.', 'plano'],
    ['Lena sits on the grass and places the bottle beside a cardboard box', 'So she writes an answer.', 'acao'], ['Lena throws a blue glass bottle back into the river', 'And the river takes it.', 'acao']] },
  { id: 'trem', ideia: 'Marcus is a train driver, 45, with a thick moustache and a grey cap.', elenco: [e('Marcus', 'a man of 45 with a thick moustache')], muda: true, partes: [
    ['Marcus climbs into the cabin of an old night train', 'The last train leaves at midnight.', 'acao'], ['a hand pulls a heavy brass lever', 'Marcus pulls the lever.', 'detalhe'],
    ['the night train rushes through a forest in heavy rain', 'The forest goes by in the rain.', 'ambiente'], ['Marcus wipes the wet window and stares ahead', 'Then he sees a light on the track.', 'acao'],
    ['wide shot of the train stopping in front of a small lantern', 'He stops just in time.', 'plano'], ['Marcus kneels beside a lost boy on a station platform at sunrise', 'A boy had been lost for two days.', 'acao']] },
  { id: 'pianista', ideia: 'Clara is a pianist, 70, with silver hair and a green velvet dress.', elenco: [e('Clara', 'a woman of 70 with silver hair')], muda: false, partes: [
    ['Clara walks onto a dark theatre stage toward a grand piano', 'Clara has not played for ten years.', 'acao'], ['wrinkled fingers hover above piano keys', 'Her hands still remember.', 'detalhe'],
    ['Clara closes her eyes and plays a grand piano', 'She plays the first song she ever learned.', 'acao'], ['an empty theatre with one light on the seats', 'There is nobody in the seats.', 'ambiente'],
    ['Clara stops and turns to the empty seats of the theatre', 'Then somebody claps.', 'acao'], ['Clara stands on the dark theatre stage beside a grand piano, smiling', 'He came after all.', 'acao']] },
  { id: 'astronauta', ideia: 'Yara is an astronaut, 35, with short curly hair and a white suit.', elenco: [e('Yara', 'a woman of 35 with short curly hair')], muda: false, partes: [
    ['Yara floats through a narrow space station corridor', 'Yara is alone on the station.', 'acao'], ['a red warning light blinking on a metal panel', 'At four in the morning a light comes on.', 'detalhe'],
    ['Yara pushes a round hatch and looks inside', 'The hatch was closed. Now it is open.', 'acao'], ['the lights of the space station corridor go off one by one', 'The lights go off, one by one.', 'ambiente'],
    ['over the shoulder of Yara as a glove floats past', 'A glove floats past her. It is not hers.', 'plano'], ['Yara slowly turns around in the narrow space station corridor', 'She turns around.', 'acao']] },
  { id: 'carteiro', ideia: 'Bento is a postman, 50, with a round face and a red bicycle. He wears a khaki jacket.', elenco: [e('Bento', 'a man of 50 with a round face')], muda: false, partes: [
    ['Bento rides a red bicycle down a hill in a small village', 'Bento knows every door in the village.', 'acao'], ['an old letter with a broken wax seal', 'But this letter has no name.', 'detalhe'],
    ['Bento knocks on a tall green door', 'He tries every door.', 'acao'], ['Bento sits on the church steps and opens the letter', 'At last he opens it.', 'acao'],
    ['rain begins to fall over the small village', 'Then it starts to rain.', 'ambiente'], ['Bento stands beside his red bicycle on the hill above the small village', 'The letter was for him.', 'acao']] },
  { id: 'cozinha', juntas: 1, ideia: 'Rosa is a cook, 40, with a red bandana and strong arms.', elenco: [e('Rosa', 'a woman of 40 with a red bandana')], muda: false, partes: [
    ['Rosa chops onions in a busy restaurant kitchen', 'Tonight the kitchen is full.', 'acao'], ['Rosa carries a tall stack of plates across the kitchen', 'Everyone is shouting.', 'acao'],
    ['Rosa turns and catches a falling pan', 'And one pan is falling.', 'acao'], ['a spoonful of dark red sauce', 'One taste decides everything.', 'detalhe'],
    ['Rosa walks out of the restaurant kitchen holding a plate', 'She serves it herself.', 'acao'], ['Rosa watches an old man eat at a small table', 'Her father takes the first bite.', 'acao']] },
  { id: 'farol', juntas: 1, ideia: 'Nils is a lighthouse keeper, 65, with a white beard and a black wool coat.', elenco: [e('Nils', 'a man of 65 with a white beard')], muda: true, partes: [
    ['Nils climbs a spiral staircase inside a lighthouse', 'Every evening Nils climbs the stairs.', 'acao'], ['Nils lights a huge lamp at the top of a lighthouse', 'He lights the lamp for the ships.', 'acao'],
    ['a plane flies overhead as Nils crosses the gallery', 'Tonight there is a plane instead.', 'acao'], ['a small flashing light on the black sea', 'It falls into the sea.', 'detalhe'],
    ['Nils pushes a rowing boat into the waves', 'Nils takes the boat.', 'acao'], ['Nils pulls a young pilot out of the water onto a sandy beach', 'And brings the pilot home.', 'acao']] },
]
