import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  createTask as createTaskRequest,
  deleteTask as deleteTaskRequest,
  fetchTasks,
  updateTask as updateTaskRequest,
  type TaskPatch,
} from '@/lib/api'
import { TASKS_QUERY_KEY } from '@/lib/query-keys'
import type { Task, TaskDraft } from '@/lib/tasks'

type CreateTaskContext = {
  previous: Task[] | undefined
  optimisticId: string
}

export function useTasks() {
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: TASKS_QUERY_KEY, queryFn: fetchTasks })

  const invalidate = () => queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY })
  const logError = (error: Error) => console.error('Не удалось сохранить задачу', error)

  const createMutation = useMutation<Task, Error, TaskDraft, CreateTaskContext>({
    mutationFn: createTaskRequest,
    onMutate: async (draft) => {
      await queryClient.cancelQueries({ queryKey: TASKS_QUERY_KEY })
      const previous = queryClient.getQueryData<Task[]>(TASKS_QUERY_KEY)
      const optimisticId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
      const now = new Date().toISOString()
      const optimisticTask: Task = {
        ...draft,
        id: optimisticId,
        createdAt: now,
        updatedAt: now,
        completedAt: draft.status === 'completed' ? now : null,
      }

      // Show the row immediately, even if the timer is running and the
      // backend response is still in flight.
      queryClient.setQueryData<Task[]>(TASKS_QUERY_KEY, (current) => [
        optimisticTask,
        ...(current ?? []),
      ])
      return { previous, optimisticId }
    },
    onError: (error, _draft, context) => {
      queryClient.setQueryData(TASKS_QUERY_KEY, context?.previous ?? [])
      logError(error)
    },
    onSuccess: (saved, _draft, context) => {
      queryClient.setQueryData<Task[]>(TASKS_QUERY_KEY, (current) =>
        (current ?? []).map((task) =>
          task.id === context.optimisticId ? saved : task,
        ),
      )
      void invalidate()
    },
  })
  const updateMutation = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: TaskPatch }) =>
      updateTaskRequest(id, patch),
    onSuccess: invalidate,
    onError: logError,
  })
  const deleteMutation = useMutation<void, Error, string, { previous: Task[] | undefined }>({
    mutationFn: deleteTaskRequest,
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: TASKS_QUERY_KEY })
      const previous = queryClient.getQueryData<Task[]>(TASKS_QUERY_KEY)
      queryClient.setQueryData<Task[]>(TASKS_QUERY_KEY, (current) =>
        (current ?? []).filter((task) => task.id !== id),
      )
      return { previous }
    },
    onError: (error, _id, context) => {
      queryClient.setQueryData(TASKS_QUERY_KEY, context?.previous ?? [])
      logError(error)
    },
    onSuccess: invalidate,
  })

  const tasks = query.data ?? []

  return {
    tasks,
    error: query.error,
    createTask: (draft: TaskDraft) => createMutation.mutate(draft),
    updateTask: (id: string, draft: TaskDraft) =>
      updateMutation.mutate({ id, patch: draft }),
    deleteTask: (id: string) => deleteMutation.mutate(id),
    toggleTask: (id: string) => {
      const task = tasks.find((item) => item.id === id)
      if (!task) return

      updateMutation.mutate({
        id,
        patch: { status: task.status === 'completed' ? 'todo' : 'completed' },
      })
    },
  }
}
