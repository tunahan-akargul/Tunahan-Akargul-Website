import type { Lang } from '../i18n'

export interface PostMeta {
  slug: string
  year: string
  category: Record<Lang, string>
  tags: string[]
  title: Record<Lang, string>
  excerpt: Record<Lang, string>
}

/** Index data for the blog list; the post bodies live in ./posts/<slug>.<lang>.json */
export const posts: PostMeta[] = [
  {
    slug: 'docker-connection',
    year: '2024',
    category: { en: 'Development', tr: 'Geliştirme' },
    tags: ['Docker', 'DevOps'],
    title: { en: 'How to Connect Your Project to Docker?', tr: 'Projenizi Docker’a Nasıl Bağlarsınız?' },
    excerpt: {
      en: 'Learn how to containerize your projects using Docker. A step-by-step guide to getting started with Docker for your development workflow.',
      tr: 'Projelerinizi Docker ile nasıl paketlersiniz? Geliştirme sürecinizde Docker’a başlamak için adım adım bir rehber.',
    },
  },
  {
    slug: 'api-integration',
    year: '2025',
    category: { en: 'Development', tr: 'Geliştirme' },
    tags: ['API', 'Development'],
    title: { en: 'What Is API?', tr: 'API Nedir?' },
    excerpt: {
      en: 'Learn what an API is and how it works. A beginner-friendly guide to understanding APIs with a restaurant analogy.',
      tr: 'API nedir ve nasıl çalışır? Bir restoran benzetmesiyle API’yi anlatan, başlangıç dostu bir rehber.',
    },
  },
  {
    slug: 'prompt-engineering',
    year: '2025',
    category: { en: 'AI', tr: 'Yapay Zekâ' },
    tags: ['AI', 'Productivity'],
    title: { en: 'Prompt Engineering', tr: 'Prompt Mühendisliği' },
    excerpt: {
      en: 'Master the skill of getting better results from AI by giving clearer instructions, context, constraints, and evaluation.',
      tr: 'Daha net talimat, bağlam, kısıt ve değerlendirme vererek yapay zekâdan daha iyi sonuç alma becerisini kazanın.',
    },
  },
]
