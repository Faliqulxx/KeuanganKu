import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabase-server';
import { callGemini, isGeminiConfigured } from '@/lib/gemini-server';
import { formatRupiah, getDaysAgoYMD, getTodayYMD } from '@/lib/format';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const userMessage = String(body?.message ?? '').trim();
    const todayYMD = String(body?.todayYMD || getTodayYMD());
    const fallbackReply = String(body?.fallbackReply ?? '').trim();

    if (!userMessage) {
      return NextResponse.json({ error: 'Pesan kosong' }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    let reply = fallbackReply;
    let provider = 'local-fallback';

    if (isGeminiConfigured()) {
      const [txRes, budgetRes, historyRes] = await Promise.all([
        supabase
          .from('transactions')
          .select('date, type, amount, category, note')
          .order('date', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(200),
        supabase.from('budgets').select('category, limit_amount'),
        supabase
          .from('chat_messages')
          .select('role, content')
          .order('created_at', { ascending: false })
          .limit(8),
      ]);

      const txs = txRes.data ?? [];
      const budgets = budgetRes.data ?? [];
      const recentHistory = (historyRes.data ?? []).reverse();

      const currentMonth = todayYMD.slice(0, 7);
      const currentYear = todayYMD.slice(0, 4);
      const start7 = getDaysAgoYMD(6);

      let totalAllIncome = 0;
      let totalAllExpense = 0;
      let monthIncome = 0;
      let monthExpense = 0;
      let todayExpense = 0;
      let weekExpense = 0;
      const monthCatMap: Record<string, number> = {};

      for (const t of txs) {
        const amt = Number(t.amount) || 0;
        const d = String(t.date);
        if (t.type === 'income') {
          totalAllIncome += amt;
          if (d.startsWith(currentMonth)) monthIncome += amt;
        } else {
          totalAllExpense += amt;
          if (d.startsWith(currentMonth)) {
            monthExpense += amt;
            monthCatMap[String(t.category)] =
              (monthCatMap[String(t.category)] || 0) + amt;
          }
          if (d === todayYMD) todayExpense += amt;
          if (d >= start7 && d <= todayYMD) weekExpense += amt;
        }
      }

      const txPreview = txs
        .slice(0, 60)
        .map(
          (t) =>
            `${t.date} | ${t.type === 'income' ? 'MASUK' : 'KELUAR'} | ${t.category} | ${formatRupiah(Number(t.amount))} | ${t.note}`
        )
        .join('\n');

      const budgetText = budgets
        .map((b) => {
          const spent = monthCatMap[String(b.category)] || 0;
          return `${b.category}: terpakai ${formatRupiah(spent)} / batas ${formatRupiah(Number(b.limit_amount))}`;
        })
        .join('\n');

      const historyText = recentHistory
        .map((m) => `${m.role === 'user' ? 'User' : 'Asisten'}: ${m.content}`)
        .join('\n');

      const systemInstruction = `Kamu adalah Asisten Keuangan AI pribadi bernama FinMate.
Jawab pertanyaan user secara akurat, ramah, dan ringkas dalam bahasa Indonesia berdasarkan DATA REAL dari database user berikut (jangan mengarang angka!).
Gunakan format Rupiah (contoh: Rp25.000) dan boleh pakai **bold** untuk angka penting.

Tanggal hari ini: ${todayYMD}
Ringkasan Cepat:
- Saldo Akumulatif Total: ${formatRupiah(totalAllIncome - totalAllExpense)}
- Bulan Ini (${currentMonth}): Masuk ${formatRupiah(monthIncome)}, Keluar ${formatRupiah(monthExpense)}
- Pengeluaran Hari Ini (${todayYMD}): ${formatRupiah(todayExpense)}
- Pengeluaran 7 Hari Terakhir: ${formatRupiah(weekExpense)}
- Tahun ${currentYear} (dari 200 transaksi terbaru): tersimpan ${txs.length} transaksi

Status Anggaran Bulan Ini:
${budgetText || '- Belum ada data anggaran'}

Daftar Transaksi Terbaru (maks 60):
${txPreview || '- Belum ada transaksi tercatat'}

Riwayat Chat Sebelumnya:
${historyText || '- Awal percakapan'}`;

      try {
        reply = await callGemini({
          parts: [{ text: userMessage }],
          systemInstruction,
          temperature: 0.3,
        });
        provider = 'gemini-2.5-flash';
      } catch (geminiErr) {
        console.error('Gemini chat error, using local fallback:', geminiErr);
      }
    }

    if (!reply) {
      reply = 'Maaf, asisten belum dapat memproses pertanyaan saat ini.';
    }

    // Simpan pesan user & balasan asisten ke Supabase
    await supabase.from('chat_messages').insert([
      { role: 'user', content: userMessage },
      { role: 'assistant', content: reply },
    ]);

    return NextResponse.json({
      reply,
      provider,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal memproses chat AI';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
