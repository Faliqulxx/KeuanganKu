import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabase-server';

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params;
    const body = await req.json();

    const patch: Record<string, unknown> = {};
    if (body.date !== undefined) patch.date = String(body.date);
    if (body.type !== undefined) patch.type = body.type === 'income' ? 'income' : 'expense';
    if (body.amount !== undefined) patch.amount = Math.max(0, Math.round(Number(body.amount) || 0));
    if (body.category !== undefined) patch.category = String(body.category);
    if (body.note !== undefined) patch.note = String(body.note);
    if (body.source !== undefined) patch.source = String(body.source);
    if (body.needs_review !== undefined) patch.needs_review = Boolean(body.needs_review);

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from('transactions')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw error;

    return NextResponse.json({
      transaction: {
        id: String(data.id),
        date: String(data.date),
        type: data.type as 'income' | 'expense',
        amount: Number(data.amount),
        category: String(data.category),
        note: String(data.note ?? ''),
        source: data.source,
        needs_review: Boolean(data.needs_review),
        created_at: String(data.created_at),
        updated_at: String(data.updated_at),
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal memperbarui transaksi';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params;
    const supabase = getSupabaseServerClient();
    const { error } = await supabase.from('transactions').delete().eq('id', id);

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menghapus transaksi';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
