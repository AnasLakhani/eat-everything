import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

// Add the campaign only to the published web game. The native and offline copies
// use the original HTML. Keep Enter on the link out of the game's start shortcut.
function addStoreLink(game, out) {
  const slot = '<div class="extras">'
  if (!game.includes(slot)) throw new Error('Home screen links not found')
  const badge = 'download-on-the-app-store.svg'
  copyFileSync(new URL('./docs/images/' + badge, import.meta.url), out + '/' + badge)
  const link = `<a class="store" href="https://apps.apple.com/app/apple-store/id6847920127?pt=127250548&amp;ct=website&amp;mt=8"
    rel="noreferrer" onkeydown="if (event.key === 'Enter') event.stopPropagation()">
    <img width="132" height="44" src="/${badge}" alt="Download Eat Everything on the App Store">
  </a>`
  const styles = `<style>
    .extras .store { display: block; pointer-events: auto; touch-action: manipulation; border-radius: 8px; }
    .store img { display: block; }
    .store:focus-visible { outline: 4px solid white; outline-offset: 3px; }
    @media (max-aspect-ratio: 4/5) {
      #home .extras { align-items: center; bottom: max(22%, calc(env(safe-area-inset-bottom) + 18vh)); }
    }
  </style>`
  return game.replace(slot, slot + '\n  ' + link).replace('</head>', styles + '\n</head>')
}

// Social crawlers need the metadata before the inline styles and JavaScript.
// Keep the native app and offline download independent of a website address.
export function writeGamePages(input, out, site) {
  const base = new URL(site)
  if (base.protocol !== 'https:' || base.pathname !== '/' || base.search || base.hash || base.username || base.password)
    throw new Error('SITE_URL must be an HTTPS origin, such as https://game.example')
  const game = readFileSync(input, 'utf8')
  const marker = '<meta charset="utf-8">'
  if (!game.includes(marker)) throw new Error('Game head not found')
  const title = 'Eat Everything | Snack Dash'
  const description = 'You have 45 seconds to eat a city. The last burger runs away. Play free in your browser, no sign-in needed.'
  const alt = 'Munch, a pink monster, opens wide for a slice of pizza in Snack City beside the Eat Everything logo.'
  const file = 'snack-city-v1.png'
  const image = new URL(file, base).href
  mkdirSync(out + '/play', { recursive: true })
  copyFileSync(new URL('./docs/images/' + file, import.meta.url), out + '/' + file)
  const page = base.hostname === 'eat-everything-two.vercel.app' ? addStoreLink(game, out) : game
  for (const path of ['', 'play/']) {
    const meta = `<meta name="description" content="${description}">
<link rel="canonical" href="${base.href}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Eat Everything">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${new URL(path, base).href}">
<meta property="og:image" content="${image}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${image}">
<meta name="twitter:image:alt" content="${alt}">`
    writeFileSync(out + '/' + path + 'index.html', page.replace(marker, () => marker + '\n' + meta))
  }
}
