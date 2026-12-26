<script setup lang="ts">
import { RouterLink } from 'vue-router'
import HeroBeams from '../components/HeroBeams.vue'
import ContactCta from '../components/ContactCta.vue'
import SkillsMarquee from '../components/SkillsMarquee.vue'
import { contact } from '../data/contact'
import { useI18n } from '../i18n'

const { t, path } = useI18n()
</script>

<template>
  <div>
    <div class="stage">
      <HeroBeams avoid=".hero .copy" />
      <section class="hero">
        <div class="copy">
          <p class="eyebrow enter">{{ t('home.eyebrow') }}</p>
          <h1 class="enter" style="--d: 80ms">{{ t('home.title') }}</h1>
          <p class="bio enter" style="--d: 160ms">{{ t('home.bio') }}</p>
          <div class="cta enter" style="--d: 240ms">
            <a class="btn" href="https://tunaworks.site" rel="noopener">{{ t('home.projects') }} →</a>
            <RouterLink class="ghost" :to="path('/contact')">{{ t('home.contact') }}</RouterLink>
          </div>
        </div>

        <figure class="photo enter" style="--d: 200ms">
          <span class="halo" aria-hidden="true" />
          <img src="/images/ProfilePhoto.jpeg" :alt="t('home.photoAlt')" width="800" height="738" fetchpriority="high" />
          <a class="badge" :href="contact.company.url" target="_blank" rel="noopener">
            <span class="dot" aria-hidden="true" />{{ t('home.badge') }} <strong>{{ contact.company.name }}</strong>
          </a>
        </figure>
      </section>
    </div>

    <ContactCta />
    <SkillsMarquee />
  </div>
</template>

<style scoped>
.enter {
  animation: rise 0.8s cubic-bezier(0.2, 0.7, 0.2, 1) var(--d, 0ms) backwards;
}

.stage {
  position: relative;
}
.hero {
  position: relative;
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  align-items: center;
  gap: 56px;
  max-width: 1120px;
  margin: 0 auto;
  padding: 168px 24px 88px;
}
.eyebrow {
  margin: 0 0 16px;
  font-family: var(--font-mono);
  font-size: 13px;
  color: var(--accent);
}
h1 {
  margin: 0;
  font-family: 'Unbounded Variable', var(--font-sans);
  font-size: clamp(34px, 6vw, 62px);
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -0.03em;
}
.bio {
  max-width: 520px;
  margin: 22px 0 0;
  font-size: clamp(16px, 2vw, 18px);
  color: var(--muted);
}
.cta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 32px;
}
.btn,
.ghost {
  display: inline-block;
  padding: 11px 20px;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 500;
  transition:
    opacity 0.15s,
    background 0.15s,
    border-color 0.15s;
}
.btn {
  background: var(--btn-bg);
  color: var(--btn-fg);
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.5) inset;
}
.btn:hover {
  opacity: 0.85;
}
.ghost {
  border: 1px solid var(--border);
}
.ghost:hover {
  background: var(--surface-2);
  border-color: var(--border-strong);
}

/* the photo sits in a soft emerald glow; the frame is a slightly tilted rounded rectangle */
.photo {
  position: relative;
  margin: 0;
  justify-self: center;
  width: min(100%, 400px);
}
.halo {
  position: absolute;
  inset: -14% -10%;
  z-index: -1;
  border-radius: 50%;
  background: radial-gradient(closest-side, color-mix(in srgb, var(--accent) 30%, transparent), transparent);
  filter: blur(30px);
  opacity: 0.55;
  animation: breathe 9s ease-in-out infinite alternate;
}
@keyframes breathe {
  to {
    transform: scale(1.1);
    opacity: 0.75;
  }
}
.photo img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 4 / 5;
  object-fit: cover;
  object-position: 50% 30%;
  border: 1px solid var(--border-strong);
  border-radius: 22px;
  background: var(--surface);
  transform: rotate(2deg);
}
.badge {
  z-index: 2;
  position: absolute;
  left: -14px;
  bottom: 22px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 14px;
  border: 1px solid var(--border-strong);
  border-radius: 999px;
  background: color-mix(in srgb, var(--bg) 80%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
}
.badge strong {
  font-weight: 400;
  color: var(--text);
}
.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 10px var(--accent);
}

@media (max-width: 860px) {
  .hero {
    grid-template-columns: 1fr;
    gap: 44px;
    padding-top: 124px;
  }
  .photo {
    order: -1;
    width: min(100%, 230px);
    justify-self: start;
  }
  .badge {
    left: 10px;
  }
}
</style>
