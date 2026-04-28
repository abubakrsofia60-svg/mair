import { NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebaseAdmin';

function mapUser(user) {
  return {
    uid: user.uid,
    email: user.email || '',
    displayName: user.displayName || '',
    creationTime: user.metadata?.creationTime || null,
    lastSignInTime: user.metadata?.lastSignInTime || null,
  };
}

export async function GET() {
  try {
    const auth = adminAuth();
    const users = [];
    let pageToken;

    do {
      const result = await auth.listUsers(1000, pageToken);
      users.push(...result.users.map(mapUser));
      pageToken = result.pageToken;
    } while (pageToken);

    users.sort((a, b) => {
      const aTime = a.creationTime ? new Date(a.creationTime).getTime() : 0;
      const bTime = b.creationTime ? new Date(b.creationTime).getTime() : 0;
      return bTime - aTime;
    });

    return NextResponse.json({ users });
  } catch (err) {
    return NextResponse.json({ error: err?.message || 'Failed to fetch users' }, { status: 500 });
  }
}

