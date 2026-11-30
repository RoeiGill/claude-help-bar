// The desktop drawings: the slim meters and the dancing Claude Code mascot. Pure strings in, SVG out.
// Greys are translucent so the same drawing reads on a light and a dark background.

import type { Activity } from '../types'

export type { Activity }

const FONT = 'font-family="system-ui, -apple-system, Segoe UI, sans-serif"'

/** Lavender, then amber from 70% used, then red from 90%. */
const TINT = ['#8f86f2', '#d9930d', '#dc4a3d'] as const
const CLAUDE = '#d97757'
const INK = '#2b1a14'
const LAVENDER = '#8f86f2'
const PINK = '#e0609a'
const SKY = '#5fa8f5'
const GOLD = '#f2c14e'

export const levelOf = (used: number) => (used >= 90 ? 2 : used >= 70 ? 1 : 0)

/** A label, a slim rounded track filled up to the percentage, and the value at the end. */
export function meterSvg(name: string, percent: number | null, width: number) {
  const used = percent === null ? 0 : Math.max(0, Math.min(percent, 100))
  const value = percent === null ? 'n/a' : `${Math.round(percent)}%`
  const color = percent === null ? '#8a8a90' : TINT[levelOf(used)]!

  return gaugeSvg(name, used, value, color, width)
}

/** The prompt cache as a meter: the bar is the time left of the hour, green while warm. */
export function cacheSvg(minutes: number, width: number) {
  const left = Math.max(0, Math.min(minutes, 60))

  return gaugeSvg(
    'Cache',
    (left * 100) / 60,
    left > 0 ? `${left}m` : 'cold',
    left > 0 ? '#3fae6a' : '#8a8a90',
    width,
  )
}

function gaugeSvg(
  name: string,
  used: number,
  value: string,
  color: string,
  width: number,
) {
  const labelWidth = Math.round(name.length * 6.4 + 8)
  const valueWidth = 34
  const track = width - labelWidth - valueWidth
  const fill = Math.max(used > 0 ? 6 : 0, Math.round((track * used) / 100))

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 24" width="${width}" height="24"><text x="0" y="16" ${FONT} font-size="11.5" font-weight="500" fill="#8a8a90">${name}</text><rect x="${labelWidth}" y="10" width="${track}" height="5" rx="2.5" fill="#888888" fill-opacity="0.22"/>${fill > 0 ? `<rect x="${labelWidth}" y="10" width="${fill}" height="5" rx="2.5" fill="${color}"/>` : ''}<text x="${width}" y="16" text-anchor="end" ${FONT} font-size="11.5" font-weight="650" fill="${color}">${value}</text></svg>`
}

/** Which dance a tool call gets. */
export function activityOf(tool: string): Activity {
  if (/^(Read|Glob|Grep|LS|NotebookRead)$/.test(tool)) return 'reading'
  if (/^(Edit|MultiEdit|Write|NotebookEdit)$/.test(tool)) return 'editing'
  if (/^(Bash|BashOutput|PowerShell|KillShell|Monitor)$/.test(tool)) return 'running'
  if (/^Web|web_(search|fetch)|browser|navigate/i.test(tool)) return 'browsing'
  if (/^(Agent|Task)$/.test(tool)) return 'delegating'

  return 'working'
}

const px = (x: number, y: number, w: number, h: number, fill = CLAUDE, cls = '') =>
  `<rect${cls ? ` class="${cls}"` : ''} x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`

/** A four-point sparkle centred on x, y. The class sits on the inner path, so CSS can animate it. */
const sparkle = (x: number, y: number, r: number, fill: string, cls: string) =>
  `<g transform="translate(${x} ${y}) scale(${r})"><path class="${cls}" fill="${fill}" d="M0-1.6L.38-.38 1.6 0 .38.38 0 1.6-.38.38-1.6 0-.38-.38Z"/></g>`

const note = (x: number, y: number, fill: string, cls: string) =>
  `<text class="${cls}" x="${x}" y="${y}" ${FONT} font-size="4" font-weight="700" fill="${fill}">♪</text>`

/** A tiny Claude Code, one of the helpers sent off while delegating. */
const mini = (x: number, y: number, cls: string) =>
  `<g class="${cls}">${px(x, y, 3, 2)}${px(x + 0.6, y + 0.5, 0.4, 0.6, INK)}${px(x + 2, y + 0.5, 0.4, 0.6, INK)}${px(x - 0.6, y + 1, 0.6, 0.6)}${px(x + 3, y + 1, 0.6, 0.6)}</g>`

