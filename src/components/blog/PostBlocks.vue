<script setup lang="ts">
import Icon from '../Icon.vue'
import CodeBlock from './CodeBlock.vue'
import Rich from './Rich.vue'
import { useI18n } from '../../i18n'

export interface Block {
  t: string
  text?: string
  title?: string
  paras?: string[]
  items?: unknown[]
  [key: string]: unknown
}

defineProps<{ blocks: Block[] }>()
const { t } = useI18n()

// the data files are trusted, so loosely typed block fields are cast where they are read
type Item = {
  title?: string
  text?: string
  chips?: string[]
  term?: string
  table?: { head: string[]; rows: string[][] }
  blocks?: Block[]
  n?: number
}
const items = (b: Block) => (b.items ?? []) as Item[]
const strings = (b: Block) => (b.items ?? []) as string[]
const icons = (b: Block) => (b.icons ?? []) as string[]
const lines = (b: Block) => b.lines as string[][]
const side = (b: Block, k: 'bad' | 'good') => b[k] as { title: string; items: string[] }
const phases = (b: Block) => b.items as { badge: string; title: string; blocks: Block[] }[]
const TONES = ['#34d399', '#22c55e', '#fbbf24', '#fb7185', '#60a5fa']
</script>

<template>
  <template v-for="(b, i) in blocks" :key="i">
    <hr v-if="b.hr" class="divider" />

    <h2 v-if="b.t === 'h2'" :data-tone="b.tone as string">
      <Icon v-if="b.icon" :name="b.icon as string" :size="26" class="h-icon" />
      <Rich :text="b.text!" />
    </h2>
    <h3 v-else-if="b.t === 'h3'"><Rich :text="b.text!" /></h3>
    <h3 v-else-if="b.t === 'h4'" class="minor"><Rich :text="b.text!" /></h3>
    <p v-else-if="b.t === 'p'"><Rich :text="b.text!" /></p>
    <p v-else-if="b.t === 'small'" class="small"><Rich :text="b.text!" /></p>

    <ul v-else-if="b.t === 'list'" class="list" :class="{ iconed: b.icons }" :data-tone="b.tone as string">
      <li v-for="(it, j) in strings(b)" :key="j">
        <Icon v-if="icons(b)[j]" :name="icons(b)[j]!" :size="16" />
        <span><Rich :text="it" /></span>
      </li>
    </ul>
    <ol v-else-if="b.t === 'olist'" class="olist">
      <li v-for="(it, j) in strings(b)" :key="j"><Rich :text="it" /></li>
    </ol>

    <ul v-else-if="b.t === 'chips'" class="chips">
      <li v-for="c in strings(b)" :key="c">{{ c }}</li>
    </ul>

    <!-- tonal cards and alerts -->
    <aside v-else-if="b.t === 'callout'" class="callout" :data-tone="(b.tone as string) ?? 'info'">
      <p v-if="b.title" class="callout-title"><Icon v-if="b.icon" :name="b.icon as string" :size="22" />{{ b.title }}</p>
      <div class="callout-body">
        <Icon v-if="!b.title && b.tone !== 'solid' && b.tone !== 'primary'" name="info" :size="20" class="alert-icon" />
        <div>
          <p v-if="b.text"><Rich :text="b.text" /></p>
          <p v-for="(p, j) in b.paras ?? []" :key="j"><Rich :text="p" /></p>
          <ul v-if="b.items" class="list" :class="{ iconed: b.icons }">
            <li v-for="(it, j) in strings(b)" :key="j">
              <Icon v-if="icons(b)[j]" :name="icons(b)[j]!" :size="18" />
              <span><Rich :text="it" /></span>
            </li>
          </ul>
        </div>
      </div>
    </aside>

    <div v-else-if="b.t === 'cards' && b.rows" class="rows">
      <div v-for="(c, j) in items(b)" :key="j" class="row">
        <h3>
          <span class="num">{{ j + 1 }}</span>{{ c.title }}
        </h3>
        <p v-if="c.text"><Rich :text="c.text" /></p>
        <ul v-if="c.chips" class="chips" :class="{ green: j === 3 }">
          <li v-for="x in c.chips" :key="x">{{ x }}</li>
        </ul>
      </div>
    </div>
    <div v-else-if="b.t === 'cards'" class="cards">
      <div v-for="(c, j) in items(b)" :key="j" class="card">
        <div class="card-head">
          <span class="avatar">{{ j + 1 }}</span>
          <h3>{{ c.title }}</h3>
        </div>
        <p v-if="c.text"><Rich :text="c.text" /></p>
      </div>
    </div>

    <div v-else-if="b.t === 'compare'" class="compare">
      <div class="side" data-tone="bad">
        <h3><Icon name="xcircle" :size="20" />{{ side(b, 'bad').title }}</h3>
        <ul>
          <li v-for="x in side(b, 'bad').items" :key="x"><Icon name="minus" :size="14" />{{ x }}</li>
        </ul>
      </div>
      <div class="side" data-tone="good">
        <h3><Icon name="checkcircle" :size="20" />{{ side(b, 'good').title }}</h3>
        <ul>
          <li v-for="x in side(b, 'good').items" :key="x"><Icon name="plus" :size="14" />{{ x }}</li>
        </ul>
      </div>
    </div>

    <section v-else-if="b.t === 'example'" class="example">
      <header>
        <span class="num">{{ b.n }}</span>{{ b.title }}
      </header>
      <div class="example-body">
        <div class="box" data-tone="bad">
          <p class="box-title"><Icon name="xcircle" :size="20" />{{ b.badLabel }}</p>
          <code class="bad-code">{{ b.bad }}</code>
          <p class="why">{{ b.whyLabel }}</p>
          <ul>
            <li v-for="w in b.why as string[]" :key="w"><Icon name="minus" :size="14" />{{ w }}</li>
          </ul>
        </div>
        <div class="box" data-tone="good">
          <p class="box-title"><Icon name="checkcircle" :size="20" />{{ b.goodLabel }}</p>
          <CodeBlock :file="b.file as string" :lines="lines(b)" />
        </div>
      </div>
    </section>

    <ol v-else-if="b.t === 'steps'" class="timeline">
      <li v-for="(s, j) in items(b)" :key="j" :style="{ '--dot': TONES[j % TONES.length] }">
        <span class="dot">{{ j + 1 }}</span>
        <div>
          <strong>{{ s.title }}</strong>
          <span>{{ s.text }}</span>
        </div>
      </li>
    </ol>

    <div v-else-if="b.t === 'row'" class="panels">
      <div v-for="pn in items(b)" :key="pn.n" class="panel">
        <div class="card-head">
          <span class="avatar">{{ pn.n }}</span>
          <h3>{{ pn.title }}</h3>
        </div>
        <PostBlocks :blocks="pn.blocks!" />
      </div>
    </div>

    <div v-else-if="b.t === 'phases'" class="accordion">
      <details v-for="(ph, j) in phases(b)" :key="j" :open="j === 0">
        <summary>
          <span class="badge">{{ ph.badge }}</span>
          {{ ph.title }}
        </summary>
        <div class="acc-body"><PostBlocks :blocks="ph.blocks" /></div>
      </details>
    </div>

    <div v-else-if="b.t === 'terms'" class="accordion">
      <details v-for="(x, j) in items(b)" :key="j">
        <summary>{{ x.term }}</summary>
        <div class="acc-body">
          <p v-if="x.text"><Rich :text="x.text" /></p>
          <table v-if="x.table">
            <thead>
              <tr>
                <th v-for="h in x.table.head" :key="h">{{ h }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in x.table.rows" :key="r[0]">
                <td v-for="(c, k) in r" :key="k" :data-code="k === 0 ? r[0]!.charAt(0) : undefined">{{ c }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
    </div>

    <aside v-else-if="b.t === 'promo'" class="callout" data-tone="primary">
      <div class="promo-head">
        <img :src="b.logo as string" alt="" width="26" height="26" />
        <h3>
          <a :href="b.url as string" target="_blank" rel="noopener">{{ b.title }}</a>
        </h3>
      </div>
      <p>{{ b.text }}</p>
      <a class="btn" :href="b.url as string" target="_blank" rel="noopener"><Icon name="external" :size="16" />{{ b.button }}</a>
    </aside>

    <template v-else-if="b.t === 'code'">
      <aside v-if="b.hint" class="callout slim" data-tone="info">
        <div class="callout-body">
          <Icon name="info" :size="18" class="alert-icon" />
          <p>{{ t('blog.hover') }}</p>
        </div>
      </aside>
      <CodeBlock :file="b.file as string" :lines="lines(b)" />
    </template>
  </template>
</template>
