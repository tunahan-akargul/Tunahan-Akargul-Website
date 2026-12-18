<script setup lang="ts">
import { contact } from '../data/contact'
import { useI18n } from '../i18n'

const { t, path } = useI18n()
</script>

<template>
  <section v-reveal class="reach">
    <p class="eyebrow">{{ t('cta.eyebrow') }}</p>
    <h2>{{ t('cta.title') }}</h2>
    <p class="text">{{ t('cta.text') }}</p>
    <RouterLink class="btn" :to="path('/contact')">{{ t('cta.message') }}</RouterLink>
    <ul class="links">
      <li v-for="l in contact.links" :key="l.name">
        <a :href="l.url" target="_blank" rel="noopener">{{ l.name }} ↗</a>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.reach {
  position: relative;
  max-width: 1120px;
  margin: 0 auto;
  padding: 64px 24px;
  text-align: center;
  border-top: 1px solid var(--border);
}
.eyebrow {
  margin: 0 0 14px;
  font-family: var(--font-mono);
  font-size: 13px;
  color: var(--accent);
}
h2 {
  margin: 0;
  font-family: 'Unbounded Variable', var(--font-sans);
  font-size: clamp(26px, 4.4vw, 40px);
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.15;
}
.text {
  max-width: 520px;
  margin: 16px auto 28px;
  color: var(--muted);
}
.btn {
  display: inline-block;
  padding: 11px 22px;
  border-radius: 10px;
  background: var(--btn-bg);
  color: var(--btn-fg);
  font-weight: 500;
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.5) inset;
  transition: opacity 0.15s;
}
.btn:hover {
  opacity: 0.85;
}
.links {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px 22px;
  margin: 28px 0 0;
  padding: 0;
  list-style: none;
  font-family: var(--font-mono);
  font-size: 13px;
  color: var(--muted);
}
.links a {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
}
.links a:hover {
  color: var(--text);
}
@media (pointer: coarse) {
  .links a {
    min-height: 44px;
  }
}
</style>
