/**
 * Theme catalog.
 *
 * The app ships one product theme, `nightshift`, defined in src/themes.css.
 * `paper` remains as a light reference block for local experiments.
 */

export const THEMES = [
  {
    id: 'nightshift',
    label: 'Night Shift',
    description: 'TriageFlow: near-black charting surface with a signal-lime accent.',
  },
  {
    id: 'paper',
    label: 'Paper',
    description: 'Light reference theme from the scaffold. Not used in production.',
  },
] as const

export type ThemeId = (typeof THEMES)[number]['id']

/** Read the currently active theme id from <html data-theme>. */
export function getActiveTheme(): ThemeId {
  if (typeof document === 'undefined') return 'nightshift'
  const id = document.documentElement.getAttribute('data-theme') as ThemeId | null
  return id ?? 'nightshift'
}

/** Look up a theme entry by id, or fall back to the first theme. */
export function getTheme(id: string) {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]
}
