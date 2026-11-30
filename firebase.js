// ============================================================
//  firebase.js — Mair Website Firebase Shared Module
//  Load this BEFORE auth-modal.js on every page.
// ============================================================

// ─── STEP 1: Paste your Firebase config here ─────────────────
//  Go to: Firebase Console → Project Settings → Your Apps → Web
//  Copy the firebaseConfig object and replace the block below.
const firebaseConfig = {
    apiKey: "AIzaSyAfip-f44oUeJqPYKN0lwv-RCTAxImjgWg",
    authDomain: "mair-website.firebaseapp.com",
    projectId: "mair-website",
    storageBucket: "mair-website.firebasestorage.app",
    messagingSenderId: "281825471767",
    appId: "1:281825471767:web:3650721418f9e33af5db52"
};
// ─────────────────────────────────────────────────────────────

(function () {
    'use strict';

    // Prevent double-initialisation
    if (window.MairFirebase) return;

    // Load Firebase SDK scripts dynamically so any HTML page can include just this one file.
    const SDK_VERSION = '9.22.2';
    const CDN = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;

    function loadScript(src) {
        return new Promise((resolve, reject) => {
            if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
            const s = document.createElement('script');
            s.src = src;
            s.onload = resolve;
            s.onerror = reject;
            document.head.appendChild(s);
        });
    }

    // We use the compat (v8-style) SDK so no bundler is needed.
    const scripts = [
        `${CDN}/firebase-app-compat.js`,
        `${CDN}/firebase-auth-compat.js`,
        `${CDN}/firebase-firestore-compat.js`,
    ];

    // Queue of callbacks to run once Firebase is ready
    const readyCallbacks = [];
    let isReady = false;

    // ── Initialise Firebase once all SDKs are loaded ──────────
    async function init() {
        try {
            // Load all scripts sequentially (order matters)
            for (const src of scripts) {
                await loadScript(src);
            }

            // Ensure default app exists (named apps e.g. on shop.html must not block auth).
            let app;
            try {
                app = firebase.app();
            } catch (e) {
                app = firebase.initializeApp(firebaseConfig);
            }

            const auth = firebase.auth(app);
            const db = firebase.firestore(app);

            // ── Auth helpers ────────────────────────────────────
            const googleProvider = new firebase.auth.GoogleAuthProvider();

            async function signInWithGoogle() {
                return auth.signInWithPopup(googleProvider);
            }

            async function signInWithEmail(email, password) {
                return auth.signInWithEmailAndPassword(email, password);
            }

            async function signUpWithEmail(email, password, phone) {
                const cred = await auth.createUserWithEmailAndPassword(email, password);
                if (phone && cred.user) {
                    await saveUserPhone(cred.user.uid, phone, {
                        email: cred.user.email || email,
                        displayName: cred.user.displayName || '',
                    });
                }
                return cred;
            }

            async function saveUserPhone(uid, phone, extra) {
                if (!uid || !phone) return;
                const user = auth.currentUser;
                if (!user || user.uid !== uid) {
                    throw new Error('You must be signed in to save your phone number.');
                }
                const idToken = await user.getIdToken();
                const res = await fetch('/api/save-user-profile', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${idToken}`,
                    },
                    body: JSON.stringify({
                        phone: String(phone).trim(),
                        email: (extra && extra.email) || user.email || '',
                        displayName: (extra && extra.displayName) || user.displayName || '',
                    }),
                });
                const payload = await res.json().catch(() => ({}));
                if (!res.ok) {
                    throw new Error(payload.error || 'Failed to save phone number.');
                }
                return payload;
            }

            async function getUserProfile(uid) {
                if (!uid) return null;
                const user = auth.currentUser;
                if (!user || user.uid !== uid) return null;
                try {
                    const idToken = await user.getIdToken();
                    const res = await fetch('/api/user-profile', {
                        headers: { Authorization: `Bearer ${idToken}` },
                    });
                    const payload = await res.json().catch(() => ({}));
                    if (!res.ok) return null;
                    return payload.profile || null;
                } catch (err) {
                    console.warn('[MairFirebase] getUserProfile failed:', err?.message || err);
                    return null;
                }
            }

            async function sendPasswordReset(email) {
                return auth.sendPasswordResetEmail(email);
            }

            async function signOutUser() {
                return auth.signOut();
            }

            // ── Expose global API ────────────────────────────────
            window.MairFirebase = {
                auth,
                db,
                signInWithGoogle,
                signInWithEmail,
                signUpWithEmail,
                saveUserPhone,
                getUserProfile,
                sendPasswordReset,
                signOutUser,
                /** Returns the currently signed-in user, or null */
                currentUser() { return auth.currentUser; },
                /** Subscribe to auth state changes */
                onAuthStateChanged(cb) { return auth.onAuthStateChanged(cb); },
                /** Save a contact form submission to Firestore */
                async saveContact(contactData) {
                    return db.collection('contactSubmissions').add({
                        ...contactData,
                        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                    });
                },
            };

            isReady = true;
            readyCallbacks.forEach(cb => cb(window.MairFirebase));
        } catch (err) {
            console.error('[MairFirebase] Failed to initialise Firebase:', err);
        }
    }

    // ── Public helper: run callback when Firebase is ready ────
    window.onMairFirebaseReady = function (cb) {
        if (isReady) {
            cb(window.MairFirebase);
        } else {
            readyCallbacks.push(cb);
        }
    };

    init();
})();
