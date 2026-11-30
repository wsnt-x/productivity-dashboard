type StreamPayload = {
  text?: string;
  error?: string;
};

export async function streamChat(
  prompt: string,
  onChunk: (text: string) => void,
): Promise<void> {
  const response = await fetch("/api/ai/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    },
    body: JSON.stringify({ prompt }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(errorText || `Request failed with status ${response.status}`);
  }

  if (!response.body) {
    throw new Error("Response body is not readable");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let finished = false;

  const processEvent = (eventBlock: string): boolean => {
    for (const rawLine of eventBlock.split("\n")) {
      const line = rawLine.replace(/\r$/, "");
      if (!line.startsWith("data:")) continue;

      const data = line.slice(5).trim();
      if (!data) continue;
      if (data === "[DONE]") return true;

      let parsed: StreamPayload;
      try {
        parsed = JSON.parse(data) as StreamPayload;
      } catch {
        continue;
      }

      if (parsed.error) {
        throw new Error(parsed.error);
      }
      if (parsed.text) {
        onChunk(parsed.text);
      }
    }
    return false;
  };

  try {
    while (!finished) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      let boundary = buffer.indexOf("\n\n");
      while (boundary !== -1) {
        const eventBlock = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);

        if (processEvent(eventBlock)) {
          finished = true;
          break;
        }

        boundary = buffer.indexOf("\n\n");
      }
    }

    buffer += decoder.decode();

    if (!finished && buffer.trim()) {
      processEvent(buffer);
    }
  } finally {
    if (finished) {
      await reader.cancel().catch(() => undefined);
    }
    reader.releaseLock();
  }
}

export async function analyzeText(text: string, question: string): Promise<string> {
  const response = await fetch("/api/ai/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, question }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(errorText || `Request failed with status ${response.status}`);
  }

  const data = (await response.json()) as { result: string };
  return data.result;
}

export type ImportedTask = {
  task_id: string;
  condition_image_url: string;
  solution_image_url: string | null;
};

export async function importTasks(url: string): Promise<ImportedTask[]> {
  const response = await fetch("/api/ai/import-tasks", {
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

