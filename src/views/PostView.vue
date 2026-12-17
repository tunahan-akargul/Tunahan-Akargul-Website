<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import Icon from '../components/Icon.vue'
import PostBlocks, { type Block } from '../components/blog/PostBlocks.vue'
import { posts } from '../data/posts'
import { useI18n } from '../i18n'

const route = useRoute()
const { t, lang, path } = useI18n()

const slug = computed(() => String(route.meta.key).split('/').pop()!)
const meta = computed(() => posts.find((p) => p.slug === slug.value)!)

// one chunk per post and language, loaded when the page opens
const loaders = import.meta.glob<{ blocks: Block[] }>('../data/posts/*.json', { import: 'default' })
const blocks = ref<Block[]>([])
watchEffect(async () => {
  const load = loaders[`../data/posts/${slug.value}.${lang.value}.json`]
  const data = await load?.()
  blocks.value = data?.blocks ?? []
})
</script>

<template>
  <article class="post">
    <header class="head">
      <RouterLink class="back" :to="path('/blog')" :aria-label="t('blog.backLabel')"><Icon name="back" :size="18" /></RouterLink>
      <h1>{{ meta.title[lang] }}</h1>
    </header>

    <div class="prose"><PostBlocks :blocks="blocks" /></div>
  </article>
</template>

<style scoped>
.post {
  max-width: 900px;
  margin: 0 auto;
  padding: 130px 24px 100px;
}
.head {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 28px;
}
.back {
  display: grid;
  flex: none;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 1px solid var(--border-strong);
  border-radius: 10px;
  transition:
    background 0.15s,
    border-color 0.15s;
}
.back:hover {
  background: var(--surface-2);
  border-color: var(--muted);
}
h1 {
  margin: 0;
  font-size: clamp(30px, 5vw, 46px);
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: -0.035em;
}

/* tones used by the tonal cards, alerts and icons */
.prose :deep([data-tone]) {
  --tone: var(--accent);
}
.prose :deep([data-tone='success']) {
  --tone: #22c55e;
}
.prose :deep([data-tone='warning']) {
  --tone: #fbbf24;
}
.prose :deep([data-tone='purple']) {
  --tone: #c084fc;
}
.prose :deep([data-tone='info']) {
  --tone: #60a5fa;
}
.prose :deep([data-tone='secondary']) {
  --tone: #2dd4bf;
}
.prose :deep([data-tone='bad']) {
  --tone: #fb7185;
}
.prose :deep([data-tone='good']) {
  --tone: #34d399;
}

.prose :deep(.divider) {
  height: 0;
  margin: 36px 0;
  border: 0;
  border-top: 1px solid var(--border);
}
.prose :deep(h2) {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 36px 0 14px;
  font-size: clamp(22px, 3.4vw, 28px);
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.2;
}
.prose :deep(.divider + h2),
.prose :deep(h2:first-child) {
  margin-top: 0;
}
.prose :deep(.h-icon) {
  color: var(--tone);
}
.prose :deep(h3) {
  margin: 26px 0 10px;
  font-size: 19px;
  font-weight: 600;
  letter-spacing: -0.02em;
}
.prose :deep(h4) {
  margin: 22px 0 8px;
  font-size: 15px;
  font-weight: 600;
}
.prose :deep(p) {
  margin: 0 0 14px;
  font-size: 16.5px;
  line-height: 1.75;
  color: var(--muted);
}
.prose :deep(p strong),
.prose :deep(li strong) {
  font-weight: 600;
  color: var(--text);
}
.prose :deep(.small) {
  font-size: 14px;
}
.prose :deep(a) {
  color: var(--accent);
}
.prose :deep(a:hover) {
  text-decoration: underline;
}
.prose :deep(code) {
  font-family: var(--font-mono);
  font-size: 0.88em;
}
.prose :deep(p code),
.prose :deep(li code),
.prose :deep(.acc-body code) {
  padding: 2px 6px;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: var(--surface);
  color: var(--text);
}

/* lists */
.prose :deep(.list),
.prose :deep(.olist) {
  margin: 0 0 16px;
  padding-left: 22px;
  color: var(--muted);
  font-size: 16.5px;
  line-height: 1.65;
}
.prose :deep(.list li),
.prose :deep(.olist li) {
  margin-bottom: 6px;
  padding-left: 4px;
}
.prose :deep(.list li::marker),
.prose :deep(.olist li::marker) {
  color: var(--accent);
}
.prose :deep(.list.iconed) {
  padding-left: 0;
  list-style: none;
}
.prose :deep(.list.iconed li) {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding-left: 0;
}
.prose :deep(.list.iconed li svg) {
  margin-top: 4px;
  color: var(--tone);
}

