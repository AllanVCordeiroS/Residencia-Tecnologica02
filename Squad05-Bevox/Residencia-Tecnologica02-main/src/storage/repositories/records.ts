import type { Table } from "dexie";
import { database, notifyDataChanged, storageError } from "@/storage/database";
import { initializeStorage } from "@/storage/initialize";
import { getPreferenceOwner } from "@/lib/preference-owner";

export async function list<T, K>(table: Table<T, K>): Promise<T[]> {
  await initializeStorage();
  try { return await table.toArray(); } catch (error) { throw storageError(error); }
}
export async function mutate<T>(module: string, operation: string, recordId: string, work: () => Promise<T>): Promise<T> {
  await initializeStorage();
  try {
    const result = await database.transaction("rw", database.tables, async () => {
      const value = await work();
      const userId = getPreferenceOwner();
      const user = await database.users.get(userId);
      await database.audit.add({ id: crypto.randomUUID(), userId, userName: user?.nome ?? "Visitante demonstrativo",
        responsible: user?.nome ?? "Visitante demonstrativo", action: operation, module,
        occurredAt: new Date().toISOString(), description: `${operation} · ${recordId} · resultado: concluído · perfil: ${user?.perfil ?? "público"}`,
        ipAddress: "Local" });
      return value;
    });
    notifyDataChanged(module);
    return result;
  } catch (error) { throw storageError(error); }
}
export async function nextId(name: string, minimum = 0): Promise<number> {
  const previous = await database.counters.get(name);
  const value = Math.max(previous?.value ?? 0, minimum) + 1;
  await database.counters.put({ id: name, value });
  return value;
}
