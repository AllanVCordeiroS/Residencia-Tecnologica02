import { z } from 'zod';
import { dayOffset, monthOffset } from '@/storage/scenario';
const count = z.number().int().nonnegative();
export const snapshotSchema = z.object({ date: z.iso.date(), documentos: count, tarefas: count, licencas: count, unidades: count, totalUnits: count, pendencias: count, inativas: count, novas: count })
  .refine(row => row.unidades + row.inativas === row.totalUnits && row.pendencias <= row.totalUnits && row.novas <= row.totalUnits, 'Contagens de unidades históricas inconsistentes.');
export const demoHistorySchema = z.object({ version: z.literal(1), anchor: z.iso.date(), monthly: z.array(snapshotSchema).max(12), daily: z.array(snapshotSchema).max(30) });
export type DemoHistory = z.infer<typeof demoHistorySchema>;
export const HISTORY_KEY = 'demo.history';
export function createDemoHistory(anchor: string, metrics: { documentos: number; tarefas: number; licencas: number; unidades: number; totalUnits: number }): DemoHistory {
  const snapshot = (date: string, progress: number, index: number) => {
    const totalUnits = Math.min(metrics.totalUnits, 4 + Math.floor(progress * 4));
    const inativas = index % 4 === 1 ? 1 : 0;
    return { date, documentos: Math.round(metrics.documentos * (0.38 + progress * 0.57)), tarefas: Math.round(metrics.tarefas * (0.4 + progress * 0.5)), licencas: Math.max(0, Math.round(metrics.licencas * (0.45 + progress * 0.5))),
      unidades: totalUnits - inativas, totalUnits, pendencias: Math.min(totalUnits, 2 + index % 4), inativas, novas: index % 3 === 0 ? 1 : 0 };
  };
  return demoHistorySchema.parse({ version: 1, anchor,
    monthly: Array.from({ length: 12 }, (_, i) => snapshot(monthOffset(anchor, i - 11), i / 12, i)),
    daily: Array.from({ length: 29 }, (_, i) => snapshot(dayOffset(anchor, i - 29), 0.85 + i / 290, i)),
  });
}
