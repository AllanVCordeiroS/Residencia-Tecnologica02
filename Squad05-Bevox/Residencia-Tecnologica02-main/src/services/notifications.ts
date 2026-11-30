import { getDocuments } from "@/services/documents";
import { getLicenses, getLicenseStatus } from "@/services/licenses";
import { getTasks } from "@/services/tasks";
import { getOccurrences } from "@/services/occurrences";
import { database } from "@/storage/database";
import { list, mutate } from "@/storage/repositories/records";
import type { Alerta } from "@/types";

export async function getAlerts(): Promise<(Alerta & { read: boolean })[]> {
  const [docs, licenses, tasks, occurrences, states] = await Promise.all([getDocuments(), getLicenses(), getTasks(), getOccurrences(), list(database.notifications)]);
  const occurredAt = new Date().toLocaleDateString("sv-SE") + "T12:00:00Z";
  const rows: Alerta[] = [
    ...docs.filter(doc => doc.status !== "Aprovado" || doc.dueLevel).map(doc => ({ id: `document-${doc.id}-${doc.dueDate}-${doc.status}`, tipo: "documento_pendente" as const, titulo: doc.title, descricao: `${doc.unit} · ${doc.status} · ${doc.dueText}`, ocorridoEm: occurredAt })),
    ...licenses.filter(license => ["Vencida", "A vencer"].includes(getLicenseStatus(license))).map(license => ({ id: `license-${license.id}-${license.dataVencimento}`, tipo: "licenca" as const, titulo: license.tipoLicenca, descricao: `${license.unidadeNome} · ${getLicenseStatus(license)}`, ocorridoEm: occurredAt })),
    ...tasks.filter(task => task.late || task.dueToday).map(task => ({ id: `task-${task.id}-${task.dueDate}`, tipo: "tarefa" as const, titulo: task.title, descricao: `${task.unit} · ${task.late ? "Atrasada" : "Vence hoje"}`, ocorridoEm: occurredAt })),
    ...occurrences.filter(item => item.status !== "Resolvida").map(item => ({ id: `occurrence-${item.id}`, tipo: "tarefa" as const, titulo: item.protocol, descricao: `${item.title} · ${item.status}`, ocorridoEm: item.registeredAt })),
  ];
  return rows.filter(row => !states.find(state => state.id === row.id)?.dismissed).map(row => ({ ...row, read: states.find(state => state.id === row.id)?.read ?? false }));
}
export async function setAlertState(id: string, read: boolean, dismissed = false) {
  await mutate("Notificações", dismissed ? "Descartar" : "Marcar leitura", id, async () => { await database.notifications.put({ id, read, dismissed }); });
}
