import { Link } from 'react-router-dom'

import { PageShell } from '@/components/common/page-shell'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function NotFoundPage() {
  return (
    <PageShell
      title="Страница не найдена"
      description="Похоже, такой раздел не существует или был перемещён."
    >
      <Link to="/dashboard" className={cn(buttonVariants({ variant: 'outline' }), 'w-fit')}>
        Вернуться на Dashboard
      </Link>
    </PageShell>
  )
}
