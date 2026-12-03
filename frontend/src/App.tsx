import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'

import { router } from '@/app/router'
import GlobalAssistant from '@/components/AI/GlobalAssistant'
import { FocusBlockerSync } from '@/components/blocker/focus-blocker-sync'
import { ExtensionBlockerSync } from '@/components/extension/extension-blocker-sync'
import { ExtensionProvider } from '@/components/extension/extension-provider'
import { FloatingPomodoro } from '@/components/pomodoro/floating-pomodoro'
import { PomodoroProvider } from '@/hooks/pomodoro-provider'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5_000,
      refetchOnWindowFocus: false,
    },
  },
})

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <PomodoroProvider>
        <ExtensionProvider>
          <ExtensionBlockerSync />
          <FocusBlockerSync />
          <RouterProvider router={router} />
          <FloatingPomodoro />
          <GlobalAssistant />
        </ExtensionProvider>
      </PomodoroProvider>
    </QueryClientProvider>
  )
}
