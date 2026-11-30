"use client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getOccurrences, updateOccurrenceStatus } from "@/services/occurrences";
import { occurrenceQueryKeys } from "@/lib/occurrence-query-keys";
import type { Occurrence } from "@/types/occurrence";
export default function OccurrenceStatusControl({ id }: { id: string }) {
  const query = useQuery({ queryKey: occurrenceQueryKeys.list(), queryFn: getOccurrences });
  const current = query.data?.find(item => item.id === id);
  const update = useMutation({ mutationFn: (status: Occurrence["status"]) => updateOccurrenceStatus(id, status) });
  return <div className="mt-4"><label className="text-sm">Situação<select disabled={!current || update.isPending} value={current?.status ?? "Em Análise"} onChange={event => update.mutate(event.target.value as Occurrence["status"])} className="ml-3 rounded border border-line bg-surface-raised p-2">{["Em Análise", "Aguardando Glosa", "Resolvida", "Em Oficina", "Apuração"].map(status => <option key={status}>{status}</option>)}</select></label>{update.isError && <p role="alert">{update.error.message}</p>}</div>;
}
