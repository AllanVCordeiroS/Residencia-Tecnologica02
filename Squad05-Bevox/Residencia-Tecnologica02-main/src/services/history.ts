import { database } from '@/storage/database';
import { initializeStorage } from '@/storage/initialize';
import { demoHistorySchema, HISTORY_KEY } from '@/storage/history';
import { getOperationalUnits } from '@/services/units';
export async function getDemoHistory() {
  await initializeStorage();
  const stored = await database.settings.get(HISTORY_KEY);
  return stored ? demoHistorySchema.parse(stored.value) : null;
}
export async function getUnitHistory() {
  const [history, units] = await Promise.all([getDemoHistory(), getOperationalUnits()]);
  const today = new Date().toLocaleDateString('sv-SE');
  return [...(history?.monthly ?? []).filter(row => row.date < today.slice(0, 7) + '-01').map(row => ({ date: row.date, mes: row.date, ativas: row.unidades, inativas: row.inativas, pendencias: row.pendencias, novas: row.novas })),
    { date: today, mes: today, ativas: units.filter(unit => unit.ativa !== false).length, inativas: units.filter(unit => unit.ativa === false).length, pendencias: units.filter(unit => unit.situacao !== 'Regular').length, novas: units.filter(unit => unit.createdAt?.startsWith(today.slice(0, 7))).length }];
}
