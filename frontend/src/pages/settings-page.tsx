import { PageShell } from '@/components/common/page-shell'
import { SettingsContent } from '@/components/settings/settings-content'

export function SettingsPage() {
  return (
    <PageShell
      title="Settings"
      description="Оформление, настройки Pomodoro и блокировки отвлекающих сайтов."
    >
      <SettingsContent />
    </PageShell>
  )
}
