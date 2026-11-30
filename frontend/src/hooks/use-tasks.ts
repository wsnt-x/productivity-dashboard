import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  createTask as createTaskRequest,
  deleteTask as deleteTaskRequest,
  fetchTasks,
  updateTask as updateTaskRequest,
  type TaskPatch,
} from '@/lib/api'
import { TASKS_QUERY_KEY } from '@/lib/query-keys'
import type { TaskDraft } from '@/lib/tasks'

export function useTasks() {
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: TASKS_QUERY_KEY, queryFn: fetchTasks })

  const invalidate = () => queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY })
  const logError = (error: Error) => console.error('Не удалось сохранить задачу', error)

  const createMutation = useMutation({
    mutationFn: createTaskRequest,
    onSuccess: invalidate,
    onError: logError,
  })
  const updateMutation = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: TaskPatch }) =>
      updateTaskRequest(id, patch),
    onSuccess: invalidate,
    onError: logError,
  })
  const deleteMutation = useMutation({
    mutationFn: deleteTaskRequest,
    onSuccess: invalidate,
    onError: logError,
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
