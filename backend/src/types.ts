export type TaskPayload = {
  task: string;
  targetLang?: string;
};

export type InterpretedTask = {
  intent: "sales_summary" | "support_summary" | "mixed" | "unknown";
  needSales: boolean;
  needSupport: boolean;
  outputLang: string;
  reason?: string;
};

export type SalesRecord = {
  label: string;
  value: number;
};

export type SupportTicket = {
  id: string;
  category: string;
  status: "open" | "closed";
};

export type AgentResult = {
  task: string;
  steps: string[];
  summary: string;
  dataPoints: number;
  outputLang: string;
  usedTools: string[];
};
