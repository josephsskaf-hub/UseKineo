const ts = require('typescript'), fs = require('node:fs'), path = require('node:path')
const compile = (file, src = fs.readFileSync(file,'utf8')) => ts.transpileModule(src,{fileName:file,
  compilerOptions:{target: ts.ScriptTarget.ES2021,module:ts.ModuleKind.CommonJS,esModuleInterop:true,jsx:ts.JsxEmit.React}}).outputText
function loader(mutate = (file,src)=>src, mocks = {}) {
  const cache = { ...mocks }
  function load(file) {
    if (file in cache) return cache[file]
    const module = {exports:{}}
    cache[file] = module.exports
    const from = name => {
      if (name.endsWith('.css')) return
      if (name in cache) return cache[name]
      if (!name.startsWith('@/') && !name.startsWith('.')) return require(name)
      const base = name.startsWith('@/') ? name.slice(2) : path.posix.join(path.posix.dirname(file),name)
      const child = [base+'.ts',base+'.tsx',base+'/index.ts'].find(f=>fs.existsSync(f))
      if (!child) throw Error(base)
      return load(child)
    }
    const src = mutate(file,fs.readFileSync(file,'utf8'))
    new Function('exports','module','require','React',compile(file,src))(module.exports,module,from,require('react'))
    cache[file] = module.exports
    return module.exports
  }
  return load
}
module.exports = {loader,compile}
