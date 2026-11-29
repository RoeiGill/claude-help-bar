// An app-wide look in which the panels take the page's own grey, so the bar's box
// (a panel the app draws, which no mod can color by itself) blends into the background.
// The grays are sampled from the desktop app's dark mode: page #191919, panels #252525,
// prompt box #303030. Panels sharing that grey (message bubbles, cards) flatten too.
import { makeColors } from './make-colors.js'

export const BLEND = makeColors({
  label: 'prompt-bar blend',
  only: 'dark',
  dark: {
    gray: {
      anchors: {
        'surface-0': '#191919',
        // The bar's box and the other panels: the page's grey.
        'surface-1': '#191919',
        'surface-2': '#191919',
        // Menus and the prompt box keep their own lift.
        'surface-3': '#303030',
        'text-primary': '#ececec',
        'text-secondary': '#c3c3c3',
        'text-muted': '#9b9b9b',
      },
    },
  },
})
