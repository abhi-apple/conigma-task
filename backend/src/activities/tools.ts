import { z } from "zod";
import type { InterpretedTask, SalesRecord, SupportTicket } from "../types";

const taskSchema = z.string().min(1).max(500);

export async function interpretTask(task: string): Promise<InterpretedTask> {
  const parsed = taskSchema.safeParse(task.trim());
  if (!parsed.success) {
    throw new Error("Task must be a non-empty string under 500 characters.");
  }

  const lower = parsed.data.toLowerCase();
  const needSales = lower.includes("sales") || lower.includes("revenue");
  const needSupport = lower.includes("support") || lower.includes("tickets");
  const intent: InterpretedTask["intent"] =
    needSales && needSupport
      ? "mixed"
      : needSupport
        ? "support_summary"
        : needSales
          ? "sales_summary"
          : "unknown";

  const outputLang = lower.includes("spanish") ? "es" : "en";

  return {
    intent,
    needSales,
    needSupport,
    outputLang,
    reason: intent === "unknown" ? "No sales/support keywords found." : undefined,
  };
}

export async function fetchSalesData(): Promise<SalesRecord[]> {
  // Example real tool call: public data source with fallback to mock data.
  try {
    const response = await fetch("https://dummyjson.com/products?limit=5");
    if (!response.ok) {
      throw new Error(`Sales data request failed: ${response.status}`);
    }
    const data = (await response.json()) as {
      products?: { title: string; price: number }[];
    };
    if (!data || !Array.isArray(data.products)) {
      throw new Error("Unexpected sales data shape.");
    }
    return data.products.map((p: { title: string; price: number }) => ({
      label: p.title,
      value: p.price,
    }));
  } catch {
    return [
      { label: "Widget A", value: 1200 },
      { label: "Widget B", value: 900 },
      { label: "Widget C", value: 650 },
    ];
  }
}

export async function fetchSupportTickets(): Promise<SupportTicket[]> {
  // Mocked tool for simplicity; easily replace with real API later.
  return [
    { id: "T-100", category: "billing", status: "open" },
    { id: "T-101", category: "bug", status: "closed" },
    { id: "T-102", category: "onboarding", status: "open" },
  ];
}

export async function summarizeData(input: {
  sales?: SalesRecord[];
  tickets?: SupportTicket[];
  intent: InterpretedTask["intent"];
}): Promise<string> {
  const salesCount = input.sales?.length ?? 0;
  const ticketCount = input.tickets?.length ?? 0;

  if (input.intent === "support_summary") {
    const open = input.tickets?.filter((t) => t.status === "open").length ?? 0;
    return `Support snapshot: ${ticketCount} tickets, ${open} open.`;
  }

  if (input.intent === "mixed") {
    return `Combined snapshot: ${salesCount} sales items and ${ticketCount} tickets.`;
  }

  const total = (input.sales ?? []).reduce((sum, r) => sum + r.value, 0);
  return `Sales snapshot: ${salesCount} items, total value ${total}.`;
}

export async function translateText(input: {
  text: string;
  targetLang: string;
}): Promise<string> {
  if (input.targetLang === "en") {
    return input.text;
  }

  // Simple mock translation placeholder.
  return `[${input.targetLang}] ${input.text}`;
}

export async function handleUnknownTask(input: { task: string; reason?: string }): Promise<string> {
  const hint = input.reason ? ` Reason: ${input.reason}` : "";
  return `Couldn't map the task to a known toolset.${hint} Try including “sales” or “support tickets”.`;
}
