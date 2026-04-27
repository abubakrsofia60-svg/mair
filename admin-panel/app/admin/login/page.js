'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from 'firebase/auth';

import { getClientAuth, getGoogleProvider } from '@/lib/firebaseClient';

function friendlyAuthError(err) {
  const code = err?.code || '';
  const map = {
    'auth/user-not-found': 'No account found for this email.',
    'auth/wrong-password': 'Incorrect password. Try again.',
    'auth/email-already-in-use': 'An account already exists for this email.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/popup-closed-by-user': 'Sign-in popup closed. Please try again.',
    'auth/network-request-failed': 'Network error. Check your connection and retry.',
  };
  return map[code] || err?.message || 'Something went wrong. Please try again.';
}

export default function AdminLoginPage() {
  const router = useRouter();
  const auth = getClientAuth();
  const googleProvider = getGoogleProvider();
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function completeLogin(user) {
    const idToken = await user.getIdToken();
    const res = await fetch('/admin/api/auth/session-cookie', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ idToken }),
    });
    if (!res.ok) {
      const payload = await res.json().catch(() => ({}));
      throw new Error(payload?.error || 'Failed to create admin session.');
    }
    router.push('/admin/listings');
  }

  async function handleGoogle() {
    if (!auth) {
      setError('Firebase client env vars are not configured. Set NEXT_PUBLIC_FIREBASE_* in .env.local.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await completeLogin(result.user);
    } catch (err) {
      setError(friendlyAuthError(err));
      setSubmitting(false);
    }
  }

  async function handleEmail() {
    if (!auth) {
      setError('Firebase client env vars are not configured. Set NEXT_PUBLIC_FIREBASE_* in .env.local.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      if (mode === 'signin') {
        const result = await signInWithEmailAndPassword(auth, email.trim(), password);
        await completeLogin(result.user);
      } else {
        const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await completeLogin(result.user);
      }
    } catch (err) {
      setError(friendlyAuthError(err));
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-black text-neutral-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded border border-neutral-800 bg-neutral-950 p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Admin Login</h1>
          <p className="text-sm text-neutral-400">Sign in to manage listings.</p>
        </div>

        <div className="flex gap-2 mb-4">
          <button
            type="button"
            onClick={() => setMode('signin')}
            className={
              'flex-1 rounded px-3 py-2 text-sm border ' +
              (mode === 'signin' ? 'bg-neutral-800 border-neutral-700' : 'bg-transparent border-neutral-800')
            }
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={
              'flex-1 rounded px-3 py-2 text-sm border ' +
              (mode === 'signup' ? 'bg-neutral-800 border-neutral-700' : 'bg-transparent border-neutral-800')
            }
          >
            Create Account
          </button>
        </div>

        <button
          type="button"
          disabled={submitting || !auth}
          onClick={handleGoogle}
          className="w-full rounded bg-white text-black py-2.5 text-sm font-semibold disabled:opacity-60 mb-3"
        >
          {submitting ? 'Please wait…' : 'Continue with Google'}
        </button>

        <div className="flex items-center gap-3 my-4">
          <div className="h-px flex-1 bg-neutral-800" />
          <div className="text-xs text-neutral-500 uppercase">or</div>
          <div className="h-px flex-1 bg-neutral-800" />
        </div>

        <div className="space-y-3">
          <label className="block">
            <div className="text-xs text-neutral-400 uppercase tracking-wide mb-1">Email</div>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              disabled={!auth}
              className="w-full rounded border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm"
              placeholder="you@company.com"
              autoComplete="email"
            />
          </label>

          <label className="block">
            <div className="text-xs text-neutral-400 uppercase tracking-wide mb-1">Password</div>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              disabled={!auth}
              className="w-full rounded border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm"
              placeholder="••••••••"
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            />
          </label>

          {error ? <div className="text-sm text-red-300">{error}</div> : null}

          <button
            type="button"
            disabled={submitting || !auth}
            onClick={handleEmail}
            className="w-full rounded bg-neutral-100 text-neutral-950 py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            {mode === 'signin' ? 'Sign In' : 'Create Account'}
          </button>
        </div>
      </div>
    </div>
  );
}

