import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

// GET: List all users
export async function GET(req: Request) {
  try {
    const [rows] = await pool.query<RowDataPacket[]>('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC');
    return NextResponse.json(rows);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST: Add a new user
export async function POST(req: Request) {
  try {
    const { name, email, password, role } = await req.json();
    
    if (!name || !email || !password) {
        return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, password, role || 'user']
    );

    return NextResponse.json({ success: true, id: result.insertId });
  } catch (error: any) {
    // Handle duplicate email error
    if (error.code === 'ER_DUP_ENTRY') {
        return NextResponse.json({ error: 'Email already exists' }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE: Remove a user
export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });

    await pool.query('DELETE FROM users WHERE id = ?', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT: Change Password
export async function PUT(req: Request) {
  try {
    const { id, password } = await req.json();

    if (!id || !password) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });

    await pool.query('UPDATE users SET password = ? WHERE id = ?', [password, id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}