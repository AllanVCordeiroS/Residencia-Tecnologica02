import { z } from "zod";
import { database, notifyDataChanged } from "@/storage/database";
import { initializeStorage } from "@/storage/initialize";
import { seedStorage, SEED_VERSION } from "@/storage/seed";
import { recordSchemas } from "@/storage/validation";
import { releaseDocumentUrls } from "@/services/documents";
import { companySettingsSchema, financialSettingsSchema, securitySettingsSchema, notificationSettingsSchema } from "@/services/settingsSchemas";
import { empresaSchema } from "@/schemas/entities";
import { demoHistorySchema, HISTORY_KEY } from "@/storage/history";

const LIMIT = 100 * 1024 * 1024;
const secretField = /^(password|passwordHash|senha|token|cookie|secret|BEVOX_SESSION_SECRET)$/i;
async function encode(value: unknown): Promise<unknown> {
  if (value instanceof Blob) {
    const bytes = new Uint8Array(await value.arrayBuffer());
    let binary = "";
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return { __bevoxBlob: { base64: btoa(binary), type: value.type, name: value instanceof File ? value.name : "anexo" } };
  }
  if (Array.isArray(value)) return Promise.all(value.map(encode));
  if (value !== null && typeof value === "object") {
    const pairs = await Promise.all(Object.entries(value).filter(([key]) => !secretField.test(key)).map(async ([key, entry]) => [key, await encode(entry)]));
    return Object.fromEntries(pairs);
  }
  return value;
}
function decode(value: unknown, depth = 0): unknown {
  if (depth > 30) throw new Error("Backup com estrutura muito profunda.");
  if (Array.isArray(value)) return value.map(entry => decode(entry, depth + 1));
  if (value !== null && typeof value === "object") {
    if ("__bevoxBlob" in value) {
      const data = z.object({ base64: z.string().max(28 * 1024 * 1024), type: z.string().max(200), name: z.string().max(500) }).strict().parse(value.__bevoxBlob);
      const binary = atob(data.base64);
      if (binary.length > 20 * 1024 * 1024) throw new Error("Anexo excede o limite de 20 MB.");
      return new File([Uint8Array.from(binary, char => char.charCodeAt(0))], data.name, { type: data.type });
    }
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => {
      if (["__proto__", "constructor", "prototype"].includes(key) || secretField.test(key)) throw new Error("Campo não permitido no backup.");
      return [key, decode(entry, depth + 1)];
    }));
  }
  return value;
}
const auditSchema = z.object({ id: z.string(), userId: z.string(), userName: z.string(), responsible: z.string(), action: z.string(), module: z.string(), occurredAt: z.iso.datetime({ offset: true }), description: z.string(), ipAddress: z.string() });
const attachmentSchema = z.object({ id: z.string(), owner: z.string(), name: z.string(), type: z.string(), size: z.number().int().nonnegative().max(20 * 1024 * 1024), sha256: z.string().regex(/^[a-f0-9]{64}$/), blob: z.instanceof(Blob) });
const tableSchemas = { ...recordSchemas, settings: z.object({ id: z.string(), value: z.unknown() }), audit: auditSchema, attachments: attachmentSchema,
  notifications: z.object({ id: z.string(), read: z.boolean(), dismissed: z.boolean() }), counters: z.object({ id: z.string(), value: z.number().int().nonnegative() }), meta: z.object({ id: z.string(), value: z.number().int().nonnegative() }) };
