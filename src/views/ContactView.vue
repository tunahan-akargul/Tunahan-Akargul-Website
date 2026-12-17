<script setup lang="ts">
import { contact } from '../data/contact'
import { useI18n } from '../i18n'

const { t } = useI18n()
</script>

<template>
  <section class="page">
    <p class="eyebrow enter">{{ t('contact.eyebrow') }}</p>
    <h1 class="enter" style="--d: 80ms">{{ t('contact.title') }}</h1>
    <p class="sub enter" style="--d: 160ms">{{ t('contact.sub') }}</p>

    <dl v-reveal class="rows">
      <div class="row">
        <dt>{{ t('contact.email') }}</dt>
        <dd>
          <a :href="`mailto:${contact.email}`">{{ contact.email }}</a>
        </dd>
      </div>
      <div class="row">
        <dt>{{ t('contact.phone') }}</dt>
        <dd>
          <a :href="contact.phoneHref">{{ contact.phone }}</a>
        </dd>
      </div>
      <div class="row">
        <dt>{{ t('contact.location') }}</dt>
        <dd>{{ t('contact.locationValue') }}</dd>
      </div>
      <div class="row">
        <dt>{{ t('contact.work') }}</dt>
        <dd>
          <a :href="contact.company.url" target="_blank" rel="noopener">{{ contact.company.name }} ↗</a>
        </dd>
      </div>
      <div class="row">
        <dt>{{ t('contact.social') }}</dt>
        <dd class="social">
          <a v-for="l in contact.links.slice(0, 2)" :key="l.name" :href="l.url" target="_blank" rel="noopener">{{ l.name }} ↗</a>
        </dd>
      </div>
    </dl>
  </section>
</template>

<style scoped>
.page {
  max-width: 720px;
  margin: 0 auto;
  padding: 150px 24px 100px;
}
.enter {
  animation: rise 0.8s cubic-bezier(0.2, 0.7, 0.2, 1) var(--d, 0ms) backwards;
}
.eyebrow {
  margin: 0 0 14px;
  font-family: var(--font-mono);
  font-size: 13px;
  color: var(--accent);
}
h1 {
  margin: 0;
  font-family: 'Unbounded Variable', var(--font-sans);
  font-size: clamp(32px, 6vw, 54px);
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.03em;
}
.sub {
  max-width: 520px;
  margin: 18px 0 0;
  color: var(--muted);
  font-size: 17px;
}
.rows {
  margin: 48px 0 0;
  border-top: 1px solid var(--border);
}
.row {
  display: grid;
  grid-template-columns: 140px 1fr;
  align-items: center;
  gap: 16px;
  min-height: 64px;
  border-bottom: 1px solid var(--border);
}
dt {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
}
dd {
  margin: 0;
  font-size: 17px;
}
dd a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  transition: color 0.15s;
}
dd a:hover {
  color: var(--accent);
}
.social {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 24px;
}
@media (max-width: 560px) {
  .row {
    grid-template-columns: 1fr;
    gap: 0;
    padding: 12px 0;
  }
}
</style>