/**
 * Each dance moves the parts of the mascot: the whole figure (.s), its arms (.al, .ar),
 * its leg pairs (.l1, .l2) and its eyes (.e), and brings a prop of its own.
 * `props` are drawn with the figure, `behind` before it.
 */
const DANCES: Record<Activity, { css: string; props?: string; behind?: string }> = {
  // Curled up and breathing slowly, z's drifting up.
  sleeping: {
    css:
      '.s{animation:breathe 4s ease-in-out infinite}@keyframes breathe{0%,100%{transform:translateY(.6px) scale(1.04,.88)}50%{transform:translateY(.3px) scale(1.06,.93)}}' +
      '.z{opacity:0;animation:float 3.6s ease-out infinite}.z2{animation-delay:1.2s}.z3{animation-delay:2.4s}@keyframes float{0%{opacity:0;transform:translate(0,2px)}20%{opacity:1}100%{opacity:0;transform:translate(4px,-6px)}}',
    behind: `<g ${FONT} font-weight="800" fill="${LAVENDER}"><text class="z" x="14" y="0" font-size="4">z</text><text class="z z2" x="15" y="0" font-size="3.2">z</text><text class="z z3" x="16" y="0" font-size="2.6">z</text></g>`,
  },
  // Up and waiting: swaying with a little hop, looking around, waving now and then.
  idle: {
    css:
      '.s{animation:fidget 4s ease-in-out infinite}@keyframes fidget{0%,50%,100%{transform:translate(0,0) rotate(0)}12%{transform:translate(-1.2px,0) rotate(-5deg)}32%{transform:translate(1.2px,0) rotate(5deg)}62%,74%{transform:translate(0,0) scale(1.05,.92)}68%{transform:translate(0,-2px) scale(.97,1.04)}}' +
      '.e{animation:glance 4s steps(1,end) infinite}@keyframes glance{0%,50%,100%{transform:translateX(0)}12%{transform:translateX(-.9px)}32%{transform:translateX(.9px)}}' +
      '.ar{animation:hello 4s ease-in-out infinite}@keyframes hello{0%,76%,100%{transform:translateY(0)}80%,88%{transform:translateY(-2.6px)}84%,92%{transform:translateY(-.8px)}}',
  },
  // Rocks slowly, eyes darting up, thought dots popping one by one.
  thinking: {
    css:
      '.s{animation:rock 3s ease-in-out infinite}@keyframes rock{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}' +
      '.e{animation:ponder 3s steps(1,end) infinite}@keyframes ponder{0%{transform:translate(-.8px,-.8px)}50%{transform:translate(.8px,-.8px)}}' +
      '.d{opacity:0;animation:pop 2.4s ease-out infinite}.d2{animation-delay:.4s}.d3{animation-delay:.8s}@keyframes pop{0%{opacity:0}15%,70%{opacity:1}100%{opacity:0}}',
    props: `<g fill="${LAVENDER}"><circle class="d" cx="15.5" cy="-1" r=".6"/><circle class="d d2" cx="17.4" cy="-2.6" r=".85"/><circle class="d d3" cx="19.8" cy="-4.4" r="1.2"/></g>`,
  },
  // Holds an open book, eyes running along the lines, nodding as each page turns.
  reading: {
    css:
      '.s{animation:nod 2.4s ease-in-out infinite}@keyframes nod{0%,70%,100%{transform:translateY(0)}80%{transform:translateY(.7px)}}' +
      '.e{animation:scan 1.2s linear infinite}@keyframes scan{0%{transform:translate(-.9px,.6px)}90%{transform:translate(.9px,.6px)}100%{transform:translate(-.9px,.6px)}}' +
      '.pg{transform-box:fill-box;transform-origin:0 50%;animation:flip 2.4s ease-in-out infinite}@keyframes flip{0%,70%{transform:scaleX(1);opacity:1}85%{transform:scaleX(-1)}100%{transform:scaleX(-1);opacity:0}}' +
      '.al,.ar{transform:translateY(1px)}',
    props: `${px(3.6, 5, 8.8, 4.4, LAVENDER)}${px(4.1, 5.4, 3.8, 3.6, '#f4efe6')}${px(8.1, 5.4, 3.8, 3.6, '#f4efe6')}${px(4.7, 6.2, 2.6, 0.35, '#b9ae9c')}${px(4.7, 7.2, 2.2, 0.35, '#b9ae9c')}${px(8.7, 6.2, 2.6, 0.35, '#b9ae9c')}${px(8.7, 7.2, 2, 0.35, '#b9ae9c')}${px(8, 5.4, 3.9, 3.6, '#e9e2d4', 'pg')}`,
  },
  // Bouncing at the keyboard, arms hammering, a pencil scribbling and throwing sparks.
  editing: {
    css:
      '.s{animation:hop .5s ease-in-out infinite}@keyframes hop{0%,100%{transform:translateY(0) scale(1.03,.97)}50%{transform:translateY(-1.4px) scale(.98,1.03)}}' +
      '.al{animation:tap .22s steps(1,end) infinite}.ar{animation:tap .22s steps(1,end) infinite reverse}@keyframes tap{0%{transform:translateY(0)}50%{transform:translateY(-1.2px)}}' +
      '.pc{transform-box:fill-box;transform-origin:50% 100%;animation:scribble .3s ease-in-out infinite}@keyframes scribble{0%,100%{transform:rotate(-18deg)}50%{transform:rotate(18deg)}}' +
      '.sp{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:spark .6s ease-out infinite}@keyframes spark{0%{opacity:1;transform:scale(.3)}100%{opacity:0;transform:scale(1.4)}}',
    props: `<g class="pc">${px(16.6, -0.5, 1.2, 4, GOLD)}${px(16.6, -1.1, 1.2, 0.6, PINK)}${px(16.9, 3.5, 0.6, 0.9, INK)}</g>${sparkle(18.6, 4.6, 0.7, GOLD, 'sp')}`,
  },
  // A full sprint: leaning in, legs pumping, arms swinging, speed lines streaming behind.
  running: {
    css:
      '.s{animation:sprint .3s ease-in-out infinite}@keyframes sprint{0%,100%{transform:rotate(9deg) translateY(0)}50%{transform:rotate(9deg) translateY(-.9px)}}' +
      '.l1{animation:leg .3s steps(1,end) infinite}.l2{animation:leg .3s steps(1,end) infinite reverse}@keyframes leg{0%{transform:translate(-.9px,-1px)}50%{transform:translate(.9px,0)}}' +
      '.al{animation:swing .3s steps(1,end) infinite}.ar{animation:swing .3s steps(1,end) infinite reverse}@keyframes swing{0%{transform:translateY(-1px)}50%{transform:translateY(1px)}}' +
      '.w{animation:dash .45s linear infinite}.w2{animation-delay:-.15s}.w3{animation-delay:-.3s}@keyframes dash{0%{opacity:0;transform:translateX(2px)}30%{opacity:.8}100%{opacity:0;transform:translateX(-4px)}}',
    behind: `${px(-4, 1, 3.5, 0.6, '#9a9aa2', 'w')}${px(-5, 4, 4, 0.6, '#9a9aa2', 'w w2')}${px(-4, 7, 3, 0.6, '#9a9aa2', 'w w3')}`,
  },
  // Sweeps a magnifying glass across, eyes following it.
  browsing: {
    css:
      '.s{animation:sway 2.4s ease-in-out infinite}@keyframes sway{0%,100%{transform:translateX(-1.2px) rotate(-4deg)}50%{transform:translateX(1.2px) rotate(4deg)}}' +
      '.mg{animation:sweep 2.4s ease-in-out infinite}@keyframes sweep{0%,100%{transform:translateX(0)}50%{transform:translateX(-17px)}}' +
      '.e{animation:follow 2.4s ease-in-out infinite}@keyframes follow{0%,100%{transform:translateX(.9px)}50%{transform:translateX(-.9px)}}',
    props: `<g class="mg"><circle cx="17" cy="1.5" r="2.4" fill="${SKY}" fill-opacity=".3" stroke="${SKY}" stroke-width=".8"/><rect x="18.4" y="3.2" width=".9" height="3" fill="${INK}" transform="rotate(-40 18.85 3.2)"/></g>`,
  },
  // Waves both arms and sends little helpers flying off to each side.
  delegating: {
    css:
      '.s{animation:bob .6s ease-in-out infinite}@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-.8px)}}' +
      '.al{animation:wave .6s steps(1,end) infinite}.ar{animation:wave .6s steps(1,end) infinite reverse}@keyframes wave{0%{transform:translateY(-2.5px)}50%{transform:translateY(.5px)}}' +
      '.m1{opacity:0;animation:left 1.6s ease-out infinite}.m2{opacity:0;animation:right 1.6s ease-out .8s infinite}' +
      '@keyframes left{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(-5px,-5px)}}@keyframes right{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(5px,-5px)}}',
    props: `${mini(-1, 1, 'm1')}${mini(14, 1, 'm2')}`,
  },
  // A dance party: hips swinging, arms and legs taking turns, notes in the air.
  working: {
    css:
      '.s{animation:party 1s ease-in-out infinite}@keyframes party{0%,50%,100%{transform:rotate(0) translateY(0)}25%{transform:rotate(-10deg) translateY(-1.4px)}75%{transform:rotate(10deg) translateY(-1.4px)}}' +
      '.al,.l2{animation:beat .5s steps(1,end) infinite}.ar,.l1{animation:beat .5s steps(1,end) infinite reverse}@keyframes beat{0%{transform:translateY(-1.6px)}50%{transform:translateY(0)}}' +
      '.n{opacity:0;animation:rise 2s ease-out infinite}.n2{animation-delay:1s}@keyframes rise{0%{opacity:0;transform:translate(0,2px)}25%{opacity:1}100%{opacity:0;transform:translate(2px,-5px)}}',
    behind: `${note(15, 1, LAVENDER, 'n')}${note(-3.5, 2, PINK, 'n n2')}`,
  },
  // Out for a stroll around the bar: legs stepping, arms swinging, a little bounce.
  walking: {
    css:
      '.s{animation:stroll .36s ease-in-out infinite}@keyframes stroll{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-.8px) rotate(3deg)}}' +
      '.l1{animation:step .36s steps(1,end) infinite}.l2{animation:step .36s steps(1,end) infinite reverse}@keyframes step{0%{transform:translateY(-1px)}50%{transform:translateY(0)}}' +
      '.al{animation:swing .36s steps(1,end) infinite}.ar{animation:swing .36s steps(1,end) infinite reverse}@keyframes swing{0%{transform:translateY(-.8px)}50%{transform:translateY(.6px)}}',
  },
  // Jumps for joy with arms up, sparkles twinkling all around.
  rewriting: {
    css:
      '.al,.ar{transform:translateY(-2.6px)}' +
      '.s{animation:joy .7s ease-in-out infinite}@keyframes joy{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-1.8px) scale(1.04)}}' +
      '.t{transform-box:fill-box;transform-origin:50% 50%;animation:twinkle 1.2s ease-in-out infinite}.t2{animation-delay:.3s}.t3{animation-delay:.6s}.t4{animation-delay:.9s}@keyframes twinkle{0%,100%{transform:scale(0) rotate(0)}50%{transform:scale(1) rotate(90deg)}}',
    behind: `${sparkle(-2.5, 0, 1.2, PINK, 't')}${sparkle(18.5, -1.5, 1.1, LAVENDER, 't t2')}${sparkle(19, 6, 0.9, SKY, 't t3')}${sparkle(-3, 7, 0.8, GOLD, 't t4')}`,
  },
}

