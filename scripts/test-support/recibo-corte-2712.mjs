// Par fixo dos dois arquivos inteiros. Uma mudança dentro ou fora da
// função de corte exige revisão e não entra pelo recibo desta alteração.
import { createHash } from 'node:crypto'
const hash = text => createHash('sha256').update(text.replace(/\r\n/g,'\n')).digest('hex')
export function deltaCorte2712(atual, base, file) {
  return file === 'lib/kling4Trial.ts' && hash(base) === '7ba45a3056e36e5176a9ed01b5b68b3e6f298d4be3aa624a28315be3756e0128' &&
    hash(atual) === '6b9b01db8c16f1ca26cfeff3d765625ebf56b2df6fc61ef84eddac03ac89582b'
}
