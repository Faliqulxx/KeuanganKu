import { NextRequest, NextResponse } from 'next/server';
import { callGemini, isGeminiConfigured } from '@/lib/gemini-server';
import { formatRupiah } from '@/lib/format';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const periodLabel = String(body?.periodLabel || 'Periode Ini');
    const income = Number(body?.income) || 0;
    const expense = Number(body?.expense) || 0;
    const balance = Number(body?.balance) || 0;
    const transactionCount = Number(body?.transactionCount) || 0;
    const byCategory: { category: string; total: number; percentage: number }[] =
      Array.isArray(body?.byCategory) ? body.byCategory : [];

    const surplus = income - expense;
    const savingsRatio = income > 0 ? Math.round((surplus / income) * 100) : 0;
    const topCat = byCategory[0];

    const fallbackText =
      transactionCount === 0
        ? `Belum ada transaksi tercatat pada periode ${periodLabel}. Mulai catat pemasukan dan pengeluaranmu agar AI dapat menganalisis pola keuanganmu.`
        : `Pada ${periodLabel}, pemasukan tercatat ${formatRupiah(income)} dan pengeluaran ${formatRupiah(expense)} (rasio tabungan ${savingsRatio}%).${
            topCat
              ? ` Pos pengeluaran terbesar berada di kategori ${topCat.category} (${formatRupiah(topCat.total)} / ${topCat.percentage}%).`
              : ''
          } ${
            surplus >= 0
              ? 'Arus kas berada pada kondisi surplus; pertahankan alokasi tabungan minimal 20%.'
              : 'Pengeluaran melebihi pemasukan pada periode ini; pertimbangkan menunda belanja sekunder.'
          }`;

    if (!isGeminiConfigured() || transactionCount === 0) {
      return NextResponse.json({
        insight: fallbackText,
        provider: 'local-summary',
      });
    }

    const topListText = byCategory
      .slice(0, 5)
      .map((c) => `- ${c.category}: ${formatRupiah(c.total)} (${c.percentage}%)`)
      .join('\n');

    const prompt = `Analisis singkat kondisi keuangan pribadi berikut dalam bahasa Indonesia (maksimal 3 kalimat padat, jelas, dan actionable, tanpa markdown heading):
- Periode: ${periodLabel}
- Jumlah transaksi: ${transactionCount}
- Total Pemasukan: ${formatRupiah(income)}
- Total Pengeluaran: ${formatRupiah(expense)}
- Surplus/Defisit Periode: ${formatRupiah(surplus)}
- Rasio Tabungan: ${savingsRatio}%
- Total Saldo Akumulatif: ${formatRupiah(balance)}
- Rincian Pengeluaran Terbesar:
${topListText || '- Tidak ada pengeluaran'}`;

    const insight = await callGemini({
      parts: [{ text: prompt }],
      systemInstruction:
        'Kamu adalah penasihat keuangan pribadi FinMate. Berikan insight finansial singkat, akurat sesuai angka yang diberikan, ramah, dan langsung pada poin penting.',
      temperature: 0.4,
    });

    return NextResponse.json({
      insight,
      provider: 'gemini-2.5-flash',
    });
  } catch (err) {
    console.error('Gemini insight error:', err);
    return NextResponse.json(
      { error: 'Gagal membuat analisis AI' },
      { status: 500 }
    );
  }
}