/**
 * Legs stepping in turn, one full stride (both feet) per `seconds`. Each foot lifts in a
 * smooth arc during its half of the stride and rests flat in the other; the second leg
 * runs half a stride behind, so one foot is always down.
 */
const steps = (seconds: number, lift = 1) =>
  `.l1,.l2{animation:wstep ${seconds}s ease-in-out infinite}.l2{animation-delay:-${seconds / 2}s}` +
  `@keyframes wstep{0%,50%,100%{transform:translateY(0)}25%{transform:translateY(-${lift}px)}}`

/** Arms swinging gently against the legs, on the same stride. */
const swing = (seconds: number, reach = 0.8) =>
  `.al,.ar{animation:wswing ${seconds}s ease-in-out infinite}.al{animation-delay:-${seconds / 2}s}` +
  `@keyframes wswing{0%,100%{transform:translateY(-${reach}px)}50%{transform:translateY(${reach}px)}}`

/** A body that bobs once per footfall, twice a stride, so it rides on the steps. */
const bob = (seconds: number, rise = 0.5, base = '') =>
  `.s{animation:wbob ${seconds / 2}s ease-in-out infinite}` +
  `@keyframes wbob{0%,100%{transform:${base} translateY(0)}50%{transform:${base} translateY(-${rise}px)}}`

