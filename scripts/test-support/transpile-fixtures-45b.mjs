// Para executar as provas de comportamento sem chamar o verificador de tipos localmente.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import ts from 'typescript'

export function transpileFixtures(source, target, files = readdirSync(source)) {
  for (const file of files) {
    const output = join(target, file.replace(/\.ts$/, '.js'))
    mkdirSync(dirname(output), { recursive: true })
    const { outputText } = ts.transpileModule(readFileSync(join(source, file), 'utf8'), {
      fileName: file, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
    })
    writeFileSync(output, outputText)
  }
}
