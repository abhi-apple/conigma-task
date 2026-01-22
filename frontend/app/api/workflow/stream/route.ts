export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const backendUrl = process.env.BACKEND_URL ?? "http://localhost:4000";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const workflowId = searchParams.get("workflowId");
  const runId = searchParams.get("runId");

  if (!workflowId) {
    return new Response(JSON.stringify({ error: "workflowId is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const url = new URL(`${backendUrl}/workflow/stream`);
  url.searchParams.set("workflowId", workflowId);
  if (runId) {
    url.searchParams.set("runId", runId);
  }

  const response = await fetch(url.toString(), {
    headers: { Accept: "text/event-stream" },
    cache: "no-store",
  });

  return new Response(response.body, {
    status: response.status,
    headers: {
      "Content-Type": response.headers.get("Content-Type") ?? "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
