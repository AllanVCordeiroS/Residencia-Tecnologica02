import type { Task } from '@/types/task';
import type { OperationalUnit } from '@/types/unit';
import { dayOffset } from '@/storage/scenario';
export type RoutinePeriod = 'Hoje' | '7 dias' | '30 dias';
const periods: Record<RoutinePeriod, number> = { Hoje: 1, '7 dias': 7, '30 dias': 30 };
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[–—-]/g, ' ').replace(/\bunidade\b/g, '').replace(/\s+/g, ' ').trim();
export function routineMetrics(tasks: Task[], units: OperationalUnit[], selectedDate: string, period: RoutinePeriod) {
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(selectedDate);
  const from = validDate ? dayOffset(selectedDate, 1 - periods[period]) : '';
  const selected = tasks.filter(task => validDate && task.kind !== 'general' && task.dueDate >= from && task.dueDate <= selectedDate && units.some(unit => normalize(unit.nome) === normalize(task.unit)));
  const rows = units.map(unit => {
    const records = selected.filter(task => normalize(unit.nome) === normalize(task.unit));
    const completed = records.filter(task => task.status === 'Concluída').length;
    const overdue = records.filter(task => task.status !== 'Concluída' && task.dueDate < selectedDate).length;
    const inProgress = records.filter(task => task.dueDate >= selectedDate && ['Em andamento', 'Em revisão'].includes(task.status)).length;
    return { unitId: unit.id, name: unit.nome, planned: records.length, completed, overdue, inProgress, pending: records.length - completed - overdue - inProgress };
  });
  const totals = rows.reduce((sum, row) => ({ planned: sum.planned + row.planned, completed: sum.completed + row.completed, overdue: sum.overdue + row.overdue, inProgress: sum.inProgress + row.inProgress, pending: sum.pending + row.pending }), { planned: 0, completed: 0, overdue: 0, inProgress: 0, pending: 0 });
  return { rows, totals, tasks: selected, completionRate: totals.planned ? Math.round(totals.completed / totals.planned * 100) : 0 };
}