/**
 * How each dance walks while the mascot wanders the top lane. Added after the dance's
 * own CSS, so it keeps the props, eyes and arms and changes only what walking needs:
 * the legs step and the body takes a gait that fits the mood. Every gait eases, with no
 * frame jumps, and its body motion keeps time with the stride. Keyframes start with `w`
 * so none replaces one of the dance's own.
 */
const WANDERS: Record<Activity, string> = {
  // Sleepwalking: slow shuffling steps, still squashed and drowsy, a lazy sway, z's trailing.
  sleeping:
    steps(1.6, 0.5) +
    swing(1.6, 0.4) +
    '.s{animation:wdoze 3.2s ease-in-out infinite}@keyframes wdoze{0%,100%{transform:translateY(.6px) scale(1.04,.88) rotate(-2.5deg)}50%{transform:translateY(.3px) scale(1.05,.92) rotate(2.5deg)}}',
  // An easy stroll, still looking around and waving.
  idle: steps(0.8) + swing(0.8, 0.5) + bob(0.8, 0.4),
  // Pacing while it ponders: unhurried steps, a slow rock, thought dots still popping.
  thinking:
    steps(1) +
    swing(1, 0.5) +
    '.s{animation:wpace 2s ease-in-out infinite}@keyframes wpace{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}',
  // Walking with its nose in the book: careful steps, a small bob, pages still turning.
  reading: steps(0.8, 0.8) + bob(0.8, 0.4),
  // Scribbling on the go: quick steps under the bounce, pencil and sparks flying.
  editing: steps(0.5) + bob(0.5, 0.9, 'scale(1.01,.99)'),
  // A sprint: leaning in, legs pumping and arms swinging in smooth arcs.
  running: steps(0.36, 1.2) + swing(0.36, 1) + bob(0.36, 0.8, 'rotate(9deg)'),
  // Sneaking along on the search: light, low steps, sway and magnifier sweeping.
  browsing: steps(0.7, 0.6),
  // Marching the helpers out: brisk steps in time with the waving.
  delegating: steps(0.6) + bob(0.6, 0.6),
  // Dancing down the lane: a boogie step, swaying hips, arms in time, notes in the air.
  working:
    steps(0.5, 1.2) +
    swing(0.5, 1.2) +
    '.s{animation:wboogie 1s ease-in-out infinite}@keyframes wboogie{0%,100%{transform:rotate(-7deg) translateY(0)}25%,75%{transform:rotate(0) translateY(-1px)}50%{transform:rotate(7deg) translateY(0)}}',
  // Skipping for joy, arms up, sparkles twinkling around it.
  rewriting: steps(0.5, 1.4) + bob(0.5, 1.6),
  // The stroll is a walk already.
  walking: '',
}

