<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from '../../i18n'

const props = defineProps<{ file: string; lines: string[][] }>()
const { t } = useI18n()
const copied = ref(false)

const plain = computed(() => props.lines.map((l) => l[0]).join('\n'))
async function copy() {
  try {
    await navigator.clipboard.writeText(plain.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 1600)
  } catch {
    /* clipboard unavailable */
  }
}
</script>

<template>
  <figure class="code">
    <figcaption>
      <span>{{ file }}</span>
      <button type="button" class="copy" @click="copy">{{ copied ? t('blog.copied') : t('blog.copy') }}</button>
    </figcaption>
    <div class="body">
      <div v-for="(l, i) in lines" :key="i" class="line" :tabindex="l[1] ? 0 : undefined">
        <span class="n" aria-hidden="true">{{ i + 1 }}</span>
        <code class="c">{{ l[0] }}</code>
        <span v-if="l[1]" class="note">// {{ l[1] }}</span>
      </div>
    </div>
  </figure>
</template>

<style scoped>
.code {
  margin: 18px 0;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
  font-family: var(--font-mono);
  font-size: 13.5px;
  overflow: hidden;
}
figcaption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 8px 8px 16px;
  border-bottom: 1px solid var(--border);
  background: var(--surface-2);
  font-size: 12px;
  color: var(--muted);
}
.copy {
  padding: 4px 10px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: transparent;
  font-family: inherit;
  font-size: 12px;
  color: var(--muted);
  cursor: pointer;
  transition:
    color 0.15s,
    border-color 0.15s;
}
.copy:hover {
  color: var(--text);
  border-color: var(--border-strong);
}
.body {
  padding: 10px 0;
  overflow-x: auto;
}
.line {
  display: flex;
  align-items: baseline;
  gap: 16px;
  min-height: 1.7em;
  padding: 1px 16px;
  line-height: 1.7;
  transition: background 0.15s;
}
.line:hover,
.line:focus-visible {
  background: var(--surface-2);
}
.n {
  min-width: 20px;
  text-align: right;
  color: var(--border-strong);
  user-select: none;
}
.c {
  flex: none;
  white-space: pre;
  font-family: inherit;
}
.note {
  margin-left: 8px;
  white-space: nowrap;
  color: var(--accent);
  opacity: 0;
  transition: opacity 0.2s;
}
.line:hover .note,
.line:focus .note {
  opacity: 0.9;
}
/* touch screens have no hover: show the comments under the code instead */
@media (pointer: coarse) {
  .line {
    flex-wrap: wrap;
  }
  .note {
    flex-basis: 100%;
    margin: 0 0 4px 36px;
    opacity: 0.85;
    white-space: normal;
  }
}
</style>
