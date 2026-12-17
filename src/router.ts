import { createRouter, createWebHistory, START_LOCATION, type RouteRecordRaw } from 'vue-router'
import { ensurePost } from './data/postStore'
import { keyOf, langOf, pathFor, type Lang } from './i18n'
import seo from './seo.json'
import HomeView from './views/HomeView.vue'

const LANGS: Lang[] = ['en', 'tr']
const ORIGIN = 'https://www.tunahanakargul.site'
const seoFor = (lang: Lang) => seo[lang] as Record<string, { title: string; description: string }>

const pages: { key: string; component: RouteRecordRaw['component'] }[] = [
  { key: '/', component: HomeView },
  { key: '/about', component: () => import('./views/AboutView.vue') },
  { key: '/blog', component: () => import('./views/BlogView.vue') },
  { key: '/blog/docker-connection', component: () => import('./views/PostView.vue') },
  { key: '/blog/api-integration', component: () => import('./views/PostView.vue') },
  { key: '/blog/prompt-engineering', component: () => import('./views/PostView.vue') },
  { key: '/contact', component: () => import('./views/ContactView.vue') },
]

// every page exists once per language: /about and /tr/about
const routes: RouteRecordRaw[] = LANGS.flatMap((lang) =>
  pages.map(
    ({ key, component }) =>
      ({
        path: pathFor(key, lang) === '/tr/' ? '/tr' : pathFor(key, lang),
        component,
        meta: { lang, key, known: true, ...seoFor(lang)[key] },
      }) as RouteRecordRaw,
  ),
)
routes.push({
  path: '/:pathMatch(.*)*',
  component: () => import('./views/NotFoundView.vue'),
  meta: { known: false },
})

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (to, _from, saved) => saved ?? (to.hash ? { el: to.hash, behavior: 'smooth' } : { top: 0 }),
  routes,
})

const remembered = () => {
  try {
    return localStorage.getItem('lang')
  } catch {
    return null
  }
}

// Follow the browser: a first visit to the English home goes to Turkish for Turkish browsers,
// unless the visitor already chose a language with the switch.
router.beforeEach((to, from) => {
  if (from !== START_LOCATION || to.path !== '/') return
  const saved = remembered()
  const wantsTurkish = saved ? saved === 'tr' : (navigator.language || '').toLowerCase().startsWith('tr')
  if (wantsTurkish) return { path: '/tr/', replace: true }
})

// a blog post is loaded before its page opens, so it never pops in after the first paint
router.beforeResolve(async (to) => {
  const key = (to.meta as { key?: string }).key
  if (key?.startsWith('/blog/')) await ensurePost(key.split('/').pop()!, langOf(to.path))
})

router.afterEach((to) => {
  const lang = langOf(to.path)
  document.documentElement.lang = lang
  const m = to.meta as { title?: string; description?: string }
  const fallback =
    lang === 'tr'
      ? { title: 'Sayfa bulunamadı | Tunahan Akargül', description: 'Bu sayfa mevcut değil.' }
      : { title: 'Page not found | Tunahan Akargül', description: 'This page does not exist.' }
  document.title = m.title ?? fallback.title
  document.querySelector('meta[name="description"]')?.setAttribute('content', m.description ?? fallback.description)
  const p = pathFor(keyOf(to.path), lang)
  document.querySelector('link[rel="canonical"]')?.setAttribute('href', `${ORIGIN}${p.endsWith('/') ? p : `${p}/`}`)
})
