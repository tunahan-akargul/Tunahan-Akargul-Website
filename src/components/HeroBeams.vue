<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

// Sixteen leaf-shaped slabs drawn by one fragment shader. All motion is simulated in JS and handed to the
// shader as uniforms, so the shader only draws. The cursor acts like a soft magnet: nearby leaves lean toward
// it and swirl round it, then drift slowly back. Leaves never rotate. Where the element matched by `avoid`
// sits (the hero text), the leaves thin out so the copy stays readable.

// ---- layout -------------------------------------------------------------------------------------------
const COUNT = 16
const COLUMNS = 8 // 8 leaves across, and a second row of 8 hanging below the first
const ROW_GAP = 0.25 // vertical distance between the rows, as a share of the canvas height

// Leaves live in a "design space": u runs along the leaves, v across them, in px at a 1440px-wide viewport.
const AXIS = (50 * Math.PI) / 180 // angle of u on screen
const AX = Math.cos(AXIS)
const AY = Math.sin(AXIS)
const ORIGIN_Y = 0.36 // where the design-space origin sits, as a share of the canvas height
const REF_WIDTH = 1440
const MIN_WIDTH = 820 // below this the design space stops shrinking, so leaves never get tiny on phones

// ---- feel ---------------------------------------------------------------------------------------------
const FEEL = {
  reach: 170, // how far the cursor's pull reaches, in design px
  pull: 20, // largest pull toward the cursor
  swirl: 20, // sideways drift around the cursor
  power: { base: 0.4, perSpeed: 0.9 }, // a light touch; a fast flick hits harder
  topSpeed: 900, // cursor speed that counts as a full flick, design px/s
  restStiffness: 5, // spring back to place, deliberately slow
  activeStiffness: 10, // extra stiffness while the cursor is near
  damping: 0.75, // 1 = no overshoot
  tilt: 0.1, // how much a leaf shortens as the cursor leans in
  breathe: 0.05, // idle grow-and-shrink
  avoidOpacity: 0.14, // how visible leaves stay right behind the text
  avoidFeather: 90, // px over which they fade back in around it
  avoidPadding: 16, // px of breathing room around the text block
  drift: { x: 26, slowX: 14, y: 18 }, // idle wander of each leaf's home, design px
  clickShove: 70,
  hoverShove: 30,
  parallax: 0.14, // the field scrolls this much slower than the page
}

