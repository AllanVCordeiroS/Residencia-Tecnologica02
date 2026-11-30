"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { database } from "@/storage/database";
import { initializeStorage } from "@/storage/initialize";
import { SEED_VERSION } from "@/storage/seed";
import { exportBackup, validateBackup, importBackup, restoreDemo } from "@/storage/backup";

export default function DemoEnvironment() {
  const version = useQuery({ queryKey: ["settings", "demo-version"], queryFn: async () => { await initializeStorage(); return (await database.meta.get("seed"))?.value ?? 1; } });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState<File | "restore" | null>(null);
  async function run(work: () => Promise<void>, success: string, clearPending = true) {
    setBusy(true); setMessage("");
    try { await work(); setMessage(success); if (clearPending) setPending(null); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Falha no armazenamento local."); }
    finally { setBusy(false); }
  }
  async function download() {
    const blob = await exportBackup(); const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "bevox-demo-backup.json"; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section className="space-y-5 rounded-2xl border border-line bg-surface-raised p-6">
    <h1 className="text-xl font-bold">Ambiente de demonstração</h1>
    <p className="text-sm text-foreground-muted">Cenário instalado: v{version.data ?? "…"} · disponível: v{SEED_VERSION}. {version.data !== undefined && version.data < SEED_VERSION ? "Seus dados foram preservados. Exporte um backup e confirme Restaurar demonstração para carregar o cenário expandido." : "Cenário expandido com históricos fictícios persistidos."}</p>
    <p className="text-sm text-foreground-muted">Dados fictícios salvos neste navegador. O backup inclui registros, configurações e anexos. Limpar os dados do navegador pode apagar a demonstração; não há sincronização entre dispositivos.</p>
    <div className="flex flex-wrap gap-4 text-sm">
      <button disabled={busy} onClick={() => void run(download, "Backup exportado.")} className="rounded-lg bg-blue-600 px-4 py-2 text-white">Exportar backup JSON</button>
      <label className="cursor-pointer rounded-lg border border-line px-4 py-2">Importar backup<input type="file" accept="application/json,.json" disabled={busy} className="sr-only" onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void run(async () => { await validateBackup(file); setPending(file); }, "Backup validado. Confirme a substituição abaixo.", false); }} /></label>
      <button disabled={busy} onClick={() => setPending("restore")} className="rounded-lg border border-red-300 px-4 py-2 text-red-600">Restaurar demonstração</button>
    </div>
    {pending && <div role="alertdialog" aria-label="Confirmar substituição dos dados" className="space-y-3 rounded-xl border border-amber-300 p-4"><p>Todos os registros e anexos locais serão substituídos pelo {pending === "restore" ? "cenário fictício inicial" : "backup selecionado"}. Exporte um backup antes de continuar.</p><div className="flex gap-4"><button disabled={busy} onClick={() => void run(() => pending === "restore" ? restoreDemo() : importBackup(pending), "Dados substituídos com sucesso.")} className="rounded-lg bg-red-600 px-4 py-2 text-white">Confirmar substituição</button><button disabled={busy} onClick={() => setPending(null)}>Cancelar</button></div></div>}
    {busy && <p role="status">Processando dados locais...</p>}
    {message && <p role="status" className="text-sm">{message}</p>}
  </section>;
}
