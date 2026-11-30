// ============================================================
//  auth-modal.js — Mair Auth Modal + Navbar Auth State
//  Requires firebase.js to be loaded first.
// ============================================================

(function () {
    'use strict';

    // ── Inject CSS ────────────────────────────────────────────
    const style = document.createElement('style');
    style.textContent = `
        /* ── Modal backdrop ── */
        #mair-auth-backdrop {
            position: fixed; inset: 0; z-index: 9998;
            background: rgba(0,0,0,0.85);
            backdrop-filter: blur(4px);
            display: flex; align-items: center; justify-content: center;
            opacity: 0; visibility: hidden;
            transition: opacity 0.25s ease, visibility 0.25s ease;
        }
        #mair-auth-backdrop.open {
            opacity: 1; visibility: visible;
        }
        /* ── Modal card ── */
        #mair-auth-modal {
            background: #111;
            border: 1px solid #2a2a2a;
            border-radius: 2px;
            padding: 40px 36px;
            width: 100%; max-width: 420px;
            position: relative; z-index: 9999;
            transform: translateY(24px);
            transition: transform 0.25s ease;
            font-family: 'Inter', sans-serif;
        }
        #mair-auth-backdrop.open #mair-auth-modal {
            transform: translateY(0);
        }
        #mair-auth-modal h2 {
            font-family: 'Playfair Display', serif;
            font-size: 1.75rem; font-weight: 700;
            color: #f5f5f0; margin-bottom: 6px;
        }
        #mair-auth-modal .auth-subtitle {
            font-size: 0.8rem; color: #666;
            text-transform: uppercase; letter-spacing: 0.08em;
            margin-bottom: 28px;
        }
        /* Tabs */
        .auth-tabs {
            display: flex; border-bottom: 1px solid #2a2a2a;
            margin-bottom: 28px;
        }
        .auth-tab {
            flex: 1; padding: 10px 0;
            font-size: 0.75rem; text-transform: uppercase;
            letter-spacing: 0.1em; cursor: pointer;
            color: #555; border: none; background: none;
            border-bottom: 2px solid transparent;
            transition: color 0.2s, border-color 0.2s;
        }
        .auth-tab.active {
            color: #f5f5f0; border-bottom-color: #f5f5f0;
        }
        /* Google button */
        .auth-google-btn {
            width: 100%; padding: 12px;
            background: #fff; color: #111;
            border: none; border-radius: 2px;
            font-size: 0.8rem; font-weight: 700;
            text-transform: uppercase; letter-spacing: 0.1em;
            cursor: pointer; display: flex;
            align-items: center; justify-content: center; gap: 10px;
            transition: background 0.2s, transform 0.15s;
            margin-bottom: 20px;
        }
        .auth-google-btn:hover { background: #e8e8e8; transform: scale(1.01); }
        .auth-google-btn svg { flex-shrink: 0; }
        /* Divider */
        .auth-divider {
            display: flex; align-items: center; gap: 12px;
            color: #444; font-size: 0.7rem;
            text-transform: uppercase; letter-spacing: 0.1em;
            margin-bottom: 20px;
        }
        .auth-divider::before, .auth-divider::after {
            content: ''; flex: 1; height: 1px; background: #2a2a2a;
        }
        /* Form fields */
        .auth-field { margin-bottom: 16px; }
        .auth-field label {
            display: block; font-size: 0.7rem;
            text-transform: uppercase; letter-spacing: 0.1em;
            color: #888; margin-bottom: 8px;
        }
        .auth-field input {
            width: 100%; padding: 12px 14px;
            background: #1a1a1a; border: 1px solid #2a2a2a;
            color: #f5f5f0; font-size: 0.875rem;
            border-radius: 2px; outline: none;
            transition: border-color 0.2s;
            box-sizing: border-box;
        }
        .auth-field input:focus { border-color: #f5f5f0; }
        /* Submit button */
        .auth-submit-btn {
            width: 100%; padding: 13px;
            background: #f5f5f0; color: #000;
            border: none; cursor: pointer;
            font-size: 0.75rem; font-weight: 700;
            text-transform: uppercase; letter-spacing: 0.12em;
            transition: background 0.2s, transform 0.15s;
            display: flex; align-items: center; justify-content: center; gap: 8px;
        }
        .auth-submit-btn:hover { background: #ddd; transform: scale(1.01); }
        .auth-submit-btn:disabled { opacity: 0.55; cursor: not-allowed; transform: none; }
        /* Error / reset link */
        .auth-error {
            color: #e57373; font-size: 0.78rem;
            margin-top: 12px; min-height: 18px;
        }
        .auth-reset-link {
            display: block; text-align: right;
            font-size: 0.72rem; color: #555;
            cursor: pointer; margin-top: -8px; margin-bottom: 16px;
            background: none; border: none; text-decoration: underline;
        }
        .auth-reset-link:hover { color: #f5f5f0; }
        /* Close button */
        #mair-auth-close {
            position: absolute; top: 16px; right: 20px;
            background: none; border: none; color: #555;
            font-size: 1.4rem; cursor: pointer; line-height: 1;
            transition: color 0.2s;
        }
        #mair-auth-close:hover { color: #f5f5f0; }
        /* Spinner */
        .auth-spinner {
            display: inline-block; width: 14px; height: 14px;
            border: 2px solid transparent;
            border-top-color: currentColor;
            border-radius: 50%;
            animation: auth-spin 0.65s linear infinite;
        }
        @keyframes auth-spin { to { transform: rotate(360deg); } }
        /* ── Navbar auth area ── */
        #mair-nav-auth {
            display: flex; align-items: center; gap: 8px;
        }
        #mair-nav-login-btn {
            cursor: pointer;
        }
        #mair-nav-login-btn:hover { opacity: 0.7; }
        /* User avatar chip */
        #mair-nav-user {
            position: relative; display: none; align-items: center; gap: 8px;
        }
        #mair-nav-avatar {
            width: 28px; height: 28px;
            border-radius: 50%; background: #2a2a2a;
            border: 1px solid #444;
            display: flex; align-items: center; justify-content: center;
            font-size: 0.7rem; font-weight: 700; cursor: pointer;
            color: #f5f5f0; text-transform: uppercase;
            transition: border-color 0.2s;
        }
        #mair-nav-avatar:hover { border-color: #f5f5f0; }
        #mair-nav-display-name {
            font-size: 0.75rem; text-transform: uppercase;
            letter-spacing: 0.06em; color: #c0c0c0; cursor: default;
        }
        /* Dropdown */
        #mair-nav-dropdown {
            position: absolute; top: calc(100% + 12px); right: 0;
            background: #111; border: 1px solid #2a2a2a;
            min-width: 160px; padding: 8px 0;
            opacity: 0; visibility: hidden;
            transition: opacity 0.15s, visibility 0.15s;
            z-index: 9000;
        }
        #mair-nav-user:hover #mair-nav-dropdown,
        #mair-nav-user.open #mair-nav-dropdown {
            opacity: 1; visibility: visible;
        }
        .mair-dropdown-item {
            display: block; padding: 10px 18px;
            font-size: 0.72rem; text-transform: uppercase;
            letter-spacing: 0.08em; color: #c0c0c0;
            cursor: pointer; background: none; border: none;
            width: 100%; text-align: left;
            transition: color 0.15s, background 0.15s;
        }
        .mair-dropdown-item:hover { color: #f5f5f0; background: #1a1a1a; }
        /* Mobile auth link */
        #mair-mobile-auth-link {
            display: block; padding: 12px 0;
            font-size: 0.75rem; text-transform: uppercase;
            letter-spacing: 0.08em; border-bottom: 1px solid #1f1f1f;
            cursor: pointer; color: #f5f5f0;
            background: none; border-left: none; border-right: none; border-top: none;
            width: 100%; text-align: left;
            transition: opacity 0.2s;
        }
        #mair-mobile-auth-link:hover { opacity: 0.7; }

        /* ── Mobile top-bar: hidden on desktop, flex on mobile ── */
        #mair-mobile-topbar { display: none !important; }
        @media (max-width: 767px) {
            #mair-mobile-topbar { display: flex !important; align-items: center; gap: 12px; }
        }

        /* ── Mobile menu: dropdown instead of slide-out drawer ── */
        @media (max-width: 767px) {
            #mobile-menu {
                transform: none !important;
                position: fixed !important;
                top: 57px !important;
                left: 0 !important; right: 0 !important;
                width: 100% !important; height: auto !important;
                max-height: 0 !important;
                overflow: hidden !important;
                border-right: none !important;
                border-bottom: 1px solid #1a1a1a;
                transition: max-height 0.35s ease !important;
                padding: 0 !important;
            }
            #mobile-menu.open {
                max-height: 85vh !important;
                overflow-y: auto !important;
            }
            #mobile-menu > div {
                padding: 1.25rem 1.5rem !important;
            }
            #menu-overlay {
                top: 57px !important;
            }
        }
    `;
    document.head.appendChild(style);

    // ── Inject Modal HTML ─────────────────────────────────────
    const backdrop = document.createElement('div');
    backdrop.id = 'mair-auth-backdrop';
    backdrop.innerHTML = `
        <div id="mair-auth-modal" role="dialog" aria-modal="true" aria-label="Sign in to Mair">
            <button id="mair-auth-close" aria-label="Close">&#x2715;</button>
            <h2>mair.</h2>
            <p class="auth-subtitle">Your account</p>

            <div class="auth-tabs">
                <button class="auth-tab active" data-tab="signin">Sign In</button>
                <button class="auth-tab" data-tab="signup">Sign Up</button>
            </div>

            <!-- Google -->
            <button class="auth-google-btn" id="auth-google-btn">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
                    <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z" fill="#34A853"/>
                    <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
                    <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.958L3.964 6.29C4.672 4.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
                </svg>
                Continue with Google
            </button>

            <div class="auth-divider">or</div>

            <!-- Email form -->
            <form id="auth-email-form" novalidate>
                <div class="auth-field">
                    <label for="auth-email">Email</label>
                    <input type="email" id="auth-email" name="email" autocomplete="email" required>
                </div>
                <div class="auth-field" id="auth-phone-field" style="display:none;">
                    <label for="auth-phone">Phone Number *</label>
                    <input type="tel" id="auth-phone" name="phone" autocomplete="tel" placeholder="+91 98765 43210" inputmode="tel">
                </div>
                <div class="auth-field">
                    <label for="auth-password">Password</label>
                    <input type="password" id="auth-password" name="password" autocomplete="current-password" required>
                </div>
                <button type="button" class="auth-reset-link" id="auth-forgot-link">Forgot password?</button>
                <button type="submit" class="auth-submit-btn" id="auth-submit-btn">
                    Sign In
                </button>
                <p class="auth-error" id="auth-error-msg"></p>
            </form>
        </div>
    `;
    document.body.appendChild(backdrop);

    // ── State ─────────────────────────────────────────────────
    let currentTab = 'signin';

    // ── Helpers ───────────────────────────────────────────────
    function setError(msg) {
        document.getElementById('auth-error-msg').textContent = msg;
    }
    function clearError() { setError(''); }

    function setSubmitLoading(loading) {
        const btn = document.getElementById('auth-submit-btn');
        const form = document.getElementById('auth-email-form');
        if (loading) {
            btn.disabled = true;
            btn.innerHTML = `<span class="auth-spinner"></span> Please wait…`;
        } else {
            btn.disabled = false;
            if (form && form.dataset.mode === 'complete-phone') {
                btn.textContent = 'Save Phone Number';
            } else {
                btn.textContent = currentTab === 'signin' ? 'Sign In' : 'Create Account';
            }
        }
    }

    function isValidPhone(phone) {
        const digits = String(phone || '').replace(/\D/g, '');
        return digits.length >= 7 && digits.length <= 15;
    }

    function resetCompletePhoneMode() {
        const form = document.getElementById('auth-email-form');
        if (form) form.dataset.mode = '';
        const passwordField = document.getElementById('auth-password')?.closest('.auth-field');
        if (passwordField) passwordField.style.display = '';
    }

    function switchTab(tab) {
        currentTab = tab;
        resetCompletePhoneMode();
        document.querySelectorAll('.auth-tab').forEach(t => {
            t.classList.toggle('active', t.dataset.tab === tab);
        });
        document.getElementById('auth-submit-btn').textContent =
            tab === 'signin' ? 'Sign In' : 'Create Account';
        document.getElementById('auth-password').autocomplete =
            tab === 'signin' ? 'current-password' : 'new-password';
        document.getElementById('auth-forgot-link').style.display =
            tab === 'signin' ? '' : 'none';
        const phoneField = document.getElementById('auth-phone-field');
        const phoneInput = document.getElementById('auth-phone');
        if (phoneField) phoneField.style.display = tab === 'signup' ? '' : 'none';
        if (phoneInput) {
            phoneInput.required = tab === 'signup';
            if (tab !== 'signup') phoneInput.value = '';
        }
        clearError();
    }

    // ── Open / Close ──────────────────────────────────────────
    function openModal() {
        backdrop.classList.add('open');
        document.body.style.overflow = 'hidden';
        setTimeout(() => document.getElementById('auth-email').focus(), 250);
    }
    function closeModal() {
        backdrop.classList.remove('open');
        document.body.style.overflow = '';
        resetCompletePhoneMode();
        clearError();
    }

    // Close on backdrop click
    backdrop.addEventListener('click', e => { if (e.target === backdrop) closeModal(); });
    document.getElementById('mair-auth-close').addEventListener('click', closeModal);

    // Tab switching
    document.querySelectorAll('.auth-tab').forEach(tab => {
        tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });

    // ── Auth Actions ──────────────────────────────────────────
    function enterCompletePhoneMode(user) {
        currentTab = 'signup';
        document.querySelectorAll('.auth-tab').forEach(t => {
            t.classList.toggle('active', t.dataset.tab === 'signup');
        });
        const phoneField = document.getElementById('auth-phone-field');
        const phoneInput = document.getElementById('auth-phone');
        if (phoneField) phoneField.style.display = '';
        if (phoneInput) {
            phoneInput.required = true;
            phoneInput.focus();
        }
        document.getElementById('auth-email').value = (user && user.email) || '';
        document.getElementById('auth-password').closest('.auth-field').style.display = 'none';
        document.getElementById('auth-forgot-link').style.display = 'none';
        document.getElementById('auth-submit-btn').textContent = 'Save Phone Number';
        document.getElementById('auth-email-form').dataset.mode = 'complete-phone';
        setError('Phone number is required to finish signing up.');
    }

    document.getElementById('auth-google-btn').addEventListener('click', async () => {
        clearError();
        try {
            const cred = await window.MairFirebase.signInWithGoogle();
            const user = cred && cred.user;
            if (user) {
                const profile = await window.MairFirebase.getUserProfile(user.uid);
                if (!profile || !isValidPhone(profile.phone)) {
                    enterCompletePhoneMode(user);
                    return;
                }
            }
            closeModal();
        } catch (err) {
            setError(friendlyError(err));
        }
    });

    document.getElementById('auth-forgot-link').addEventListener('click', async () => {
        const email = document.getElementById('auth-email').value.trim();
        if (!email) { setError('Enter your email address first.'); return; }
        try {
            await window.MairFirebase.sendPasswordReset(email);
            setError('');
            document.getElementById('auth-error-msg').style.color = '#81c784';
            document.getElementById('auth-error-msg').textContent = 'Password reset email sent!';
        } catch (err) {
            setError(friendlyError(err));
        }
    });

    document.getElementById('auth-email-form').addEventListener('submit', async e => {
        e.preventDefault();
        clearError();
        const form = e.target;
        const email = document.getElementById('auth-email').value.trim();
        const password = document.getElementById('auth-password').value;
        const phone = document.getElementById('auth-phone').value.trim();

        // Google users completing phone only
        if (form.dataset.mode === 'complete-phone') {
            if (!isValidPhone(phone)) {
                setError('Please enter a valid phone number.');
                return;
            }
            setSubmitLoading(true);
            try {
                const user = window.MairFirebase.currentUser();
                if (!user) { setError('Please sign in again.'); return; }
                await window.MairFirebase.saveUserPhone(user.uid, phone, {
                    email: user.email || email,
                    displayName: user.displayName || '',
                });
                form.dataset.mode = '';
                document.getElementById('auth-password').closest('.auth-field').style.display = '';
                closeModal();
            } catch (err) {
                setError(friendlyError(err));
            } finally {
                setSubmitLoading(false);
            }
            return;
        }

        if (!email || !password) { setError('Please fill in all fields.'); return; }
        if (currentTab === 'signup' && !isValidPhone(phone)) {
            setError('Please enter a valid phone number.');
            return;
        }

        setSubmitLoading(true);
        try {
            if (currentTab === 'signin') {
                await window.MairFirebase.signInWithEmail(email, password);
            } else {
                await window.MairFirebase.signUpWithEmail(email, password, phone);
            }
            closeModal();
        } catch (err) {
            setError(friendlyError(err));
        } finally {
            setSubmitLoading(false);
        }
    });

    function friendlyError(err) {
        const code = err.code || '';
        const map = {
            'auth/user-not-found': 'No account found with that email.',
            'auth/wrong-password': 'Incorrect password. Try again.',
            'auth/email-already-in-use': 'An account with this email already exists.',
            'auth/weak-password': 'Password must be at least 6 characters.',
            'auth/invalid-email': 'Please enter a valid email address.',
            'auth/popup-closed-by-user': 'Sign-in popup was closed. Please try again.',
            'auth/network-request-failed': 'Network error. Check your connection.',
            'auth/invalid-credential': 'Invalid email or password.',
        };
        return map[code] || err.message || 'Something went wrong. Please try again.';
    }

    // ── Inject Navbar Auth UI ─────────────────────────────────
    function injectNavbarAuth() {
        // ── 1. Desktop nav auth (login / avatar chip) ─────────
        const desktopNav = Array.from(document.querySelectorAll('nav div')).find(el =>
            el.classList.contains('hidden') && el.classList.contains('items-center') && el.classList.contains('space-x-8')
        );
        if (desktopNav) {
            const navAuth = document.createElement('div');
            navAuth.id = 'mair-nav-auth';
            navAuth.innerHTML = `
                <span id="mair-nav-login-btn" class="hover-fade text-sm uppercase tracking-wider cursor-pointer">Login</span>
                <div id="mair-nav-user">
                    <div id="mair-nav-avatar" title="Account">?</div>
                    <span id="mair-nav-display-name"></span>
                    <div id="mair-nav-dropdown">
                        <a class="mair-dropdown-item" id="mair-nav-my-orders" href="my-orders.html">My Orders</a>
                        <button class="mair-dropdown-item" id="mair-nav-signout">Sign Out</button>
                    </div>
                </div>
            `;
            const cartLink = desktopNav.querySelector('a[href="cart.html"]');
            if (cartLink) cartLink.after(navAuth);
            else desktopNav.appendChild(navAuth);

            document.getElementById('mair-nav-login-btn').addEventListener('click', openModal);
            document.getElementById('mair-nav-signout').addEventListener('click', () => window.MairFirebase.signOutUser());
        }

        // ── 2. Mobile top-bar: inject cart icon + login/avatar BEFORE hamburger ──
        const mobileMenuBtn = document.getElementById('mobile-menu-btn');
        if (mobileMenuBtn) {
            const mobileTopBar = document.createElement('div');
            mobileTopBar.id = 'mair-mobile-topbar';
            // CSS controls display (none on desktop, flex on mobile)
            mobileTopBar.innerHTML = `
                <!-- Cart icon -->
                <a href="cart.html" id="mair-mob-cart" style="position:relative;display:flex;align-items:center;color:inherit;">
                    <svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
                        <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/>
                    </svg>
                    <span id="mair-mob-cart-count" style="display:none;position:absolute;top:-6px;right:-8px;min-width:18px;height:18px;border-radius:50%;background:#fff;color:#000;font-size:10px;font-weight:700;align-items:center;justify-content:center;line-height:1;padding:2px;"></span>
                </a>
                <!-- Login / avatar -->
                <button id="mair-mob-login-btn" style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;border:1px solid #555;padding:5px 10px;background:transparent;color:#f5f5f0;cursor:pointer;white-space:nowrap;">Login</button>
                <div id="mair-mob-user" style="display:none;align-items:center;">
                    <div id="mair-mob-avatar" style="width:28px;height:28px;border-radius:50%;background:#2a2a2a;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;cursor:pointer;border:1px solid #444;">?</div>
                </div>
            `;

            // Insert the group WHERE the hamburger is, then move hamburger INTO the group
            // This keeps cart+login+hamburger all together at the far right
            mobileMenuBtn.parentNode.insertBefore(mobileTopBar, mobileMenuBtn);
            mobileTopBar.appendChild(mobileMenuBtn); // hamburger is last item in group

            document.getElementById('mair-mob-login-btn').addEventListener('click', openModal);
            document.getElementById('mair-mob-avatar').addEventListener('click', () => {
                window.MairFirebase && window.MairFirebase.signOutUser();
            });

            // Sync cart count badge
            function syncMobCartCount() {
                const mainCount = document.getElementById('cart-count');
                const mobCount = document.getElementById('mair-mob-cart-count');
                if (mainCount && mobCount) {
                    const n = mainCount.textContent.trim();
                    if (n && !mainCount.classList.contains('hidden')) {
                        mobCount.textContent = n;
                        mobCount.style.display = 'flex';
                    } else {
                        mobCount.style.display = 'none';
                    }
                }
            }
            setInterval(syncMobCartCount, 800);
        }

        // ── 3. Mobile drawer — login/signout link ─────────────
        const mobileNav = document.querySelector('#mobile-menu nav');
        if (mobileNav) {
            const mobileAuthBtn = document.createElement('button');
            mobileAuthBtn.id = 'mair-mobile-auth-link';
            mobileAuthBtn.textContent = 'Login';
            mobileNav.appendChild(mobileAuthBtn);
            mobileAuthBtn.addEventListener('click', () => {
                const mm = document.getElementById('mobile-menu');
                const mo = document.getElementById('menu-overlay');
                if (mm) mm.classList.remove('open');
                if (mo) mo.classList.remove('open');
                document.body.style.overflow = '';
                openModal();
            });
        }
    }

    // ── Update navbar based on auth state ─────────────────────
    function updateNavAuth(user) {
        // Desktop
        const loginBtn = document.getElementById('mair-nav-login-btn');
        const userChip = document.getElementById('mair-nav-user');
        const avatar = document.getElementById('mair-nav-avatar');
        const displayName = document.getElementById('mair-nav-display-name');
        // Mobile drawer
        const mobileAuthBtn = document.getElementById('mair-mobile-auth-link');
        // Mobile top-bar
        const mobLoginBtn = document.getElementById('mair-mob-login-btn');
        const mobUser = document.getElementById('mair-mob-user');
        const mobAvatar = document.getElementById('mair-mob-avatar');

        if (user) {
            const name = user.displayName || user.email || '';
            const initial = name.charAt(0).toUpperCase();
            const short = (user.displayName || user.email || '').split(' ')[0];

            // Desktop
            if (loginBtn) loginBtn.style.display = 'none';
            if (userChip) userChip.style.display = 'flex';
            if (avatar) avatar.textContent = initial;
            if (displayName) displayName.textContent = short;

            // Mobile top-bar
            if (mobLoginBtn) mobLoginBtn.style.display = 'none';
            if (mobUser) { mobUser.style.display = 'flex'; }
            if (mobAvatar) mobAvatar.textContent = initial;

            // Mobile drawer
            if (mobileAuthBtn) {
                mobileAuthBtn.textContent = 'Sign Out (' + short + ')';
                mobileAuthBtn.onclick = () => window.MairFirebase.signOutUser();
            }
        } else {
            // Desktop
            if (loginBtn) loginBtn.style.display = '';
            if (userChip) userChip.style.display = 'none';

            // Mobile top-bar
            if (mobLoginBtn) mobLoginBtn.style.display = '';
            if (mobUser) mobUser.style.display = 'none';

            // Mobile drawer
            if (mobileAuthBtn) {
                mobileAuthBtn.textContent = 'Login';
                mobileAuthBtn.onclick = () => {
                    const mm = document.getElementById('mobile-menu');
                    const mo = document.getElementById('menu-overlay');
                    if (mm) mm.classList.remove('open');
                    if (mo) mo.classList.remove('open');
                    document.body.style.overflow = '';
                    openModal();
                };
            }
        }
    }

    // ── Bootstrap ─────────────────────────────────────────────
    function bootstrapNavDOM() {
        try {
            console.log('[MairAuth] bootstrapNavDOM running');
            injectNavbarAuth();
            console.log('[MairAuth] injectNavbarAuth done, mair-nav-auth=', document.getElementById('mair-nav-auth'));
        } catch (err) {
            console.error('[MairAuth] injectNavbarAuth threw:', err);
        }
    }

    function bootstrapAuthState(fb) {
        // Phase 2: subscribe to auth state once Firebase is ready
        fb.onAuthStateChanged(user => {
            updateNavAuth(user);
            // Notify checkout.js / contact form if they're listening
            window.dispatchEvent(new CustomEvent('mairAuthStateChanged', { detail: { user } }));
        });
    }

    // Run DOM injection as early as possible
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootstrapNavDOM);
    } else {
        bootstrapNavDOM();
    }

    // Subscribe to auth state once Firebase is ready
    window.onMairFirebaseReady(bootstrapAuthState);

    // ── Public API ────────────────────────────────────────────
    window.MairAuth = { openModal, closeModal };
})();
