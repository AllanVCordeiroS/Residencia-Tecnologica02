"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";

import { DATA_CHANGED } from "@/storage/database";

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: 1,
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

/**
 * O cliente não é criado em escopo de módulo, evitando compartilhar cache
 * entre requisições de renderização no servidor.
 */
export default function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);
  useEffect(() => {
    const related: Record<string, string[]> = {
      Unidades: ["units", "registration", "documents", "tasks", "licenses", "occurrences", "finance"],
      Documentos: ["documents", "licenses", "units"], Licenças: ["licenses", "units", "documents"],
      Tarefas: ["tasks", "operations", "units"], Operacional: ["occurrences", "tasks", "operations", "units"],
      Financeiro: ["finance"], Usuários: ["users", "units", "tasks", "licenses", "documents", "occurrences"],
      Configurações: ["settings", "finance", "users"], Notificações: ["notifications"],
    };
    const update = (event: Event) => {
      const moduleName = (event as Event & { module?: string }).module;
      const domains = moduleName ? [...(related[moduleName] ?? []), "dashboard", "reports", "audit", "notifications"] : null;
      void queryClient.invalidateQueries({ predicate: query => !query.queryKey.includes("session") && (!domains || query.queryKey.some(key => typeof key === "string" && domains.includes(key))) });
    };
    window.addEventListener(DATA_CHANGED, update);
    return () => window.removeEventListener(DATA_CHANGED, update);
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
