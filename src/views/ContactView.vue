<script setup lang="ts">
import { ref } from 'vue'
import ContactForm from '../components/ContactForm.vue'
import Icon from '../components/Icon.vue'
import { contact } from '../data/contact'
import { useI18n } from '../i18n'

const { t } = useI18n()

const copied = ref(false)
let copyTimer: number | undefined

async function copyEmail() {
  try {
    await navigator.clipboard.writeText(contact.email)
    copied.value = true
    clearTimeout(copyTimer)
    copyTimer = window.setTimeout(() => (copied.value = false), 1800)
  } catch {
    // clipboard unavailable: the address is still visible and linked
  }
}

const github = contact.links.find((l) => l.name === 'GitHub')
const linkedin = contact.links.find((l) => l.name === 'LinkedIn')
</script>

<template>
  <section class="page">
    <div class="intro">
      <p class="eyebrow enter">{{ t('contact.eyebrow') }}</p>
      <h1 class="enter" style="--d: 80ms">{{ t('contact.title') }}</h1>
      <p class="sub enter" style="--d: 160ms">{{ t('contact.sub') }}</p>
    </div>

    <div class="grid">
      <div class="details enter" style="--d: 240ms">
        <p class="open">{{ t('contact.open') }}</p>

        <ul class="cards">
          <li class="card">
            <a class="card-link" :href="`mailto:${contact.email}`">
              <span class="ico"><Icon name="mail" /></span>
              <span class="text">
                <span class="label">{{ t('contact.email') }}</span>
                <span class="value">{{ contact.email }}</span>
              </span>
            </a>
            <button class="copy" type="button" :aria-label="t('contact.copy')" @click="copyEmail">
              <Icon :name="copied ? 'check' : 'copy'" :size="16" />
              <span class="copy-text" aria-live="polite">{{ copied ? t('contact.copied') : '' }}</span>
            </button>
          </li>
          <li class="card">
            <div class="card-link static">
              <span class="ico"><Icon name="pin" /></span>
              <span class="text">
                <span class="label">{{ t('contact.location') }}</span>
                <span class="value">{{ t('contact.locationValue') }}</span>
              </span>
            </div>
          </li>
          <li v-if="github" class="card">
            <a class="card-link" :href="github.url" target="_blank" rel="noopener">
              <span class="ico"><Icon name="github" /></span>
              <span class="text">
                <span class="label">GitHub</span>
                <span class="value">tunahan-akargul</span>
              </span>
              <Icon class="go" name="external" :size="16" />
            </a>
          </li>
          <li v-if="linkedin" class="card">
            <a class="card-link" :href="linkedin.url" target="_blank" rel="noopener">
              <span class="ico"><Icon name="linkedin" /></span>
              <span class="text">
                <span class="label">LinkedIn</span>
                <span class="value">tunahan-akargul</span>
              </span>
              <Icon class="go" name="external" :size="16" />
            </a>
          </li>
        </ul>

        <p class="work">
          {{ t('contact.work') }}
          <a :href="contact.company.url" target="_blank" rel="noopener">{{ contact.company.name }} ↗</a>
        </p>
      </div>

      <ContactForm class="enter" style="--d: 320ms" />
    </div>
  </section>
</template>

<style scoped>
.page {
  max-width: 1040px;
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

.grid {
  display: grid;
  grid-template-columns: 1fr 1.15fr;
  gap: 40px;
  align-items: start;
  margin-top: 56px;
}

/* details column */
.open {
  margin: 0 0 24px;
  color: var(--muted);
  font-size: 16px;
}
.cards {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.card {
  position: relative;
  display: flex;
  align-items: center;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--surface);
  transition:
    border-color 0.2s,
    background 0.2s;
}
.card:hover {
  border-color: var(--border-strong);
  background: var(--surface-2);
}
.card-link {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 14px;
  min-width: 0;
  min-height: 68px;
  padding: 12px 16px;
  border-radius: 14px;
}
.card-link .go {
  margin-left: auto;
  color: var(--muted);
  transition:
    color 0.2s,
    transform 0.2s;
}
a.card-link:hover .go {
  color: var(--accent);
  transform: translate(2px, -2px);
}
.ico {
  display: grid;
  flex: none;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  color: var(--accent);
}
.text {
  display: grid;
  min-width: 0;
}
.label {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
}
.value {
  overflow: hidden;
  font-size: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.copy {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 6px;
  min-width: 44px;
  min-height: 44px;
  margin-right: 12px;
  padding: 0 10px;
  justify-content: center;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: transparent;
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 12px;
  cursor: pointer;
  transition:
    color 0.15s,
    border-color 0.15s;
}
.copy:hover {
  color: var(--accent);
  border-color: var(--border-strong);
}
.work {
  margin: 24px 0 0;
  color: var(--muted);
  font-size: 14px;
}
.work a {
  color: var(--text);
  transition: color 0.15s;
}
.work a:hover {
  color: var(--accent);
}

@media (max-width: 860px) {
  .grid {
    grid-template-columns: 1fr;
    gap: 32px;
  }
}
@media (max-width: 560px) {
  .page {
    padding-top: 120px;
  }
}
</style>
