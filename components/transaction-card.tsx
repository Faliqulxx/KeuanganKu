'use client';

import React from 'react';
import { Transaction } from '@/lib/types';
import { CategoryIcon, CATEGORY_COLORS } from '@/lib/categories';
import { formatRupiah } from '@/lib/format';
import { AlertCircle } from 'lucide-react';

interface TransactionCardProps {
  transaction: Transaction;
  onClick?: () => void;
}

export function TransactionCard({ transaction, onClick }: TransactionCardProps) {
  const isIncome = transaction.type === 'income';
  const categoryColor = CATEGORY_COLORS[transaction.category] || '#78716C';

  return (
    <div
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={`flex items-center justify-between p-3.5 rounded-2xl neu-button group text-left transition-all duration-200 ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* Sunken Neumorphic Icon Well with Flat Vector Icon */}
        <div
          className="w-11 h-11 rounded-2xl neu-sunken flex items-center justify-center shrink-0 transition-colors"
          style={{
            borderColor: `${categoryColor}35`,
            color: categoryColor,
          }}
        >
          <CategoryIcon category={transaction.category} className="w-5 h-5 stroke-[2.2]" />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-xs sm:text-sm text-neutral-900 dark:text-neutral-100 truncate">
              {transaction.note || transaction.category}
            </span>
            {transaction.needs_review && (
              <span title="Perlu dicek">
                <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              </span>
            )}
          </div>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 font-semibold truncate mt-0.5">
            {transaction.category}
          </p>
        </div>
      </div>

      <div className="text-right shrink-0 pl-2">
        <span
          className={`font-black text-xs sm:text-sm tracking-tight ${
            isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
          }`}
        >
          {isIncome ? '+' : '-'}
          {formatRupiah(transaction.amount)}
        </span>
      </div>
    </div>
  );
}
