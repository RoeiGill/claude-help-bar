import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'
import type { Engine } from 'claude-code/testing'

const START = 1_000_000_000_000
const SURFACES = ['terminal', 'desktop'] as const

const BAND = {
  plugin: 'prompt-bar',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 120,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

const USAGE = { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }

/** The engine beneath the mod, with a record of what the mod asked of it. */
function world(on: On) {
  const clock = mock.clock(on, { now: START })
  mock.store(on)

  const seen = {
    clock,
    draft: 'fix the login bug',
    reply: 'Find and fix the login bug, then prove it with a test.',
    percent: 23 as number | undefined,
    resetsAt: new Date(START + 3_600_000).toISOString(),
    isTaken: true,
    isIgnored: false,
    typedDuringCall: undefined as string | undefined,
    gate: undefined as Promise<void> | undefined,
    modelCalls: 0,
    submits: 0,
    fills: [] as { text: string; mode: string }[],
    toasts: [] as string[],
    copied: [] as string[],
  }

  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: undefined }) as never)
  on('theme.set', () => ({ value: { isDrawn: true } }) as never)
  on('theme.clear', () => ({ value: undefined }) as never)
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('session.id', () => ({ value: 'session-1' }))
  on('session.cwd', () => ({ value: 'C:\work\launch-kit' }))
  on('session.usage', () => ({
    value: {
      startedAt: START,
      context: { window: 200_000, percent: seen.percent },
      rateLimits: [
        { kind: 'five_hour', percentUsed: 48.5, resetsAt: seen.resetsAt },
        { kind: 'seven_day', percentUsed: 92 },
      ],
    },
  }))
  on('turn.step', async function* (_, e) {
    return {
      turnId: e.turnId,
      index: e.index,
      answer: 'ok',
      toolUses: [],
      stopReason: 'end_turn' as const,
      usage: { ...USAGE, model: 'm' },
    }
  })
  on('model.complete', async () => {
    seen.modelCalls += 1
    await seen.gate
    if (seen.typedDuringCall !== undefined) seen.draft = seen.typedDuringCall

    return { value: { isAnswered: true as const, text: seen.reply, usage: USAGE } }
  })
  on('prompt.read', () => ({ value: { text: seen.draft, cursor: 0 } }))
  on('prompt.fill', (_, e) => {
    if (seen.isTaken && !seen.isIgnored) {
      seen.fills.push({ text: e.text, mode: e.mode })
      seen.draft = e.text
    }

    return { isFilled: seen.isTaken }
  })
  on('prompt.submit', () => {
    seen.submits += 1

    return { drop: 'test' }
  })
  on('ui.toast', (_, e) => {
    seen.toasts.push(e.text)

    return { value: undefined }
  })
  on('ui.copy', (_, e) => {
    seen.copied.push(e.text)

    return { value: { isCopied: true as const } }
  })

  return seen
}

async function start($: Engine) {
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
}

async function step($: Engine, agentId?: string) {
  const stream = $.turn.step({ turnId: 't', index: 0, model: 'm', messageCount: 1, agentId })

  for await (const _ of stream) {
    // nothing streams in this world
  }
}

/** Whether the bar shows the text, as words in the terminal or a picture's alt on the desktop. */
async function displays(ui: { find: Function; findAll: Function }, figure: RegExp) {
  if ((await ui.find({ type: 'Text', text: figure })) !== undefined) return true

  return (await ui.findAll({ type: 'Svg' })).some((one: { props: unknown }) =>
    figure.test(String((one.props as { alt?: string }).alt)),
  )
}

/**
 * Presses Master prompt as the person would: the terminal's Button, or a click on the
 * desktop's gradient chip, which posts `{ press: true }` from its surface module.
 */
async function pressMaster(
  ui: { press: Function; post?: Function },
  surface: 'terminal' | 'desktop',
  seen: { clock: { settle: () => Promise<unknown> } },
) {
  if (surface === 'terminal') {
    await ui.press({ key: 'master' })
    return
  }

  await ui.post!({ press: true })
  await seen.clock.settle()
}

