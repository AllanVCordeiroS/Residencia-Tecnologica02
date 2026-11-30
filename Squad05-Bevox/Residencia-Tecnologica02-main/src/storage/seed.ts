import Dexie from 'dexie';
import { unidadesOperacionaisDemo, empresaDemo } from '@/data/mockData';
import { USUARIOS_MOCK } from '@/lib/usuarios-mock';
import { mockDocuments } from '@/data/mockDocuments';
import { mockTasks } from '@/data/mockTasks';
import { mockOccurrences } from '@/data/mockOccurrences';
import type { License } from '@/types/license';
import type { FinanceEntry } from '@/types/finance';
import { database } from '@/storage/database';
import { attachmentRecord } from '@/storage/attachments';
import { demoPdf } from '@/storage/demo-pdf';
import { expandScenario } from '@/storage/scenario';
import { createDemoHistory, HISTORY_KEY } from '@/storage/history';
export const SEED_VERSION = 2;
const base = { unidade: '', responsavel: '', observacoes: '', vinculo: 'existente' as const, documentoId: '', dataEmissao: '', inicioRenovacao: '', renovacaoEmAndamento: false, protocoloRenovacao: '', alerta60: true, alerta30: true, alerta15: true, bloqueioCautelar: false };
// Os mesmos seis registros demonstrativos que já constavam na listagem.
export const licenseSeed: License[] = [
  { ...base, id: 'license-1', tipoLicenca: 'Alvará de Funcionamento', numeroDocumento: '2025-43112', unidadeNome: 'Unidade Paulista', unidadeTipo: 'Filial', orgaoEmissor: 'Prefeitura Municipal', responsavelNome: 'Ana Souza', dataVencimento: '2026-10-20' },
  { ...base, id: 'license-2', tipoLicenca: 'Licença Ambiental', numeroDocumento: '000781/2026', unidadeNome: 'Unidade Jaboatão', unidadeTipo: 'Filial', orgaoEmissor: 'CETESB', responsavelNome: 'Pedro Lima', dataVencimento: '2026-10-12' },
  { ...base, id: 'license-3', tipoLicenca: 'Licença Sanitária', numeroDocumento: '4532/2025', unidadeNome: 'Matriz – Recife', unidadeTipo: 'Matriz', orgaoEmissor: 'Vigilância Sanitária', responsavelNome: 'Carlos Eduardo', dataVencimento: '2027-03-15' },
  { ...base, id: 'license-4', tipoLicenca: 'AVCB Bombeiros', numeroDocumento: '7781/2025', unidadeNome: 'Unidade Caruaru', unidadeTipo: 'Filial', orgaoEmissor: 'Corpo de Bombeiros', responsavelNome: 'Larissa Almeida', dataVencimento: '2026-11-05' },
  { ...base, id: 'license-5', tipoLicenca: 'ANTT / Frota de Distribuição', numeroDocumento: '556/2024', unidadeNome: 'Unidade Jaboatão', unidadeTipo: 'Filial', orgaoEmissor: 'ANTT', responsavelNome: 'Mariana Costa', dataVencimento: '' },
  { ...base, id: 'license-6', tipoLicenca: 'Alvará de Funcionamento', numeroDocumento: '2025-7761', unidadeNome: 'Unidade Salvador', unidadeTipo: 'Filial', orgaoEmissor: 'Prefeitura Municipal', responsavelNome: 'Felipe Rocha', dataVencimento: '2026-09-28' },
];


