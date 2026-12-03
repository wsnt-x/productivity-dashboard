import { useState } from 'react'

import { importTasks, type ImportedTask } from '@/api/aiApi'
import { useTasks } from '@/hooks/use-tasks'
import type { TaskDraft } from '@/lib/tasks'

function buildDraft(task: ImportedTask): TaskDraft {
  const description = [
    `Условие: ${task.condition_image_url}`,
    task.solution_image_url ? `Решение: ${task.solution_image_url}` : '',
  ]
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 4000)

  return {
    title: `Решу ЕГЭ №${task.task_id}`.slice(0, 200),
    description,
    status: 'todo',
    priority: 'medium',
    category: 'Решу ЕГЭ',
    dueDate: null,
  }
}

function buildAiPrompt(task: ImportedTask): string {
  return `Помоги разобрать задачу №${task.task_id} с сайта «Решу ЕГЭ». Открой чат и объясни, как её решать.`
}

export function TaskImporter() {
  const { createTask } = useTasks()
  const [url, setUrl] = useState('')
  const [tasks, setTasks] = useState<ImportedTask[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set())
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())

  async function handleImport() {
    const trimmed = url.trim()
    if (!trimmed || isLoading) return

    setIsLoading(true)
    setError(null)
    setTasks([])
    setAddedIds(new Set())
    setExpandedIds(new Set())

    try {
      const imported = await importTasks(trimmed)
      setTasks(imported)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось импортировать задачи.')
    } finally {
      setIsLoading(false)
    }
  }

  function handleAdd(task: ImportedTask) {
    createTask(buildDraft(task))
    setAddedIds((prev) => new Set(prev).add(task.task_id))
  }

  function handleAskAi(task: ImportedTask) {
    window.dispatchEvent(
      new CustomEvent('dayflow:ask-ai', { detail: { prompt: buildAiPrompt(task) } }),
    )
  }

  function toggleSolution(taskId: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(taskId)) {
        next.delete(taskId)
      } else {
        next.add(taskId)
      }
      return next
    })
  }

  return (
    <section
      id="task-importer"
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-foreground">Импорт задач с «Решу ЕГЭ»</h2>
        <p className="text-xs text-muted-foreground">
          Вставьте ссылку на тест вида https://math-ege.sdamgia.ru/test?id=12345678.
          Условия и решения сохраняются как скриншоты, первые 10 задач.
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void handleImport()
          }}
          placeholder="https://math-ege.sdamgia.ru/test?id=..."
          className="h-9 flex-1 rounded-md border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-primary"
        />
        <button
          type="button"
          onClick={() => void handleImport()}
          disabled={isLoading || !url.trim()}
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? 'Импортируем…' : 'Импортировать'}
        </button>
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="size-4 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
          Открываем страницу и делаем скриншоты… Это может занять до минуты.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive-strong"
        >
          {error}
        </div>
      )}

      {tasks.length > 0 && (
        <div className="flex flex-col gap-4">
          <p className="text-xs text-muted-foreground">
            Загружено задач: {tasks.length} (максимум 10)
          </p>

          {tasks.map((task) => {
            const isAdded = addedIds.has(task.task_id)
            const isExpanded = expandedIds.has(task.task_id)

            return (
              <article
                key={task.task_id}
                className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4"
              >
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    №{task.task_id}
                  </span>
                </div>

                <img
                  src={task.condition_image_url}
                  alt={`Условие задачи ${task.task_id}`}
                  loading="lazy"
                  onClick={() => window.open(task.condition_image_url, '_blank')}
                  title="Открыть условие в полном размере"
                  className="block w-full h-auto object-contain rounded-lg border border-gray-200 cursor-pointer"
                />

                {isExpanded && task.solution_image_url && (
                  <img
                    src={task.solution_image_url}
                    alt={`Решение задачи ${task.task_id}`}
                    loading="lazy"
                    onClick={() => window.open(task.solution_image_url!, '_blank')}
                    title="Открыть решение в полном размере"
                    className="block w-full h-auto object-contain rounded-lg border border-gray-200 cursor-pointer"
                  />
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleAdd(task)}
                    disabled={isAdded}
                    className="inline-flex items-center rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isAdded ? 'Добавлено' : 'Добавить в Dayflow'}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSolution(task.task_id)}
                    disabled={!task.solution_image_url}
                    className="inline-flex items-center rounded-md border border-border px-3 py-1.5 text-sm font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isExpanded ? 'Скрыть решение' : 'Показать решение'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAskAi(task)}
                    className="inline-flex items-center rounded-md border border-border px-3 py-1.5 text-sm font-medium text-foreground transition hover:bg-muted"
                  >
                    Спросить ИИ
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {!isLoading && !error && tasks.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Скриншоты задач появятся здесь после импорта.
        </p>
      )}
    </section>
  )
}

export default TaskImporter
