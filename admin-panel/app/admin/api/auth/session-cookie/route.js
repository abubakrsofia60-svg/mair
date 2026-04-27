import { NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebaseAdmin';

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const idToken = body?.idToken;
    if (!idToken || typeof idToken !== 'string') {
      return NextResponse.json({ error: 'Missing idToken' }, { status: 400 });
    }

    await adminAuth().verifyIdToken(idToken);

    const expiresInMs = 1000 * 60 * 60 * 24 * 5;
    const sessionCookie = await adminAuth().createSessionCookie(idToken, { expiresIn: expiresInMs });

    const res = NextResponse.json({ status: 'ok' });
    res.cookies.set('session', sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: Math.floor(expiresInMs / 1000),
    });
    return res;
  } catch (err) {
    return NextResponse.json({ error: err?.message || 'Unauthorized' }, { status: 401 });
  }
}

