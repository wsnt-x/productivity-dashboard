import { createBrowserRouter, Navigate } from 'react-router-dom'

import { AppLayout } from '@/app/layouts/app-layout'
import { PageLoading } from '@/components/common/page-loading'

export const router = createBrowserRouter([
  {
    path: '/',
    HydrateFallback: PageLoading,
    lazy: async () => ({ Component: (await import('@/pages/focus-page')).FocusPage }),
  },
  {
    // Legacy links from bookmarks and older navigation.
    path: '/focus',
    element: <Navigate to="/" replace />,
  },
  {
    path: '/dashboard',
    element: <Navigate to="/" replace />,
  },
  {
    path: '/tasks',
    element: <Navigate to="/" replace />,
  },
  {
    path: '/statistics',
    element: <Navigate to="/" replace />,
  },
  {
    element: <AppLayout />,
    HydrateFallback: PageLoading,
    children: [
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
])
