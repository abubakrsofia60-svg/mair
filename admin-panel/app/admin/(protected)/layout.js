import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';

import { adminAuth } from '@/lib/firebaseAdmin';
import LogoutButton from './logout-button';

export default async function ProtectedLayout({ children }) {
  const sessionCookie = cookies().get('session')?.value;
  if (!sessionCookie) redirect('/admin/login');

  try {
    await adminAuth().verifySessionCookie(sessionCookie, true);
  } catch {
    redirect('/admin/login');
  }

  return (
    <div className="min-h-screen bg-black text-neutral-100">
      <header className="border-b border-neutral-800">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
          <div className="text-sm font-semibold">Admin</div>
          <nav className="flex items-center gap-3">
            <Link className="text-sm text-neutral-300 hover:text-neutral-100 hover:underline" href="/admin/listings">
              Listings
            </Link>
            <Link className="text-sm text-neutral-300 hover:text-neutral-100 hover:underline" href="/admin/users">
              Users
            </Link>
            <LogoutButton />
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}