/**
 * The drawing's view box: the 16 by 10 figure with room for props above and to the sides.
 * Below the feet it keeps only the 0.6 the sleeping breath sinks by, plus a little, so the
 * feet stand on the drawing's bottom edge and nothing empty sits between them and the prompt.
 */
const VIEW = { x: -6, y: -6, width: 28, height: 17 }

/** The mascot's drawn width for a height. */
export const mascotWidth = (height: number) =>
  Math.round((height * VIEW.width) / VIEW.height)

/**
 * The Claude Code mascot on a 16 by 10 pixel grid, dancing to what Claude is doing
 * and asleep when idle. CSS animation in the image itself, so nothing redraws.
 * `isWandering` walks the same dance along the bar's top lane.
 */
export function claudeSvg(activity: Activity, height = 26, isWandering = false) {
  const dance = DANCES[activity]
  const isAsleep = activity === 'sleeping'
  const style = [
    '.s{transform-box:fill-box;transform-origin:50% 100%}',
    dance.css,
    isWandering ? WANDERS[activity] : '',
    '@media (prefers-reduced-motion:reduce){*{animation:none!important}}',
  ].join('')

  const eyes = isAsleep
    ? px(3.8, 3.4, 1.4, 0.6, INK) + px(10.8, 3.4, 1.4, 0.6, INK)
    : px(4, 2, 1, 2, INK) + px(11, 2, 1, 2, INK)
  const figure = [
    `<g class="l1">${px(3, 8, 1, 2)}${px(10, 8, 1, 2)}</g>`,
    `<g class="l2">${px(5, 8, 1, 2)}${px(12, 8, 1, 2)}</g>`,
    `<g class="al">${px(0, 4, 2.2, 2)}</g>`,
    `<g class="ar">${px(13.8, 4, 2.2, 2)}</g>`,
    px(2, 0, 12, 8),
    `<g class="e">${eyes}</g>`,
    dance.props ?? '',
  ].join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}" width="${mascotWidth(height)}" height="${height}" shape-rendering="crispEdges"><style>${style}</style>${dance.behind ?? ''}<g class="s" opacity="${isAsleep ? 0.8 : 1}">${figure}</g></svg>`
}

