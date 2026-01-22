"use client";

import { useEffect, useState, useTransition } from "react";

type StartResponse = {
  workflowId?: string;
  runId?: string;
  error?: string;
};

type StatusResponse = {
  status?: string;
  result?: {
    task: string;
    steps: string[];
    summary: string;
    dataPoints: number;
    outputLang: string;
    usedTools: string[];
  };
  error?: string;
};

export default function TaskForm({
  startWorkflow,
}: {
  startWorkflow: (formData: FormData) => Promise<StartResponse>;
}) {
  const [response, setResponse] = useState<StartResponse | null>(null);
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!response?.workflowId) {
      return;
    }

    const params = new URLSearchParams({ workflowId: response.workflowId });
    if (response.runId) {
      params.set("runId", response.runId);
    }

    const eventSource = new EventSource(`/api/workflow/stream?${params.toString()}`);

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as StatusResponse;
        setStatus(data);
        if (data.status && data.status !== "RUNNING") {
          eventSource.close();
        }
      } catch (error) {
        console.error(error);
      }
    };

    eventSource.onerror = () => {
      setStatus({ error: "Stream disconnected." });
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [response?.workflowId, response?.runId]);

  return (
    <div className="card">
      <form
        action={(formData) => {
          startTransition(async () => {
            const result = await startWorkflow(formData);
            setResponse(result);
            setStatus(null);
          });
        }}
      >
        <div className="grid">
          <div>
            <label htmlFor="task">Task</label>
            <textarea
              id="task"
              name="task"
              placeholder="Summarize the latest sales data in English"
              required
            />
          </div>
          <div>
            <label htmlFor="targetLang">Output language</label>
            <select id="targetLang" name="targetLang" defaultValue="en">
              <option value="en">English</option>
              <option value="es">Spanish</option>
              <option value="fr">French</option>
            </select>
          </div>
        </div>
        <div style={{ marginTop: 16, display: "flex", gap: 12, alignItems: "center" }}>
          <button type="submit" disabled={isPending}>
            {isPending ? "Starting…" : "Run workflow"}
          </button>
          {response?.error && <span>{response.error}</span>}
        </div>
      </form>

      {response?.workflowId && (
        <div style={{ marginTop: 24 }}>
          <div className="badge">Workflow ID: {response.workflowId}</div>
        </div>
      )}

      {status?.status && (
        <div style={{ marginTop: 24 }}>
          <div className="status">Status: {status.status}</div>
        </div>
      )}

      {status?.error && (
        <div style={{ marginTop: 12 }}>
          <span>{status.error}</span>
        </div>
      )}

      {status?.result && (
        <div style={{ marginTop: 16 }}>
          <h3>Result</h3>
          <pre>{JSON.stringify(status.result, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
