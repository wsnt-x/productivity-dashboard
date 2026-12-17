import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'

import { router } from '@/app/router'
import { FocusBlockerSync } from '@/components/blocker/focus-blocker-sync'
import { WakeLockSync } from '@/components/common/wake-lock-sync'
import { ExtensionBlockerSync } from '@/components/extension/extension-blocker-sync'
import { ExtensionProvider } from '@/components/extension/extension-provider'
import { CustomBackgroundProvider } from '@/hooks/custom-background-provider'
import { FocusModeProvider } from '@/hooks/focus-mode-provider'
import { MiniTimerProvider } from '@/hooks/mini-timer-provider'
import { PomodoroProvider } from '@/hooks/pomodoro-provider'
import { StopwatchProvider } from '@/hooks/stopwatch-provider'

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
        <FocusModeProvider>
          <StopwatchProvider>
            <CustomBackgroundProvider>
              <WakeLockSync />
              <MiniTimerProvider>
                <ExtensionProvider>
                  <ExtensionBlockerSync />
                  <FocusBlockerSync />
                  <RouterProvider router={router} />
                </ExtensionProvider>
              </MiniTimerProvider>
            </CustomBackgroundProvider>
          </StopwatchProvider>
        </FocusModeProvider>
      </PomodoroProvider>
    </QueryClientProvider>
  )
}
