// GitHub Pages answers unknown paths with a 404 status, which is bad for SEO.
// So every real route (in both languages) gets its own static index.html with its own title,
// description, canonical and hreflang links; 404.html is the app shell with noindex; and the
// sitemap is generated from the same data. Each page also ships a plain-HTML copy of its content
// inside #app for crawlers and no-JS visitors (visually hidden; Vue replaces it on mount).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dist = new URL('../dist/', import.meta.url).pathname
const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'))
const seo = read('../src/seo.json')
const ui = { en: read('../src/locales/en.json'), tr: read('../src/locales/tr.json') }
const shell = readFileSync(join(dist, 'index.html'), 'utf8')
const ORIGIN = 'https://www.tunahanakargul.site'
const LANGS = ['en', 'tr']
const LOCALE = { en: 'en_US', tr: 'tr_TR' }
const esc = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const plain = (t) =>
  t
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')

// the blog index data is TypeScript, so read the few fields needed from the post files and seo.json
const slugs = Object.keys(seo.en)
  .filter((k) => k.startsWith('/blog/'))
  .map((k) => k.split('/').pop())
const post = (slug, lang) => read(`../src/data/posts/${slug}.${lang}.json`)

// GitHub Pages serves /about as a 301 to /about/, so the trailing slash is the real URL
const pathFor = (key, lang) => {
  const p = lang === 'tr' ? (key === '/' ? '/tr' : `/tr${key}`) : key
  return p.endsWith('/') ? p : `${p}/`
}
const urlFor = (key, lang) => `${ORIGIN}${pathFor(key, lang)}`

function blocksToHtml(blocks) {
  return blocks
    .map((b) => {
      switch (b.t) {
        case 'h2':
        case 'h3':
        case 'h4':
          return `<${b.t}>${esc(plain(b.text))}</${b.t}>`
        case 'p':
        case 'small':
          return `<p>${esc(plain(b.text))}</p>`
        case 'list':
        case 'olist':
        case 'chips':
          return `<ul>${b.items.map((i) => `<li>${esc(plain(i))}</li>`).join('')}</ul>`
        case 'callout':
          return [
            b.title && `<p>${esc(b.title)}</p>`,
            b.text && `<p>${esc(plain(b.text))}</p>`,
            ...(b.paras ?? []).map((t) => `<p>${esc(plain(t))}</p>`),
            ...(b.items ?? []).map((t) => `<p>${esc(plain(t))}</p>`),
          ]
            .filter(Boolean)
            .join('')
        case 'cards':
        case 'steps':
          return b.items.map((i) => `<h3>${esc(i.title)}</h3>${i.text ? `<p>${esc(plain(i.text))}</p>` : ''}`).join('')
        case 'terms':
          return b.items.map((i) => `<h3>${esc(i.term)}</h3>${i.text ? `<p>${esc(plain(i.text))}</p>` : ''}`).join('')
        case 'compare':
          return [b.bad, b.good]
            .map((s) => `<h3>${esc(s.title)}</h3><ul>${s.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`)
            .join('')
        case 'example':
          return `<h3>${esc(b.title)}</h3><p>${esc(b.bad)}</p><ul>${b.why.map((i) => `<li>${esc(i)}</li>`).join('')}</ul><pre>${esc(b.lines.map((l) => l[0]).join('\n'))}</pre>`
        case 'row':
          return b.items.map((x) => `<h3>${esc(x.title)}</h3>${blocksToHtml(x.blocks)}`).join('')
        case 'phases':
          return b.items.map((ph) => `<h3>${esc(ph.title)}</h3>${blocksToHtml(ph.blocks)}`).join('')
        case 'code':
          return `<pre>${esc(b.lines.map((l) => l[0]).join('\n'))}</pre>`
        case 'promo':
          return `<h3>${esc(b.title)}</h3><p>${esc(b.text)}</p>`
        default:
          return ''
      }
    })
    .join('')
}

