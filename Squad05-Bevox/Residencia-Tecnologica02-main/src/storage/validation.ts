import { z } from "zod";
import { usuarioSchema } from "@/schemas/user";
import { unidadeOperacionalSchema } from "@/schemas/entities";
import { legalDocumentSchema } from "@/schemas/document";
import { financeEntrySchema } from "@/schemas/finance";
import { occurrenceKinds, occurrenceSeverities } from "@/schemas/occurrence";

const file = z.object({ name: z.string(), size: z.number().nonnegative().max(20 * 1024 * 1024), type: z.string(), blob: z.instanceof(Blob).optional() }).superRefine((value, context) => {
  if (value.blob && value.blob.size !== value.size) context.addIssue({ code: "custom", message: "Tamanho do anexo divergente.", path: ["size"] });
  if (value.blob?.type && value.type && value.blob.type !== value.type) context.addIssue({ code: "custom", message: "Tipo do anexo divergente.", path: ["type"] });
});
export const taskRecordSchema = z.object({ kind: z.enum(["general", "routine"]).optional(), id: z.number().int().positive(), title: z.string().min(1), description: z.string(), unit: z.string(), owner: z.string(), initials: z.string(), category: z.string(),
  priority: z.enum(["Alta", "Urgente", "Média", "Normal", "Baixa", "Concluída"]), startDate: z.string(), dueDate: z.string(), due: z.string(),
  status: z.enum(["A fazer", "Em andamento", "Em revisão", "Concluída"]), progress: z.number().min(0).max(100),
  subtasks: z.array(z.object({ id: z.string(), title: z.string(), done: z.boolean() })), checklist: z.array(z.object({ id: z.string(), text: z.string(), done: z.boolean() })),
  attachments: z.array(file), createdBy: z.string(), createdAt: z.string(), isNew: z.boolean().optional(), late: z.boolean().optional(), dueToday: z.boolean().optional() });
export const occurrenceRecordSchema = z.object({ id: z.string().min(1), protocol: z.string().regex(/^OC-\d+$/), kind: z.enum(occurrenceKinds), category: z.string(), unitId: z.string(), unitName: z.string(), severity: z.enum(occurrenceSeverities),
  title: z.string().min(1), description: z.string(), eventDate: z.string(), eventTime: z.string(), registeredAt: z.string(), owner: z.string(), driver: z.string(), team: z.string(), resolutionDeadline: z.string(), priority: z.enum(occurrenceSeverities),
  status: z.enum(["Em Análise", "Aguardando Glosa", "Resolvida", "Em Oficina", "Apuração"]), observations: z.string(), attachments: z.array(file), images: z.array(file), linkedTaskId: z.number().int().positive().optional(), demonstrative: z.literal(true) });
export const unitRecordSchema = unidadeOperacionalSchema.extend({ ativa: z.boolean().optional() }).passthrough();
export const licenseRecordSchema = z.object({ id: z.string(), tipoLicenca: z.string(), numeroDocumento: z.string(), unidade: z.string(), unidadeNome: z.string(), unidadeTipo: z.string(), orgaoEmissor: z.string(), responsavel: z.string(), responsavelNome: z.string(),
  dataEmissao: z.string(), dataVencimento: z.string(), inicioRenovacao: z.string(), renovacaoEmAndamento: z.boolean(), protocoloRenovacao: z.string(), alerta60: z.boolean(), alerta30: z.boolean(), alerta15: z.boolean(), bloqueioCautelar: z.boolean(), observacoes: z.string(), vinculo: z.enum(["existente", "upload"]), documentoId: z.string(), arquivo: z.instanceof(Blob).optional() });
export const recordSchemas = { users: usuarioSchema, units: unitRecordSchema, documents: legalDocumentSchema, tasks: taskRecordSchema, occurrences: occurrenceRecordSchema,
  licenses: licenseRecordSchema, finance: financeEntrySchema.extend({ id: z.string(), unidadeNome: z.string(), demonstrativo: z.boolean(), arquivo: z.instanceof(Blob).optional() }) };
