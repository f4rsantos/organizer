export const PLUGIN_TOGGLE_SETTINGS = ['pomodoro', 'standby', 'breakActivity']

export function readAppToggles(settings) {
  const toggles = {}
  if (settings?.apps !== undefined) toggles.apps = settings.apps
  for (const key of PLUGIN_TOGGLE_SETTINGS) {
    const enabled = settings?.[key]?.enabled
    if (enabled !== undefined) toggles[key] = enabled
  }
  return toggles
}

export function writeAppToggles(settings, toggles) {
  const next = { ...settings }
  if (toggles.apps !== undefined) next.apps = toggles.apps
  for (const key of PLUGIN_TOGGLE_SETTINGS) {
    if (toggles[key] !== undefined) next[key] = { ...next[key], enabled: toggles[key] }
  }
  return next
}
