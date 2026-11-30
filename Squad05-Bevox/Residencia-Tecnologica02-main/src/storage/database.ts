import Dexie, { type Table } from "dexie";
import type { OperationalUnit } from "@/types/unit";
import type { Usuario } from "@/types/usuarios";
import type { LegalDocument } from "@/types/document";
import type { License } from "@/types/license";
import type { Task } from "@/types/task";
import type { Occurrence } from "@/types/occurrence";
import type { FinanceEntry } from "@/types/finance";
import type { AuditEvent } from "@/types/audit";

export interface Attachment { id: string; owner: string; name: string; type: string; size: number; sha256: string; blob: Blob }
export interface Setting { id: string; value: unknown }
export interface NotificationState { id: string; read: boolean; dismissed: boolean }
export class DemoDatabase extends Dexie {
  units!: Table<OperationalUnit, string>;
  users!: Table<Usuario, string>;
  documents!: Table<LegalDocument, number>;
  licenses!: Table<License, string>;
  tasks!: Table<Task, number>;
  occurrences!: Table<Occurrence, string>;
  finance!: Table<FinanceEntry, string>;
  settings!: Table<Setting, string>;
  notifications!: Table<NotificationState, string>;
  audit!: Table<AuditEvent, string>;
  attachments!: Table<Attachment, string>;
  counters!: Table<{ id: string; value: number }, string>;
  meta!: Table<{ id: string; value: number }, string>;
  constructor(name = "bevox-demo-edition") {
    super(name);
    this.version(1).stores({
      units: "id,nome,ativa", users: "id,&email,status,unidadeId", documents: "id,unitId,status",
      licenses: "id,unidade,documentoId", tasks: "id,unit,status", occurrences: "id,&protocol,unitId,linkedTaskId",
      finance: "id,unidade,tipo,status,dataLancamento", settings: "id", notifications: "id",
      audit: "id,occurredAt,module", attachments: "id,owner", counters: "id", meta: "id",
    });
  }
}
// Construction does not open IndexedDB; access occurs only in client-side services.
export const database = new DemoDatabase();
export const DATA_CHANGED = "bevox:data-changed";
export function notifyDataChanged(module?: string) {
  if (typeof window !== "undefined") window.dispatchEvent(Object.assign(new Event(DATA_CHANGED), { module }));
}
export function storageError(error: unknown): Error {
  const message = error && typeof error === "object" && "message" in error ? String(error.message) : "IndexedDB indisponível";
  return new Error(error instanceof Error && error.name === "QuotaExceededError"
    ? "Espaço local insuficiente. Exporte um backup e libere espaço no navegador."
    : `Não foi possível acessar os dados locais: ${message}`);
}
