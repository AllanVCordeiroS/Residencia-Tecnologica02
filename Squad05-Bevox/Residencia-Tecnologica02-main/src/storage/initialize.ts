import { database, storageError } from "@/storage/database";
import { seedStorage } from "@/storage/seed";
import { legalDocumentSchema } from "@/schemas/document";

let initialization: Promise<void> | undefined;
database.on("close", () => { initialization = undefined; });
export function initializeStorage(): Promise<void> {
  if (!initialization) initialization = (async () => {
    if (typeof indexedDB === "undefined") throw new Error("IndexedDB indisponível. Habilite o armazenamento local neste navegador.");
    await database.open();
    await database.transaction("rw", database.tables, async () => {
      if (await database.meta.get("seed")) return;
      await seedStorage();
      if (typeof window !== "undefined") {
        const legacy = window.localStorage.getItem("bevox:documents:v1");
        if (legacy) {
          const parsed = legalDocumentSchema.array().safeParse(JSON.parse(legacy));
          if (!parsed.success) throw new Error("Documentos legados inválidos. Preserve a chave bevox:documents:v1 antes de corrigir os dados.");
          await database.documents.clear();
          await database.attachments.clear();
          await database.documents.bulkPut(parsed.data.map(doc => ({ ...doc, fileUrl: undefined })));
          const legacyIds = new Set(parsed.data.map(doc => String(doc.id)));
          for (const license of await database.licenses.toArray()) {
            if (license.documentoId && !legacyIds.has(license.documentoId)) await database.licenses.update(license.id, { documentoId: '' });
          }
          await database.meta.put({ id: "legacy-documents-migrated", value: 1 });
        }
      }
    });
  })().catch(error => { initialization = undefined; throw storageError(error); });
  return initialization;
}
