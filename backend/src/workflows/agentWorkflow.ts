import { proxyActivities } from "@temporalio/workflow";
import type * as activities from "../activities/tools";
import type { AgentResult, TaskPayload } from "../types";

const {
  interpretTask,
  fetchSalesData,
  fetchSupportTickets,
  summarizeData,
  translateText,
  handleUnknownTask,
} = proxyActivities<typeof activities>({
  startToCloseTimeout: "20s",
  retry: {
    initialInterval: "1s",
    maximumInterval: "10s",
    backoffCoefficient: 2,
    maximumAttempts: 3,
  },
});

export async function agentWorkflow(payload: TaskPayload): Promise<AgentResult> {
  const steps: string[] = [];
  const usedTools: string[] = [];

  steps.push("interpret_task");
  usedTools.push("interpretTask");
  const interpretation = await interpretTask(payload.task);

  if (interpretation.intent === "unknown") {
    steps.push("handle_unknown_task");
    usedTools.push("handleUnknownTask");
    const summary = await handleUnknownTask({
      task: payload.task,
      reason: interpretation.reason,
    });

    steps.push("translate");
    usedTools.push("translateText");
    const translated = await translateText({
      text: summary,
      targetLang: payload.targetLang ?? interpretation.outputLang,
    });

    return {
      task: payload.task,
      steps,
      summary: translated,
      dataPoints: 0,
      outputLang: payload.targetLang ?? interpretation.outputLang,
      usedTools,
    };
  }

  let salesData: Awaited<ReturnType<typeof fetchSalesData>> | undefined;
  if (interpretation.needSales) {
    steps.push("fetch_sales_data");
    usedTools.push("fetchSalesData");
    salesData = await fetchSalesData();
  }

  let supportTickets: Awaited<ReturnType<typeof fetchSupportTickets>> | undefined;
  if (interpretation.needSupport) {
    steps.push("fetch_support_tickets");
    usedTools.push("fetchSupportTickets");
    supportTickets = await fetchSupportTickets();
  }

  steps.push("summarize");
  usedTools.push("summarizeData");
  const summary = await summarizeData({
    sales: salesData,
    tickets: supportTickets,
    intent: interpretation.intent,
  });

  steps.push("translate");
  usedTools.push("translateText");
  const translated = await translateText({
    text: summary,
    targetLang: payload.targetLang ?? interpretation.outputLang,
  });

  const dataPoints = (salesData?.length ?? 0) + (supportTickets?.length ?? 0);

  return {
    task: payload.task,
    steps,
    summary: translated,
    dataPoints,
    outputLang: payload.targetLang ?? interpretation.outputLang,
    usedTools,
  };
}
