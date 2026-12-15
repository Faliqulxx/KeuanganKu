'use client';

import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { Transaction, MonthSummary, ChatMessage, DateFilter, DateFilterMode, CategoryBudgetStatus } from './types';
import { INITIAL_TRANSACTIONS, INITIAL_CHAT_MESSAGES } from './dummy-data';
import {
  formatRupiah,
  formatDateIndo,
  formatMonthYear,
  formatLocalYMD,
  formatMonthYM,
  getTodayYMD,
  getDaysAgoYMD,
  formatTimeHM,
} from './format';

const DEFAULT_BUDGETS: Record<string, number> = {
  Makanan: 1500000,
  Transport: 600000,
  Belanja: 1000000,
  Tagihan: 1500000,
  Hiburan: 400000,
  Kesehatan: 300000,
};

interface FinanceContextType {
  transactions: Transaction[];
  isLoading: boolean;
  todayYMD: string;
  
  // 1. Dashboard Operational Period
  dashboardPeriod: string; // 'YYYY-MM'
  setDashboardPeriod: (period: string) => void;
  goToPrevDashboardMonth: () => void;
  goToNextDashboardMonth: () => void;
  dashboardSummary: MonthSummary;
  summary: MonthSummary; // alias for dashboard compatibility

  // 2. Transaction Page Period
  transactionPeriod: string; // 'YYYY-MM'
  setTransactionPeriod: (period: string) => void;
  goToPrevTransactionMonth: () => void;
  goToNextTransactionMonth: () => void;
  transactionFilteredList: Transaction[];

  // 3. Report Analysis Period (Isolated from dashboard & transactions)
  reportPeriod: DateFilter;
  setReportPeriod: (filter: DateFilter) => void;
  setReportMonthFilter: (year: number, month: number) => void;
  setReportDateRangeFilter: (startDate: string, endDate: string, label?: string) => void;
  setReportYearFilter: (year: number) => void;
  setReportAllFilter: () => void;
  goToPrevReportMonth: () => void;
  goToNextReportMonth: () => void;
  reportSummary: MonthSummary;
  exportReportCsv: () => void;
  exportTransactionsCsv: (list: Transaction[], filenameLabel?: string) => void;
  exportCsv: () => void; // alias for exportReportCsv