for (const surface of SURFACES) {
  test(`${surface}: shows Claude Code's figures and calls no model`, async ($, on) => {
    const seen = world(on)
    await start($)

    const ui = await $.ui.mount({ ...BAND, surface })
    // The desktop draws the figures inside pictures, the terminal as text.
    const shows = async (figure: RegExp) =>
      surface === 'terminal'
        ? (await ui.find({ type: 'Text', text: figure })) !== undefined
        : (await ui.findAll({ type: 'Svg' })).some(one => figure.test(String((one.props as { alt?: string }).alt)))

    expect(await shows(/23%/)).toBe(true)
    expect(await shows(/49%/)).toBe(true)
    expect(await shows(/92%/)).toBe(true)
    expect(await shows(/Claude sleeping/)).toBe(surface === 'desktop')
    expect(await ui.find({ type: 'Text', text: /launch-kit/ })).toBeUndefined()
    expect(await displays(ui, /Cache cold/)).toBe(true)
    // Three meters, the cache, and the mascot.
    expect(await ui.findAll({ type: 'Svg' })).toHaveLength(surface === 'desktop' ? 6 : 0)

    // The timer picks up new numbers; a window past its reset reads n/a.
    // A window that has reset reads n/a; the next refresh (every 15 s) picks it up.
    seen.percent = undefined
    seen.resetsAt = new Date(START + 20_000).toISOString()
    await seen.clock.advance(31_000)
    expect(await shows(/n\/a/)).toBe(true)
    expect(await shows(/49%/)).toBe(false)
    expect(seen.modelCalls).toBe(0)
    await ui.unmount()
  })

  test(`${surface}: the cache is warm for one hour after a request`, async ($, on) => {
    const seen = world(on)
    await start($)
    const ui = await $.ui.mount({ ...BAND, surface })

    await step($, 'a-subagent')
    expect(await displays(ui, /Cache cold/)).toBe(true)

    await step($)
    expect(await displays(ui, /Cache warm 60m/)).toBe(true)

    await seen.clock.advance(59 * 60_000)
    expect(await displays(ui, /Cache warm 1m/)).toBe(true)

    await seen.clock.advance(60_000)
    expect(await displays(ui, /Cache cold/)).toBe(true)
    expect(seen.modelCalls).toBe(0)
    await ui.unmount()
  })

  test(`${surface}: a press rewrites the draft in the box and sends nothing`, async ($, on) => {
    const seen = world(on)
    await start($)
    const ui = await $.ui.mount({ ...BAND, surface })

    await pressMaster(ui, surface, seen)

    expect(seen.modelCalls).toBe(1)
    expect(seen.fills).toEqual([{ text: seen.reply, mode: 'replace' }])
    expect(seen.submits).toBe(0)
    expect(await ui.find({ key: surface === 'desktop' ? 'master-chip' : 'master' })).toBeDefined()
    expect(await ui.find({ key: 'copy' })).toBeUndefined()

    await ui.press({ key: 'restore' })
    expect(seen.draft).toBe('fix the login bug')
    expect(await ui.find({ key: 'restore' })).toBeUndefined()
    // The rewrite call is not a request of the conversation.
    expect(await displays(ui, /Cache cold/)).toBe(true)
    await ui.unmount()
  })

  test(`${surface}: a box that refuses the rewrite leaves it to copy`, async ($, on) => {
    const seen = world(on)
    seen.isTaken = false
    await start($)
    const ui = await $.ui.mount({ ...BAND, surface })

    await pressMaster(ui, surface, seen)
    await ui.press({ key: 'copy' })

    expect(seen.copied).toEqual([seen.reply])
    expect(await ui.find({ key: 'copy' })).toBeUndefined()
    await ui.unmount()
  })
}

test('the mascot dances to the running tool and sleeps three minutes after the last message', async ($, on) => {
  const seen = world(on)
  let release = () => {}
  const gate = new Promise<void>(resolve => (release = resolve))
  on('tool.call', async () => {
    await gate
    return { result: 'ok' } as never
  })
  await start($)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const mascot = async () =>
    (await ui.findAll({ type: 'Svg' }))
      .map(one => String((one.props as { alt?: string }).alt))
      .find(alt => alt.startsWith('Claude'))

  expect(await mascot()).toBe('Claude sleeping')

  const call = $.tool.call({ tool: 'Edit', tool_use_id: 'u1', file_path: 'a', old_string: 'x', new_string: 'y' } as never)
  await seen.clock.settle()
  expect(await mascot()).toBe('Claude editing')

  release()
  await call.catch(() => {})
  expect(await mascot()).toBe('Claude idle')
  await seen.clock.advance(3 * 60_000 - 1_000)
  expect(await mascot()).toBe('Claude idle')
  await seen.clock.advance(1_000)
  expect(await mascot()).toBe('Claude sleeping')
  await $.prompt.submit({ text: 'hi', origin: { kind: 'composer' }, wait: false })
  expect(await mascot()).toBe('Claude idle')
  await ui.unmount()
})