.prose :deep(.chips) {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0 0 16px;
  padding: 0;
  list-style: none;
}
.prose :deep(.chips li) {
  padding: 5px 12px;
  border: 1px solid var(--border-strong);
  border-radius: 999px;
  font-size: 13.5px;
  color: var(--muted);
}
.prose :deep(.chips.green li) {
  border-color: color-mix(in srgb, var(--accent) 30%, transparent);
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  color: var(--accent);
}

/* tonal cards (title + body) and alerts (icon + text) */
.prose :deep(.callout) {
  margin: 22px 0;
  padding: 20px 22px;
  border: 1px solid color-mix(in srgb, var(--tone) 30%, transparent);
  border-radius: 12px;
  background: color-mix(in srgb, var(--tone) 9%, var(--bg));
}
.prose :deep(.callout.slim) {
  margin: 14px 0;
  padding: 10px 16px;
}
.prose :deep(.callout.slim p) {
  margin: 0;
  font-size: 14.5px;
}
.prose :deep(.callout p:last-child),
.prose :deep(.callout ul:last-child) {
  margin-bottom: 0;
}
.prose :deep(.callout-title) {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
  font-size: 21px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--tone);
}
.prose :deep(.callout[data-tone='primary'] p),
.prose :deep(.callout[data-tone='primary'] li) {
  color: color-mix(in srgb, var(--tone) 80%, var(--text));
}
.prose :deep(.callout[data-tone='info'] p),
.prose :deep(.callout[data-tone='success'] p) {
  color: color-mix(in srgb, var(--tone) 85%, var(--text));
}
.prose :deep(.callout[data-tone='info'] strong),
.prose :deep(.callout[data-tone='success'] strong) {
  color: var(--tone);
}
.prose :deep(.callout-body) {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.prose :deep(.callout-body > div) {
  min-width: 0;
}
.prose :deep(.alert-icon) {
  margin-top: 3px;
  color: var(--tone);
}
.prose :deep(.callout[data-tone='warning'] p) {
  color: color-mix(in srgb, var(--tone) 70%, var(--text));
}
.prose :deep(.callout[data-tone='warning'] strong) {
  color: var(--tone);
}
.prose :deep(.callout[data-tone='solid']) {
  border-color: transparent;
  background: var(--accent);
}
.prose :deep(.callout[data-tone='solid'] .callout-title),
.prose :deep(.callout[data-tone='solid'] p),
.prose :deep(.callout[data-tone='solid'] li),
.prose :deep(.callout[data-tone='solid'] strong),
.prose :deep(.callout[data-tone='solid'] svg) {
  color: #04140d;
}
.prose :deep(.callout[data-tone='solid'] .list.iconed li svg) {
  margin-top: 3px;
  color: #04140d;
}

/* number chip */
.prose :deep(.num) {
  display: inline-grid;
  flex: none;
  place-items: center;
  min-width: 24px;
  height: 24px;
  margin-right: 10px;
  padding: 0 6px;
  border-radius: 7px;
  background: color-mix(in srgb, var(--accent) 18%, transparent);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 400;
  color: var(--accent);
}
.prose :deep(.avatar) {
  display: grid;
  flex: none;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--accent);
  font-size: 14px;
  font-weight: 700;
  color: #04140d;
}
.prose :deep(.card-head) {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.prose :deep(.card-head h3) {
  margin: 0;
  font-size: 16px;
  line-height: 1.3;
}

/* 3-up outlined cards */
.prose :deep(.cards) {
  display: grid;
  gap: 14px;
  margin: 18px 0;
  grid-template-columns: repeat(3, 1fr);
}
.prose :deep(.card) {
  padding: 18px;
  border: 1px solid var(--border-strong);
  border-radius: 12px;
}
.prose :deep(.card p) {
  margin: 0;
  font-size: 14.5px;
  line-height: 1.6;
}

/* numbered rows with chips */
.prose :deep(.rows .row) {
  margin-bottom: 22px;
}
.prose :deep(.rows h3) {
  display: flex;
  align-items: center;
  margin: 0 0 8px;
  font-size: 18px;
}
.prose :deep(.rows .chips) {
  margin-top: 4px;
}

/* bad / good */
.prose :deep(.compare) {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  margin: 18px 0;
}
.prose :deep(.side) {
  padding: 18px 20px;
  border: 1px solid color-mix(in srgb, var(--tone) 40%, transparent);
  border-radius: 12px;
}
.prose :deep(.side h3) {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 10px;
  font-size: 16px;
  color: var(--tone);
}
.prose :deep(.side ul),
.prose :deep(.box ul) {
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 15px;
  color: var(--tone);
}
.prose :deep(.side li),
.prose :deep(.box li) {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 6px 0 6px 6px;
}

.prose :deep(.example) {
  margin: 24px 0;
  border: 1px solid var(--border-strong);
  border-radius: 12px;
  overflow: hidden;
}
.prose :deep(.example header) {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: var(--surface-2);
  font-size: 17px;
  color: var(--muted);
}
.prose :deep(.example-body) {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px;
}
.prose :deep(.box) {
  padding: 16px 18px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--tone) 9%, var(--bg));
}
.prose :deep(.box-title) {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 12px;
  font-weight: 600;
  color: var(--tone);
}
.prose :deep(.bad-code) {
  display: block;
  padding: 10px 14px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--text) 14%, var(--bg));
  color: var(--text);
  font-size: 14px;
}
.prose :deep(.why) {
  margin: 14px 0 4px;
  font-size: 14px;
  font-weight: 600;
  color: var(--tone);
}
.prose :deep(.box .code) {
  margin: 0;
}

