// The desktop's Master prompt button: its letters drawn cell by cell, each in
// its own color, so it can carry a gradient a native Button cannot. A left click
// posts `{ press: true }` to the hooks module, which runs the rewrite.
import type { ClientModule, ClientSurface } from 'claude-code'

type Props = { label: string; isBusy: boolean }
type State = { isHovered: boolean; phase: number }

/**
 * The sparkle's own gradient (sparkleSvg in art.ts), stop for stop: Claude orange,
 * pink at 40%, violet at 72%, sky blue at the end.
 */
const STOPS = [
  { at: 0, rgb: [0xe8, 0x87, 0x5f] },
  { at: 0.4, rgb: [0xe0, 0x60, 0x9a] },
  { at: 0.72, rgb: [0x8f, 0x86, 0xf2] },
  { at: 1, rgb: [0x5f, 0xa8, 0xf5] },
] as const

const hex = (rgb: readonly number[]) =>
  `#${rgb.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`

/** The color at `t` along the stops, 0 to 1, lightened by `lift` toward white. */
function colorAt(t: number, lift: number) {
  const spot = Math.max(0, Math.min(1, t))
  const next = STOPS.findIndex(stop => stop.at >= spot)
  const to = STOPS[Math.max(1, next)]!
  const from = STOPS[Math.max(0, next - 1)]!
  const mix = to.at === from.at ? 0 : (spot - from.at) / (to.at - from.at)

  return hex(from.rgb.map((v, k) => {
    const c = v + (to.rgb[k]! - v) * mix
    return c + (255 - c) * lift
  }))
}

/** Runs 0 to 1 and back, so a flowing gradient has no seam. */
const bounce = (t: number) => 1 - Math.abs(((t % 2) + 2) % 2 - 1)

// The instance's latest props, for the timer started on its first call.
let latest: Props = { label: '', isBusy: false }

const MasterChip: ClientModule<Props, State> = (props, surface: ClientSurface<State>) => {
  const { Box, Text } = surface.elements
  latest = props

  if (surface.state === undefined) {
    surface.setState({ isHovered: false, phase: 0 })

    surface.onPointer(event => {
      const state = surface.state ?? { isHovered: false, phase: 0 }

      if (event.type === 'enter' || event.type === 'leave') {
        surface.setState({ ...state, isHovered: event.type === 'enter' })
      } else if (event.type === 'up' && event.button === 'left') {
        surface.post({ press: true })
      }
    })

    // The gradient flows only while a rewrite runs.
    surface.every(90, () => {
      const state = surface.state

      if (latest.isBusy && state) {
        surface.setState({ ...state, phase: (state.phase + 0.03) % 1 })
      }
    })
  }

  const state = surface.state ?? { isHovered: false, phase: 0 }
  const cells = [...props.label]
  // The letters run the sparkle's gradient end to end; busy, it flows back and forth.
  const at = (i: number) => {
    const spot = i / Math.max(1, cells.length - 1)
    return props.isBusy ? bounce(spot + state.phase * 2) : spot
  }

  // Bare gradient letters on the bar, no background; they brighten under the pointer.
  return (
    <Box flexDirection="row">
      {cells.map((char, i) => (
        <Text key={`c${i}`} color={colorAt(at(i), state.isHovered ? 0.2 : 0)}>
          {char}
        </Text>
      ))}
    </Box>
  )
}

export default MasterChip
