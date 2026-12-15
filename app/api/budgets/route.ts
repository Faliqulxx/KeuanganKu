import { NextRequest, NextResponse, connection } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabase-server';

export async function GET() {
  await connection();
  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from('budgets')
      .select('category, limit_amount');

    if (error) throw error;

    const budgets: Record<string, number> = {};
    for (const row of data ?? []) {
      budgets[String(row.category)] = Number(row.limit_amount);
    }

    return NextResponse.json({ budgets });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal memuat anggaran';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const rawBudgets: Record<string, number> =
      body?.budgets && typeof body.budgets === 'object'
        ? body.budgets
        : body?.category
          ? { [String(body.category)]: Number(body.limit) || 0 }
          : {};

    const rows = Object.entries(rawBudgets)
      .filter(([, val]) => Number(val) > 0)
      .map(([category, val]) => ({
        category,
        limit_amount: Math.round(Number(val)),
      }));

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Data anggaran tidak valid' }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from('budgets')
      .upsert(rows, { onConflict: 'category' })
      .select('category, limit_amount');

    if (error) throw error;

    const budgets: Record<string, number> = {};
    for (const row of data ?? []) {
      budgets[String(row.category)] = Number(row.limit_amount);
    }

    return NextResponse.json({ budgets });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menyimpan anggaran';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
