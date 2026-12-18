<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { contact } from '../data/contact'
import { useI18n } from '../i18n'
import { LIMITS, sendMessage, validate, type Errors } from '../lib/contactApi'
import { mountTurnstile, type TurnstileHandle } from '../lib/turnstile'
import Icon from './Icon.vue'

const { t } = useI18n()

type Status = 'idle' | 'sending' | 'success' | 'error'
const status = ref<Status>('idle')
const form = reactive({ name: '', email: '', message: '', website: '' })
const errors = ref<Errors>({})
const touched = reactive({ name: false, email: false, message: false })

const challenge = ref<HTMLElement>()
let turnstile: TurnstileHandle | undefined

onMounted(async () => {
  try {
    if (challenge.value) turnstile = await mountTurnstile(challenge.value)
  } catch {
    // blocked or offline: submitting will surface the error state
  }
})
onBeforeUnmount(() => turnstile?.destroy())

const sending = computed(() => status.value === 'sending')
const errorText = (field: keyof Errors) =>
  errors.value[field] ? t(`contact.err.${field}.${errors.value[field]}`, { n: String(LIMITS.messageMin) }) : ''

function check(field?: keyof Errors) {
  const all = validate(form)
  if (field) {
    if (all[field]) errors.value = { ...errors.value, [field]: all[field] }
    else delete errors.value[field]
    errors.value = { ...errors.value }
  } else errors.value = all
}
function blur(field: keyof Errors) {
  touched[field] = true
  check(field)
}
function input(field: keyof Errors) {
  if (touched[field]) check(field)
}

const left = computed(() => LIMITS.messageMax - form.message.length)

async function submit() {
  if (sending.value) return
  touched.name = touched.email = touched.message = true
  check()
  if (Object.keys(errors.value).length) {
    const first = (['name', 'email', 'message'] as const).find((f) => errors.value[f])
    document.getElementById(`cf-${first}`)?.focus()
    return
  }
  status.value = 'sending'
  try {
    // bots that fill the hidden field get a fake success and nothing is sent
    if (!form.website) {
      const token = await (turnstile ? turnstile.getToken() : Promise.reject(new Error('Turnstile unavailable')))
      await sendMessage({
        name: form.name.trim(),
        email: form.email.trim(),
        message: form.message.trim(),
        website: form.website,
        token,
      })
    }
    status.value = 'success'
  } catch {
    status.value = 'error'
  }
}

function reset() {
  form.name = form.email = form.message = form.website = ''
  errors.value = {}
  touched.name = touched.email = touched.message = false
  status.value = 'idle'
}
</script>

<template>
  <div class="form-card">
    <div v-if="status === 'success'" class="done" role="status">
      <span class="ok"><Icon name="checkcircle" :size="28" /></span>
      <h2>{{ t('contact.success.title') }}</h2>
      <p>{{ t('contact.success.text') }}</p>
      <button class="again" type="button" @click="reset">{{ t('contact.success.again') }}</button>
    </div>

    <form v-else novalidate @submit.prevent="submit">
      <h2>{{ t('contact.form.title') }}</h2>

      <div class="field">
        <label for="cf-name">{{ t('contact.form.name') }}</label>
        <input
          id="cf-name"
          v-model="form.name"
          name="name"
          type="text"
          autocomplete="name"
          :maxlength="LIMITS.nameMax + 20"
          :placeholder="t('contact.form.namePh')"
          :aria-invalid="!!errors.name"
          :aria-describedby="errors.name ? 'cf-name-err' : undefined"
          :disabled="sending"
          @blur="blur('name')"
          @input="input('name')"
        />
        <p v-if="errors.name" id="cf-name-err" class="err">{{ errorText('name') }}</p>
      </div>

      <div class="field">
        <label for="cf-email">{{ t('contact.form.email') }}</label>
        <input
          id="cf-email"
          v-model="form.email"
          name="email"
          type="email"
          autocomplete="email"
          :placeholder="t('contact.form.emailPh')"
          :aria-invalid="!!errors.email"
          :aria-describedby="errors.email ? 'cf-email-err' : undefined"
          :disabled="sending"
          @blur="blur('email')"
          @input="input('email')"
        />
        <p v-if="errors.email" id="cf-email-err" class="err">{{ errorText('email') }}</p>
      </div>

      <div class="field">
        <label for="cf-message">{{ t('contact.form.message') }}</label>
        <textarea
          id="cf-message"
          v-model="form.message"
          name="message"
          rows="6"
          :placeholder="t('contact.form.messagePh')"
          :aria-invalid="!!errors.message"
          :aria-describedby="errors.message ? 'cf-message-err' : undefined"
          :disabled="sending"
          @blur="blur('message')"
          @input="input('message')"
        />
        <div class="meta">
          <p v-if="errors.message" id="cf-message-err" class="err">{{ errorText('message') }}</p>
          <span class="count" :class="{ over: left < 0 }">{{ left }}</span>
        </div>
      </div>

      <!-- honeypot: hidden from people and screen readers -->
      <div class="hp" aria-hidden="true">
        <label for="cf-website">Website</label>
        <input id="cf-website" v-model="form.website" name="website" type="text" tabindex="-1" autocomplete="off" />
      </div>

      <div ref="challenge" class="challenge" />

      <div v-if="status === 'error'" class="fail" role="alert">
        <Icon name="alert" :size="18" />
        <p>
          {{ t('contact.error.text') }}
          <a :href="`mailto:${contact.email}`">{{ contact.email }}</a>
        </p>
      </div>

      <button class="send" type="submit" :disabled="sending" :aria-busy="sending">
        <span v-if="sending" class="spin" aria-hidden="true" />
        {{ sending ? t('contact.form.sending') : t('contact.form.send') }}
      </button>
    </form>
  </div>
