'use client';

import { useEffect, useState } from 'react';

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString();
}

export default function UsersPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [users, setUsers] = useState([]);

  useEffect(() => {
    let mounted = true;

    async function loadUsers() {
      try {
        setLoading(true);
        setError('');

        const res = await fetch('/admin/api/users', {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(payload?.error || 'Failed to load users');
        }

        if (!mounted) return;
        setUsers(Array.isArray(payload?.users) ? payload.users : []);
      } catch (e) {
        if (!mounted) return;
        setError(e?.message || 'Failed to load users');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadUsers();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Users</h1>
        <p className="text-sm text-neutral-400">Firebase Authentication users.</p>
      </div>

      <div className="border border-neutral-800 rounded overflow-hidden bg-neutral-950">
        {loading ? (
          <div className="p-6 text-sm text-neutral-300">Loading users...</div>
        ) : error ? (
          <div className="p-6 text-sm text-red-300">{error}</div>
        ) : users.length === 0 ? (
          <div className="p-6 text-sm text-neutral-300">No users found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-neutral-900/70 text-neutral-300">
                <tr className="border-b border-neutral-800">
                  <th className="text-left font-medium px-4 py-3">Name</th>
                  <th className="text-left font-medium px-4 py-3">Email</th>
                  <th className="text-left font-medium px-4 py-3">Created</th>
                  <th className="text-left font-medium px-4 py-3">Last Sign In</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.uid} className="border-b border-neutral-900 last:border-0">
                    <td className="px-4 py-3 text-neutral-100">{u.displayName || '—'}</td>
                    <td className="px-4 py-3 text-neutral-300">{u.email || '—'}</td>
                    <td className="px-4 py-3 text-neutral-300">{formatDate(u.creationTime)}</td>
                    <td className="px-4 py-3 text-neutral-300">{formatDate(u.lastSignInTime)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

