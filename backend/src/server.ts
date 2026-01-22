import express from "express";
import cors from "cors";
import crypto from "node:crypto";
import { z } from "zod";
import { Connection, Client } from "@temporalio/client";
import type { TaskPayload } from "./types";

const app = express();
app.use(express.json());

const allowedOrigin = process.env.FRONTEND_ORIGIN;
app.use(
  cors({
    origin: allowedOrigin ?? true,
  })
);

const startSchema = z.object({
  task: z.string().min(1).max(500),
  targetLang: z.string().optional(),
});

let clientPromise: Promise<Client> | null = null;
const getClient = (): Promise<Client> => {
  if (!clientPromise) {
    clientPromise = (async () => {
      const connection = await Connection.connect({
        address: process.env.TEMPORAL_ADDRESS ?? "localhost:7233",
      });
      return new Client({ connection });
    })();
  }
  return clientPromise;
};

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/workflow/start", async (req, res) => {
  const parsed = startSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload." });
  }

  const payload: TaskPayload = {
    task: parsed.data.task.trim(),
    targetLang: parsed.data.targetLang?.trim(),
  };

  try {
    const client = await getClient();
    const workflowId = `agent-${crypto.randomUUID()}`;
    const handle = await client.workflow.start("agentWorkflow", {
      taskQueue: "agent-task-queue",
      workflowId,
      args: [payload],
    });

    return res.json({ workflowId, runId: handle.firstExecutionRunId });
  } catch (error) {
    console.error("Failed to start workflow:", error);
    return res.status(500).json({ error: "Failed to start workflow." });
  }
});

app.get("/workflow/status", async (req, res) => {
  const workflowId = typeof req.query.workflowId === "string" ? req.query.workflowId : "";
  const runId = typeof req.query.runId === "string" ? req.query.runId : undefined;

  if (!workflowId) {
    return res.status(400).json({ error: "workflowId is required" });
  }

  try {
    const client = await getClient();
    const handle = client.workflow.getHandle(workflowId, runId);
    const description = await handle.describe();

    if (description.status.name === "RUNNING") {
      return res.json({ status: "RUNNING" });
    }

    if (description.status.name === "COMPLETED") {
      const result = await handle.result();
      return res.json({ status: "COMPLETED", result });
    }

    return res.json({ status: description.status.name });
  } catch (error) {
    console.error("Failed to fetch workflow status:", error);
    return res.status(500).json({ error: "Failed to fetch workflow status." });
  }
});

app.get("/workflow/stream", async (req, res) => {
  const workflowId = typeof req.query.workflowId === "string" ? req.query.workflowId : "";
  const runId = typeof req.query.runId === "string" ? req.query.runId : undefined;

  if (!workflowId) {
    return res.status(400).json({ error: "workflowId is required" });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  let closed = false;
  let timer: NodeJS.Timeout | null = null;
  const close = () => {
    if (closed) return;
    closed = true;
    if (timer) clearInterval(timer);
    res.end();
  };

  req.on("close", close);
  req.on("error", close);

  const send = (payload: unknown) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const client = await getClient();
    const handle = client.workflow.getHandle(workflowId, runId);

    const poll = async () => {
      try {
        const description = await handle.describe();
        if (description.status.name === "RUNNING") {
          send({ status: "RUNNING" });
          return;
        }

        if (description.status.name === "COMPLETED") {
          const result = await handle.result();
          send({ status: "COMPLETED", result });
          close();
          return;
        }

        send({ status: description.status.name });
        close();
      } catch (error) {
        console.error("SSE poll failed:", error);
        send({ error: "Failed to fetch workflow status." });
        close();
      }
    };

    timer = setInterval(poll, 2000);
    poll();
  } catch (error) {
    console.error("Failed to start SSE stream:", error);
    send({ error: "Failed to start stream." });
    close();
  }
});

const port = Number(process.env.PORT ?? 4000);
app.listen(port, () => {
  console.log(`API listening on ${port}`);
});
