// Verifica apenas os arquivos da entrega. Não carrega nenhum arquivo de ambiente.
const ts = require('typescript'), fs = require('node:fs')
const files = ['lib/checkoutPricing.ts',
  'app/api/events/route.ts','app/api/dodo/webhook/route.ts','app/api/cron/finish-stranded-renders/route.ts',
  ...['app/perrengue','app/api/perrengue','app/admin/perrengue','lib/perrengue'].flatMap(dir =>
    fs.readdirSync(dir,{recursive:true}).filter(x => x !== 'Scenes.tsx' && /\.tsx?$/.test(x)).map(x => dir + '/' + x))]
const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile).config
const options = ts.convertCompilerOptionsFromJson({...config.compilerOptions, incremental:false, noEmit:true}, process.cwd()).options
const program = ts.createProgram(files, options)
const errors = files.flatMap(path => {
  const f = program.getSourceFile(path)
  if (!f) throw Error(path)
  return [...program.getSyntacticDiagnostics(f),...program.getSemanticDiagnostics(f)]
})
console.log(files.length, 'arquivos', errors.length, 'erros')
console.log(ts.formatDiagnostics(errors, {getCanonicalFileName:x=>x,getCurrentDirectory:process.cwd,getNewLine:()=> '\n'}))
process.exitCode = errors.length ? 1 : 0
