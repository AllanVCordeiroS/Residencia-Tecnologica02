import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { database } from './database';
import { initializeStorage } from './initialize';
import { exportBackup, validateBackup, importBackup, restoreDemo } from './backup';
import { HISTORY_KEY, demoHistorySchema } from './history';
import { getDocuments } from '@/services/documents';

test('expanded scenario has deterministic counts, distributions, references and valid attachments', async () => {
  await initializeStorage();
  const [units, users, docs, licenses, tasks, occurrences, finance] = await Promise.all([database.units.toArray(), database.users.toArray(), getDocuments(), database.licenses.toArray(), database.tasks.toArray(), database.occurrences.toArray(), database.finance.toArray()]);
  assert.deepEqual([units.length, users.length, docs.length, licenses.length, tasks.filter(task => task.kind === 'general').length, tasks.filter(task => task.kind === 'routine').length, occurrences.length, finance.length], [8, 30, 124, 25, 60, 144, 24, 180]);
  assert.deepEqual(['Aprovado', 'Em análise', 'Pendente', 'Vencido'].map(status => docs.filter(doc => doc.status === status).length), [98, 8, 12, 6]);
  assert.deepEqual(['Licenças e Alvarás', 'Contratos', 'Fiscais e Tributários', 'Societários e Cadastrais', 'Trabalhistas e Segurança', 'Operacionais', 'Financeiros'].map(category => docs.filter(doc => doc.category === category).length), [28, 24, 20, 18, 16, 10, 8]);
  assert.equal(new Set(occurrences.map(item => item.protocol)).size, occurrences.length);
  assert.equal(occurrences.filter(item => item.status !== 'Resolvida').length, 7);
  for (const doc of docs) { assert.ok(units.some(unit => unit.id === doc.unitId)); assert.ok(users.some(user => user.nome === doc.responsible)); }
  for (const license of licenses) { assert.ok(units.some(unit => unit.id === license.unidade)); assert.ok(users.some(user => user.id === license.responsavel)); assert.ok(docs.some(doc => String(doc.id) === license.documentoId && doc.unitId === license.unidade)); }
  for (const task of tasks) { assert.ok(units.some(unit => unit.nome === task.unit)); assert.ok(users.some(user => user.nome === task.owner)); if (task.kind === 'routine') assert.ok(units.find(unit => unit.nome === task.unit)?.ativa); }
  const files = await database.attachments.toArray(); assert.equal(files.length, 124);
  for (const attachment of files) { assert.ok((await attachment.blob.text()).startsWith('%PDF-1.4')); assert.equal(attachment.sha256.length, 64); }
  const history = demoHistorySchema.parse((await database.settings.get(HISTORY_KEY))?.value);
  assert.equal(history.monthly.length, 12); assert.equal(history.daily.length, 29);
  await initializeStorage(); assert.equal(await database.documents.count(), 124);
  database.close(); await initializeStorage(); assert.equal(await database.finance.count(), 180);
});

test('old browsers are preserved, old backups remain importable, explicit restore installs v2', async () => {
  await initializeStorage();
  await database.documents.delete(124); await database.meta.put({ id: 'seed', value: 1 });
  await database.users.update('demo-user-09', { nome: 'Nome alterado localmente' });
  database.close(); await initializeStorage();
  assert.equal(await database.documents.get(124), undefined);
  assert.equal((await database.users.get('demo-user-09'))?.nome, 'Nome alterado localmente');
  assert.equal((await database.meta.get('seed'))?.value, 1);
  // The previous format has no history setting and no task kind/timestamps.
  const value = JSON.parse(await (await exportBackup()).text());
  value.tables.settings = value.tables.settings.filter((row: { id: string }) => row.id !== HISTORY_KEY);
  value.tables.attachments = value.tables.attachments.filter((row: { owner: string }) => row.owner !== 'document:124');
  const oldBackup = new Blob([JSON.stringify(value)]);
  assert.equal((await validateBackup(oldBackup)).seedVersion, 1);
  await restoreDemo(); assert.equal(await database.documents.count(), 124); assert.equal((await database.meta.get('seed'))?.value, 2);
  await importBackup(oldBackup); assert.equal(await database.documents.get(124), undefined); assert.equal((await database.meta.get('seed'))?.value, 1);
  await restoreDemo(); assert.equal(await database.documents.count(), 124);
  assert.equal((await validateBackup(await exportBackup())).seedVersion, 2);
  database.close();
});
