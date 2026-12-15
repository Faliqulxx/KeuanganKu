/**
 * Utility functions for Rupiah and Indonesian date formatting
 */

export function formatRupiah(amount: number): string {
  const formatted = Math.round(amount).toLocaleString('id-ID');
  return `Rp${formatted}`;
}

export function formatThousandsInput(value: string | number): string {
  const digits = String(value ?? '').replace(/\D/g, '').replace(/^0+/, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('id-ID');
}

export function parseThousandsInput(value: string): number {
  const digits = value.replace(/\D/g, '');
  if (!digits) return 0;
  return parseInt(digits, 10) || 0;
}

export function formatLocalYMD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatMonthYM(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getTodayYMD(): string {
  return formatLocalYMD(new Date());
}

export function getDaysAgoYMD(daysAgo: number, baseDate?: Date): string {
  const ref = baseDate ?? new Date();
  return formatLocalYMD(new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - daysAgo));
}

export function formatTimeHM(date?: Date): string {
  const d = date ?? new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getYesterdayFromYMD(todayStr: string): string {
  const parts = todayStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return '';
  return formatLocalYMD(new Date(parts[0], parts[1] - 1, parts[2] - 1));
}

export function formatDateIndo(dateStr: string, todayStr?: string): string {
  if (!dateStr) return '';

  if (todayStr) {
    if (dateStr === todayStr) {
      return 'Hari ini';
    }
    if (dateStr === getYesterdayFromYMD(todayStr)) {
      return 'Kemarin';
    }
  }

  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);

    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
      'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
    ];

    return `${day} ${months[month - 1] || ''} ${year}`;
  }

  return dateStr;
}

export function formatMonthYear(monthStr: string): string {
  // input: "2026-11"
  if (!monthStr) return '';
  const [year, month] = monthStr.split('-');
  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const mIndex = parseInt(month, 10) - 1;
  return `${monthNames[mIndex] || month} ${year}`;
}
