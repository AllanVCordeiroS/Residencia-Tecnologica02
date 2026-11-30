import { legalDocumentSchema } from "@/schemas/document";
import type { LegalDocument } from "@/types/document";
import { database } from "@/storage/database";
import { list, mutate, nextId } from "@/storage/repositories/records";
import { attachmentRecord, attachmentUrl, releaseAttachmentUrls } from "@/storage/attachments";

const urls = new Map<number, string>();
let deletionGuard: ((id: number) => boolean | Promise<boolean>) | null = null;
export function setDocumentDeletionGuard(guard: (id: number) => boolean | Promise<boolean>) { deletionGuard = guard; }
export function documentDueDateIso(value: string | null): string | null {
  if (!value || value === "-" || value === "—") return null;
  return /^\d{2}\/\d{2}\/\d{4}$/.test(value) ? value.split("/").reverse().join("-") : value;
}
export function deriveDocumentValidity(doc: LegalDocument, now = new Date()): LegalDocument {
  const iso = documentDueDateIso(doc.dueDate);
  if (!iso) return { ...doc, dueText: "Prazo indeterminado", dueLevel: undefined };
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const date = new Date(iso + "T00:00:00Z").getTime();
  if (!Number.isFinite(date)) return { ...doc, dueText: "Verifique a data de vencimento", dueLevel: undefined };
  const days = Math.round((date - today) / 86400000);
  return { ...doc, status: days < 0 ? "Vencido" : doc.status,
    dueText: days < 0 ? `Vencido há ${-days} dia(s)` : days === 0 ? "Vence hoje" : `Vence em ${days} dia(s)`,
    dueLevel: days <= 5 ? "critical" : days <= 30 ? "warning" : undefined };
}
export async function getDocuments(): Promise<LegalDocument[]> {
  const docs = await list(database.documents);
  return Promise.all(docs.map(async doc => {
    const url = await attachmentUrl(`document:${doc.id}`);
    if (url) urls.set(doc.id, url); else urls.delete(doc.id);
    return { ...deriveDocumentValidity(doc), fileUrl: url ?? undefined };
  }));
}
export async function createDocumentDemo(input: Omit<LegalDocument, "id">, file?: File): Promise<LegalDocument> {
  const attachment = file ? await attachmentRecord("pending", file) : undefined;
  return mutate("Documentos", "Cadastrar", input.title, async () => {
    const id = await nextId("documents", Math.max(0, ...(await database.documents.toArray()).map(doc => doc.id)));
    const doc = legalDocumentSchema.parse({ ...input, id, fileUrl: undefined });
    await database.documents.add(doc);
    if (attachment) await database.attachments.add({ ...attachment, owner: `document:${id}` });
    return doc;
  });
}
export async function updateDocumentDemo(id: number, patch: Partial<Omit<LegalDocument, "id">>): Promise<LegalDocument> {
  return mutate("Documentos", "Editar", String(id), async () => {
    const current = await database.documents.get(id);
    if (!current) throw new Error("Documento não encontrado.");
    const updated = legalDocumentSchema.parse({ ...current, ...patch, id, fileUrl: undefined });
    await database.documents.put(updated); return updated;
  });
}
export async function deleteDocumentDemo(id: number): Promise<void> {
  if (deletionGuard && !(await deletionGuard(id))) throw new Error("Documento vinculado a uma licença.");
  await mutate("Documentos", "Excluir", String(id), async () => {
    if ((await database.licenses.toArray()).some(license => license.documentoId === String(id))) throw new Error("Documento vinculado a uma licença.");
    if (!await database.documents.get(id)) throw new Error("Documento não encontrado.");
    await database.documents.delete(id);
    await database.attachments.where("owner").equals(`document:${id}`).delete();
  });
  urls.delete(id);
}
export function getDocumentFileUrl(id: number): string | null { return urls.get(id) ?? null; }
export function releaseDocumentUrls() { urls.clear(); releaseAttachmentUrls(); }
