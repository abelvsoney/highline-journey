import { readFileSync, writeFileSync, existsSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const notices = [
  'Highline • Illustrative demo\n\nPassenger Van by vinish.dev https://vinish.dev/free-3d-models/vans#passenger-van under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/. Modified black paint, windows, trim, seat and lamp materials, lighting, camera, sliding door animation, cabin, rear swing doors and cargo views. Volvo S90 by Adam Wiese https://www.blendkit.com/asset-gallery-detail/b501e06a-f9fa-47b3-a164-de6300c64ac9/ with modified materials, separated rear door, custom trim and animation. Escalade 2022 by AmJViZ https://www.blendkit.com/asset-gallery-detail/2dc0cd16-b966-4550-bbc5-d0a20e468941/ with new paint, lighting, door, trim, glass, hinge animation, seats and cargo. Both supplied as renders from Blendkit royalty-free assets. Highline marks supplied for assignment use.',
]
for (const name of [
  'react',
  'react-dom',
  'scheduler',
  'react-router',
  'react-router-dom',
  'lucide-react',
  '@fontsource-variable/montserrat',
  '@fontsource-variable/playfair-display',
  'cookie',
  'set-cookie-parser',
]) {
  const base = 'node_modules/' + name + '/'
  const license = ['LICENSE', 'LICENSE.md', 'LICENSE.txt'].find((file) => existsSync(base + file))
  if (license) notices.push(name + '\n' + read(base + license))
}
writeFileSync('public/notices.txt', notices.join('\n\n'))
