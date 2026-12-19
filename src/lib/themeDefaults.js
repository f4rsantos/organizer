export const CUSTOM_COLOR_KEYS = ['themeFontColor', 'themeHighlightColor', 'themeBgColor', 'themeDoneColor']

const LIGHT = { themeFontColor: '#2d6a5e', themeHighlightColor: '#e8e8e5', themeBgColor: '#f3f3f1', themeDoneColor: '#22c55e' }
const DARK = { themeFontColor: '#7cc3b3', themeHighlightColor: '#0c0f0d', themeBgColor: '#111513', themeDoneColor: '#22c55e' }

export function defaultThemeColors(isDark) {
  return isDark ? DARK : LIGHT
}
