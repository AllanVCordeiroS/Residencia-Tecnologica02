import { database } from "@/storage/database";
import { list, mutate } from "@/storage/repositories/records";
import { z } from "zod";
import { licenseSchema, localDate } from '@/schemas/license';
import type { LicenseFormValues } from '@/schemas/license';
import type { License, LicenseStatus, UnitLicenseRestriction } from '@/types/license';
import { getOperationalUnits } from '@/services/units';
import { getUsers } from '@/services/users';
import { getDocuments, setDocumentDeletionGuard } from '@/services/documents';

export function daysUntilExpiration(value: string, today = localDate()) {
  return Math.round((Date.parse(value + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000);
}
setDocumentDeletionGuard(async id => !(await getLicenses()).some(record => record.documentoId === String(id)));
export function getLicenseStatus(license: Pick<License, 'dataEmissao' | 'dataVencimento'>, today = localDate()): LicenseStatus {
  if (license.dataEmissao && license.dataEmissao > today) return 'Ainda não vigente';
  if (!license.dataVencimento) return 'Vigência não informada';
  const days = daysUntilExpiration(license.dataVencimento, today);
  return days < 0 ? 'Vencida' : days <= 60 ? 'A vencer' : 'Regular';
}
export function isLicenseRestricted(license: License, today = localDate()) {
  const renewal = license.renovacaoEmAndamento && license.protocoloRenovacao.trim() && license.inicioRenovacao && license.inicioRenovacao <= today;
  return Boolean(license.bloqueioCautelar && license.dataVencimento && license.dataVencimento < today && !renewal);
}
export function getLicenseAlerts(license: License, today = localDate()) {
  if (!license.dataVencimento) return [];
  const days = daysUntilExpiration(license.dataVencimento, today);
  return ([60, 30, 15] as const).filter(day => license[`alerta${day}`] && days >= 0 && days <= day);
}
/** Dados e arquivos mantidos somente na sessão; sem backend ou envio de notificações. */
export async function getLicenses(): Promise<License[]> { return list(database.licenses); }

export async function createLicense(input: LicenseFormValues): Promise<License> {
  const values = licenseSchema.parse(input);
  const [units, users, documents] = await Promise.all([getOperationalUnits(), getUsers(), getDocuments()]);
  const unit = units.find(item => item.id === values.unidade);
  const user = users.find(item => item.id === values.responsavel);
  if (!unit || !user) throw new Error('Unidade ou responsável não está mais disponível. Atualize a seleção.');
  if (values.vinculo === 'existente' && !documents.some(item => String(item.id) === values.documentoId)) throw new Error('Documento não está mais disponível.');
  const record: License = { ...values, arquivo: values.vinculo === 'upload' ? values.arquivo : undefined, documentoId: values.vinculo === 'existente' ? values.documentoId : '', id: crypto.randomUUID(), unidadeNome: unit.nome, unidadeTipo: unit.tipo, responsavelNome: user.nome };
  await mutate("Licenças", "Cadastrar", record.id, async () => { await database.licenses.add(record); });
  return { ...record };
}

export async function updateLicenseDemo(id: string, input: { numeroDocumento: string; orgaoEmissor: string; dataVencimento: string; observacoes: string }): Promise<void> {
  const patch = z.object({ numeroDocumento: z.string().trim().min(1), orgaoEmissor: z.string().trim().min(3), dataVencimento: z.iso.date(), observacoes: z.string().max(500) }).parse(input);
  await mutate("Licenças", "Editar ou renovar", id, async () => {
    const current = await database.licenses.get(id);
    if (!current) throw new Error("Licença não encontrada.");
    if (current.dataEmissao && patch.dataVencimento < current.dataEmissao) throw new Error("Vencimento anterior à emissão.");
    await database.licenses.update(id, { ...patch, ...(patch.dataVencimento !== current.dataVencimento ? { renovacaoEmAndamento: false, protocoloRenovacao: "", inicioRenovacao: "" } : {}) });
  });
}
export async function deleteLicenseDemo(id: string): Promise<void> {
  await mutate("Licenças", "Excluir", id, async () => { if (!await database.licenses.get(id)) throw new Error("Licença não encontrada."); await database.licenses.delete(id); });
}

const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[–—-]/g, ' ').replace(/\bunidade\b/g, '').replace(/\s+/g, ' ').trim();
/** Integração para operações locais, como ativação de unidade. Não bloqueia faturamento em backend. */
export async function getUnitLicenseRestriction(unitIdOrName: string): Promise<UnitLicenseRestriction> {
  const units = await getOperationalUnits();
  const unit = units.find(item => item.id === unitIdOrName || normalize(item.nome) === normalize(unitIdOrName));
  const licenses = (await getLicenses()).filter(item => (item.unidade === unitIdOrName || (unit && item.unidade === unit.id) || normalize(item.unidadeNome) === normalize(unit?.nome ?? unitIdOrName)) && isLicenseRestricted(item));
  const blocked = licenses.length > 0;
  return { blocked, permitido: !blocked, licenses, mensagem: blocked ? `Ativação impedida: ${licenses.map(item => `${item.tipoLicenca} (${item.numeroDocumento})`).join(', ')} vencida(s), com bloqueio cautelar e sem protocolo de renovação em andamento.` : null };
}
