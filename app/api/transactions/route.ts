import { NextRequest, NextResponse, connection } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabase-server';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function mapTransactionRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    date: String(row.date),
    type: row.type as 'income' | 'expense',
    amount: Number(row.amount),
    category: String(row.category),
    note: String(row.note ?? ''),
    source: row.source,
    needs_review: Boolean(row.needs_review),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function GET() {
  await connection();
  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) throw error;
    return NextResponse.json({
      transactions: (data ?? []).map(mapTransactionRow),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal memuat transaksi';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawItems: Record<string, unknown>[] = Array.isArray(body?.transactions)
      ? body.transactions
      : body?.transaction
        ? [body.transaction]
        : [];

    if (rawItems.length === 0) {
      return NextResponse.json({ error: 'Data transaksi kosong' }, { status: 400 });
    }

    const payload = rawItems.map((item) => {
      const row: Record<string, unknown> = {
        date: String(item.date),
        type: item.type === 'income' ? 'income' : 'expense',
        amount: Math.max(0, Math.round(Number(item.amount) || 0)),
        category: String(item.category || 'Lainnya'),
        note: String(item.note ?? ''),
        source: item.source || 'manual',
        needs_review: Boolean(item.needs_review),
      };
      if (typeof item.id === 'string' && UUID_REGEX.test(item.id)) {
        row.id = item.id;
      }
      return row;
    });

    const supabase = getSupabaseServerClient();
    const allHaveExplicitUuid = payload.every((r) => typeof r.id === 'string');
    const query = allHaveExplicitUuid
      ? supabase.from('transactions').upsert(payload, { onConflict: 'id' })
      : supabase.from('transactions').insert(
          payload.map(({ id: _omit, ...rest }) => rest)
        );

    const { data, error } = await query.select('*');

    if (error) throw error;

    return NextResponse.json({
      transactions: (data ?? []).map(mapTransactionRow),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menyimpan transaksi';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