test('after some activity the mascot walks around the bar and comes home', async ($, on) => {
  const seen = world(on)
  await start($)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const alts = async () =>
    (await ui.findAll({ type: 'Svg' })).map(one => String((one.props as { alt?: string }).alt))

  // Nothing happened yet: it stays in its corner however long the wait.
  await seen.clock.advance(400_000)
  expect(await alts()).not.toContain('Claude walking')

  // A model step stirs it; within the longest wait (a minute and a half) it sets off.
  await step($)
  let out = await alts()

  for (let second = 0; second < 400 && !out.includes('Claude walking'); second++) {
    await seen.clock.advance(1_000)
    out = await alts()
  }

  expect(out).toContain('Claude walking')
  expect(out).toContain('Claude is out for a walk')

  // At most six legs and a way home take well under two minutes, then it is home again.
  for (let second = 0; second < 120 && (await alts()).includes('Claude walking'); second++) {
    await seen.clock.advance(1_000)
  }

  await seen.clock.advance(3 * 60_000)
  const home = await alts()
  expect(home).not.toContain('Claude walking')
  expect(home.some(alt => alt.startsWith('Claude sleeping'))).toBe(true)
  await ui.unmount()
})

test('the walk wanders the top lane only, at one fixed size, and keeps its dance', async ($, on) => {
  const seen = world(on)
  await start($)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  // The bottom lane is gone; the top lane is always there, walk or not.
  expect(await ui.find({ key: 'lane-bottom' })).toBeUndefined()
  expect(await ui.find({ key: 'lane-top' })).toBeDefined()

  await step($)
  let columns: number = BAND.props.bodyColumns
  const lefts: number[] = []
  const sources = new Set<string>()
  const heights = new Set<number>()
  let hasWalked = false

  // Tick through walks; at 140 s, the bar shrinks to 40 columns.
  for (let tick = 0; tick < 4000; tick++) {
    if (tick === 2000) {
      columns = 40
      await ui.redraw({ ...BAND.props, bodyColumns: columns })
    }

    // A message now and then keeps it awake, so its drawing stays the same.
    if (tick % 1000 === 999) await step($)

    await seen.clock.advance(70)
    const box = await ui.find({ key: 'walker' })

    if (box === undefined) {
      continue
    }

    hasWalked = true
    const props = box.props as { left: number; top: number; bottom?: number }
    const svg = (await ui.findAll({ type: 'Svg' })).find(one => (one.props as { alt?: string }).alt === 'Claude walking')!.props as { source: string; height: number }

    // Inside the bar, on the top lane, never on a bottom edge.
    expect(props.top).toBe(0)
    expect(props.bottom).toBeUndefined()
    expect(props.left).toBeGreaterThanOrEqual(0)
    expect(props.left).toBeLessThanOrEqual(columns - 14)
    heights.add(svg.height)
    lefts.push(props.left)
    sources.add(svg.source)
  }

  expect(hasWalked).toBe(true)
  // One size the whole walk, the same as in its corner.
  expect([...heights]).toEqual([64])
  const corner = (await ui.findAll({ type: 'Svg' })).find(one => String((one.props as { alt?: string }).alt).startsWith('Claude'))!
  expect((corner.props as { height: number }).height).toBe(64)
  // Both ways, not one fixed sweep.
  const ways = lefts.map((left, i) => Math.sign(left - (lefts[i - 1] ?? left))).filter(way => way !== 0)
  expect(ways.some((way, i) => i > 0 && way !== ways[i - 1])).toBe(true)
  // One drawing for the whole walk, so its dance never restarts (no tool ran, so no new activity).
  expect(sources.size).toBe(1)
  // Between messages it strolls in the idle gait.
  expect([...sources][0]).toContain('glance')
  expect([...sources][0]).toContain('wstep')
  await ui.unmount()
})

test('the walker wanders in the running activity’s own gait', async ($, on) => {
  const seen = world(on)
  let release = () => {}
  const gate = new Promise<void>(resolve => (release = resolve))
  on('tool.call', async () => {
    await gate
    return { result: 'ok' } as never
  })
  await start($)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const call = $.tool.call({ tool: 'Edit', tool_use_id: 'u1', file_path: 'a', old_string: 'x', new_string: 'y' } as never)
  const walker = async () =>
    (await ui.findAll({ type: 'Svg' })).find(one => (one.props as { alt?: string }).alt === 'Claude walking')

  for (let second = 0; second < 400 && (await walker()) === undefined; second++) {
    await seen.clock.advance(1_000)
  }

  const source = String(((await walker())!.props as { source: string }).source)
  // The editing dance's pencil, with legs stepping as it goes.
  expect(source).toContain('scribble')
  expect(source).toContain('wstep')
  release()
  await call.catch(() => {})
  await ui.unmount()
})

