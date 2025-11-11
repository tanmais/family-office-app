import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, password, database } = body;

    // Dummy authentication - admin/admin
    if (username === 'admin' && password === 'admin') {
      // Generate CSRF token
      const csrfToken = crypto.randomBytes(32).toString('hex');

      // Set session cookie
      const cookieStore = await cookies();
      cookieStore.set('session', JSON.stringify({
        user: {
          id: 1,
          email: 'admin',
          username: 'admin',
          full_name: 'Admin User',
          role: 'admin',
        },
        database,
        csrfToken,
      }), {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24, // 24 hours
      });

      return NextResponse.json({
        success: true,
        data: {
          id: 1,
          email: 'admin',
          username: 'admin',
          full_name: 'Admin User',
          role: 'admin',
          database,
          csrfToken,
        },
      });
    }

    return NextResponse.json(
      {
        success: false,
        error: 'Invalid credentials',
        message: 'Invalid username or password',
      },
      { status: 401 }
    );
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        message: 'Login failed',
      },
      { status: 500 }
    );
  }
}
