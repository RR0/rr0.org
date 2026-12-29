import { statSync } from 'node:fs'
import { loadEnv } from 'vite'

/**
 * Vite builds this page without the site build, which is what replaces ${mapsApiKey} in the other pages: the key
 * is taken from rr0.org/.env (never committed) for the map of places to work.
 */
function mapsApiKey (mode) {
  const key = loadEnv(mode, '..', 'GOOGLE_MAPS_API_KEY').GOOGLE_MAPS_API_KEY
  return {
    name: 'rr0-maps-api-key',
    transformIndexHtml (html) {
      if (!key) {
        throw new Error('GOOGLE_MAPS_API_KEY is missing from rr0.org/.env: the map of places would not work')
      }
      return html.replaceAll('${mapsApiKey}', key)
    }
  }
}

/**
 * The site's directives that this page uses, which the site build would replace.
 */
function siteDirectives () {
  return {
    name: 'rr0-site-directives',
    transformIndexHtml (html, { filename }) {
      const modified = statSync(filename).mtime
      const date = modified.toLocaleDateString('fr', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      const time = modified.toLocaleTimeString('fr', { hour: '2-digit', minute: '2-digit' })
      return html
        .replace(/<!--#config timefmt=.*?-->/g, '')
        .replace(/<!--#flastmod .*?-->/g, `${date} à ${time} `)
        .replace('<!--#echo var="copyright" -->', '<a href="/GFDL.html">RR0</a>')
        .replace('<!--#echo var="author" -->', '')
    }
  }
}

export default ({ mode }) => ({
  base: 'udb',
  plugins: [mapsApiKey(mode), siteDirectives()],
  build: {
    outDir: '../out/udb',
    target: 'esnext',
    rollupOptions: {
      input: 'index.html'
    }
  }
})