/**
 * The Master prompt badge: a four-point sparkle filled with the orange to sky blue gradient,
 * twinkling at rest and spinning with orbiting dots while a rewrite runs.
 */
export function sparkleSvg(isBusy: boolean, size = 26) {
  const star = 'M12 1.5C13 8 16 11 22.5 12 16 13 13 16 12 22.5 11 16 8 13 1.5 12 8 11 11 8 12 1.5Z'
  const style = [
    '.st{transform-box:fill-box;transform-origin:50% 50%}',
    isBusy
      ? '.st{animation:spin 1.1s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.o{transform-origin:12px 12px;animation:spin 1.6s linear infinite}'
      : '.st{animation:glint 2.6s ease-in-out infinite}@keyframes glint{0%,100%{transform:scale(.88) rotate(0)}50%{transform:scale(1.04) rotate(45deg)}}.o{opacity:0}',
    
    '.tw{transform-box:fill-box;transform-origin:50% 50%;animation:tw 2.6s ease-in-out infinite}.tw2{animation-delay:1.3s}@keyframes tw{0%,100%{transform:scale(0)}50%{transform:scale(1)}}',
    '@media (prefers-reduced-motion:reduce){*{animation:none!important}}',
  ].join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}"><style>${style}</style><defs><linearGradient id="mp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8875f"/><stop offset=".4" stop-color="${PINK}"/><stop offset=".72" stop-color="${LAVENDER}"/><stop offset="1" stop-color="${SKY}"/></linearGradient></defs><path class="st" d="${star}" fill="url(#mp)"/><path class="tw" d="M20 2.5l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5Z" fill="${GOLD}"/><path class="tw tw2" d="M4 17.5l.4 1.1 1.1.4-1.1.4-.4 1.1-.4-1.1-1.1-.4 1.1-.4Z" fill="${SKY}"/><g class="o"><circle cx="12" cy="1.6" r="1.2" fill="${PINK}"/><circle cx="12" cy="22.4" r="1.2" fill="${SKY}"/></g></svg>`
}

/** The Master prompt label's colors: Claude orange through pink and violet to sky blue. */
const BUTTON_STOPS = ['#e8875f', PINK, LAVENDER, SKY]

/** One color per character, spread evenly along the stops. */
export function gradientColors(text: string, stops = BUTTON_STOPS) {
  const hex = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
  const chars = [...text]

  return chars.map((_, i) => {
    const t = chars.length < 2 ? 0 : (i / (chars.length - 1)) * (stops.length - 1)
    const at = Math.min(Math.floor(t), stops.length - 2)
    const a = hex(stops[at]!)
    const b = hex(stops[at + 1]!)
    const mix = a.map((v, k) => Math.round(v + (b[k]! - v) * (t - at)))

    return `#${mix.map(v => v.toString(16).padStart(2, '0')).join('')}`
  })
}

/** The terminal draws no Svg: Claude Code's block face, arms up while busy, and a sign per activity. */
export const TERMINAL_FACE: Record<Activity, string> = {
  sleeping: '▐▛███▜▌ zz',
  idle: '▐▛███▜▌',
  thinking: '▐▛███▜▌ …',
  reading: '▝▜███▛▘ ◔',
  editing: '▝▜███▛▘ ✎',
  running: '▝▜███▛▘ ›_',
  browsing: '▝▜███▛▘ ◎',
  delegating: '▝▜███▛▘ ⇉',
  working: '▝▜███▛▘ ♪',
  rewriting: '▝▜███▛▘ ✦',
  walking: '▝▜███▛▘ ⇠',
}

/** An empty drawing the mascot's size: holds its corner while it is out walking. */
export const emptySvg = (height: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${mascotWidth(height)} ${height}" width="${mascotWidth(height)}" height="${height}"></svg>`
