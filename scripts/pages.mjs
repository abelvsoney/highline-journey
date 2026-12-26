import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { build } from 'vite'

// Public portfolio demo. The standard build remains portable to a domain root.
const base = '/highline-journey/'
const origin = 'https://abelvsoney.github.io'
await build({ base, build: { outDir: 'pages/highline-journey' } })
process.chdir('pages/highline-journey')
const html = (await readFile('index.html', 'utf8')).replace(
  'content="' + base + 'highline/black/highline.jpg"',
  'content="' + origin + base + 'highline/black/highline.jpg"',
)
await writeFile('index.html', html)
await writeFile('.nojekyll', '')
await writeFile('404.html', html)

// Serve the SPA shell with HTTP 200 on direct visits and refreshes.
const routes = [
  'reservation', 'quote', 'quote/multi-city', 'fleet', 'experience', 'areas',
  'about', 'account', 'contact', 'policies', 'guides', 'services',
  ...['airport', 'cruise', 'corporate'].map(id => 'guides/' + id),
  ...['airport', 'corporate', 'cruise', 'hourly', 'wedding', 'group'].map(id => 'services/' + id),
]
for (const dir of routes) {
  await mkdir(dir, { recursive: true })
  await writeFile(dir + '/index.html', html)
}
