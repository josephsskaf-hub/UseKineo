// Produz respostas novas no GitHub. Não lê capturas, .env, banco ou o build de outro job.
// O diretório temporário fica três níveis abaixo da raiz para resolver @/ e node_modules.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { createServer } = require('node:http')
const root = path.resolve(__dirname, '../..')

// A única amostra pública identificada na galeria de 29/12 é da equipe Kineo.
// Só o rótulo arredondado (~3 min) está disponível. URLs inertes do mesmo tamanho
// reservam os bytes de mídia sem publicar endereços de armazenamento.
const title = 'Why is Veterans Day always November eleventh?'
const media = ext => 'https://example.invalid/'.padEnd(151 - ext.length, 'x') + ext
const gallery = { hasNext: false, films: [{
  title, theme: title, engine: 'MiniMax H3 Turbo', inputWordCount: 181, isInternal: true,
  slug: 'why-is-veterans-day-always-november-eleventh-12e52984-07ea-458a-8369-1e6946c6bfae',
  generationSeconds: 180, playbackUrl: media('.mp4'), posterUrl: media('.jpg'),
}] }

function localFont(_, url) {
  const family = String(url).includes('Instrument') ? 'Instrument Serif' : 'Noto Sans Devanagari'
  return '@font-face { font-family: "' + family + '";font-style:normal;font-weight:400;src:local(Arial);}'
}

function prepare(dir, names) {
  const write = (file, data) => {
    const target = path.join(dir, file)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, data)
  }
  const routes = new Set(['create'])
  for (const name of names) {
    assert.match(name, /^[a-z0-9_-]+$/)
    routes.add(name === 'home' ? '' : name.startsWith('create_') ? 'create/[tab]' : name)
  }
  for (const route of routes) {
    for (const file of ['page', 'layout', 'not-found', 'error', 'global-error', 'loading', 'template']) {
      const relative = path.posix.join('app', route, file)
      const source = path.join(root, relative + '.tsx')
      if (!fs.existsSync(source)) continue
      const client = /^['"]use client/.test(fs.readFileSync(source, 'utf8'))
      write(relative + '.tsx', (client ? '"use client";\n' : '') +
        'export {default} from "@/' + relative + '"\n' + (client ? '' : 'export * from "@/' + relative + '"\n'))
    }
  }
  for (const style of ['home', 'entrada', 'rodape']) {
    const file = 'app/estilos/' + style + '.css/route'
    write(file + '.ts', 'export const dynamic="force-static"\nexport const fetchCache="force-no-store"\nexport {GET} from "@/' + file + '"')
  }
  const translations = 'app/api/interface-reserva/[language]/route'
  write(translations + '.ts', 'export const dynamic="force-static"\nexport const dynamicParams=false\nexport const fetchCache="force-no-store"\nexport {GET,generateStaticParams} from "@/' + translations + '"')
  for (const file of ['app/icon.png', 'app/favicon.ico', 'postcss.config.js']) {
    if (fs.existsSync(path.join(root, file))) write(file, fs.readFileSync(path.join(root, file)))
  }
  const tsconfig = JSON.parse(fs.readFileSync(path.join(root, 'tsconfig.json'), 'utf8'))
  tsconfig.compilerOptions.paths = { '@/*': ['../../../*'] }
  write('tsconfig.json', JSON.stringify(tsconfig))
  write('package.json', JSON.stringify({ name: 'paginas-publicas-ci', private: true }))
  write('exemplo.ts', 'export const getShowcaseFilm=async()=>null\nexport const getShowcaseFilms=async()=>(' + JSON.stringify(gallery) + ')')
  write('tailwind.config.js', 'module.exports={...require("../../../tailwind.config.js"),content:["../../../components/**/*.{tsx,ts}","../../../app/**/*.{tsx,ts}"]}')
  write('fonts.cjs', 'module.exports = new Proxy({}, {get: ' + localFont.toString() + '})')
  write('next.config.js', [
    'const cfg = require("../../../next.config.js")',
    'module.exports = {',
    '  images: cfg.images, env: cfg.env, outputFileTracing: false,',
    '  eslint: { ignoreDuringBuilds: true }, typescript: { ignoreBuildErrors: true },',
    '  experimental: { cpus: 1, workerThreads: false, webpackBuildWorker: false },',
    '  generateBuildId: async () => "prova-leve-2912", deploymentId: "dpl_" + "0".repeat(28),',
    '  webpack(config, {webpack}) {',
    '    config.cache = false',
    '    config.plugins.push(new webpack.NormalModuleReplacementPlugin(/madeWithKineoServer$/, require.resolve("./exemplo.ts")))',
    '    return config',
    '  }',
    '}',
  ].join('\n'))
  write('offline.cjs', [
    'const net = require("node:net"), connect = net.Socket.prototype.connect',
    'net.Socket.prototype.connect = function(...args) {',
    '  const first = Array.isArray(args[0]) ? args[0][0] : args[0]',
    '  const opts = typeof first === "object" ? first : {port: first, host: typeof args[1] === "string" ? args[1] : undefined}',
    '  if (opts.port && !["127.0.0.1", "::1", "localhost"].includes(opts.host || "localhost")) throw Error("Sem rede externa na pesagem")',
    '  return connect.apply(this, args)',
    '}',
  ].join('\n'))
}

async function render(dir, names) {
  assert.equal(process.env.GITHUB_ACTIONS, 'true', 'A montagem da pesagem é exclusiva do GitHub Actions')
  assert.equal(path.dirname(dir), __dirname)
  assert.match(path.basename(dir), /^\.paginas-2912-[a-zA-Z0-9]+$/)
  prepare(dir, names)
  Object.assign(process.env, {
    NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1', NEXT_FONT_GOOGLE_MOCKED_RESPONSES: path.join(dir, 'fonts.cjs'),
    NODE_OPTIONS: '--require=' + JSON.stringify(path.join(dir, 'offline.cjs')), RAYON_NUM_THREADS: '1', UV_THREADPOOL_SIZE: '1',
    // Contexto comercial e instante das capturas, sem depender da data de execução do runner.
    KINEO_MONTADA_EM_MS: '1798532861206', KINEO_REVERSE_TRIAL_ENABLED: 'true', KLING4_PAID_LIVE: 'true',
  })
  execFileSync(process.execPath, [require.resolve('next/dist/bin/next'), 'build', '--no-lint'], {
    cwd: dir, stdio: 'inherit', windowsHide: true,
  })
  require(path.join(dir, 'offline.cjs'))
  const next = require('next')({ dev: false, dir, hostname: '127.0.0.1' })
  await next.prepare()
  const server = createServer(next.getRequestHandler())
  try {
    await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve))
    const base = 'http://127.0.0.1:' + server.address().port
    for (const name of names) {
      const route = name === 'home' ? '/' : '/' + name.replace('_', '/')
      const res = await fetch(base + route, { redirect: 'error', headers: { 'x-vercel-ip-country': 'BR' } })
      assert.equal(res.status, ['ai-shorts-generator', 'ai-story-video-generator'].includes(name) ? 404 : 200, route)
      assert.match(res.headers.get('content-type'), /text\/html/i)
      fs.writeFileSync(path.join(dir, name + '.html'), Buffer.from(await res.arrayBuffer()))
    }
  } finally {
    server.close()
    await next.close()
  }
}

module.exports = { prepare }
if (require.main === module) {
  render(process.argv[2], process.argv.slice(3)).then(() => process.exit(0), error => { console.error(error); process.exit(1) })
}
