import { useQuery } from '@tanstack/react-query'
import { lazy, Suspense, useState } from 'react'
import { Outlet } from 'react-router-dom'

import { ApiErrorToasts } from '@/components/common/api-error-toasts'
import { Header } from '@/components/layout/header'
import { MobileSidebar } from '@/components/layout/mobile-sidebar'
import { Sidebar } from '@/components/layout/sidebar'
import { FloatingPomodoro } from '@/components/pomodoro/floating-pomodoro'
import { fetchHealth } from '@/lib/api'
import { HEALTH_QUERY_KEY } from '@/lib/query-keys'

const DevTesterMenu = import.meta.env.DEV
  ? lazy(() => import('@/components/DevTesterMenu'))
  : null

export function AppLayout() {
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false)
  const health = useQuery({
    queryKey: HEALTH_QUERY_KEY,
    queryFn: fetchHealth,
    retry: 0,
    refetchInterval: 30_000,
  })

  return (
    <div className="min-h-svh bg-background">
      <Sidebar />
      <MobileSidebar open={isMobileMenuOpen} onOpenChange={setMobileMenuOpen} />

      <div className="flex min-h-svh flex-col lg:pl-64">
        <Header onOpenMenu={() => setMobileMenuOpen(true)} />

        {health.isError && (
          <div
            role="alert"
            className="border-b border-destructive/20 bg-destructive/10 px-4 py-2 text-center text-xs font-medium text-destructive-strong"
          >
            Backend недоступен: изменения не сохранятся. Проверьте, что API запущен на порту 8000.
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>

      <FloatingPomodoro />
      {DevTesterMenu && (
        <Suspense fallback={null}>
          <DevTesterMenu />
        </Suspense>
      )}
      <ApiErrorToasts />
    </div>
  )
}
