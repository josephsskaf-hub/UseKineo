// TEMPORADA-2612 — monta o SQL que põe um piloto gravado no estoque de histórias prontas. Só escreve na tela: não fala com o banco. Quem aplica é a CEO, depois
// da migração 2026-12-26_temporada_2612. O arquivo da história fica fora do repositório.
//   node scripts/temporada-estoque-sql-2612.cjs <arquivo.json> <id do vídeo> <id da conta da casa> <url do filme> [url da capa] [posição]
const fs = require('node:fs'), path = require('node:path')
const [, , arq, video, dono, url, capa, pos] = process.argv, UUID = /^[0-9a-f-]{36}$/i
if (!arq || !UUID.test(video || '') || !UUID.test(dono || '') || !/^https:\/\//.test(url || '')) {
  console.error('uso: node scripts/temporada-estoque-sql-2612.cjs <arquivo.json> <id do vídeo> <id da conta> <url https> [capa https] [posição]')
  process.exit(1)
}
const j = JSON.parse(fs.readFileSync(arq, 'utf8'))
const t = { ...j.temporada, segredo: j.temporada.segredo || j.segredo }, id = path.basename(arq, '.json').replace(/^\d+-/, '')
if (![4, 8, 12].includes(t.episodios.length)) throw new Error('episódios: ' + t.episodios.length)
const q = s => (s === undefined || s === null || s === '' ? 'null' : "'" + String(s).replace(/'/g, "''") + "'")
const valores = [q(id), 'true', Number(pos) || 100, q(j.escolhas.lingua), q(t.nome), q(t.episodios[0].linha), q(JSON.stringify(t)) + '::jsonb', q(JSON.stringify(j.escolhas)) + '::jsonb', q(video), q(dono), q(url), q(capa)]
const campos = ['id', 'active', 'position', 'language', 'title', 'line', 'bible', 'choices', 'pilot_video_id', 'pilot_owner_id', 'pilot_url', 'pilot_poster']
console.log('insert into public.season_stories (' + campos.join(', ') + ')\nvalues (' + valores.join(', ') + ')\non conflict (id) do update set ' + campos.slice(1).map(c => c + ' = excluded.' + c).join(', ') + ';')
