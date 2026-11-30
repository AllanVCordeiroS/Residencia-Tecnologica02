import { database, type Attachment } from "@/storage/database";

export async function attachmentRecord(owner: string, file: File): Promise<Attachment> {
  if (!file.size || file.size > 20 * 1024 * 1024) throw new Error("Arquivo vazio ou maior que 20 MB.");
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return { id: crypto.randomUUID(), owner, name: file.name, type: file.type || "application/octet-stream", size: file.size,
    sha256: Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join(""), blob: file };
}
const urls = new Map<string, string>();
export async function attachmentUrl(owner: string): Promise<string | null> {
  const attachment = await database.attachments.where("owner").equals(owner).first();
  if (!attachment) return null;
  const cached = urls.get(attachment.id);
  if (cached) return cached;
  const url = URL.createObjectURL(attachment.blob);
  urls.set(attachment.id, url);
  return url;
}
export function releaseAttachmentUrls() {
  urls.forEach(url => URL.revokeObjectURL(url)); urls.clear();
}
export function downloadStoredFile(file: { blob?: Blob; name: string }) {
  if (!file.blob) throw new Error("O cenário legado contém apenas os metadados deste anexo.");
  const url = URL.createObjectURL(file.blob);
  const link = document.createElement("a"); link.href = url; link.download = file.name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
