import { NextResponse } from "next/server";

const backendUrl = process.env.BACKEND_URL ?? "http://localhost:4000";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const workflowId = searchParams.get("workflowId");
  const runId = searchParams.get("runId");

  if (!workflowId) {
    return NextResponse.json({ error: "workflowId is required" }, { status: 400 });
  }

  const url = new URL(`${backendUrl}/workflow/status`);
  url.searchParams.set("workflowId", workflowId);
  if (runId) {
    url.searchParams.set("runId", runId);
  }

  try {
    const response = await fetch(url.toString(), { cache: "no-store" });
    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Backend is unreachable." }, { status: 502 });
  }
}
