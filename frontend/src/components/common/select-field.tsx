import { ChevronDown } from 'lucide-react'

import { cn } from '@/lib/utils'

export type SelectOption<T extends string> = {
  value: T
  label: string
}

type SelectFieldProps<T extends string> = {
  id?: string
  value: T
  options: readonly SelectOption<T>[]
  onValueChange: (value: T) => void
  className?: string
  disabled?: boolean
  'aria-label'?: string
}

export function SelectField<T extends string>({
  id,
  value,
  options,
  onValueChange,
  className,
  disabled,
  'aria-label': ariaLabel,
}: SelectFieldProps<T>) {
  return (
    <div className={cn('relative', className)}>
      <select
        id={id}
        value={value}
        aria-label={ariaLabel}
        disabled={disabled}
        onChange={(event) => onValueChange(event.target.value as T)}
        className="h-9 w-full appearance-none rounded-lg border border-input bg-background py-1 pr-8 pl-2.5 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </div>
  )
}
