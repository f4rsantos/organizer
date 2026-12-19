import { Moon } from 'lucide-react'
import { QuietScreen } from './QuietScreen'

export const quietModeApp = {
  id: 'quietMode',
  labelKey: 'quietMode',
  descKey: 'quietModeDesc',
  icon: Moon,
  keywordsKey: 'quietModeKeywords',
  isEnabled: state => state.settings?.apps?.quietMode === true,
  setEnabled: (updateSettings, apps, value) => updateSettings({ apps: { ...apps, quietMode: value } }),
  SettingsModal: null,
  tab: { id: 'quietMode', component: QuietScreen, fullscreen: true },
}
