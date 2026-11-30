import type { OperationalUnit } from '@/types/unit';
import type { Usuario } from '@/types/usuarios';
import type { LegalDocument } from '@/types/document';
import type { License } from '@/types/license';
import type { Task } from '@/types/task';
import type { Occurrence } from '@/types/occurrence';
import type { FinanceEntry } from '@/types/finance';
import { PERMISSOES_POR_PERFIL } from '@/lib/usuarios-mock';

export function dayOffset(anchor: string, days: number) {
  const date = new Date(anchor + 'T12:00:00Z'); date.setUTCDate(date.getUTCDate() + days); return date.toISOString().slice(0, 10);
}
export function monthOffset(anchor: string, months: number) {
  const date = new Date(anchor + 'T12:00:00Z'); date.setUTCDate(1); date.setUTCMonth(date.getUTCMonth() + months); return date.toISOString().slice(0, 10);
}
type Scenario = { units: OperationalUnit[]; users: Usuario[]; documents: LegalDocument[]; licenses: License[]; tasks: Task[]; occurrences: Occurrence[]; finance: FinanceEntry[] };
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[–—-]/g, ' ').replace(/\bunidade\b/g, '').replace(/\s+/g, ' ').trim();

/** Pure deterministic generation: dates are anchored once when the seed is committed. */
export function expandScenario(base: Scenario, anchor: string): Scenario {
  const units = structuredClone(base.units);
  const active = units.filter(unit => unit.ativa !== false);
  const userFor = (index: number) => base.users[index % base.users.length];
  const users: Usuario[] = [...structuredClone(base.users), ...Array.from({ length: 30 - base.users.length }, (_, i) => {
    const unit = active[i % active.length];
    return { id: `demo-user-${String(i + 9).padStart(2, '0')}`, nome: `Colaborador Fictício ${String(i + 9).padStart(2, '0')}`, email: `colaborador${i + 9}@bevox.example`, cargo: 'Analista demonstrativo', perfil: 'Colaborador' as const,
      unidade: unit.nome, unidadeId: unit.id, status: i % 7 === 0 ? 'inativo' as const : 'ativo' as const, ultimoAcesso: null, avatarTone: 'blue' as const,
      permissoes: structuredClone(PERMISSOES_POR_PERFIL.Colaborador), criadoEm: dayOffset(anchor, -120 + i), enviarConvite: false };
  })];
  const ownerFor = (name: string, index: number) => users.find(user => user.nome === name) ?? userFor(index);
  units.forEach((unit, i) => { const owner = ownerFor(unit.responsavel, i); unit.responsavelId = owner.id; unit.responsavel = owner.nome; });
  const documents: LegalDocument[] = base.documents.map((doc, i) => ({ ...doc, responsible: ownerFor(doc.responsible, i).nome }));
  const categories = [['Licenças e Alvarás', 28], ['Contratos', 24], ['Fiscais e Tributários', 20], ['Societários e Cadastrais', 18], ['Trabalhistas e Segurança', 16], ['Operacionais', 10], ['Financeiros', 8]] as const;
  let serial = 9;
  for (const [category, target] of categories) {
    const missing = target - documents.filter(doc => doc.category === category).length;
    for (let i = 0; i < missing; i++) {
      const id = serial++, unit = units[(id - 1) % units.length], owner = users[(id + 3) % users.length];
      documents.push({ id, title: `${category} — Registro fictício ${String(id).padStart(3, '0')}`, category, unit: unit.nome, unitId: unit.id, unitType: unit.tipo,
        responsible: owner.nome, dueDate: id < 13 ? dayOffset(anchor, 5 + id) : null, dueText: 'Sem vencimento', status: 'Aprovado', fileType: 'PDF', fileSize: '',
        createdAt: dayOffset(monthOffset(anchor, -(id % 12)), 2) + 'T12:00:00Z', updatedAt: anchor + 'T12:00:00Z', issuedAt: dayOffset(anchor, -300) });
    }
  }
  // Keep the eight original identities. Their outdated/invalid validity metadata is
  // normalized at explicit seed creation so status totals are semantically valid.
  documents.forEach((doc, i) => {
    doc.status = i < 98 ? 'Aprovado' : i < 106 ? 'Em análise' : i < 118 ? 'Pendente' : 'Vencido';
    doc.dueDate = i >= 118 ? dayOffset(anchor, -(i - 116)) : i < 5 ? dayOffset(anchor, 5 + i * 4) : i % 4 === 0 ? dayOffset(anchor, 90 + i) : null;
    doc.createdAt ??= dayOffset(anchor, -330 + i * 2) + 'T12:00:00Z'; doc.updatedAt ??= anchor + 'T12:00:00Z'; doc.issuedAt ??= dayOffset(anchor, -365);
  });
  const licenses: License[] = Array.from({ length: 25 }, (_, i) => {
    const original = base.licenses[i % base.licenses.length], unit = units[i % units.length], owner = ownerFor(original.responsavelNome, i);
    const doc = documents.filter(item => item.category === 'Licenças e Alvarás' && item.unitId === unit.id)[0] ?? documents.find(item => item.unitId === unit.id)!;
    return { ...original, id: i < base.licenses.length ? original.id : `license-demo-${i + 1}`, unidade: unit.id, unidadeNome: unit.nome, unidadeTipo: unit.tipo,
      responsavel: owner.id, responsavelNome: owner.nome, documentoId: String(doc.id), vinculo: 'existente', dataEmissao: dayOffset(anchor, -365),
      numeroDocumento: i < base.licenses.length ? original.numeroDocumento : `DEMO-${String(i + 1).padStart(4, '0')}`,
      dataVencimento: dayOffset(anchor, i < 18 ? 100 + i * 9 : i < 21 ? 10 + (i - 18) * 15 : -5 - (i - 21) * 8),
      renovacaoEmAndamento: i === 24, inicioRenovacao: i === 24 ? dayOffset(anchor, -3) : '', protocoloRenovacao: i === 24 ? 'REN-DEMO-0025' : '', bloqueioCautelar: false };
  });
  const tasks: Task[] = base.tasks.map((task, i) => {
    const unit = units.find(item => normalize(item.nome) === normalize(task.unit)) ?? active[i % active.length];
    const owner = ownerFor(task.owner, i);
    return { ...task, kind: 'general', unit: unit.nome, owner: owner.nome, initials: owner.nome.split(' ').slice(0, 2).map(word => word[0]).join('') };
  });
  for (let i = tasks.length; i < 60; i++) {
    const owner = users[i % users.length], unit = active[i % active.length], done = i % 4 === 0;
    tasks.push({ id: i + 1, kind: 'general', title: `Acompanhamento de conformidade ${i + 1}`, description: 'Atividade acadêmica fictícia de conformidade.', unit: unit.nome, owner: owner.nome, initials: owner.nome.slice(0, 2), category: 'Documentos', priority: i % 3 === 0 ? 'Alta' : 'Normal',
      dueDate: dayOffset(anchor, i % 28 - 12), due: '', startDate: dayOffset(anchor, -30), status: done ? 'Concluída' : i % 3 === 0 ? 'Em andamento' : 'A fazer', progress: done ? 100 : 0,
      checklist: [{ id: `general-check-${i}`, text: 'Verificar documentação', done }], subtasks: [], attachments: [], createdBy: 'Ricardo Silveira', createdAt: dayOffset(anchor, -30) + 'T12:00:00Z' });
  }
  const routines = ['Conferência de estoque', 'Inspeção de equipamentos', 'Verificação de frota', 'Conferência de recebimento', 'Controle de temperatura', 'Manutenção preventiva', 'Inspeção de segurança', 'Conferência de documentos'];
  for (let i = 0; i < 144; i++) {
    const unit = active[i % active.length], owner = users.filter(user => user.status === 'ativo')[i % users.filter(user => user.status === 'ativo').length];
    const daysAgo = i < 48 ? 0 : i < 96 ? 1 + i % 6 : 7 + i % 23;
    const done = i < 48 ? i < 35 : i % 5 < 3;
    const inProgress = i < 48 ? i >= 35 && i < 42 : i % 5 === 3;
    tasks.push({ id: 1001 + i, kind: 'routine', title: `${routines[i % routines.length]} — ${String(i + 1).padStart(3, '0')}`, description: 'Rotina operacional fictícia persistida.', unit: unit.nome, owner: owner.nome, initials: owner.nome.slice(0, 2), category: i % 8 === 5 ? 'Manutenção' : 'Operação', priority: i % 4 === 0 ? 'Alta' : 'Normal',
      dueDate: dayOffset(anchor, -daysAgo), due: '', startDate: dayOffset(anchor, -daysAgo - 1), status: done ? 'Concluída' : inProgress ? 'Em andamento' : 'A fazer', progress: done ? 100 : inProgress ? 50 : 0,
      checklist: [{ id: `routine-check-${i}`, text: 'Inspeção e registro', done }], subtasks: [], attachments: [], createdBy: 'Ricardo Silveira', createdAt: dayOffset(anchor, -daysAgo - 1) + 'T12:00:00Z' });
  }
  const occurrences: Occurrence[] = Array.from({ length: 24 }, (_, i) => {
    const original = base.occurrences[i % base.occurrences.length], unit = active[i % active.length], owner = ownerFor(original.owner, i);
    return { ...original, id: i < base.occurrences.length ? original.id : `occ-demo-${9900 + i}`, protocol: i < base.occurrences.length ? original.protocol : `OC-${9900 + i}`,
      unitId: unit.id, unitName: unit.nome, owner: owner.nome, eventDate: dayOffset(anchor, -(i % 24)), registeredAt: dayOffset(anchor, -(i % 24)) + 'T10:00:00Z', resolutionDeadline: dayOffset(anchor, 4 - i),
      status: i < 7 ? original.status === 'Resolvida' ? 'Em Análise' : original.status : 'Resolvida', attachments: [], images: [], linkedTaskId: 1001 + i };
  });
  const finance: FinanceEntry[] = [...base.finance.map(entry => ({ ...entry, unidadeNome: units.find(unit => unit.id === entry.unidade)?.nome ?? entry.unidadeNome })), ...Array.from({ length: 180 - base.finance.length }, (_, i) => {
    const unit = units[i % units.length], date = dayOffset(monthOffset(anchor, -(i % 12)), 1 + i % 26);
    return { ...base.finance[i % base.finance.length], id: `finance-demo-${i + 8}`, unidade: unit.id, unidadeNome: unit.nome, descricao: `Lançamento fictício ${i + 8}`, contraparte: `Contraparte fictícia ${1 + i % 20}`,
      valor: (35000 + (i * 71357) % 2500000) / 100, tipo: i % 3 === 0 ? 'Receita' as const : 'Despesa' as const, categoria: i % 3 === 0 ? 'Vendas' : ['Logística', 'Infraestrutura', 'Estoque e Mercadorias'][i % 3],
      dataLancamento: date > anchor ? anchor : date, dataVencimento: dayOffset(date > anchor ? anchor : date, 10), status: i % 11 === 0 ? 'Pendente' as const : 'Realizado' as const };
  })];
  return { units, users, documents, licenses, tasks, occurrences, finance };
}
