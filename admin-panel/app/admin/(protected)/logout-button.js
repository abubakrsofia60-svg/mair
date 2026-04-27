'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onLogout() {
    try {
      setLoading(true);
      await fetch('/admin/api/auth/logout', { method: 'POST', credentials: 'include' });
    } finally {
      router.push('/admin/login');
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={onLogout}
      disabled={loading}
      className="rounded border border-neutral-700 px-3 py-2 text-sm disabled:opacity-60"
    >
      {loading ? 'Signing out…' : 'Logout'}
    </button>
  );
}

