/** What the bar draws. A percentage is null until Claude Code has a reading. */
export type Figures = {
  /** The session folder's name, shown as the bar's title. */
  project: string
  context: number | null
  fiveHour: number | null
  sevenDay: number | null
  /** Whole minutes the prompt cache stays warm; 0 is cold. */
  cacheMinutes: number
}

/** What Claude is up to, as the mascot shows it. */
export type Activity =
  | 'sleeping'
  | 'idle'
  | 'thinking'
  | 'reading'
  | 'editing'
  | 'running'
  | 'browsing'
  | 'delegating'
  | 'working'
  | 'rewriting'
  | 'walking'

/** Where the mascot is on a walk along the bar's top lane: columns from the left. */
export type Walk = { left: number }

declare module 'claude-code' {
  interface PluginState {
    'prompt-bar': {
      figures: Figures
      isRewriting: boolean
      /** A rewrite the prompt box did not take, kept so it can be copied. */
      unplaced: string | null
      /** The draft the last rewrite replaced, kept until a prompt is sent. */
      original: string | null
      /** What the newest running tool call is doing, for the mascot; null when none runs. */
      tool: Activity | null
      /** True until a few minutes pass with no message; the mascot sleeps when false. */
      isAwake: boolean
      /** The mascot's spot while it walks along the top lane; null while it sits in its corner. */
      walk: Walk | null
    }
  }
}
