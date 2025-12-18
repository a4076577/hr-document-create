import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    // 1. Server-Side Hardcoded Admin (Emergency Access)
    if (email === 'abc@abc.in' && password === '111111') {
      return NextResponse.json({
        success: true,
        user: { id: 0, name: 'Super Admin', email: 'abc@abc.in', role: 'admin' }
      });
    }

    // 2. Database Check
    // Using fields: id, name, email, role, password
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, name, email, role, password FROM users WHERE email = ?',
      [email]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const user = rows[0];

    // Direct string comparison (Matches your current schema)
    if (user.password !== password) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    return NextResponse.json({
      success: true,
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });

  } catch (error: any) {
    console.error('Login Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}