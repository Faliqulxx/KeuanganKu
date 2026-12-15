import { NextResponse, connection } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabase-server';

export async function GET() {
  await connection();
  try {
    const supabase = getSupabaseServerClient();

    const [txRes, budgetRes, chatRes] = await Promise.all([
      supabase
        .from('transactions')
        .select('*')
        .order('date', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase.from('budgets').select('category, limit_amount'),
      supabase
        .from('chat_messages')
        .select('*')
        .order('created_at', { ascending: true }),
    ]);

    if (txRes.error) throw txRes.error;
    if (budgetRes.error) throw budgetRes.error;
    if (chatRes.error) throw chatRes.error;

    const transactions = (txRes.data ?? []).map((row) => ({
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
    }));

    const budgets: Record<string, number> = {};
    for (const row of budgetRes.data ?? []) {
      budgets[String(row.category)] = Number(row.limit_amount);
    }

    const chatMessages = (chatRes.data ?? []).map((row) => ({
      id: String(row.id),
      role: row.role as 'user' | 'assistant',
      content: String(row.content),
      created_at: String(row.created_at),
      functionResult: row.function_result ?? undefined,
    }));

    return NextResponse.json({
      transactions,
      budgets,
      chatMessages,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal memuat data dari Supabase';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
