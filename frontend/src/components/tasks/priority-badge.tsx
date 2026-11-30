import { Badge } from '@/components/ui/badge'
import { PRIORITY_LABELS, type TaskPriority } from '@/lib/tasks'
import { cn } from '@/lib/utils'

const PRIORITY_CLASSES: Record<TaskPriority, string> = {
  low: 'bg-secondary text-muted-strong',
  medium: 'bg-primary/10 text-primary',
  high: 'bg-warning/15 text-warning-strong',
  urgent: 'bg-destructive/10 text-destructive-strong',
}

type PriorityBadgeProps = {
  priority: TaskPriority
}

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn('border-transparent', PRIORITY_CLASSES[priority])}
    >
      {PRIORITY_LABELS[priority]}
    </Badge>
  )
}
