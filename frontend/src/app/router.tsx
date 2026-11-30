import { createBrowserRouter } from 'react-router-dom'

import { AppLayout } from '@/app/layouts/app-layout'
import { PageLoading } from '@/components/common/page-loading'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    HydrateFallback: PageLoading,
    children: [
      {
        index: true,
        lazy: async () => ({ Component: (await import('@/pages/dashboard-page')).DashboardPage }),
      },
      {
        path: 'tasks',
        lazy: async () => ({ Component: (await import('@/pages/tasks-page')).TasksPage }),
      },
      {
        path: 'statistics',
        lazy: async () => ({ Component: (await import('@/pages/statistics-page')).StatisticsPage }),
      },
      {
        path: 'settings',
        lazy: async () => ({ Component: (await import('@/pages/settings-page')).SettingsPage }),
      },
      {
        path: '*',
        lazy: async () => ({ Component: (await import('@/pages/not-found-page')).NotFoundPage }),
      },
    ],
  },
  {
    path: '/focus',
    HydrateFallback: PageLoading,
    lazy: async () => ({ Component: (await import('@/pages/focus-page')).FocusPage }),
  },
])
