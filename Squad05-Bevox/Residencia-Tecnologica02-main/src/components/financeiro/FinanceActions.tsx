"use client";
import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import DocumentDialog from "@/components/documentos/DocumentDialog";
import type { FinanceEntry } from "@/types/finance";
import { saveFinanceEntry, deleteFinanceEntry } from "@/services/finance";
import { downloadStoredFile } from "@/storage/attachments";
export default function FinanceActions({ entry }: { entry: FinanceEntry }) {
  const [open, setOpen] = useState(false), [confirm, setConfirm] = useState(false);
  const save = useMutation({ mutationFn: (values: Parameters<typeof saveFinanceEntry>[0]) => saveFinanceEntry(values, entry.id), onSuccess: () => setOpen(false) });
  const remove = useMutation({ mutationFn: () => deleteFinanceEntry(entry.id), onSuccess: () => setOpen(false) });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const data = new FormData(event.currentTarget);
    save.mutate({ ...entry, descricao: String(data.get("descricao")), valor: Number(data.get("valor")), status: data.get("status") === "Realizado" ? "Realizado" : "Pendente", dataVencimento: String(data.get("vencimento")), categoria: String(data.get("categoria")) });
  }
  const input = "block w-full rounded border border-line bg-surface-raised p-2";
  return <><button onClick={() => setOpen(true)} className="text-xs text-blue-600 underline">Consultar / editar</button>{open && <DocumentDialog title="Lançamento financeiro" onClose={() => setOpen(false)}><form onSubmit={submit} className="space-y-3 text-sm">
    <label>Descrição<input name="descricao" defaultValue={entry.descricao} required className={input} /></label><label>Valor (R$)<input name="valor" type="number" min="0.01" step="0.01" defaultValue={entry.valor} required className={input} /></label>
    <label>Categoria<input name="categoria" defaultValue={entry.categoria} required className={input} /></label><label>Vencimento<input name="vencimento" type="date" defaultValue={entry.dataVencimento} required className={input} /></label>
    <label>Status<select name="status" defaultValue={entry.status} className={input}><option>Pendente</option><option>Realizado</option></select></label>
    <button disabled={save.isPending} className="rounded bg-blue-600 px-4 py-2 text-white">Salvar alterações</button>
  </form>{entry.arquivo && <button className="mt-4 text-blue-600 underline" onClick={() => downloadStoredFile({ name: entry.arquivo!.name, blob: entry.arquivo })}>Baixar anexo</button>}
    {(save.isError || remove.isError) && <p role="alert">{save.error?.message ?? remove.error?.message}</p>}
    <button className="mt-4 block text-red-600" onClick={() => setConfirm(true)}>Excluir lançamento</button>{confirm && <p>Confirmar exclusão? <button disabled={remove.isPending} onClick={() => remove.mutate()} className="mr-4 text-red-600">Excluir</button><button onClick={() => setConfirm(false)}>Cancelar</button></p>}
  </DocumentDialog>}</>;
}