  // CRUD & Budget
  addTransaction: (tx: Omit<Transaction, 'id' | 'created_at' | 'updated_at'>) => void;
  addTransactions: (txs: Omit<Transaction, 'id' | 'created_at' | 'updated_at'>[]) => void;
  updateTransaction: (id: string, updated: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  undoDelete: () => void;
  canUndo: boolean;
  budgets: Record<string, number>;
  updateBudget: (category: string, limit: number) => void;
  updateBudgets: (nextBudgets: Record<string, number>) => void;
  toast: { message: string; action?: { label: string; onClick: () => void } } | null;
  showToast: (message: string, action?: { label: string; onClick: () => void }) => void;
  chatMessages: ChatMessage[];
  sendChatMessage: (content: string) => void;
  resetToDummy: () => void;
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

const STORAGE_KEY = 'keuanganku_transactions_v2';
const BUDGET_STORAGE_KEY = 'keuanganku_budgets_v2';

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

// Helper to compute summary metrics from any list of transactions
function calculateSummary(
  allTransactions: Transaction[],
  filtered: Transaction[],
  periodLabel: string,
  referenceMonth: string,
  budgets: Record<string, number>,
  cutoffDate?: string
): MonthSummary {
  let income = 0;
  let expense = 0;
  const catMap: Record<string, number> = {};

  // Total Masuk, Total Keluar, dan Kategori hanya untuk transaksi di periode/bulan berjalan
  filtered.forEach((t) => {
    if (t.type === 'income') {
      income += t.amount;
    } else {
      expense += t.amount;
      catMap[t.category] = (catMap[t.category] || 0) + t.amount;
    }
  });

  // Saldo Diteruskan (Akumulatif / Carry-Over):
  // Menghitung seluruh pemasukan dikurangi seluruh pengeluaran dari awal hingga akhir bulan/periode aktif
  const effectiveCutoff = cutoffDate || `${referenceMonth}-31`;
  let cumulativeIncome = 0;
  let cumulativeExpense = 0;
  allTransactions.forEach((t) => {
    if (t.date <= effectiveCutoff) {
      if (t.type === 'income') {
        cumulativeIncome += t.amount;
      } else {
        cumulativeExpense += t.amount;
      }
    }
  });

  const balance = cumulativeIncome - cumulativeExpense;

  const byCategory = Object.entries(catMap)
    .map(([category, total]) => ({
      category,
      total,
      percentage: expense > 0 ? Math.round((total / expense) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);

  // Budget status calculation
  const budgetStatuses: CategoryBudgetStatus[] = Object.entries(budgets).map(
    ([category, limit]) => {
      const spent = catMap[category] || 0;
      const percentage = Math.round((spent / limit) * 100);
      let status: 'safe' | 'warning' | 'exceeded' = 'safe';
      if (percentage >= 100) {
        status = 'exceeded';
      } else if (percentage >= 75) {
        status = 'warning';
      }
      return {
        category,
        spent,
        limit,
        percentage,
        status,
      };
    }
  );

  // 6-month historical overview based on reference month (YYYY-MM)
  const [refY, refM] = referenceMonth.split('-').map(Number);
  const monthlyData = [];
  const monthShorts = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  for (let i = 5; i >= 0; i--) {
    let targetM = refM - i;
    let targetY = refY;
    while (targetM <= 0) {
      targetM += 12;
      targetY -= 1;
    }
    const mStr = `${targetY}-${String(targetM).padStart(2, '0')}`;
    const mLabel = monthShorts[targetM - 1];

    const mTx = allTransactions.filter((t) => t.date.startsWith(mStr));
    const mIncome = mTx.filter((t) => t.type === 'income').reduce((acc, c) => acc + c.amount, 0);
    const mExpense = mTx.filter((t) => t.type === 'expense').reduce((acc, c) => acc + c.amount, 0);

    monthlyData.push({
      month: mStr,
      label: mLabel,
      income: mIncome,
      expense: mExpense,
    });
  }

  const recent = [...filtered]
    .sort((a, b) => (b.date === a.date ? b.created_at.localeCompare(a.created_at) : b.date.localeCompare(a.date)))
    .slice(0, 5);

  return {
    periodLabel,
    month: referenceMonth,
    income,
    expense,
    balance,
    byCategory,
    budgetStatuses,
    monthly: monthlyData,
    recent,
    filteredTransactions: filtered,
  };
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  // State utama disinkronkan dengan database Supabase (mulai bersih tanpa data dummy palsu)
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Record<string, number>>(DEFAULT_BUDGETS);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [todayYMD, setTodayYMD] = useState<string>('');
  const isLoadedRef = React.useRef(false);

  // 1. Dashboard Operational Period (SSR fallback, disinkronkan ke bulan asli saat mount)
  const [dashboardPeriod, setDashboardPeriod] = useState<string>('2026-11');

  // 2. Transaction Page Period (SSR fallback, disinkronkan ke bulan asli saat mount)
  const [transactionPeriod, setTransactionPeriod] = useState<string>('2026-11');

  // 3. Report Analysis Period (Independent state for Laporan & CSV export)
  const [reportPeriod, setReportPeriod] = useState<DateFilter>({
    mode: 'month',
    year: 2026,
    month: 11,
    startDate: '2026-11-01',
    endDate: '2026-11-30',
    label: 'November 2026',
  });

  const [deletedTxBuffer, setDeletedTxBuffer] = useState<Transaction | null>(null);
  const [toast, setToast] = useState<{ message: string; action?: { label: string; onClick: () => void } } | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(INITIAL_CHAT_MESSAGES);

  // Sinkronkan tanggal asli perangkat & muat data dari Supabase saat mount di klien
  useEffect(() => {
    const now = new Date();
    const realToday = formatLocalYMD(now);
    const realYM = formatMonthYM(now);
    const realYear = now.getFullYear();
    const realMonth = now.getMonth() + 1;
    const mStr = String(realMonth).padStart(2, '0');
    const lastDay = new Date(realYear, realMonth, 0).getDate();

    setTodayYMD(realToday);
    setDashboardPeriod(realYM);
    setTransactionPeriod(realYM);
    setReportPeriod({
      mode: 'month',
      year: realYear,
      month: realMonth,
      startDate: `${realYear}-${mStr}-01`,
      endDate: `${realYear}-${mStr}-${String(lastDay).padStart(2, '0')}`,
      label: `${MONTH_NAMES[realMonth - 1]} ${realYear}`,
    });

    // Tampilkan cache lokal terlebih dahulu (offline-ready) sambil mengambil data terbaru dari Supabase
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setTransactions(JSON.parse(saved));
      }
      const savedBudgets = localStorage.getItem(BUDGET_STORAGE_KEY);
      if (savedBudgets) {
        setBudgets((prev) => ({ ...prev, ...JSON.parse(savedBudgets) }));
      }
    } catch (e) {
      console.error('Error reading local cache', e);
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/bootstrap', { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (cancelled) return;

        if (Array.isArray(data.transactions)) {
          setTransactions(data.transactions);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data.transactions));
        }
        if (data.budgets && typeof data.budgets === 'object') {
          const mergedBudgets = { ...DEFAULT_BUDGETS, ...data.budgets };
          setBudgets(mergedBudgets);
          localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(mergedBudgets));
        }
        if (Array.isArray(data.chatMessages) && data.chatMessages.length > 0) {
          setChatMessages(
            data.chatMessages.map((m: { id: string; role: 'user' | 'assistant'; content: string; created_at?: string; functionResult?: { type: string; data: unknown } }) => ({
              id: m.id,
              role: m.role,
              content: m.content,
              timestamp: m.created_at ? formatTimeHM(new Date(m.created_at)) : formatTimeHM(),
              functionResult: m.functionResult,
            }))
          );
        }
      } catch (err) {
        console.error('Failed fetching bootstrap data from Supabase:', err);
      } finally {
        if (!cancelled) {
          isLoadedRef.current = true;
          setIsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Sync to local storage hanya setelah pemuatan awal selesai
  useEffect(() => {
    if (isLoadedRef.current) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    }
  }, [transactions]);

  useEffect(() => {
    if (isLoadedRef.current) {
      localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(budgets));
    }
  }, [budgets]);

  const showToast = (message: string, action?: { label: string; onClick: () => void }) => {
    setToast({ message, action });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  };

  // --- Dashboard period navigation ---
  const goToPrevDashboardMonth = () => {
    const [y, m] = dashboardPeriod.split('-').map(Number);
    const prevDate = new Date(y, m - 2, 1);
    const newMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
    setDashboardPeriod(newMonth);
  };

  const goToNextDashboardMonth = () => {
    const [y, m] = dashboardPeriod.split('-').map(Number);
    const nextDate = new Date(y, m, 1);
    const newMonth = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}`;
    setDashboardPeriod(newMonth);
  };

  // --- Transaction period navigation ---
  const goToPrevTransactionMonth = () => {
    const [y, m] = transactionPeriod.split('-').map(Number);
    const prevDate = new Date(y, m - 2, 1);
    const newMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
    setTransactionPeriod(newMonth);
  };

  const goToNextTransactionMonth = () => {
    const [y, m] = transactionPeriod.split('-').map(Number);
    const nextDate = new Date(y, m, 1);
    const newMonth = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}`;
    setTransactionPeriod(newMonth);
  };

  // --- Report period functions ---
  const setReportMonthFilter = (year: number, month: number) => {
    const mStr = String(month).padStart(2, '0');
    const lastDay = new Date(year, month, 0).getDate();
    setReportPeriod({
      mode: 'month',
      year,
      month,
      startDate: `${year}-${mStr}-01`,
      endDate: `${year}-${mStr}-${String(lastDay).padStart(2, '0')}`,
      label: `${MONTH_NAMES[month - 1]} ${year}`,
    });
  };

  const setReportDateRangeFilter = (startDate: string, endDate: string, customLabel?: string) => {
    const startFormatted = formatDateIndo(startDate, todayYMD);
    const endFormatted = formatDateIndo(endDate, todayYMD);
    const label = customLabel || `${startFormatted} – ${endFormatted}`;
    const now = new Date();
    setReportPeriod({
      mode: 'range',
      year: parseInt(startDate.slice(0, 4), 10) || now.getFullYear(),
      month: parseInt(startDate.slice(5, 7), 10) || now.getMonth() + 1,
      startDate,
      endDate,
      label,
    });
  };

  const setReportYearFilter = (year: number) => {
    setReportPeriod({
      mode: 'year',
      year,
      month: 1,
      startDate: `${year}-01-01`,
      endDate: `${year}-12-31`,
      label: `Tahun ${year}`,
    });
  };

  const setReportAllFilter = () => {
    const now = new Date();
    setReportPeriod({
      mode: 'all',
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      startDate: '2020-01-01',
      endDate: '2099-12-31',
      label: 'Semua Periode',
    });
  };

  const goToPrevReportMonth = () => {
    let newMonth = reportPeriod.month - 1;
    let newYear = reportPeriod.year;
    if (newMonth < 1) {
      newMonth = 12;
      newYear -= 1;
    }
    setReportMonthFilter(newYear, newMonth);
  };

  const goToNextReportMonth = () => {
    let newMonth = reportPeriod.month + 1;
    let newYear = reportPeriod.year;
    if (newMonth > 12) {
      newMonth = 1;
      newYear += 1;
    }
    setReportMonthFilter(newYear, newMonth);
  };

  // --- CRUD Actions (Optimistic UI + Real Supabase Persistence) ---
  const addTransaction = (txData: Omit<Transaction, 'id' | 'created_at' | 'updated_at'>) => {
    const now = new Date().toISOString();
    const newTx: Transaction = {
      ...txData,
      id: generateUuid(),
      created_at: now,
      updated_at: now,
    };
    setTransactions((prev) => [newTx, ...prev]);
    showToast('Transaksi berhasil disimpan');

    fetch('/api/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transaction: newTx }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(await res.text());
      })
      .catch((err) => {
        console.error('Failed saving transaction to Supabase:', err);
        showToast('Tersimpan lokal (gagal sinkron ke server)');
      });
  };

