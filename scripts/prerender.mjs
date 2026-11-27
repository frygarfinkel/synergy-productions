// After the build: put the page's HTML and CSS directly into dist/index.html,
// so phones show content before the JavaScript has loaded.
import { readFile, writeFile, readdir, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const { render } = await import(new URL('../dist-ssr/entry-server.js', import.meta.url).href)

let html = await readFile(path.join(dist, 'index.html'), 'utf8')

// The group before "assets/" is the base folder: "/" or, for example, "/my-site/".
const cssLink = html.match(/<link rel="stylesheet"[^>]*href="([^"]*?)(assets\/[^"]+\.css)"[^>]*>/)
if (!cssLink) throw new Error('prerender: stylesheet link not found')
const [, base, cssFile] = cssLink
const css = await readFile(path.join(dist, cssFile), 'utf8')

const fonts = (await readdir(path.join(dist, 'assets'))).filter((f) =>
  /^poppins-latin-(300|700)-normal-.*\.woff2$/.test(f),
)
const preloads = fonts
  .map((f) => `<link rel="preload" href="${base}assets/${f}" as="font" type="font/woff2" crossorigin>`)
  .join('')

html = html
  .replace(cssLink[0], () => `${preloads}<style>${css}</style>`)
  .replace('<!--app-->', () => render())

await writeFile(path.join(dist, 'index.html'), html)
await rm(path.join(root, 'dist-ssr'), { recursive: true, force: true })
console.log('prerender: dist/index.html ready')