</template>

<style scoped>
.form-card {
  padding: 32px;
  border: 1px solid var(--border);
  border-radius: 20px;
  background: var(--surface);
}
form {
  display: grid;
  gap: 20px;
}
h2 {
  margin: 0;
  font-family: 'Unbounded Variable', var(--font-sans);
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.02em;
}
.field {
  display: grid;
  gap: 8px;
}
.field label {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
}
.field input,
.field textarea {
  width: 100%;
  padding: 14px 16px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--bg);
  color: var(--text);
  font: inherit;
  font-size: 16px;
  transition:
    border-color 0.15s,
    box-shadow 0.15s;
}
.field textarea {
  min-height: 150px;
  resize: vertical;
}
.field input::placeholder,
.field textarea::placeholder {
  color: color-mix(in srgb, var(--muted) 70%, transparent);
}
.field input:hover,
.field textarea:hover {
  border-color: var(--border-strong);
}
.field input:focus,
.field textarea:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 20%, transparent);
}
.field [aria-invalid='true'] {
  border-color: #f87171;
}
.field [aria-invalid='true']:focus {
  box-shadow: 0 0 0 3px rgba(248, 113, 113, 0.2);
}
.field input:disabled,
.field textarea:disabled {
  opacity: 0.6;
}
.meta {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}
.err {
  margin: 0;
  color: #f87171;
  font-size: 13px;
}
.count {
  margin-left: auto;
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 12px;
}
.count.over {
  color: #f87171;
}
.hp {
  position: absolute;
  left: -9999px;
  width: 1px;
  height: 1px;
  overflow: hidden;
}
.challenge:empty {
  display: none;
}
.fail {
  display: flex;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid rgba(248, 113, 113, 0.35);
  border-radius: 12px;
  background: rgba(248, 113, 113, 0.08);
  color: #fca5a5;
  font-size: 14px;
}
.fail p {
  margin: 0;
}
.fail a {
  color: var(--text);
  text-decoration: underline;
}
.send {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 52px;
  border: 0;
  border-radius: 12px;
  background: var(--btn-bg);
  color: var(--btn-fg);
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition:
    transform 0.15s,
    opacity 0.15s;
}
.send:hover:not(:disabled) {
  transform: translateY(-1px);
}
.send:disabled {
  opacity: 0.7;
  cursor: progress;
}
.spin {
  width: 16px;
  height: 16px;
  border: 2px solid color-mix(in srgb, var(--btn-fg) 30%, transparent);
  border-top-color: var(--btn-fg);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
.done {
  display: grid;
  justify-items: start;
  gap: 12px;
  padding: 24px 0;
}
.done p {
  margin: 0;
  color: var(--muted);
}
.ok {
  color: var(--accent);
}
.again {
  margin-top: 8px;
  min-height: 44px;
  padding: 0 18px;
  border: 1px solid var(--border-strong);
  border-radius: 10px;
  background: transparent;
  cursor: pointer;
  transition: border-color 0.15s;
}
.again:hover {
  border-color: var(--accent);
}
@media (max-width: 560px) {
  .form-card {
    padding: 22px 18px;
    border-radius: 16px;
  }
}
</style>
