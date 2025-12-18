import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const ref_no = searchParams.get('ref_no');

    if (!ref_no) return NextResponse.json({ error: 'Ref No required' }, { status: 400 });

    const [docs] = await pool.query<RowDataPacket[]>('SELECT id FROM documents WHERE ref_no = ?', [ref_no]);
    if (docs.length === 0) return NextResponse.json([]);

    const docId = docs[0].id;

    const [history] = await pool.query(
      `SELECT version, file_path_offer, file_path_loi, file_path_relieving, created_at 
       FROM document_history 
       WHERE document_id = ? 
       ORDER BY version DESC`,
      [docId]
    );

    return NextResponse.json(history);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}