const seed: [string, string, string, number, string, string, string, string, "Receita" | "Despesa", "Pendente" | "Realizado"][] = [
  ["1", "Ambev Brasil", "Compra de Chopp & Bebidas NF-e #90214", 24800, "uo1", "Matriz - Recife", "Estoque e Mercadorias", "2026-10-24", "Despesa", "Pendente"],
  ["2", "Copergás PE", "Gás Industrial & Caldeiras", 3420, "uo3", "CDD Jaboatão", "Infraestrutura", "2026-10-21", "Despesa", "Pendente"],
  ["3", "Transportadora Rapidão Cometa", "Frete e Distribuição Regional Lote 14", 6150, "uo4", "Filial Olinda", "Logística", "2026-10-28", "Despesa", "Pendente"],
  ["4", "Distribuidora Petrobras", "Combustível · Abastecimento Frota de Caminhões", 8900, "uo2", "Paulista", "Logística", "2026-11-02", "Despesa", "Pendente"],
  ["5", "Enel Distribuição Energia", "Fatura de Energia Elétrica Matriz", 5730, "uo5", "Cabo", "Infraestrutura", "2026-11-05", "Despesa", "Pendente"],
  ["6", "Cliente X", "Venda de bebidas - Cliente X", 12500, "uo1", "Matriz - Recife", "Vendas", "2026-10-26", "Receita", "Realizado"],
  ["7", "Fornecedor de bebidas", "Fornecedor de bebidas", 8500, "uo2", "Paulista", "Estoque e Mercadorias", "2026-10-25", "Despesa", "Realizado"],
];
export const financeSeed: FinanceEntry[] = seed.map(([id, contraparte, descricao, valor, unidade, unidadeNome, categoria, date, tipo, status]) => ({
  id, contraparte, descricao, valor, unidade, unidadeNome, categoria,
  dataLancamento: date, dataVencimento: date, tipo, status,
  formaPagamento: "Não informado", subcategoria: "", observacao: "", demonstrativo: true,
}));


const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[–—-]/g, ' ').replace(/\bunidade\b/g, '').replace(/\s+/g, ' ').trim();
export async function seedStorage() {
  const units = unidadesOperacionaisDemo.map(unit => ({ ...unit, ativa: unit.id !== 'uo6' }));
  const unitFor = (name: string) => units.find(unit => normalize(unit.nome) === normalize(name));
  const today = new Date().toLocaleDateString('sv-SE');
  const scenario = expandScenario({ units, users: USUARIOS_MOCK.map(user => ({ ...user, unidadeId: unitFor(user.unidade)?.id })),
    documents: mockDocuments.map(doc => ({ ...doc, unitId: unitFor(doc.unit)?.id, fileUrl: undefined })), licenses: licenseSeed,
    tasks: mockTasks.map(task => ({ ...task, dueDate: task.dueDate || (task.due === 'Hoje' ? today : task.due.split('/').reverse().join('-')) })), occurrences: mockOccurrences, finance: financeSeed }, today);
  await database.units.bulkPut(scenario.units);
  await database.users.bulkPut(scenario.users);
  await database.documents.bulkPut(scenario.documents);
  await database.licenses.bulkPut(scenario.licenses);
  await database.tasks.bulkPut(scenario.tasks);
  await database.occurrences.bulkPut(scenario.occurrences);
  await database.finance.bulkPut(scenario.finance);
  await database.settings.put({ id: HISTORY_KEY, value: createDemoHistory(today, { documentos: scenario.documents.length, tarefas: scenario.tasks.filter(task => task.status === 'Em andamento').length, licencas: scenario.licenses.filter(license => license.dataVencimento >= today).length, unidades: activeCount(scenario.units), totalUnits: scenario.units.length }) });
  await database.settings.put({ id: 'empresa', value: empresaDemo });
  await database.tasks.update(1, { checklist: [{ id: 'seed-check-1', text: 'Conferir a vigência e os documentos necessários', done: false }], subtasks: [{ id: 'seed-step-1', title: 'Solicitar renovação ao responsável', done: false }] });
  // Valid PDF samples explicitly marked as fictional, without legal validity.
  for (const doc of scenario.documents) {
    const file = demoPdf(doc.title);
    await database.attachments.put(await Dexie.waitFor(attachmentRecord('document:' + doc.id, file)));
    await database.documents.update(doc.id, { fileType: 'PDF', fileSize: `${file.size} bytes` });
  }
  await database.meta.put({ id: 'seed', value: SEED_VERSION });
}
const activeCount = (units: { ativa?: boolean }[]) => units.filter(unit => unit.ativa !== false).length;
