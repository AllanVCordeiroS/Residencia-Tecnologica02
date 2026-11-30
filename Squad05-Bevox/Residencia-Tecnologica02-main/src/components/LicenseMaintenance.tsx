"use client";
import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { updateLicenseDemo, deleteLicenseDemo } from "@/services/licenses";
import type { License } from "@/types/license";
export default function LicenseMaintenance({ license }: { license: License }) {
  const [confirm, setConfirm] = useState(false);
  const update = useMutation({ mutationFn: (data: Parameters<typeof updateLicenseDemo>[1]) => updateLicenseDemo(license.id, data) });
  const remove = useMutation({ mutationFn: () => deleteLicenseDemo(license.id) });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const values = new FormData(event.currentTarget);
    update.mutate({ numeroDocumento: String(values.get("numero")), orgaoEmissor: String(values.get("orgao")), dataVencimento: String(values.get("vencimento")), observacoes: String(values.get("observacoes")) });
  }
  return <details className="mt-5 rounded-xl border border-line p-4"><summary className="cursor-pointer font-semibold">Editar ou renovar licença</summary><form onSubmit={submit} className="mt-4 grid gap-3 text-sm">
    <label>Número<input name="numero" defaultValue={license.numeroDocumento} required className="block w-full rounded border border-line bg-surface-raised p-2" /></label>
    <label>Órgão emissor<input name="orgao" defaultValue={license.orgaoEmissor} required minLength={3} className="block w-full rounded border border-line bg-surface-raised p-2" /></label>
    <label>Vencimento<input name="vencimento" type="date" defaultValue={license.dataVencimento} required className="block w-full rounded border border-line bg-surface-raised p-2" /></label>
    <label>Observações<textarea name="observacoes" maxLength={500} defaultValue={license.observacoes} className="block w-full rounded border border-line bg-surface-raised p-2" /></label>
    <button disabled={update.isPending} className="rounded bg-blue-600 p-2 text-white">Salvar licença</button>
  </form>{update.isSuccess && <p role="status" className="mt-2 text-sm">Licença atualizada.</p>}{(update.isError || remove.isError) && <p role="alert">{update.error?.message ?? remove.error?.message}</p>}
    <button className="mt-4 text-sm text-red-600" onClick={() => setConfirm(true)}>Excluir licença</button>{confirm && <div className="mt-3 text-sm"><p>Excluir este registro local? O documento vinculado será preservado.</p><button disabled={remove.isPending} className="mr-4 text-red-600" onClick={() => remove.mutate()}>Confirmar exclusão</button><button onClick={() => setConfirm(false)}>Cancelar</button></div>}
  </details>;
}
