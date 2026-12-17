<script setup lang="ts">
import { computed } from 'vue'
import { contact } from '../data/contact'
import { useI18n } from '../i18n'

const { t, list } = useI18n()
const skills = computed(() => list('marquee.skills'))
// "{company}" in the text becomes the link, so split around it
const p3 = computed(() => t('about.p3', { company: '\u0000' }).split('\u0000'))
</script>

<template>
  <div>
    <section class="page">
      <p class="eyebrow enter">{{ t('about.eyebrow') }}</p>
      <h1 class="enter" style="--d: 80ms">{{ t('about.title') }}</h1>

      <div class="grid">
        <figure v-reveal class="photo">
          <img src="/images/profile.webp" :alt="t('home.photoAlt')" width="800" height="738" loading="lazy" />
        </figure>
        <div v-reveal="80" class="text">
          <p>{{ t('about.p1') }}</p>
          <p>{{ t('about.p2') }}</p>
          <p>
            {{ p3[0] }}<a :href="contact.company.url" target="_blank" rel="noopener">{{ contact.company.name }}</a
            >{{ p3[1] }}
          </p>
          <p>{{ t('about.p4') }}</p>
        </div>
      </div>

      <section v-reveal class="skills">
        <h2>{{ t('about.skills') }}</h2>
        <ul>
          <li v-for="s in skills" :key="s">{{ s }}</li>
        </ul>
      </section>

      <a v-reveal class="projects" href="https://tunaworks.site" rel="noopener">
        <span>
          <strong>{{ t('about.projects') }}</strong>
          <small>{{ t('about.projectsText') }}</small>
        </span>
        <span class="arrow" aria-hidden="true">→</span>
      </a>
    </section>
  </div>
</template>

<style scoped>
.page {
  max-width: 920px;
  margin: 0 auto;
  padding: 150px 24px 80px;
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
  font-size: clamp(30px, 5.4vw, 48px);
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: -0.03em;
}
.grid {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 48px;
  align-items: start;
  margin-top: 48px;
}
.photo {
  margin: 0;
}
.photo img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 4 / 5;
  object-fit: cover;
  object-position: 50% 30%;
  border: 1px solid var(--border-strong);
  border-radius: 20px;
  background: var(--surface);
}
.text p {
  margin: 0 0 16px;
  font-size: 17px;
  line-height: 1.7;
  color: var(--muted);
}
.text a {
  color: var(--accent);
}
.text a:hover {
  text-decoration: underline;
}
.skills {
  margin-top: 64px;
}
h2 {
  margin: 0 0 18px;
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 400;
  color: var(--muted);
}
.skills ul {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.skills li {
  padding: 7px 14px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  font-family: var(--font-mono);
  font-size: 13px;
  color: var(--muted);
}
.projects {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 56px;
  padding: 24px 26px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--surface);
  transition:
    border-color 0.2s,
    background 0.2s;
}
.projects:hover {
  border-color: color-mix(in srgb, var(--accent) 45%, transparent);
  background: var(--surface-2);
}
.projects strong {
  display: block;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -0.02em;
}
.projects small {
  display: block;
  margin-top: 4px;
  font-size: 14px;
  color: var(--muted);
}
.arrow {
  font-size: 22px;
  color: var(--accent);
  transition: transform 0.2s;
}
.projects:hover .arrow {
  transform: translateX(4px);
}
@media (max-width: 760px) {
  .grid {
    grid-template-columns: 1fr;
    gap: 28px;
  }
  .photo {
    width: min(100%, 240px);
  }
}
</style>