test('an empty draft or a command calls no model', async ($, on) => {
  const seen = world(on)
  await start($)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  for (const draft of ['  ', '/compact', '!ls']) {
    seen.draft = draft
    await pressMaster(ui, 'terminal', seen)
  }

  expect(seen.modelCalls).toBe(0)
  expect(seen.fills).toHaveLength(0)
  expect(seen.toasts).toHaveLength(3)
  await ui.unmount()
})

test('typing during the call keeps the typed draft', async ($, on) => {
  const seen = world(on)
  seen.typedDuringCall = 'something else'
  await start($)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  await pressMaster(ui, 'terminal', seen)

  expect(seen.fills).toHaveLength(0)
  expect(seen.draft).toBe('something else')
  expect(await ui.find({ key: 'copy' })).toBeDefined()
  await ui.unmount()
})

test('a rewrite that loses a pasted item is not applied', async ($, on) => {
  const seen = world(on)
  seen.draft = 'explain [Pasted text #1 +30 lines]'
  await start($)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  await pressMaster(ui, 'terminal', seen)

  expect(seen.fills).toHaveLength(0)
  expect(seen.toasts[0]).toContain('pasted item')
  await ui.unmount()
})

test('a second press while rewriting starts no second call', async ($, on) => {
  const seen = world(on)
  let open = () => {}
  seen.gate = new Promise<void>(resolve => (open = resolve))
  await start($)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  const first = ui.press({ key: 'master' })
  await seen.clock.settle()
  expect((await ui.find({ key: 'master' }))?.text).toContain('Rewriting')
  const second = ui.press({ key: 'master' })
  await seen.clock.settle()
  open()
  await Promise.all([first, second])

  expect(seen.modelCalls).toBe(1)
  expect((await ui.find({ key: 'master' }))?.text).toContain('Master prompt')
  await ui.unmount()
})

test('sending a prompt retires Restore draft', async ($, on) => {
  const seen = world(on)
  await start($)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  await pressMaster(ui, 'desktop', seen)
  expect(await ui.find({ key: 'restore' })).toBeDefined()
  await $.prompt.submit({ text: seen.draft, origin: { kind: 'composer' }, wait: false })

  expect(await ui.find({ key: 'restore' })).toBeUndefined()
  await ui.unmount()
})

test('a box that claims the fill but keeps the draft leaves it to copy', async ($, on) => {
  const seen = world(on)
  seen.isIgnored = true
  await start($)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  await pressMaster(ui, 'desktop', seen)

  expect(await ui.find({ key: 'copy' })).toBeDefined()
  expect(await ui.find({ key: 'restore' })).toBeUndefined()
  await ui.unmount()
})

test('/wander off keeps the mascot home, and /wander on lets it walk again', async ($, on) => {
  const seen = world(on)
  await start($)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const isWalking = async () =>
    (await ui.findAll({ type: 'Svg' })).some(one => (one.props as { alt?: string }).alt === 'Claude walking')
  const walksWithin = async (seconds: number) => {
    for (let second = 0; second < seconds; second++) {
      await seen.clock.advance(1_000)
      if (await isWalking()) return true
    }

    return false
  }

  // Off in the middle of a walk: it is called straight home.
  await step($)
  expect(await walksWithin(400)).toBe(true)
  const off = await $.command.run({ command: 'wander', args: 'off' } as never)
  expect((off as { text: string }).text).toContain('Wander off')
  expect(await isWalking()).toBe(false)

  // However much happens, it stays in its corner.
  await step($)
  expect(await walksWithin(400)).toBe(false)
  expect(((await $.command.run({ command: 'wander', args: '' } as never)) as { text: string }).text).toContain('Wander is off')

  await $.command.run({ command: 'wander', args: 'on' } as never)
  await step($)
  expect(await walksWithin(400)).toBe(true)
  await ui.unmount()
})

test('a band with few rows draws a smaller mascot that still fits whole', async ($, on) => {
  world(on)
  await start($)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop', props: { ...BAND.props, maxRows: 4 } })
  const mascot = (await ui.findAll({ type: 'Svg' })).find(one => String((one.props as { alt?: string }).alt).startsWith('Claude'))!
  const lane = (await ui.find({ key: 'lane-top' }))!.props as { height: number }

  // Four rows, split between the lane and the row: a two-row lane and a 32 px mascot.
  expect((mascot.props as { height: number }).height).toBe(32)
  expect(lane.height).toBe(2)
  await ui.unmount()
})
