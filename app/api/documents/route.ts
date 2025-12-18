import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const ref_no = searchParams.get('ref_no');

    // 1. Fetch Single (Edit Mode)
    if (ref_no) {
        const [rows] = await pool.query<RowDataPacket[]>(
            'SELECT * FROM documents WHERE ref_no = ?', 
            [ref_no]
        );
        if (rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
        return NextResponse.json(rows[0]);
    }

    // 2. Search List (Dashboard)
    // Using fields: id, ref_no, document_type, candidate_name, location, document_date, file_path, file_path_offer, file_path_loi, version
    const query = `
      SELECT id, ref_no, document_type, candidate_name, location, document_date, 
             file_path, file_path_offer, file_path_loi, version 
      FROM documents 
      WHERE candidate_name LIKE ? OR ref_no LIKE ? OR location LIKE ?
      ORDER BY updated_at DESC, created_at DESC
    `;
    const values = [`%${search}%`, `%${search}%`, `%${search}%`];

    const [rows] = await pool.query(query, values);
    return NextResponse.json(rows);
  } catch (error) {
    return NextResponse.json({ error: 'Database error' }, { status: 500 });
  }
}