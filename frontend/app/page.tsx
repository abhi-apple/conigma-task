import TaskForm from "./components/TaskForm";
import { startWorkflow } from "./actions";

export default function HomePage() {
  return (
    <main>
      <h1>Temporal Workflow Agent</h1>
      <p>
        Submit a task. The Temporal workflow will orchestrate multiple tool activities and
        return a structured result.
      </p>
      <TaskForm startWorkflow={startWorkflow} />
      <section style={{ marginTop: 32 }}>
        <h3>Example tasks</h3>
        <ul>
          <li>Summarize the latest sales data in English.</li>
          <li>Summarize sales and support tickets, in Spanish.</li>
          <li>Summarize support tickets only.</li>
        </ul>
      </section>
    </main>
  );
}
