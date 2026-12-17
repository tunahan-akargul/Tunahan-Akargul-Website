import type { Block } from '../components/blog/PostBlocks.vue'
import type { Lang } from '../i18n'

// post bodies are separate chunks; the router loads one before the post page opens, so the page renders complete
const loaders = import.meta.glob<{ blocks: Block[] }>('./posts/*.json', { import: 'default' })
const cache = new Map<string, Block[]>()

export async function ensurePost(slug: string, lang: Lang) {
  const key = `${slug}.${lang}`
  if (cache.has(key)) return
  const data = await loaders[`./posts/${key}.json`]?.()
  cache.set(key, data?.blocks ?? [])
}

export const getPost = (slug: string, lang: Lang) => cache.get(`${slug}.${lang}`) ?? []
