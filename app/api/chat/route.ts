import { NextRequest, NextResponse, connection } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabase-server';

export async function GET() {
  await connection();
  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) throw error;

    const chatMessages = (data ?? []).map((row) => ({
      id: String(row.id),
      role: row.role as 'user' | 'assistant',
      content: String(row.content),
      created_at: String(row.created_at),
      functionResult: row.function_result ?? undefined,
    }));

    return NextResponse.json({ chatMessages });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal memuat riwayat chat';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawList: Record<string, unknown>[] = Array.isArray(body?.messages)
      ? body.messages
      : body?.message
        ? [body.message]
        : [];

    if (rawList.length === 0) {
      return NextResponse.json({ error: 'Pesan kosong' }, { status: 400 });
    }

    const rows = rawList.map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: String(m.content ?? ''),
      function_result: m.functionResult ?? null,
    }));

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from('chat_messages')
      .insert(rows)
      .select('*');

    if (error) throw error;

    const chatMessages = (data ?? []).map((row) => ({
      id: String(row.id),
      role: row.role as 'user' | 'assistant',
      content: String(row.content),
      created_at: String(row.created_at),
      functionResult: row.function_result ?? undefined,
    }));

    return NextResponse.json({ chatMessages });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menyimpan pesan chat';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
