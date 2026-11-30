"use client";

import { useId, useMemo, useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardTitle } from "@/components/ui/Card";
import ResponsiveContainer from "@/components/ui/MeasuredChart";
import { montarSerie, variacaoPercentual } from "@/lib/dashboard";
import type { DashboardData, SerieKey, Periodo } from "@/types";

const SERIES: {
  key: SerieKey;
  nome: string;
  legenda: string;
  cor: string;
}[] = [
  {
    key: "documentos",
    nome: "Documentos",
    legenda: "Documentos",
    cor: "#2563eb",
  },
  {
    key: "tarefas",
    nome: "Tarefas",
    legenda: "Tarefas",
    cor: "#10b981",
  },
  {
    key: "licencas",
    nome: "Licenças",
    legenda: "Licenças",
    cor: "#f59e0b",
  },
  {
    key: "unidades",
    nome: "Unidades",
    legenda: "Unidades",
    cor: "#8b5cf6",
  },
];

export default function CompanyOverviewChart({
  data,
}: {
  data: DashboardData;
}) {
  const uid = useId().replace(/:/g, "");

  const [periodo, setPeriodo] = useState<Periodo>("6m");
  const serie = useMemo(() => montarSerie(data, periodo), [data, periodo]);

  const maximo = Math.max(
    ...serie.flatMap((p) => SERIES.map((s) => p[s.key])),
  );

  const topo = Math.max(25, Math.ceil(maximo / 25) * 25);
  const ultimo = serie[serie.length - 1];

  return (
    <Card
      aria-labelledby="visao-geral"
      className="w-full min-w-0 p-6"
    >
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <CardTitle
          id="visao-geral"
          titulo="Visão Geral da Empresa"
          subtitulo="Evolução demonstrativa · documentos, tarefas em andamento, licenças vigentes e unidades ativas"
        />
        <div role="group" aria-label="Período do histórico" className="flex rounded-lg bg-surface-muted p-1 text-xs">{([['30d', '30 dias'], ['6m', '6 meses'], ['1a', '1 ano']] as const).map(([value, label]) => <button key={value} aria-pressed={periodo === value} onClick={() => setPeriodo(value)} className={'rounded-md px-3 py-1.5 ' + (periodo === value ? 'bg-blue-600 text-white' : 'text-foreground-muted')}>{label}</button>)}</div>
      </div>

      {/* Gráfico com dimensões fixas */}
      <div
        className="mt-4 h-[300px] w-full min-w-0"
        role="img"
        aria-label="Gráfico anual de documentos, tarefas, licenças e unidades."
      >
        <ResponsiveContainer width="100%" height="100%"><ComposedChart
          data={serie}
          margin={{ top: 12, right: 16, left: -12, bottom: 0 }}
        >
          <defs>
            {SERIES.map((s) => (
              <linearGradient
                key={s.key}
                id={`${uid}-${s.key}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={s.cor} stopOpacity={0.14} />
                <stop offset="100%" stopColor={s.cor} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>

          <CartesianGrid
            stroke="var(--chart-grid)"
            strokeDasharray="3 4"
            vertical={false}
          />

          <XAxis
            dataKey="rotulo"
            tickLine={false}
            axisLine={{ stroke: "var(--chart-grid)" }}
            tick={{ fontSize: 11, fill: "var(--chart-axis)" }}
            interval={0}
          />

          <YAxis
            domain={[0, topo]}
            tickCount={6}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "var(--chart-axis)" }}
            width={44}
          />

          <Tooltip
            cursor={{ stroke: "var(--chart-grid)", strokeDasharray: "3 3" }}
            contentStyle={{
              borderRadius: 12,
              border: "1px solid var(--line)",
              backgroundColor: "var(--surface-raised)",
              color: "var(--foreground)",
              fontSize: 12,
              boxShadow: "0 8px 24px rgba(15,23,42,.08)",
            }}
          />

          {SERIES.map((s) => (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.nome}
              stroke={s.cor}
              strokeWidth={2.5}
              fill={`url(#${uid}-${s.key})`}
              dot={{
                r: 4,
                fill: "var(--surface-raised)",
                stroke: s.cor,
                strokeWidth: 2,
              }}
              activeDot={{ r: 5.5 }}
              isAnimationActive={false}
            />
          ))}
        </ComposedChart></ResponsiveContainer>
      </div>

      {/* Tabela acessível para leitores de tela */}
      <div className="sr-only">
        <table>
          <caption>Valores do gráfico anual</caption>
          <thead>
            <tr>
              <th>Período</th>
              {SERIES.map((s) => (
                <th key={s.key}>{s.nome}</th>
              ))}
            </tr>
          </thead>

          <tbody>
            {serie.map((p) => (
              <tr key={p.rotulo}>
                <td>{p.rotulo}</td>
                {SERIES.map((s) => (
                  <td key={s.key}>{p[s.key]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legenda e variação anual */}
      <ul className="mt-4 grid w-full grid-cols-2 sm:grid-cols-4 gap-4 border-t border-line pt-4">
        {SERIES.map((s) => {
          const v = serie.length > 1 ? variacaoPercentual(serie[0][s.key], ultimo[s.key]) : null;

          return (
            <li key={s.key} className="flex items-start gap-2.5">
              <span
                className="mt-1 h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: s.cor }}
                aria-hidden="true"
              />

              <span className="leading-tight">
                <span className="text-[14px] font-bold text-slate-900 dark:text-foreground">
                  {ultimo[s.key]}
                </span>

                {v !== null && (
                  <span
                    className={`ml-1.5 text-[11px] font-semibold ${
                      v >= 0 ? "text-emerald-600 dark:text-emerald-300" : "text-red-600 dark:text-red-300"
                    }`}
                  >
                    {v >= 0 ? "+" : ""}
                    {v}%
                  </span>
                )}

                <span className="block text-[12px] text-slate-500 dark:text-foreground-muted">
                  {s.legenda}
                </span>
              </span>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-[11px] text-slate-400 dark:text-foreground-muted">
        {serie.length > 1 ? "Histórico fictício persistido, não reconstituído de estados atuais. Último ponto calculado dos registros atuais." : "Este cenário não possui histórico. Exporte um backup e restaure a demonstração v2 em Configurações para carregar as séries."}
      </p>
    </Card>
  );
}