function fallback(key, lang) {
  const u = ui[lang]
  const nav =
    `<nav><a href="${pathFor('/', lang)}">${esc(u['nav.home'])}</a> <a href="${pathFor('/about', lang)}">${esc(u['nav.about'])}</a> ` +
    `<a href="${pathFor('/blog', lang)}">${esc(u['nav.blog'])}</a> <a href="${pathFor('/contact', lang)}">${esc(u['nav.contact'])}</a> ` +
    `<a href="https://tunaworks.site">${esc(u['nav.projects'])}</a></nav>`
  const { title, description } = seo[lang][key]
  let h1 = title.split(' | ')[0]
  let body = `<p>${esc(description)}</p>`
  if (key === '/') {
    h1 = u['home.title']
    body = `<p>${esc(u['home.eyebrow'])}</p><p>${esc(u['home.bio'])}</p>`
  } else if (key === '/about') {
    body = [1, 2, 4].map((n) => `<p>${esc(u[`about.p${n}`])}</p>`).join('') + `<p>${esc(u['about.p3'].replace('{company}', 'TÜBİTAK'))}</p>`
  } else if (key === '/blog') {
    body += slugs
      .map((s) => `<p><a href="${pathFor(`/blog/${s}`, lang)}">${esc(seo[lang][`/blog/${s}`].title.split(' | ')[0])}</a></p>`)
      .join('')
  } else if (key.startsWith('/blog/')) {
    body = blocksToHtml(post(key.split('/').pop(), lang).blocks)
  } else if (key === '/contact') {
    body = `<p>${esc(u['contact.sub'])}</p><p>tuna.akargul@gmail.com</p>`
  }
  return `<div class="seo-fallback">${nav}<h1>${esc(h1)}</h1>${body}</div>`
}

function page(key, lang) {
  const { title, description } = seo[lang][key]
  const url = urlFor(key, lang)
  const alternates =
    LANGS.map((l) => `    <link rel="alternate" hreflang="${l}" href="${urlFor(key, l)}" />\n`).join('') +
    `    <link rel="alternate" hreflang="x-default" href="${urlFor(key, 'en')}" />\n` +
    `    <meta property="og:locale" content="${LOCALE[lang]}" />\n` +
    LANGS.filter((l) => l !== lang)
      .map((l) => `    <meta property="og:locale:alternate" content="${LOCALE[l]}" />\n`)
      .join('')
  return shell
    .replace('<html lang="en">', `<html lang="${lang}">`)
    .replace(/<title>.*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*"/, `$1${esc(description)}"`)
    .replace(/(<link rel="canonical" href=")[^"]*"/, `$1${url}"`)
    .replace(/(<meta property="og:url" content=")[^"]*"/, `$1${url}"`)
    .replace(/(<meta property="og:title" content=")[^"]*"/, `$1${esc(title)}"`)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*"/, `$1${esc(description)}"`)
    .replace('</head>', `${alternates}  </head>`)
    .replace('<div id="app"></div>', `<div id="app">${fallback(key, lang)}</div>`)
}

const keys = Object.keys(seo.en)
for (const lang of LANGS) {
  for (const key of keys) {
    const html = page(key, lang)
    const dir = join(dist, pathFor(key, lang))
    if (pathFor(key, lang) !== '/') mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'index.html'), html)
  }
}

// 404.html: the English app shell, not indexed (the app switches to Turkish itself for /tr/ paths)
const notFound = shell
  .replace(/<title>.*?<\/title>/, '<title>Page not found | Tunahan Akargül</title>')
  .replace('</head>', '    <meta name="robots" content="noindex" />\n  </head>')
writeFileSync(join(dist, '404.html'), notFound)

const today = new Date().toISOString().slice(0, 10)
const entry = (key, lang) =>
  `  <url>\n    <loc>${urlFor(key, lang)}</loc>\n    <lastmod>${today}</lastmod>\n` +
  LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${urlFor(key, l)}"/>\n`).join('') +
  `    <xhtml:link rel="alternate" hreflang="x-default" href="${urlFor(key, 'en')}"/>\n  </url>`
const urls = LANGS.flatMap((lang) => keys.map((key) => entry(key, lang))).join('\n')
writeFileSync(
  join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`,
)

console.log(`postbuild: ${LANGS.length * keys.length} route pages, 404.html, sitemap.xml`)
