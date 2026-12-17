<script setup lang="ts">
import { RouterLink } from 'vue-router'
import Icon from '../components/Icon.vue'
import { posts } from '../data/posts'
import { useI18n } from '../i18n'

const { t, lang, path } = useI18n()
</script>

<template>
  <section class="page">
    <h1 class="enter">{{ t('blog.title') }}</h1>
    <p class="sub enter" style="--d: 80ms">{{ t('blog.sub') }}</p>

    <div class="grid">
      <RouterLink v-for="(p, i) in posts" :key="p.slug" v-reveal="i * 70" class="card" :to="path(`/blog/${p.slug}`)">
        <span class="cat"><Icon name="calendar" :size="16" />{{ p.category[lang] }}</span>
        <h2>{{ p.title[lang] }}</h2>
        <span class="excerpt">{{ p.excerpt[lang] }}</span>
        <span class="tags">
          <span v-for="tag in p.tags" :key="tag">{{ tag }}</span>
        </span>
      </RouterLink>

      <div v-reveal="posts.length * 70" class="soon">
        <Icon name="pencil" :size="34" />
        <span>{{ t('blog.soon') }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 150px 24px 100px;
  text-align: center;
}
.enter {
  animation: rise 0.8s cubic-bezier(0.2, 0.7, 0.2, 1) var(--d, 0ms) backwards;
}
h1 {
  margin: 0;
  font-family: 'Unbounded Variable', var(--font-sans);
  font-size: clamp(34px, 6vw, 54px);
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.03em;
}
.sub {
  margin: 14px 0 0;
  color: var(--muted);
  font-size: 17px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  margin-top: 56px;
  text-align: left;
}
.card {
  display: flex;
  flex-direction: column;
  min-height: 250px;
  padding: 22px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--surface);
  transition:
    border-color 0.2s,
    transform 0.2s,
    background 0.2s;
}
.card:hover {
  border-color: color-mix(in srgb, var(--accent) 45%, transparent);
  background: var(--surface-2);
  transform: translateY(-3px);
}
.cat {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--muted);
}
h2 {
  margin: 14px 0 0;
  font-size: 20px;
  font-weight: 500;
  letter-spacing: -0.02em;
  line-height: 1.35;
}
.excerpt {
  display: block;
  margin-top: 10px;
  font-size: 14.5px;
  line-height: 1.6;
  color: var(--muted);
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: auto;
  padding-top: 18px;
}
.tags span {
  padding: 4px 11px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--accent) 14%, transparent);
  font-size: 13px;
  color: var(--accent);
}
.soon {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  min-height: 250px;
  border: 1px solid var(--border);
  border-radius: 14px;
  color: var(--muted);
  font-size: 14px;
}
@media (max-width: 1000px) {
  .grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 680px) {
  .grid {
    grid-template-columns: 1fr;
  }
  .card,
  .soon {
    min-height: 0;
  }
  .soon {
    padding: 28px;
  }
}
</style>
