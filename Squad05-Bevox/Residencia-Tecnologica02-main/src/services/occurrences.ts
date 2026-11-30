import type { CreateOccurrenceInput, Occurrence } from "@/types/occurrence";
import type { CreateTaskInput } from "@/types/task";
import { database } from "@/storage/database";
import { list, mutate, nextId } from "@/storage/repositories/records";
import { occurrenceRecordSchema } from "@/storage/validation";
import { insertTask } from "@/services/tasks";

export async function getOccurrences(): Promise<Occurrence[]> { return list(database.occurrences); }
export async function createOccurrenceDemo(input: CreateOccurrenceInput, linkedTask?: CreateTaskInput): Promise<Occurrence> {
  return mutate("Operacional", "Registrar ocorrência", input.title, async () => {
    if (!await database.units.get(input.unitId)) throw new Error("Unidade não encontrada.");
    const minimum = Math.max(9849, ...(await database.occurrences.toArray()).map(item => Number(item.protocol.replace("OC-", "")) || 0));
    const number = await nextId("occurrences", minimum);
    const task = linkedTask ? await insertTask(linkedTask) : undefined;
    const occurrence = occurrenceRecordSchema.parse({ ...input, id: `occ-${number}`, protocol: `OC-${number}`,
      registeredAt: new Date().toISOString(), driver: input.driver ?? "", team: input.team ?? "", observations: input.observations ?? "",
      status: "Em Análise", demonstrative: true, linkedTaskId: task?.id });
    await database.occurrences.add(occurrence);
    return occurrence;
  });
}
export async function linkTaskToOccurrence(occurrenceId: string, taskId: number): Promise<void> {
  await mutate("Operacional", "Vincular tarefa", occurrenceId, async () => {
    if (!await database.tasks.get(taskId) || !await database.occurrences.get(occurrenceId)) throw new Error("Tarefa ou ocorrência não encontrada.");
    await database.occurrences.update(occurrenceId, { linkedTaskId: taskId });
  });
}
export async function updateOccurrenceStatus(id: string, status: Occurrence["status"]): Promise<void> {
  await mutate("Operacional", "Alterar status", id, async () => {
    const current = await database.occurrences.get(id);
    if (!current) throw new Error("Ocorrência não encontrada.");
    const record = occurrenceRecordSchema.parse({ ...current, status });
    await database.occurrences.put(record);
  });
}
