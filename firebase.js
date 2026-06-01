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

            async function signUpWithEmail(email, password) {
                return auth.createUserWithEmailAndPassword(email, password);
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
                sendPasswordReset,
                signOutUser,
                /** Returns the currently signed-in user, or null */
                currentUser() { return auth.currentUser; },
                /** Subscribe to auth state changes */
                onAuthStateChanged(cb) { return auth.onAuthStateChanged(cb); },
                /** Assign next sequential order number (transaction + count fallback). */
                async getNextOrderNumber() {
                    const counterRef = db.collection('metadata').doc('orderCounter');
                    try {
                        return await db.runTransaction(async (transaction) => {
                            const counterDoc = await transaction.get(counterRef);
                            const current = counterDoc.exists
                                ? Number(counterDoc.data().count) || 0
                                : 0;
                            const next = current + 1;
                            transaction.set(counterRef, { count: next }, { merge: true });
                            return next;
                        });
                    } catch (err) {
                        console.warn(
                            '[MairFirebase] orderCounter transaction failed, using order count fallback:',
                            err
                        );
                        const snap = await db.collection('orders').get();
                        return snap.size + 1;
                    }
                },
                /** Save an order document to Firestore */
                async saveOrder(orderData) {
                    const orderNumber = await window.MairFirebase.getNextOrderNumber();
                    return db.collection('orders').add({
                        ...orderData,
                        orderNumber,
                        status: orderData.status || 'pending',
                        trackingLink: orderData.trackingLink || '',
                        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                    });
                },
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
