import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Define Public Paths (No Login Required)
  const publicPaths = [
    '/login', 
    '/api/auth/login', 
    '/favicon.ico',
    '/logo.png' // If you have a logo
  ];

  // Allow Next.js internals (static files, images, etc.)
  if (pathname.startsWith('/_next') || publicPaths.includes(pathname)) {
    return NextResponse.next();
  }

  // 2. Check for Authentication Cookie
  // We verify if the 'auth_token' cookie exists.
  const token = request.cookies.get('auth_token')?.value;

  // 3. Handle Unauthorized Access
  if (!token) {
    // If trying to access an API route without a token, return 401 JSON
    if (pathname.startsWith('/api')) {
      return NextResponse.json({ error: 'Unauthorized: Please log in' }, { status: 401 });
    }
    // If trying to access a Page, redirect to Login
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // 4. Allow Access if Token Exists
  return NextResponse.next();
}

// Apply to everything except static assets
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};