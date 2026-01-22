import { Worker } from "@temporalio/worker";
import * as activities from "./activities/tools";

async function run(): Promise<void> {
  const worker = await Worker.create({
    workflowsPath: require.resolve("./workflows/agentWorkflow"),
    activities,
    taskQueue: "agent-task-queue",
  });

  await worker.run();
}

run().catch((err) => {
  console.error("Worker failed:", err);
  process.exit(1);
});