export type ValidBackup = { format: "bevox-demo"; schemaVersion: 1; seedVersion: number; tables: Record<string, unknown[]> };
export async function exportBackup(): Promise<Blob> {
  await initializeStorage();
  const tables: Record<string, unknown[]> = {};
  await database.transaction("r", database.tables, async () => {
    for (const table of database.tables) tables[table.name] = await table.toArray();
  });
  const seedVersion = tables.meta.map(row => tableSchemas.meta.parse(row)).find(row => row.id === "seed")?.value ?? 1;
  const result = JSON.stringify(await encode({ format: "bevox-demo", schemaVersion: 1, seedVersion, tables }), null, 2);
  if (new Blob([result]).size > LIMIT) throw new Error("Backup excede 100 MB. Reduza o volume de anexos.");
  return new Blob([result], { type: "application/json" });
}
export async function validateBackup(file: Blob): Promise<ValidBackup> {
  if (file.size > LIMIT) throw new Error("Backup excede 100 MB.");
  const envelope = z.object({ format: z.literal("bevox-demo"), schemaVersion: z.literal(1), seedVersion: z.union([z.literal(1), z.literal(SEED_VERSION)]), tables: z.record(z.string(), z.array(z.unknown()).max(50000)) }).strict().parse(decode(JSON.parse(await file.text())));
  if (Object.keys(envelope.tables).sort().join() !== Object.keys(tableSchemas).sort().join()) throw new Error("Tabelas ausentes ou desconhecidas.");
  for (const [name, schema] of Object.entries(tableSchemas)) {
    const rows = envelope.tables[name].map(row => schema.parse(row));
    const ids = rows.map(row => String(row.id));
    if (ids.some(id => !id)) throw new Error(`Identificador vazio: ${name}.`);
    if (new Set(ids).size !== ids.length) throw new Error(`Identificadores duplicados: ${name}.`);
    envelope.tables[name] = rows;
  }
  for (const row of envelope.tables.settings) {
    const setting = tableSchemas.settings.parse(row);
    const schema = setting.id === HISTORY_KEY ? demoHistorySchema : setting.id === "empresa" ? empresaSchema : setting.id === "bevox.settings.company" ? companySettingsSchema
      : setting.id === "bevox.settings.financial" ? financialSettingsSchema : setting.id === "bevox.settings.security" ? securitySettingsSchema
      : setting.id.startsWith("bevox.settings.notifications.") ? notificationSettingsSchema : null;
    if (!schema) throw new Error("Configuração desconhecida no backup.");
    schema.parse(setting.value);
  }
  const units = new Set(envelope.tables.units.map(row => recordSchemas.units.parse(row).id));
  const documents = new Set(envelope.tables.documents.map(row => recordSchemas.documents.parse(row).id));
  const tasks = new Set(envelope.tables.tasks.map(row => recordSchemas.tasks.parse(row).id));
  const users = new Set(envelope.tables.users.map(row => recordSchemas.users.parse(row).id));
  const emails = envelope.tables.users.map(row => recordSchemas.users.parse(row).email.trim().toLowerCase());
  if (new Set(emails).size !== emails.length) throw new Error("E-mails duplicados no backup.");
  const requireUnit = (id: string | undefined) => { if (id && !units.has(id)) throw new Error("Unidade referenciada ausente."); };
  for (const row of envelope.tables.documents) requireUnit(recordSchemas.documents.parse(row).unitId);
  for (const row of envelope.tables.finance) requireUnit(recordSchemas.finance.parse(row).unidade);
  for (const row of envelope.tables.users) requireUnit(recordSchemas.users.parse(row).unidadeId);
  for (const row of envelope.tables.licenses) {
    const license = recordSchemas.licenses.parse(row); requireUnit(license.unidade);
    if (license.documentoId && !documents.has(Number(license.documentoId))) throw new Error("Documento vinculado ausente.");
    if (license.responsavel && !users.has(license.responsavel)) throw new Error("Responsável vinculado ausente.");
  }
  for (const row of envelope.tables.occurrences) {
    const occurrence = recordSchemas.occurrences.parse(row); requireUnit(occurrence.unitId);
    if (occurrence.linkedTaskId && !tasks.has(occurrence.linkedTaskId)) throw new Error("Tarefa vinculada ausente.");
  }
  if (!envelope.tables.meta.some(row => { const item = tableSchemas.meta.parse(row); return item.id === "seed" && item.value === envelope.seedVersion; })) throw new Error("Marcador de inicialização ausente ou divergente.");
  const admin = envelope.tables.users.map(row => recordSchemas.users.parse(row)).find(user => user.id === "1");
  if (!admin || admin.email !== "ricardo@adega.com.br" || admin.perfil !== "Administrador Geral" || admin.status !== "ativo") throw new Error("Conta administrativa inválida.");
  for (const row of envelope.tables.attachments) {
    const attachment = attachmentSchema.parse(row);
    if (!/^document:\d+$/.test(attachment.owner)) throw new Error("Vínculo de anexo desconhecido.");
    if (attachment.blob.size !== attachment.size) throw new Error("Tamanho do anexo divergente.");
    if (attachment.owner.startsWith("document:") && !documents.has(Number(attachment.owner.slice(9)))) throw new Error("Anexo órfão.");
    const hash = await crypto.subtle.digest("SHA-256", await attachment.blob.arrayBuffer());
    if (Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("") !== attachment.sha256) throw new Error("Hash do anexo divergente.");
  }
  return envelope;
}
export async function importBackup(file: Blob): Promise<void> {
  // Validation is repeated at commit time; callers cannot bypass it with an object.
  const backup = await validateBackup(file);
  await initializeStorage();
  await database.transaction("rw", database.tables, async () => {
    for (const table of database.tables) { await table.clear(); await table.bulkPut(backup.tables[table.name]); }
  });
  releaseDocumentUrls(); notifyDataChanged();
}
export async function restoreDemo(): Promise<void> {
  await initializeStorage();
  await database.transaction("rw", database.tables, async () => {
    for (const table of database.tables) await table.clear();
    await seedStorage();
  });
  releaseDocumentUrls(); notifyDataChanged();
}
