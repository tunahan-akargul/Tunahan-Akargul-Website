<script setup lang="ts">
import { computed } from 'vue'

// tiny inline markup for post text: **bold**, *italic*, `code`, [label](url); built as elements, never as HTML strings
const props = defineProps<{ text: string }>()

type Part = { kind: 'text' | 'b' | 'i' | 'code' | 'a'; text: string; href?: string }
const pick = (m: RegExpExecArray, i: number) => m[i] ?? ''
const parts = computed<Part[]>(() =>
  props.text
    .split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/)
    .filter(Boolean)
    .map((s): Part => {
      if (s.startsWith('**')) return { kind: 'b', text: s.slice(2, -2) }
      if (s.startsWith('*')) return { kind: 'i', text: s.slice(1, -1) }
      if (s.startsWith('`')) return { kind: 'code', text: s.slice(1, -1) }
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(s)
      if (link) return { kind: 'a', text: pick(link, 1), href: pick(link, 2) }
      return { kind: 'text', text: s }
    }),
)
</script>

<template>
  <template v-for="(p, i) in parts" :key="i">
    <strong v-if="p.kind === 'b'">{{ p.text }}</strong>
    <em v-else-if="p.kind === 'i'">{{ p.text }}</em>
    <code v-else-if="p.kind === 'code'">{{ p.text }}</code>
    <a v-else-if="p.kind === 'a'" :href="p.href" target="_blank" rel="noopener">{{ p.text }}</a>
    <template v-else>{{ p.text }}</template>
  </template>
</template>
