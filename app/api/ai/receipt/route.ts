import { NextRequest, NextResponse } from 'next/server';
import { callGemini, isGeminiConfigured } from '@/lib/gemini-server';
import { EXPENSE_CATEGORIES } from '@/lib/categories';
import { getTodayYMD } from '@/lib/format';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const imageBase64 = String(body?.imageBase64 ?? '').trim();
    const mimeType = String(body?.mimeType || 'image/jpeg');
    const todayYMD = String(body?.todayYMD || getTodayYMD());

    if (!imageBase64) {
      return NextResponse.json({ error: 'Gambar struk tidak ditemukan' }, { status: 400 });
    }

    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          error:
            'GEMINI_API_KEY belum dipasang di server (.env.local / Vercel). Gunakan contoh struk demo atau pasang GEMINI_API_KEY untuk OCR foto struk asli.',
          missingKey: true,
        },
        { status: 503 }
      );
    }

    const systemInstruction = `Kamu adalah sistem OCR struk belanja berbasis Vision AI.
Ekstrak informasi dari foto struk belanja menjadi JSON valid dengan struktur persis berikut:
{
  "merchant": string (nama toko/merchant),
  "date": "YYYY-MM-DD" (tanggal transaksi pada struk; jika tidak terbaca gunakan "${todayYMD}"),
  "total": number (total bayar akhir dalam Rupiah bilangan bulat),
  "items": [
    {
      "name": string (nama barang/item),
      "price": number (harga total baris item tersebut dalam Rupiah bilangan bulat),
      "category": string
    }
  ],
  "unreadable": boolean (true jika foto buram atau bukan struk),
  "warnings": string[]
}

Kategori tiap item WAJIB dipilih dari daftar: ${EXPENSE_CATEGORIES.join(', ')}.
Pastikan semua angka price dan total adalah integer Rupiah tanpa titik/koma.`;

    const raw = await callGemini({
      parts: [
        { text: 'Baca dan ekstrak seluruh detail struk belanja pada gambar ini.' },
        {
          inlineData: {
            mimeType,
            data: imageBase64,
          },
        },
      ],
      systemInstruction,
      responseMimeType: 'application/json',
      temperature: 0.1,
    });

    const parsed = JSON.parse(raw);
    const items = Array.isArray(parsed?.items)
      ? parsed.items.map((it: Record<string, unknown>) => {
          const rawCat = String(it.category ?? 'Belanja');
          const category = (EXPENSE_CATEGORIES as readonly string[]).includes(rawCat) ? rawCat : 'Belanja';
          return {
            name: String(it.name || 'Item Belanja'),
            price: Math.max(0, Math.round(Number(it.price) || 0)),
            category,
          };
        })
      : [];

    const totalFromItems = items.reduce((s: number, it: { price: number }) => s + it.price, 0);
    const total = Math.max(0, Math.round(Number(parsed?.total) || totalFromItems));

    return NextResponse.json({
      receipt: {
        merchant: String(parsed?.merchant || 'Merchant Tidak Diketahui'),
        date: /^\d{4}-\d{2}-\d{2}$/.test(String(parsed?.date ?? ''))
          ? String(parsed.date)
          : todayYMD,
        total,
        items:
          items.length > 0
            ? items
            : [{ name: 'Total Belanja', price: total, category: 'Belanja' }],
        unreadable: Boolean(parsed?.unreadable),
        warnings: Array.isArray(parsed?.warnings)
          ? parsed.warnings.map(String)
          : [],
      },
      provider: 'gemini-2.5-flash',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal membaca struk dengan Gemini AI';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
