"use client";
import { useQuery, useMutation } from "@tanstack/react-query";
import { getAlerts, setAlertState } from "@/services/notifications";
import Link from "next/link";
export default function NotificationsCenter() {
  const query = useQuery({ queryKey: ["notifications"], queryFn: getAlerts });
  const mutation = useMutation({ mutationFn: ({ id, dismissed }: { id: string; dismissed: boolean }) => setAlertState(id, true, dismissed) });
  return <section className="space-y-4 p-6"><h1 className="text-2xl font-bold">Notificações</h1><Link href="/configuracoes/notificacoes" className="text-blue-600 underline">Preferências de notificação</Link>
    {(query.isError || mutation.isError) && <p role="alert">Não foi possível acessar as notificações. Tente novamente.</p>}
    {query.isPending && <p role="status">Carregando alertas...</p>}
    {query.data?.length === 0 && <p>Nenhum alerta no momento.</p>}
    {query.data?.map(alert => <article key={alert.id} className={`rounded-xl border border-line bg-surface-raised p-4 ${alert.read ? "opacity-70" : ""}`}><h2 className="font-semibold">{alert.titulo}</h2><p className="text-sm">{alert.descricao}</p><div className="mt-3 flex gap-4 text-sm text-blue-600"><button disabled={mutation.isPending || alert.read} onClick={() => mutation.mutate({ id: alert.id, dismissed: false })}>{alert.read ? "Lida" : "Marcar como lida"}</button><button disabled={mutation.isPending} onClick={() => mutation.mutate({ id: alert.id, dismissed: true })}>Descartar</button></div></article>)}
  </section>;
}
