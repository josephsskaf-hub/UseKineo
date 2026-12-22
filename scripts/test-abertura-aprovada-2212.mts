import assert from 'node:assert/strict'
import fs from 'node:fs'
import { aberturaAprovada2212 as f } from '../lib/cinematic/aberturaAprovada2212'
import { approvedKling4TrialStills } from '../lib/kling4Trial'
const rel = (cena: number, url: string, veredito: string) => ({ cena, url_final: url, escolhida_tentativa: 0, tentativas: [{ n: 0, url, veredito }] })
const A = [rel(1, 'flux1', 'PASS'), rel(2, 'flux2', 'PASS')]
// ea8f85af: o juiz do quadro com folha caiu por tempo
let r = f({ atual: 'folha1', original: 'flux1', relatosDoOriginal: A, relatosDoPersonagem: [rel(1, 'folha1', 'ERRO')] })
assert.deepEqual(r, { url: 'flux1', voltou: true, motivo: 'voltou' })
assert.equal(approvedKling4TrialStills([r.url], [...A, rel(1, 'folha1', 'ERRO')])[0], 'flux1', 'o envio aceita a abertura que voltou')
// 4d684a6e: quadro novo que ninguém julgou
assert.equal(f({ atual: 'novo', original: 'flux1', relatosDoOriginal: A, relatosDoPersonagem: [] }).url, 'flux1')
// personagem reprovado continua reprovado, inclusive na segunda tentativa e no quadro extra
assert.equal(f({ atual: 'folha1', original: 'flux1', relatosDoOriginal: A, relatosDoPersonagem: [rel(1, 'folha1', 'FAIL')] }).motivo, 'substituta_reprovada')
assert.equal(f({ atual: null, original: 'flux1', relatosDoOriginal: A, relatosDoPersonagem: [], extras: [{ cena: 1, url: 'x', veredito: 'FAIL' }] }).voltou, false)
// substituta aprovada segue; original reprovado ou de outra cena não vira abertura
assert.equal(f({ atual: 'folha1', original: 'flux1', relatosDoOriginal: A, relatosDoPersonagem: [rel(1, 'folha1', 'PASS')] }).url, 'folha1')
assert.equal(f({ atual: 'novo', original: 'flux1', relatosDoOriginal: [rel(1, 'flux1', 'FAIL')], relatosDoPersonagem: [] }).voltou, false)
assert.equal(f({ atual: 'novo', original: 'flux2', relatosDoOriginal: A, relatosDoPersonagem: [] }).voltou, false)
assert.equal(f({ atual: null, original: null, relatosDoOriginal: [], relatosDoPersonagem: [] }).url, null)
// a rota chama depois das duas trocas e antes da conferência do envio
const rota = fs.readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8')
const p = [rota.indexOf('o still com folha vence o FLUX daquela cena'), rota.indexOf('if (novo) sceneStills[c.indice] = novo'), rota.indexOf('const abertura2212 = aberturaAprovada2212('), rota.indexOf('const kling4ApprovedStills = approvedKling4TrialStills(')]
assert.ok(p.every((x) => x > 0) && p.every((x, i) => i === 0 || x > p[i - 1]), 'ordem na rota')
console.log('OK abertura aprovada: 11 conferências')
