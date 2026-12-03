import { Outlet } from 'react-router-dom'

import { FloatingPomodoro } from '@/components/pomodoro/floating-pomodoro'

export function RootLayout() {
  return (
    <>
      <Outlet />
      <FloatingPomodoro />
    </>
  )
}
