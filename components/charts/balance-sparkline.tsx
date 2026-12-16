'use client';

import React from 'react';
import { AreaChart, Area, ResponsiveContainer, Tooltip } from 'recharts';
import { formatRupiah } from '@/lib/format';

interface BalanceSparklineProps {
  data: { label: string; balance: number }[];
}

/** Grafik garis halus (sparkline) saldo akumulatif di dalam kartu saldo. */
export function BalanceSparkline({ data }: BalanceSparklineProps) {
  if (!data || data.length < 2) return null;

  return (
    <div className="w-full h-16 -mx-1">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 6, right: 4, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="balanceFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.5} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <Tooltip
            cursor={{ stroke: 'var(--accent-soft)', strokeOpacity: 0.45, strokeWidth: 1 }}
            contentStyle={{
              background: 'var(--surface-elevated)',
              border: '1px solid var(--border-app)',
              borderRadius: 12,
              fontSize: 11,
              fontWeight: 700,
              color: 'var(--text-primary)',
              padding: '4px 10px',
            }}
            labelStyle={{ color: 'var(--primary)' }}
            itemStyle={{ color: 'var(--text-primary)' }}
            formatter={(v) => [formatRupiah(Number(v)), 'Saldo']}
            labelFormatter={(_, p) => (p && p[0] ? String(p[0].payload.label) : '')}
          />
          <Area
            type="monotone"
            dataKey="balance"
            stroke="var(--primary)"
            strokeWidth={2.2}
            fill="url(#balanceFill)"
            dot={false}
            activeDot={{ r: 3.5, fill: 'var(--surface-app)', stroke: 'var(--primary)', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

