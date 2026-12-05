export type ImportedTask = {
  task_id: string;
  condition_image_url: string;
  solution_image_url: string | null;
};

export async function importTasks(url: string): Promise<ImportedTask[]> {
  const response = await fetch("/api/tasks/import-tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });

  if (!response.ok) {
    let detail = `Request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as { detail?: string };
      if (body.detail) detail = body.detail;
    } catch {
      // Non-JSON error body; keep the default message.
    }
    throw new Error(detail);
  }

  return (await response.json()) as ImportedTask[];
}