  const addTransactions = (txsData: Omit<Transaction, 'id' | 'created_at' | 'updated_at'>[]) => {
    const now = new Date().toISOString();
    const newTxs: Transaction[] = txsData.map((t) => ({
      ...t,
      id: generateUuid(),
      created_at: now,
      updated_at: now,
    }));
    setTransactions((prev) => [...newTxs, ...prev]);
    showToast(`${newTxs.length} transaksi berhasil disimpan!`);

    fetch('/api/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transactions: newTxs }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(await res.text());
      })
      .catch((err) => {
        console.error('Failed saving batch transactions to Supabase:', err);
        showToast('Tersimpan lokal (gagal sinkron ke server)');
      });
  };

  const updateTransaction = (id: string, updated: Partial<Transaction>) => {
    const now = new Date().toISOString();
    setTransactions((prev) =>
      prev.map((tx) =>
        tx.id === id ? { ...tx, ...updated, updated_at: now } : tx
      )
    );
    showToast('Transaksi diperbarui');

    fetch(`/api/transactions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(await res.text());
      })
      .catch((err) => {
        console.error('Failed updating transaction in Supabase:', err);
        showToast('Perubahan tersimpan lokal (gagal sinkron ke server)');
      });
  };

  const restoreTransaction = (txToRestore: Transaction) => {
    setTransactions((prev) =>
      prev.some((t) => t.id === txToRestore.id) ? prev : [txToRestore, ...prev]
    );
    setDeletedTxBuffer((prev) => (prev?.id === txToRestore.id ? null : prev));
    showToast('Penghapusan dibatalkan');

    fetch('/api/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transaction: txToRestore }),
    }).catch((err) => {
      console.error('Failed restoring transaction to Supabase:', err);
    });
  };

  const deleteTransaction = (id: string) => {
    const target = transactions.find((t) => t.id === id);
    if (!target) return;
    setDeletedTxBuffer(target);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    showToast('Transaksi dihapus', {
      label: 'Batalkan',
      onClick: () => restoreTransaction(target),
    });

    fetch(`/api/transactions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(await res.text());
      })
      .catch((err) => {
        console.error('Failed deleting transaction from Supabase:', err);
      });
  };

  const undoDelete = () => {
    if (deletedTxBuffer) {
      restoreTransaction(deletedTxBuffer);
    }
  };

  const updateBudget = (category: string, limit: number) => {
    setBudgets((prev) => {
      const merged = { ...prev, [category]: limit };
      fetch('/api/budgets', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ budgets: { [category]: limit } }),
      }).catch((err) => console.error('Failed updating budget in Supabase:', err));
      return merged;
    });
    showToast(`Anggaran ${category} diperbarui`);
  };

  const updateBudgets = (nextBudgets: Record<string, number>) => {
    const cleaned: Record<string, number> = {};
    Object.entries(nextBudgets).forEach(([cat, val]) => {
      if (val > 0) {
        cleaned[cat] = val;
      }
    });

    setBudgets((prev) => ({ ...prev, ...cleaned }));
    showToast('Batas anggaran berhasil diperbarui');

    if (Object.keys(cleaned).length > 0) {
      fetch('/api/budgets', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ budgets: cleaned }),
      }).catch((err) => {
        console.error('Failed updating budgets in Supabase:', err);
        showToast('Anggaran tersimpan lokal (gagal sinkron ke server)');
      });
    }
  };

  const resetToDummy = () => {
    const now = new Date();
    const ym = formatMonthYM(now);
    setTransactions(INITIAL_TRANSACTIONS);
    setBudgets(DEFAULT_BUDGETS);
    setDashboardPeriod(ym);
    setTransactionPeriod(ym);
    setReportMonthFilter(now.getFullYear(), now.getMonth() + 1);
    showToast('Data direset ke contoh awal');
  };

  // =========================================================================
  // 1. DASHBOARD SUMMARY (Strictly calculated for dashboardPeriod)
  // =========================================================================
  const dashboardSummary: MonthSummary = useMemo(() => {
    const filtered = transactions.filter((t) => t.date.startsWith(dashboardPeriod));
    const label = formatMonthYear(dashboardPeriod);
    return calculateSummary(transactions, filtered, label, dashboardPeriod, budgets);
  }, [transactions, dashboardPeriod, budgets]);

  // =========================================================================
  // 2. TRANSACTION LIST (Strictly filtered by transactionPeriod)
  // =========================================================================
  const transactionFilteredList: Transaction[] = useMemo(() => {
    return transactions.filter((t) => t.date.startsWith(transactionPeriod));
  }, [transactions, transactionPeriod]);

  // =========================================================================
  // 3. REPORT SUMMARY (Strictly calculated for reportPeriod)
  // =========================================================================
  const reportSummary: MonthSummary = useMemo(() => {
    let filtered: Transaction[] = [];
    let cutoff = '9999-12-31';

    if (reportPeriod.mode === 'month') {
      const mStr = `${reportPeriod.year}-${String(reportPeriod.month).padStart(2, '0')}`;
      filtered = transactions.filter((t) => t.date.startsWith(mStr));
      cutoff = `${mStr}-31`;
    } else if (reportPeriod.mode === 'year') {
      filtered = transactions.filter((t) => t.date.startsWith(`${reportPeriod.year}-`));
      cutoff = `${reportPeriod.year}-12-31`;
    } else if (reportPeriod.mode === 'range') {
      filtered = transactions.filter(
        (t) => t.date >= reportPeriod.startDate && t.date <= reportPeriod.endDate
      );
      cutoff = reportPeriod.endDate;
    } else {
      filtered = [...transactions];
      cutoff = '9999-12-31';
    }

    const refMonth = `${reportPeriod.year}-${String(reportPeriod.month).padStart(2, '0')}`;
    return calculateSummary(transactions, filtered, reportPeriod.label, refMonth, budgets, cutoff);
  }, [transactions, reportPeriod, budgets]);

  // =========================================================================
  // 4. EXPORT CSV HELPERS (Supports custom transaction list & report period)
  // =========================================================================
  const exportTransactionsCsv = (targetData: Transaction[], filenameLabel = 'semua') => {
    const headers = ['ID', 'Tanggal', 'Jenis', 'Nominal', 'Kategori', 'Keterangan', 'Sumber'];
    const rows = targetData.map((t) => [
      t.id,
      t.date,
      t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
      t.amount,
      `"${t.category.replace(/"/g, '""')}"`,
      `"${t.note.replace(/"/g, '""')}"`,
      t.source,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;

    const safeLabel = filenameLabel.replace(/[^a-zA-Z0-9_-]/g, '_');
    link.setAttribute('download', `transaksi_${safeLabel}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`File CSV (${filenameLabel}) berhasil diunduh!`);
  };

  const exportReportCsv = () => {
    exportTransactionsCsv(reportSummary.filteredTransactions, `laporan_${reportPeriod.label}`);
  };

  // =========================================================================
  // 5. CHAT AI (Dynamic multi-period queries against real database transactions)
  // =========================================================================
  const sendChatMessage = (userText: string) => {
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: userText,
      timestamp: formatTimeHM(),
    };

    setChatMessages((prev) => [...prev, userMsg]);

    setTimeout(() => {
      const lower = userText.toLowerCase();
      let reply = '';
      const now = new Date();
      const realToday = formatLocalYMD(now);
      const start7Days = getDaysAgoYMD(6, now);
      const start30Days = getDaysAgoYMD(29, now);
      const currentYear = now.getFullYear();
      const yearMatch = lower.match(/\b(20\d{2})\b/);
      const targetYear = yearMatch ? parseInt(yearMatch[1], 10) : currentYear;

      // Helper for sum
      const getSum = (txs: Transaction[], type: 'income' | 'expense') =>
        txs.filter((t) => t.type === type).reduce((acc, t) => acc + t.amount, 0);

      // Question 1: Perbandingan dua bulan berdasarkan nama bulan
      const matchedMonths = MONTH_NAMES
        .map((name, idx) => ({ name, num: idx + 1, pos: lower.indexOf(name.toLowerCase()) }))
        .filter((m) => m.pos !== -1)
        .sort((a, b) => a.pos - b.pos);

      if (
        (lower.includes('bandingkan') || lower.includes('perbandingan') || lower.includes('dibanding')) &&
        matchedMonths.length >= 2
      ) {
        const m1 = matchedMonths[0];
        const m2 = matchedMonths[1];
        const m1Key = `${targetYear}-${String(m1.num).padStart(2, '0')}`;
        const m2Key = `${targetYear}-${String(m2.num).padStart(2, '0')}`;

        const m1Exp = getSum(transactions.filter((t) => t.date.startsWith(m1Key)), 'expense');
        const m2Exp = getSum(transactions.filter((t) => t.date.startsWith(m2Key)), 'expense');
        const diff = m2Exp - m1Exp;
        const diffPercent = m1Exp > 0 ? Math.round((Math.abs(diff) / m1Exp) * 100) : 0;

        if (diff < 0) {
          reply = `Perbandingan pengeluaran:\n• **${m1.name} ${targetYear}**: ${formatRupiah(m1Exp)}\n• **${m2.name} ${targetYear}**: ${formatRupiah(m2Exp)}\n\nPengeluaran bulan ${m2.name} **lebih hemat ${formatRupiah(Math.abs(diff))} (-${diffPercent}%)** dibandingkan bulan ${m1.name}.`;
        } else {
          reply = `Perbandingan pengeluaran:\n• **${m1.name} ${targetYear}**: ${formatRupiah(m1Exp)}\n• **${m2.name} ${targetYear}**: ${formatRupiah(m2Exp)}\n\nPengeluaran bulan ${m2.name} **naik ${formatRupiah(diff)} (+${diffPercent}%)** dibandingkan bulan ${m1.name}.`;
        }
      }
      // Question 2: 7 Hari Terakhir
      else if (lower.includes('7 hari') || lower.includes('seminggu')) {
        const txs7 = transactions.filter(
          (t) => t.date >= start7Days && t.date <= realToday && t.type === 'expense'
        );
        const total7 = txs7.reduce((acc, t) => acc + t.amount, 0);
        reply = `Total pengeluaran Anda selama **7 hari terakhir** (${formatDateIndo(start7Days)} – ${formatDateIndo(realToday)}) adalah **${formatRupiah(total7)}** dari ${txs7.length} transaksi.`;
      }
      // Question 3: 30 Hari Terakhir
      else if (lower.includes('30 hari') || lower.includes('sebulan terakhir')) {
        const txs30 = transactions.filter(
          (t) => t.date >= start30Days && t.date <= realToday && t.type === 'expense'
        );
        const total30 = txs30.reduce((acc, t) => acc + t.amount, 0);
        reply = `Total pengeluaran Anda selama **30 hari terakhir** (${formatDateIndo(start30Days)} – ${formatDateIndo(realToday)}) adalah **${formatRupiah(total30)}**.`;
      }
      // Question 4: Sepanjang tahun / tahunan
      else if (lower.includes('sepanjang tahun') || lower.includes(`tahun ${targetYear}`) || lower.includes('total tahun')) {
        const txsYear = transactions.filter((t) => t.date.startsWith(`${targetYear}-`));
        const incYear = getSum(txsYear, 'income');
        const expYear = getSum(txsYear, 'expense');
        const balYear = incYear - expYear;

        if (lower.includes('masuk') || lower.includes('pemasukan') || lower.includes('gaji')) {
          reply = `Total pemasukan Anda **sepanjang tahun ${targetYear}** tercatat sebesar **${formatRupiah(incYear)}**.`;
        } else if (lower.includes('keluar') || lower.includes('pengeluaran')) {
          reply = `Total pengeluaran Anda **sepanjang tahun ${targetYear}** adalah sebesar **${formatRupiah(expYear)}**.`;
        } else {
          reply = `Rekap keuangan Anda **sepanjang tahun ${targetYear}**:\n• Total Pemasukan: **${formatRupiah(incYear)}**\n• Total Pengeluaran: **${formatRupiah(expYear)}**\n• Akumulasi Saldo Bersih: **${formatRupiah(balYear)}**.`;
        }
      }
      // Question 5: Pertanyaan bulan spesifik (Januari s/d Desember)
      else if (matchedMonths.length === 1) {
        const m = matchedMonths[0];
        const mKey = `${targetYear}-${String(m.num).padStart(2, '0')}`;
        const mTxs = transactions.filter((t) => t.date.startsWith(mKey));
        const expM = getSum(mTxs, 'expense');
        const incM = getSum(mTxs, 'income');
        reply = `Pada bulan **${m.name} ${targetYear}**, total pengeluaran Anda adalah **${formatRupiah(expM)}** dan total pemasukan **${formatRupiah(incM)}** (Selisih: ${formatRupiah(incM - expM)}).`;
      }
      // Question 6: Hari ini (tanggal asli perangkat)
      else if (lower.includes('hari ini')) {
        const todayTxs = transactions.filter((t) => t.date === realToday && t.type === 'expense');
        const todayTotal = todayTxs.reduce((sum, t) => sum + t.amount, 0);
        if (todayTotal > 0) {
          const itemsStr = todayTxs.map((t) => `${t.note} (${formatRupiah(t.amount)})`).join(', ');
          reply = `Hari ini (${formatDateIndo(realToday)}) Anda telah mengeluarkan total **${formatRupiah(todayTotal)}** untuk: ${itemsStr}.`;
        } else {
          reply = `Hari ini (${formatDateIndo(realToday)}) belum ada pengeluaran yang tercatat.`;
        }
      }
      // Question 7: Anggaran / Budget
      else if (lower.includes('anggaran') || lower.includes('budget')) {
        const exceeded = dashboardSummary.budgetStatuses.filter((b) => b.status === 'exceeded');
        const warning = dashboardSummary.budgetStatuses.filter((b) => b.status === 'warning');
        if (exceeded.length > 0) {
          reply = `Perhatian! Kategori **${exceeded.map((e) => e.category).join(', ')}** telah melebihi batas anggaran bulanan berjalan.`;
        } else if (warning.length > 0) {
          reply = `Kategori **${warning.map((w) => w.category).join(', ')}** sudah mendekati batas anggaran (di atas 75%).`;
        } else {
          reply = 'Semua pos anggaran kategori Anda pada bulan berjalan masih dalam status **Aman** (di bawah 75%).';
        }
      }
      // Question 8: Bulan berjalan / Paling boros
      else if (lower.includes('boros') || lower.includes('paling banyak')) {
        if (dashboardSummary.byCategory.length > 0) {
          const top = dashboardSummary.byCategory[0];
          reply = `Pada bulan berjalan (${dashboardSummary.periodLabel}), pengeluaran terbesarmu ada di kategori **${top.category}** sebesar **${formatRupiah(top.total)}** (${top.percentage}% dari total).`;
        } else {
          reply = `Belum ada data pengeluaran untuk bulan ${dashboardSummary.periodLabel}.`;
        }
      }
      // Question 9: Saldo Akumulatif (Diteruskan)
      else if (lower.includes('saldo')) {
        reply = `**Total Saldo Akumulatif** Anda saat ini adalah **${formatRupiah(dashboardSummary.balance)}** (diteruskan dari bulan-bulan sebelumnya).\n\nUntuk bulan berjalan (**${dashboardSummary.periodLabel}**):\n• Total Masuk: **${formatRupiah(dashboardSummary.income)}**\n• Total Keluar: **${formatRupiah(dashboardSummary.expense)}**`;
      }
      // Default: Specific items lookup (listrik, kos, kopi, dll.)
      else {
        const match = transactions.find((t) =>
          lower.split(' ').some((word) => word.length > 3 && t.note.toLowerCase().includes(word))
        );
        if (match) {
          reply = `Terakhir kali tercatat transaksi **${match.note}** pada **${formatDateIndo(match.date, realToday)}** sebesar **${formatRupiah(match.amount)}** (${match.type === 'income' ? 'Masuk' : 'Keluar'}).`;
        } else {
          reply = `Berdasarkan data bulan berjalan (${dashboardSummary.periodLabel}), total pemasukan adalah **${formatRupiah(dashboardSummary.income)}** dan pengeluaran **${formatRupiah(dashboardSummary.expense)}**. Anda juga dapat menanyakan perbandingan antarbulan atau rekap tahunan.`;
        }
      }

      const botMsg: ChatMessage = {
        id: generateUuid(),
        role: 'assistant',
        content: reply,
        timestamp: formatTimeHM(),
      };
      setChatMessages((prev) => [...prev, botMsg]);

      fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            { role: 'user', content: userText },
            { role: 'assistant', content: reply },
          ],
        }),
      }).catch((err) => {
        console.error('Failed saving chat messages to Supabase:', err);
      });
    }, 600);
  };

  return (
    <FinanceContext.Provider
      value={{
        transactions,
        isLoading,
        todayYMD,

        // 1. Dashboard
        dashboardPeriod,
        setDashboardPeriod,
        goToPrevDashboardMonth,
        goToNextDashboardMonth,
        dashboardSummary,
        summary: dashboardSummary, // alias

        // 2. Transaction
        transactionPeriod,
        setTransactionPeriod,
        goToPrevTransactionMonth,
        goToNextTransactionMonth,
        transactionFilteredList,

        // 3. Report
        reportPeriod,
        setReportPeriod,
        setReportMonthFilter,
        setReportDateRangeFilter,
        setReportYearFilter,
        setReportAllFilter,
        goToPrevReportMonth,
        goToNextReportMonth,
        reportSummary,
        exportReportCsv,
        exportTransactionsCsv,
        exportCsv: exportReportCsv,

        // Common
        addTransaction,
        addTransactions,
        updateTransaction,
        deleteTransaction,
        undoDelete,
        canUndo: !!deletedTxBuffer,
        budgets,
        updateBudget,
        updateBudgets,
        toast,
        showToast,
        chatMessages,
        sendChatMessage,
        resetToDummy,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error('useFinance must be used within a FinanceProvider');
  }
  return context;
}
