'use client';

import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { formatRupiah } from '@/lib/format';

interface MonthlyBarChartProps {
  data: { month: string; label: string; income: number; expense: number }[];
}

export function MonthlyBarChart({ data }: MonthlyBarChartProps) {
  if (!data || data.length === 0) {
    return null;
  }

  const formatYAxis = (val: number) => {
    if (val >= 1000000) return `${(val / 1000000).toFixed(1)}jt`;
    if (val >= 1000) return `${(val / 1000).toFixed(0)}k`;
    return val.toString();
  };

  return (
    <div className="w-full h-52">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <XAxis
            dataKey="label"
            stroke="var(--text-secondary)"
            fontSize={11}
            fontWeight={600}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="var(--text-secondary)"
            fontSize={10}
            fontWeight={600}
            tickLine={false}
            axisLine={false}
            tickFormatter={formatYAxis}
          />
          <Tooltip
            formatter={(value: any, name: any) => [
              formatRupiah(Number(value) || 0),
              name === 'income' ? 'Masuk' : 'Keluar',
            ]}
            contentStyle={{
              backgroundColor: 'var(--surface-elevated)',
              border: '1px solid var(--border-app)',
              borderRadius: '16px',
              color: 'var(--text-primary)',
              fontSize: '11px',
              fontWeight: 700,
              boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
            }}
            labelStyle={{ color: 'var(--primary)' }}
          />
          <Legend
            iconType="circle"
            wrapperStyle={{ fontSize: '11px', fontWeight: 700, paddingTop: '10px', color: 'var(--text-secondary)' }}
            formatter={(val) => (val === 'income' ? 'Pemasukan' : 'Pengeluaran')}
          />
          <Bar
            dataKey="income"
            name="income"
            fill="var(--status-income)"
            radius={[6, 6, 0, 0]}
            maxBarSize={18}
          />
          <Bar
            dataKey="expense"
            name="expense"
            fill="var(--status-expense)"
            radius={[6, 6, 0, 0]}
            maxBarSize={18}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
