import { NextRequest, NextResponse } from 'next/server';
import { callGemini, isGeminiConfigured } from '@/lib/gemini-server';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '@/lib/categories';
import { parseNaturalText, ParsedItem } from '@/lib/mock-parser';
import { getTodayYMD } from '@/lib/format';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text = String(body?.text ?? '').trim();
    const todayYMD = String(body?.todayYMD || getTodayYMD());

    if (!text) {
      return NextResponse.json({ error: 'Teks input kosong' }, { status: 400 });
    }

    if (!isGeminiConfigured()) {
      const fallback = parseNaturalText(text);
      return NextResponse.json({
        ...fallback,
        provider: 'local-fallback',
      });
    }

    const systemInstruction = `Kamu adalah parser pencatatan keuangan pribadi berbahasa Indonesia.
Tanggal hari ini adalah ${todayYMD} (format YYYY-MM-DD).
Tugasmu: ekstrak semua transaksi dari kalimat pengguna menjadi JSON array dengan format:
{
  "items": [
    {
      "date": "YYYY-MM-DD",
      "type": "expense" | "income",
      "amount": number (bilangan bulat Rupiah, misal 25rb = 25000, 1.5jt = 1500000, sejuta = 1000000; 0 jika tidak jelas),
      "category": string,
      "note": string (keterangan singkat yang rapi)
    }
  ],
  "warnings": string[]
}

Aturan kategori WAJIB dipilih persis dari daftar berikut:
- Jika type = "expense": ${EXPENSE_CATEGORIES.join(', ')}
- Jika type = "income": ${INCOME_CATEGORIES.join(', ')}
Jika tidak ada nominal yang jelas, isi amount = 0 dan tambahkan peringatan di warnings.`;

    const raw = await callGemini({
      parts: [{ text }],
      systemInstruction,
      responseMimeType: 'application/json',
      temperature: 0.1,
    });

    const parsed = JSON.parse(raw);
    const rawItems: Record<string, unknown>[] = Array.isArray(parsed?.items)
      ? parsed.items
      : [];

    const items: ParsedItem[] = rawItems.map((it) => {
      const type = it.type === 'income' ? 'income' : 'expense';
      const validCats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
      const rawCat = String(it.category ?? '');
      const category = (validCats as readonly string[]).includes(rawCat)
        ? rawCat
        : type === 'income'
          ? 'Gaji'
          : 'Lainnya';
      const amount = Math.max(0, Math.round(Number(it.amount) || 0));
      const needs_review = amount <= 0;

      return {
        date: /^\d{4}-\d{2}-\d{2}$/.test(String(it.date ?? ''))
          ? String(it.date)
          : todayYMD,
        type,
        amount,
        category,
        note: String(it.note || category).trim(),
        source: 'ai_text',
        needs_review,
        warning: needs_review
          ? 'Nominal tidak terdeteksi jelas, mohon isi manual'
          : undefined,
      };
    });

    const warnings: string[] = Array.isArray(parsed?.warnings)
      ? parsed.warnings.map(String)
      : [];

    return NextResponse.json({
      items,
      warnings,
      provider: 'gemini-2.5-flash',
    });
  } catch (err) {
    console.error('Gemini parse error, falling back to local parser:', err);
    try {
      const body = await req.clone().json().catch(() => ({}));
      const text = String(body?.text ?? '').trim();
      if (text) {
        return NextResponse.json({
          ...parseNaturalText(text),
          provider: 'local-fallback',
        });
      }
    } catch (_) {}
    return NextResponse.json(
      { error: 'Gagal memproses teks transaksi' },
      { status: 500 }
    );
  }
}
