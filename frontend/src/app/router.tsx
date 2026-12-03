import { createBrowserRouter, Navigate } from 'react-router-dom'

import { AppLayout } from '@/app/layouts/app-layout'
import { RootLayout } from '@/app/layouts/root-layout'
import { PageLoading } from '@/components/common/page-loading'

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    HydrateFallback: PageLoading,
    children: [
      {
        path: '/',
        HydrateFallback: PageLoading,
        lazy: async () => ({
          Component: (await import('@/pages/focus-page')).FocusPage,
        }),
      },
      {
        // Legacy link from the dashboard card and bookmarks.
        path: '/focus',
        element: <Navigate to="/" replace />,
      },
      {
        element: <AppLayout />,
        HydrateFallback: PageLoading,
        children: [
          {
            path: 'dashboard',
            lazy: async () => ({
              Component: (await import('@/pages/dashboard-page')).DashboardPage,
            }),
          },
          {
            path: 'tasks',
            lazy: async () => ({
              Component: (await import('@/pages/tasks-page')).TasksPage,
            }),
          },
          {
            path: 'statistics',
            lazy: async () => ({
              Component: (await import('@/pages/statistics-page')).StatisticsPage,
            }),
          },
          {
            path: 'settings',
            lazy: async () => ({
              Component: (await import('@/pages/settings-page')).SettingsPage,
            }),
          },
          {
            path: '*',
            lazy: async () => ({
              Component: (await import('@/pages/not-found-page')).NotFoundPage,
            }),
          },
        ],
      },
    ],
  },
])
