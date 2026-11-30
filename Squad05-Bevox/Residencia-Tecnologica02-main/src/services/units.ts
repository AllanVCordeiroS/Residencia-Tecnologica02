import { database } from "@/storage/database";
import { list, mutate } from "@/storage/repositories/records";
import type { OperationalUnit, UnitFormValues } from "@/types/unit";
import { digitsOnly, unitSchema } from "@/schemas/unit";
import { getUsers } from "@/services/users";
import { getDocuments } from "@/services/documents";
import { getTasks } from "@/services/tasks";
import { mesmaIdentidade, verificarExclusaoUnidade } from "@/services/unitRules";
import { getLicenses, getLicenseStatus, getUnitLicenseRestriction } from "@/services/licenses";

export type { OperationalUnit } from "@/types/unit";

/** The persisted unit catalog with current compliance counters derived from records. */
export async function getOperationalUnits(): Promise<OperationalUnit[]> {
  const [units, documents, tasks, licenses] = await Promise.all([list(database.units), getDocuments(), getTasks(), getLicenses()]);
  return units.map(unit => {
    const documentosPendentes = documents.filter(doc => (doc.unitId === unit.id || mesmaIdentidade(doc.unit, unit)) && doc.status !== "Aprovado").length;
    const tarefasAtrasadas = tasks.filter(task => mesmaIdentidade(task.unit, unit) && task.late).length;
    const licencasVencendo = licenses.filter(license => (license.unidade === unit.id || mesmaIdentidade(license.unidadeNome, unit)) && ["A vencer", "Vencida"].includes(getLicenseStatus(license))).length;
    return { ...unit, documentosPendentes, tarefasAtrasadas, licencasVencendo, situacao: (tarefasAtrasadas + licencasVencendo > 1 ? "Crítica" : documentosPendentes + tarefasAtrasadas + licencasVencendo > 0 ? "Atenção" : "Regular") as OperationalUnit["situacao"] };
  });
}

async function findUnit(id: string) {
  const unit = (await getOperationalUnits()).find((item) => item.id === id);
  if (!unit) throw new Error("Unidade não encontrada.");
  return unit;
}

/** Validates business rules before committing to the local database. */
export async function saveUnitDemo(input: UnitFormValues, id?: string): Promise<OperationalUnit> {
  const values = unitSchema.parse(input);
  const unitsDemo = await getOperationalUnits();
  const previous = id ? await findUnit(id) : undefined;
  if (previous && previous.ativa !== false) {
    const restriction = await getUnitLicenseRestriction(previous.id);
    if (restriction.blocked) throw new Error(restriction.mensagem ?? "Unidade com bloqueio cautelar operacional.");
  }
  const users = await getUsers();
  const owner = users.find((user) => user.id === values.responsavelId);
  if (!owner) throw new Error("Selecione um responsável existente.");
  if (unitsDemo.some((unit) => unit.id !== id && (digitsOnly(unit.cnpj) === digitsOnly(values.cnpj) || unit.identificadorOperacional?.toLowerCase() === values.identificadorOperacional.toLowerCase() || unit.nome.trim().toLowerCase() === values.nome.toLowerCase()))) throw new Error("Já existe uma unidade com este CNPJ, identificador ou nome.");
  // Os vínculos legados de documentos e tarefas utilizam nome. Renomear um registro
  // referenciado os deixaria órfãos; preservamos a identidade até existir vínculo por ID.
  if (previous && previous.nome !== values.nome) {
    const [documents, tasks, licenses] = await Promise.all([getDocuments(), getTasks(), getLicenses()]);
    if (documents.some((item) => mesmaIdentidade(item.unit, previous)) || tasks.some((item) => mesmaIdentidade(item.unit, previous)) || licenses.some((item) => item.unidade === previous.id || mesmaIdentidade(item.unidadeNome, previous)) || previous.documentosPendentes || previous.tarefasAtrasadas || previous.licencasVencendo) throw new Error("Esta unidade possui vínculos. Preserve o nome para manter documentos, tarefas e licenças associados.");
  }
  const unit: OperationalUnit = {
    ...(previous ?? { id: globalThis.crypto.randomUUID(), createdAt: new Date().toISOString(), tipo: "Filial", funcionarios: 0, documentosPendentes: 0, tarefasAtrasadas: 0, licencasVencendo: 0, situacao: "Regular", ativa: true }),
    ...values, subtipo: values.formatoOperacional, cidade: `${values.municipio}/${values.uf}`, responsavel: owner.nome,
  };
  await mutate("Unidades", "Salvar", unit.id, async () => { await database.units.put(unit); });
  return structuredClone(unit);
}

export async function toggleUnitDemo(id: string): Promise<void> {
  const unit = await findUnit(id);
  if (unit.ativa === false) {
    const restriction = await getUnitLicenseRestriction(id);
    if (restriction.blocked) throw new Error(restriction.mensagem ?? "Ativação impedida por bloqueio cautelar.");
  }
  await mutate("Unidades", "Alterar status", id, async () => { await database.units.update(id, { ativa: unit.ativa === false }); });
}

export async function deleteUnitDemo(id: string): Promise<void> {
  const [documents, tasks, licenses] = await Promise.all([getDocuments(), getTasks(), getLicenses()]);
  const unit = await findUnit(id);
  const result = verificarExclusaoUnidade(unit, documents, tasks);
  if (!result.permitido) throw new Error(result.mensagem ?? "Exclusão bloqueada.");
  if (licenses.some((item) => item.unidade === id || mesmaIdentidade(item.unidadeNome, unit))) throw new Error("Unidade com licenças vinculadas. Desative para preservar o histórico.");
  await mutate("Unidades", "Excluir", id, async () => {
    if (await database.users.where("unidadeId").equals(id).count() || await database.occurrences.where("unitId").equals(id).count() || await database.finance.where("unidade").equals(id).count()) throw new Error("Unidade com usuários, ocorrências ou lançamentos vinculados.");
    await database.units.delete(id);
  });
}
