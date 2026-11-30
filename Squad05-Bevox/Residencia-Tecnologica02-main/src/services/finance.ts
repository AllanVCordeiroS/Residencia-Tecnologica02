import { database } from "@/storage/database";
import { list, mutate } from "@/storage/repositories/records";
import { financeEntrySchema } from "@/schemas/finance";
import type { FinanceEntry, FinanceEntryFormValues } from "@/types/finance";
import { getOperationalUnits } from "@/services/units";

/** Snapshot isolado; sem banco, API ou persistência após recarregar. */
export async function getFinanceEntries(): Promise<FinanceEntry[]> {
  return list(database.finance);
}

export async function saveFinanceEntry(input: FinanceEntryFormValues & { arquivo?: File }, id?: string): Promise<FinanceEntry> {
  const values = financeEntrySchema.parse(input);
  if (input.arquivo && (input.arquivo.size > 10 * 1024 * 1024 || !/\.(pdf|jpe?g|png)$/i.test(input.arquivo.name))) throw new Error("Anexo inválido: use PDF, JPG ou PNG de até 10 MB.");
  const units = await getOperationalUnits();
  const unit = units.find((item) => item.id === values.unidade && item.ativa !== false);
  if (!unit) throw new Error("Selecione uma unidade ativa existente.");
  const entry: FinanceEntry = { ...values, arquivo: input.arquivo, id: id ?? globalThis.crypto.randomUUID(), unidadeNome: unit.nome, demonstrativo: false };
  await mutate("Financeiro", id ? "Editar" : "Cadastrar", entry.id, async () => {
    if (id && !await database.finance.get(id)) throw new Error("Lançamento não encontrado.");
    await database.finance.put(entry);
  });
  return structuredClone(entry);
}
export async function deleteFinanceEntry(id: string) {
  await mutate("Financeiro", "Excluir", id, async () => { if (!await database.finance.get(id)) throw new Error("Lançamento não encontrado."); await database.finance.delete(id); });
}
