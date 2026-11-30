import { empresaDemo, usuarioDemo } from "@/data/mockData";
import type { DashboardData } from "@/types";
import { getTasks } from "@/services/tasks";
import { getOperationalUnits } from "@/services/units";
import { getDocuments } from "@/services/documents";
import { getLicenses, getLicenseStatus } from "@/services/licenses";
import { getAlerts } from "@/services/notifications";
import { database } from "@/storage/database";
import { getPreferenceOwner } from "@/lib/preference-owner";
import { getDemoHistory } from "@/services/history";

export async function getDashboardData(): Promise<DashboardData> {
  const [tasks, units, documents, licenses, alerts] = await Promise.all([getTasks(), getOperationalUnits(), getDocuments(), getLicenses(), getAlerts()]);
  const user = await database.users.get(getPreferenceOwner());
  const history = await getDemoHistory();
  const company = await database.settings.get("bevox.settings.company");
  const companyName = company?.value && typeof company.value === "object" && "fantasia" in company.value && typeof company.value.fantasia === "string" ? company.value.fantasia : empresaDemo.nome;
  return {
    demonstrativo: true, dataReferencia: new Date().toLocaleDateString("sv-SE"),
    usuario: user ? { nome: user.nome, primeiroNome: user.nome.split(" ")[0], iniciais: user.nome.split(" ").slice(0, 2).map(word => word[0]).join(""), perfil: user.perfil } : usuarioDemo,
    empresa: { ...empresaDemo, nome: companyName },
    unidades: units.map(unit => ({ id: unit.id, nome: unit.nome, tipo: unit.tipo === "Matriz" ? "matriz" : "filial", ativa: unit.ativa !== false,
      documentos: documents.filter(doc => doc.unitId === unit.id || doc.unit === unit.nome).length })),
    resumo: { documentosPendentes: documents.filter(doc => doc.status !== "Aprovado").length, tarefasEmAndamento: tasks.filter(task => task.status === "Em andamento").length,
      tarefasAtrasadas: tasks.filter(task => task.late).length, licencasVigentes: licenses.filter(license => ["Regular", "A vencer"].includes(getLicenseStatus(license))).length,
      licencasVencendo: licenses.filter(license => getLicenseStatus(license) === "A vencer").length },
    historico: { semanal: (history?.daily ?? []).map(row => ({ ...row, rotulo: row.date })), mensal: (history?.monthly ?? []).map(row => ({ ...row, rotulo: row.date })) },
    tarefasRecentes: tasks.slice(-5).reverse().map(task => ({ id: String(task.id), titulo: task.title, unidade: task.unit, categoria: task.category,
      status: task.status === "Concluída" ? "concluida" : task.late ? "atrasada" : task.status === "A fazer" ? "pendente" : "andamento", prazo: task.dueDate, icone: "documento" })),
    alertas: alerts, ultimaSincronizacao: null,
  };
}