/* timeline */
.prose :deep(.timeline) {
  position: relative;
  margin: 20px 0;
  padding: 0 0 0 4px;
  list-style: none;
}
.prose :deep(.timeline::before) {
  content: '';
  position: absolute;
  left: 19px;
  top: 14px;
  bottom: 14px;
  width: 2px;
  background: var(--border-strong);
}
.prose :deep(.timeline li) {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 18px;
  padding: 8px 0 14px;
}
.prose :deep(.dot) {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--dot);
  font-size: 14px;
  font-weight: 700;
  color: #04140d;
}
.prose :deep(.timeline strong) {
  display: block;
  padding-top: 4px;
  font-weight: 600;
  color: var(--text);
}
.prose :deep(.timeline li span:not(.dot)) {
  display: block;
  margin-top: 2px;
  font-size: 15px;
  color: var(--muted);
}

/* three outlined panels */
.prose :deep(.panels) {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
  margin: 18px 0;
}
.prose :deep(.panel) {
  padding: 18px;
  border: 1px solid var(--border-strong);
  border-radius: 12px;
}
.prose :deep(.panel .list),
.prose :deep(.panel p) {
  font-size: 14.5px;
}
.prose :deep(.panel .chips li) {
  font-size: 12.5px;
}

/* accordions */
.prose :deep(.accordion) {
  margin: 18px 0;
  border: 1px solid var(--border-strong);
  border-radius: 12px;
  overflow: hidden;
}
.prose :deep(.accordion details + details) {
  border-top: 1px solid var(--border);
}
.prose :deep(.accordion summary) {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 54px;
  padding: 12px 18px;
  font-weight: 600;
  cursor: pointer;
  list-style: none;
}
.prose :deep(.accordion summary::-webkit-details-marker) {
  display: none;
}
.prose :deep(.accordion summary::after) {
  content: '+';
  margin-left: auto;
  font-family: var(--font-mono);
  color: var(--muted);
}
.prose :deep(.accordion details[open] summary::after) {
  content: '−';
}
.prose :deep(.accordion summary:hover) {
  background: var(--surface);
}
.prose :deep(.badge) {
  flex: none;
  padding: 3px 10px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--accent) 18%, transparent);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 400;
  color: var(--accent);
}
.prose :deep(.acc-body) {
  padding: 2px 20px 18px;
}
.prose :deep(.acc-body h4:first-child) {
  margin-top: 6px;
}
.prose :deep(.acc-body p) {
  margin-bottom: 8px;
}
.prose :deep(table) {
  margin-top: 4px;
  border-collapse: collapse;
  font-size: 14.5px;
}
.prose :deep(th),
.prose :deep(td) {
  padding: 7px 36px 7px 0;
  text-align: left;
  border-bottom: 1px solid var(--border);
}
.prose :deep(th) {
  font-weight: 400;
  color: var(--muted);
}
.prose :deep(td:first-child) {
  font-weight: 700;
  color: #22c55e;
}
.prose :deep(td[data-code^='4']:first-child) {
  color: #fbbf24;
}
.prose :deep(td[data-code^='5']:first-child) {
  color: #fb7185;
}

.prose :deep(.promo-head) {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.prose :deep(.promo-head h3) {
  margin: 0;
  font-size: 20px;
}
.prose :deep(.promo-head a) {
  color: var(--accent);
}
.prose :deep(.promo-head img) {
  border-radius: 6px;
}
.prose :deep(.btn) {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
  padding: 10px 18px;
  border-radius: 10px;
  background: var(--accent);
  color: #04140d;
  font-size: 15px;
  font-weight: 600;
}
.prose :deep(.btn:hover) {
  text-decoration: none;
  opacity: 0.88;
}

@media (max-width: 760px) {
  .prose :deep(.cards),
  .prose :deep(.panels),
  .prose :deep(.compare) {
    grid-template-columns: 1fr;
  }
  .head {
    align-items: flex-start;
  }
}
</style>
