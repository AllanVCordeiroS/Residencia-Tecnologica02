import type { CreateTaskInput, Task } from "@/types/task";
import { database } from "@/storage/database";
import { list, mutate, nextId } from "@/storage/repositories/records";
import { taskRecordSchema } from "@/storage/validation";

function presentTask(task: Task): Task {
  const today = new Date().toLocaleDateString("sv-SE");
  const open = task.status !== "Concluída";
  return { ...task, due: task.dueDate === today ? "Hoje" : task.dueDate.split("-").reverse().join("/") || "Não informado",
    dueToday: open && task.dueDate === today, late: open && !!task.dueDate && task.dueDate < today };
}
export async function getTasks(): Promise<Task[]> { return (await list(database.tasks)).map(presentTask); }
// Called within the occurrence transaction as well as the standalone creation flow.
export async function insertTask(input: CreateTaskInput): Promise<Task> {
  const total = input.subtasks.length + input.checklist.length;
  const done = [...input.subtasks, ...input.checklist].filter(item => item.done).length;
  const id = await nextId("tasks", Math.max(0, ...(await database.tasks.toArray()).map(task => task.id)));
  const task = taskRecordSchema.parse({ ...input, kind: input.kind ?? 'general', id, due: input.dueDate.split("-").reverse().join("/"), status: "A fazer", progress: total ? Math.round(done / total * 100) : 0, isNew: true });
  await database.tasks.add(task);
  return presentTask(task);
}
export async function createTaskDemo(input: CreateTaskInput): Promise<Task> {
  return mutate("Tarefas", "Cadastrar", input.title, () => insertTask(input));
}
export async function updateTaskDemo(id: number, patch: Partial<Pick<Task, "status" | "checklist" | "subtasks">>): Promise<void> {
  await mutate("Tarefas", "Atualizar execução", String(id), async () => {
    const current = await database.tasks.get(id);
    if (!current) throw new Error("Tarefa não encontrada.");
    const updated = taskRecordSchema.parse({ ...current, ...patch });
    const steps = [...updated.subtasks, ...updated.checklist];
    updated.progress = updated.status === "Concluída" ? 100 : steps.length ? Math.round(steps.filter(step => step.done).length / steps.length * 100) : 0;
    await database.tasks.put(updated);
  });
}
