import { ChartNoAxesColumn } from 'lucide-react'
import { WeeklyReviewTab } from './WeeklyReviewTab'

export const weeklyReviewApp = {
  id: 'weeklyReview',
  labelKey: 'weeklyReview',
  descKey: 'weeklyReviewDesc',
  icon: ChartNoAxesColumn,
  keywordsKey: 'weeklyReviewKeywords',
  isEnabled: state => state.settings?.apps?.weeklyReview === true,
  setEnabled: (updateSettings, apps, value) => updateSettings({ apps: { ...apps, weeklyReview: value } }),
  SettingsModal: null,
  tab: { id: 'weeklyReview', component: WeeklyReviewTab },
}