// ---- shader -------------------------------------------------------------------------------------------
const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uDpr;
uniform float uAge;
uniform vec4 uGeo[${COUNT}]; // centre u, centre v, half length, half width
uniform vec4 uOff[${COUNT}]; // offset u, offset v, rotation, length scale
uniform vec4 uAvoid; // x0, y0, x1, y1 of the text block in canvas px
uniform vec3 uDeep;
uniform vec3 uMid;
uniform vec3 uHi;

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * .1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  float S = max(uRes.x, ${MIN_WIDTH}.) / ${REF_WIDTH}.;
  vec2 q = p - vec2(uRes.x * .5, uRes.y * ${ORIGIN_Y});
  float u = (q.x * ${AX} + q.y * ${AY}) / S;
  float v = (-q.x * ${AY} + q.y * ${AX}) / S;
  float grain = hash(floor(gl_FragCoord.xy));
  // leaves thin out behind the text block, fully back to normal one feather away from it
  vec2 boxC = (uAvoid.xy + uAvoid.zw) * .5;
  vec2 boxH = (uAvoid.zw - uAvoid.xy) * .5;
  float keep = mix(${FEEL.avoidOpacity}, 1., smoothstep(0., ${FEEL.avoidFeather}., length(max(abs(p - boxC) - boxH, 0.))));

  vec3 col = vec3(0.);
  float acc = 0.;
  for (int i = 0; i < ${COUNT}; i++) {
    float k = float(i);
    vec4 g = uGeo[i];
    vec4 o = uOff[i];
    float L = g.z * o.w;
    float W = g.w * (1. + (1. - o.w) * .6);
    vec2 r = vec2(u - (g.x + o.x), v - (g.y + o.y));
    float cs = cos(o.z);
    float sn = sin(o.z);
    vec2 l = vec2(cs * r.x + sn * r.y, -sn * r.x + cs * r.y);
    if (abs(l.x) > L || abs(l.y) > W * 1.8) continue;

    float along = clamp(l.x / L * .5 + .5, 0., 1.);
    // leaf outline: pointed at both tips, fullest a little toward the stem end, spine slightly bent
    float prof = sin(3.14159 * pow(along, .8));
    float bend = sin(k * 1.7 + .4) * .45 * W * (1. - 4. * (along - .5) * (along - .5));
    float ly = l.y - bend;
    float hw = W * prof;
    float edge = (hw - abs(ly)) * S; // distance to the outline in px
    float intro = smoothstep(0., 1., (uAge - .07 * k) / 1.3);
    float al = smoothstep(0., 1.4, edge) * intro * keep;
    if (al <= 0.) continue;

    float dv = ly / max(hw, 1.);
    float h1 = hash(vec2(k, 3.1));
    float h2 = hash(vec2(k, 7.7));

    float t = smoothstep(-1., 1., dv) * .55 + (1. - along) * .3 + .2 + (h1 - .5) * .3;
    vec3 f = mix(uDeep, uMid, smoothstep(0., .9, t));
    f = mix(f, uHi, smoothstep(.85, 1.2, t) * .5);
    // a few tones of green: some leaves lean yellow-green, some lean teal
    f = mix(f, f * vec3(1.18, 1.06, .72), smoothstep(.55, 1., h2) * .5);
    f = mix(f, f * vec3(.78, 1., 1.12), (1. - smoothstep(0., .45, h2)) * .5);

    // veins: fine diagonals running from the midrib toward the tips, plus the midrib itself
    float s = along * 9. - abs(dv) * 1.5;
    float dist = min(fract(s), 1. - fract(s));
    float vein = (1. - smoothstep(0., .08, dist)) * smoothstep(1., .3, abs(dv)) * smoothstep(0., .12, along) * smoothstep(1., .85, along);
    float rib = (1. - smoothstep(0., .07, abs(dv))) * smoothstep(0., .05, along) * smoothstep(1., .9, along);
    f = mix(f, uHi, vein * .16 + rib * .22);
    f += (grain - .5) * .02; // tiny dither, only to avoid banding

    col = f * al + col * (1. - al);
    acc = al + acc * (1. - al);
  }
  gl_FragColor = vec4(col * .92, acc * .92);
}`

// ---- helpers ------------------------------------------------------------------------------------------
type Leaf = {
  fx: number // position as a share of the canvas width / height
  fy: number
  hl: number // half length and half width, design px
  hw: number
  tilt: number // fixed resting angle, radians
  cu: number // position in design space, refreshed on every resize
  cv: number
}

const makeLeaves = (): Leaf[] =>
  Array.from({ length: COUNT }, (_, k) => {
    const col = k % COLUMNS
    const lower = k >= COLUMNS
    return {
      fx: (col + 0.5) / COLUMNS + Math.sin(col * 2.3) * 0.025 + (lower ? 0.015 : 0),
      fy: 0.12 + (((col * 5) % 8) / 8) * 0.28 + (lower ? ROW_GAP : 0),
      hl: 120 + 60 * (0.5 + 0.5 * Math.sin(k * 1.9 + 1)),
      hw: 27 + 10 * (0.5 + 0.5 * Math.sin(k * 2.7)),
      tilt: Math.sin(k * 3.3) * 0.12,
      cu: 0,
      cv: 0,
    }
  })

function buildProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const compile = (type: number, src: string) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, src)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      if (import.meta.env.DEV) console.error(gl.getShaderInfoLog(shader))
      return null
    }
    return shader
  }
  const vs = compile(gl.VERTEX_SHADER, VERT)
  const fs = compile(gl.FRAGMENT_SHADER, FRAG)
  if (!vs || !fs) return null
  const prog = gl.createProgram()!
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    if (import.meta.env.DEV) console.error(gl.getProgramInfoLog(prog))
    return null
  }
  return prog
}

const cssColor = (name: string): [number, number, number] => {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim().replace('#', '')
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255) as [number, number, number]
}

// ---- component ----------------------------------------------------------------------------------------
const props = defineProps<{ avoid?: string }>() // CSS selector of the element leaves should stay clear of
const canvas = ref<HTMLCanvasElement | null>(null)
let stop: () => void = () => {}

onMounted(() => {
  const el = canvas.value
  const gl = el?.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true })
  const prog = gl && buildProgram(gl)
  if (!el || !gl || !prog) {
    if (el) el.style.display = 'none'
    return
  }
  gl.useProgram(prog)

  // one full-screen triangle
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const attr = gl.getAttribLocation(prog, 'a')
  gl.enableVertexAttribArray(attr)
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0)

  const uni = (name: string) => gl.getUniformLocation(prog, name)
  const uRes = uni('uRes')
  const uDpr = uni('uDpr')
  const uAge = uni('uAge')
  const uGeo = uni('uGeo')
  const uOff = uni('uOff')
  const uAvoid = uni('uAvoid')
  gl.uniform3f(uni('uDeep'), ...cssColor('--slab-deep'))
  gl.uniform3f(uni('uMid'), ...cssColor('--slab-mid'))
  gl.uniform3f(uni('uHi'), ...cssColor('--slab-hi'))

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const coarse = matchMedia('(pointer: coarse)').matches
  // reduced motion and touch screens: no pointer interaction, only a very slow idle drift at half the frame rate
  const interactive = !reduced && !coarse
  const slow = reduced || coarse
  const idle = reduced ? 0.15 : 1 // scales the idle drift and breathing

  const leaves = makeLeaves()
  // one spring per leaf; they start off to the side and drift in
  const springs = leaves.map((_, k) => ({
    x: reduced ? 0 : -150 - k * 8,
    y: reduced ? 0 : 36,
    vx: 0,
    vy: 0,
    sx: reduced ? 1 : 0.7, // length scale
  }))
  const offsets = new Float32Array(COUNT * 4)
  const ptr = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0 }
  let inside = false
  let influence = 0 // 0..1, how much the cursor acts on the leaves
  let width = 0
  let height = 0
  let scale = 1
  let dpr = 1
  let visible = true
  let scrollY = 0
  let shift = 0 // current parallax offset of the canvas, px
  let avoidBox: [number, number, number, number] | null = null // text block, canvas px, before parallax
  let raf = 0
  let skipFrame = false
  const born = performance.now()

  // canvas px -> design space
  const toDesign = (x: number, y: number) => {
    const mx = x - width * 0.5
    const my = y - height * ORIGIN_Y
    return { u: (mx * AX + my * AY) / scale, v: (-mx * AY + my * AX) / scale }
  }
  // page coordinates -> canvas px, or null when outside the canvas
  const toCanvas = (clientX: number, clientY: number) => {
    const r = el.getBoundingClientRect()
    const y = clientY - r.top
    return y < 0 || y > r.height ? null : { x: clientX - r.left, y }
  }

  const resize = () => {
    const r = el.getBoundingClientRect()
    // phones render the shader at 1x: the leaves are soft, so nobody can tell, and it is far cheaper
    dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 720 ? 1 : 1.5)
    width = r.width
    height = r.height
    scale = Math.max(width, MIN_WIDTH) / REF_WIDTH
    el.width = Math.max(1, Math.round(width * dpr))
    el.height = Math.max(1, Math.round(height * dpr))
    gl.viewport(0, 0, el.width, el.height)
    for (const leaf of leaves) {
      const c = toDesign(leaf.fx * width, leaf.fy * height)
      leaf.cu = c.u
      leaf.cv = c.v
    }
    gl.uniform4fv(uGeo, new Float32Array(leaves.flatMap((l) => [l.cu, l.cv, l.hl, l.hw])))
    measureAvoid(r)
  }

  const avoidTarget = () => (props.avoid ? document.querySelector(props.avoid) : null)
  const measureAvoid = (canvasRect: DOMRect) => {
    const target = avoidTarget()
    if (!target) {
      avoidBox = null
      return
    }
    const r = target.getBoundingClientRect()
    const pad = FEEL.avoidPadding
    const top = canvasRect.top - shift // where the canvas sits without the parallax offset
    avoidBox = [r.left - canvasRect.left - pad, r.top - top - pad, r.right - canvasRect.left + pad, r.bottom - top + pad]
  }

  // a soft shove away from a point (clicks, hovered buttons)
  const shove = (x: number, y: number, power: number) => {
    const c = toDesign(x, y)
    springs.forEach((s, k) => {
      const dx = leaves[k].cu + s.x - c.u
      const dy = leaves[k].cv + s.y - c.v
      const d = Math.hypot(dx, dy) || 1
      const f = Math.exp(-((d / 220) ** 2)) * power
      s.vx += (dx / d) * f
      s.vy += (dy / d) * f
    })
  }

  const onMove = (e: PointerEvent) => {
    const r = el.getBoundingClientRect()
    ptr.tx = e.clientX - r.left
    ptr.ty = e.clientY - r.top
    if (!inside) {
      // first sight of the cursor: appear in place, no streak across the screen
      ptr.x = ptr.tx
      ptr.y = ptr.ty
      ptr.vx = ptr.vy = 0
    }
    inside = true
  }
  const onLeave = () => (inside = false)
  const onDown = (e: PointerEvent) => {
    const p = toCanvas(e.clientX, e.clientY)
    if (p) shove(p.x, p.y, FEEL.clickShove)
  }
  const onOver = (e: PointerEvent) => {
    const target = (e.target as Element | null)?.closest?.('a, button')
    if (!target) return
    const b = target.getBoundingClientRect()
    const p = toCanvas(b.left + b.width / 2, b.top + b.height / 2)
    if (p) shove(p.x, p.y, FEEL.hoverShove)
  }
  const onScroll = () => (scrollY = Math.min(Math.max(window.scrollY, 0), 700))

  const step = (dt: number, t: number) => {
    if (interactive) {
      const px = ptr.x
      const py = ptr.y
      ptr.x += (ptr.tx - ptr.x) * (1 - Math.exp(-dt * 30))
      ptr.y += (ptr.ty - ptr.y) * (1 - Math.exp(-dt * 30))
      ptr.vx += ((ptr.x - px) / dt - ptr.vx) * (1 - Math.exp(-dt * 12))
      ptr.vy += ((ptr.y - py) / dt - ptr.vy) * (1 - Math.exp(-dt * 12))
      influence += ((inside ? 1 : 0) - influence) * (1 - Math.exp(-dt * 4))
    }

    const cursor = toDesign(ptr.x, ptr.y)
    const ahead = toDesign(ptr.x + ptr.vx, ptr.y + ptr.vy)
    const speed = Math.min(1, Math.hypot(ahead.u - cursor.u, ahead.v - cursor.v) / FEEL.topSpeed)
    const power = FEEL.power.base + FEEL.power.perSpeed * speed

    for (let k = 0; k < COUNT; k++) {
      const s = springs[k]
      const leaf = leaves[k]
      // home slowly wanders, so after the cursor leaves they settle in new spots
      const homeX = (Math.sin(t * 0.11 + k * 1.9) * FEEL.drift.x + Math.sin(t * 0.05 + k * 0.7) * FEEL.drift.slowX) * idle
      const homeY = Math.cos(t * 0.09 + k * 2.3) * FEEL.drift.y * idle
      const dx = cursor.u - (leaf.cu + s.x)
      const dy = cursor.v - (leaf.cv + s.y)
      const d = Math.hypot(dx, dy) || 1
      const near = interactive ? Math.exp(-((d / FEEL.reach) ** 2)) * influence : 0
      const dirX = dx / d
      const dirY = dy / d
      // magnet: lean toward the cursor, but swirl round it instead of crashing into it
      const pull = Math.min(d * 0.2, FEEL.pull)
      const targetX = homeX + (dirX * pull - dirY * FEEL.swirl) * near * power
      const targetY = homeY + (dirY * pull + dirX * FEEL.swirl) * near * power
      const stiffness = FEEL.restStiffness + FEEL.activeStiffness * near // slow to return, quick to answer
      const damping = 2 * FEEL.damping * Math.sqrt(stiffness)
      s.vx += (stiffness * (targetX - s.x) - damping * s.vx) * dt
      s.vy += (stiffness * (targetY - s.y) - damping * s.vy) * dt

      // tilt: shorten as the cursor leans in; breathe slowly when left alone
      const targetLength = 1 - FEEL.tilt * near * power + Math.sin(t * 0.9 + k * 1.3) * FEEL.breathe * idle
      s.sx += (targetLength - s.sx) * (1 - Math.exp(-dt * 5))
    }

    // leaves pushed into one another are nudged apart
    for (let i = 0; i < COUNT; i++) {
      for (let j = i + 1; j < COUNT; j++) {
        const du = leaves[i].cu + springs[i].x - (leaves[j].cu + springs[j].x)
        const dv = leaves[i].cv + springs[i].y - (leaves[j].cv + springs[j].y)
        const gap = (leaves[i].hw + leaves[j].hw) * 0.85
        if (Math.abs(du) < (leaves[i].hl + leaves[j].hl) * 0.6 && Math.abs(dv) < gap) {
          const push = (gap - Math.abs(dv)) * 2.2 * Math.sign(dv || 1) * dt * 20
          springs[i].vy += push
          springs[j].vy -= push
        }
      }
    }

    for (let k = 0; k < COUNT; k++) {
      const s = springs[k]
      s.x += s.vx * dt
      s.y += s.vy * dt
      offsets[k * 4] = s.x
      offsets[k * 4 + 1] = s.y
      offsets[k * 4 + 2] = leaves[k].tilt
      offsets[k * 4 + 3] = s.sx
    }
  }

  const draw = (age: number) => {
    gl.uniform2f(uRes, width, height)
    gl.uniform1f(uDpr, dpr)
    gl.uniform1f(uAge, reduced ? 99 : age)
    gl.uniform4fv(uOff, offsets)
    // the text stays put while the canvas drifts with the parallax, so shift the box the other way
    const b = avoidBox
    gl.uniform4f(uAvoid, ...(b ? ([b[0], b[1] - shift, b[2], b[3] - shift] as const) : ([-1e5, -1e5, -1e5, -1e5] as const)))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  let prev = performance.now()
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    if (!visible) {
      prev = now
      return
    }
    if (slow && (skipFrame = !skipFrame)) return
    const dt = Math.min(0.033, Math.max(0.001, (now - prev) / 1000))
    prev = now
    step(dt, now / 1000)
    // slight depth: the field scrolls a touch slower than the page
    const nextShift = reduced ? 0 : scrollY * FEEL.parallax
    if (nextShift !== shift) {
      shift = nextShift
      el.style.transform = `translate3d(0, ${shift}px, 0)`
    }
    draw((now - born) / 1000)
  }

  const onContextLost = (e: Event) => {
    e.preventDefault()
    cancelAnimationFrame(raf)
    el.style.display = 'none'
  }

  resize()
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(el)
  const avoided = avoidTarget()
  if (avoided) resizeObserver.observe(avoided) // text reflows when fonts load
  const visibility = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting))
  visibility.observe(el)
  el.addEventListener('webglcontextlost', onContextLost)
  if (interactive) {
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('pointerover', onOver, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    onScroll()
  }
  raf = requestAnimationFrame(frame)

  stop = () => {
    cancelAnimationFrame(raf)
    el.removeEventListener('webglcontextlost', onContextLost)
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerdown', onDown)
    window.removeEventListener('scroll', onScroll)
    document.removeEventListener('pointerover', onOver)
    document.documentElement.removeEventListener('pointerleave', onLeave)
    resizeObserver.disconnect()
    visibility.disconnect()
  }
})

onBeforeUnmount(() => stop())
</script>

<template>
  <canvas ref="canvas" class="beams" aria-hidden="true" />
</template>

<style scoped>
.beams {
  position: absolute;
  inset: 0 0 auto;
  width: 100%;
  height: 760px;
  pointer-events: none;
  will-change: transform;
  -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 62%, transparent 100%);
  mask-image: linear-gradient(to bottom, #000 0%, #000 62%, transparent 100%);
}
</style>
