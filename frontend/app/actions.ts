"use server";

const backendUrl = process.env.BACKEND_URL ?? "http://localhost:4000";

export async function startWorkflow(formData: FormData) {
  const task = String(formData.get("task") ?? "").trim();
  const targetLang = String(formData.get("targetLang") ?? "en").trim();

  if (!task) {
    return { error: "Please enter a task." };
  }

  try {
    const response = await fetch(`${backendUrl}/workflow/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task, targetLang }),
      cache: "no-store",
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      return { error: errorBody.error ?? "Failed to start workflow." };
    }

    const data = await response.json();
    return { workflowId: data.workflowId, runId: data.runId };
  } catch (error) {
    console.error(error);
    return { error: "Backend is unreachable." };
  }
}
