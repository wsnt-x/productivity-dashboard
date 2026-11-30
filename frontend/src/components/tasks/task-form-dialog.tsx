import { useId, useState, type FormEvent } from 'react'

import { SelectField, type SelectOption } from '@/components/common/select-field'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskDraft,
  type TaskPriority,
  type TaskStatus,
} from '@/lib/tasks'

const PRIORITY_OPTIONS: SelectOption<TaskPriority>[] = TASK_PRIORITIES.map((priority) => ({
  value: priority,
  label: PRIORITY_LABELS[priority],
}))

const STATUS_OPTIONS: SelectOption<TaskStatus>[] = TASK_STATUSES.map((status) => ({
  value: status,
  label: STATUS_LABELS[status],
}))

type TaskFormProps = {
  task: Task | null
  categories: string[]
  onSubmit: (draft: TaskDraft) => void
  onCancel: () => void
}

function TaskForm({ task, categories, onSubmit, onCancel }: TaskFormProps) {
  const formId = useId()
  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'todo')
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? 'medium')
  const [dueDate, setDueDate] = useState(task?.dueDate ?? '')
  const [category, setCategory] = useState(task?.category ?? '')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (title.trim() === '') {
      setError('Укажите название задачи')
      return
    }

    onSubmit({
      title,
      description,
      status,
      priority,
      dueDate: dueDate === '' ? null : dueDate,
      category: category === '' ? null : category,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{task ? 'Редактировать задачу' : 'Новая задача'}</DialogTitle>
        <DialogDescription>
          {task
            ? 'Обновите детали задачи и сохраните изменения.'
            : 'Опишите, что нужно сделать, и задайте приоритет с дедлайном.'}
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${formId}-title`}>Название</Label>
          <Input
            id={`${formId}-title`}
            value={title}
            onChange={(event) => {
              setTitle(event.target.value)
              if (error) setError(null)
            }}
            placeholder="Например, подготовить отчёт за неделю"
            aria-invalid={error !== null}
            autoFocus
          />
          {error && (
            <p role="alert" className="text-xs font-medium text-destructive-strong">
              {error}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${formId}-description`}>Описание</Label>
          <Textarea
            id={`${formId}-description`}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Необязательно"
            rows={3}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${formId}-priority`}>Приоритет</Label>
            <SelectField
              id={`${formId}-priority`}
              value={priority}
              options={PRIORITY_OPTIONS}
              onValueChange={setPriority}
              className="h-9"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${formId}-status`}>Статус</Label>
            <SelectField
              id={`${formId}-status`}
              value={status}
              options={STATUS_OPTIONS}
              onValueChange={setStatus}
              className="h-9"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${formId}-due`}>Дедлайн</Label>
            <Input
              id={`${formId}-due`}
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
              className="h-9"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${formId}-category`}>Категория</Label>
            <Input
              id={`${formId}-category`}
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              placeholder="Работа, учёба, личное"
              list={`${formId}-categories`}
              className="h-9"
            />
            <datalist id={`${formId}-categories`}>
              {categories.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Отмена
        </Button>
        <Button type="submit">{task ? 'Сохранить' : 'Создать задачу'}</Button>
      </DialogFooter>
    </form>
  )
}

type TaskFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  task: Task | null
  categories: string[]
  onSubmit: (draft: TaskDraft) => void
}

export function TaskFormDialog({
  open,
  onOpenChange,
  task,
  categories,
  onSubmit,
}: TaskFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <TaskForm
          task={task}
          categories={categories}
          onSubmit={(draft) => {
            onSubmit(draft)
            onOpenChange(false)
          }}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
