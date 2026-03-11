# Firebase Setup Guide — Mair Website

Follow these steps **once** before going live.

---

## Step 1 — Create a Firebase Project

1. Go to [https://console.firebase.google.com](https://console.firebase.google.com)
2. Click **Add project**
3. Name it `mair-website` → click Continue
4. Disable Google Analytics (optional) → click **Create project**

---

## Step 2 — Register the Web App

1. In the project dashboard, click the **⚙️ gear** (top-left) → **Project settings**
2. Scroll to **Your apps** → click `</>` (Web)
3. App nickname: `Mair Web` → click **Register app**
4. You'll see a `firebaseConfig` object — copy everything inside the `{}`:

```js
{
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  storageBucket: "...",
  messagingSenderId: "...",
  appId: "..."
}
```

5. Open `firebase.js` and **replace** the placeholder `firebaseConfig` block at the top with your values.

---

## Step 3 — Enable Authentication

1. In the Firebase console sidebar, click **Authentication** → **Get started**
2. Go to the **Sign-in method** tab
3. Enable **Email/Password** → Save
4. Enable **Google** → set the support email → Save

---

## Step 4 — Enable Firestore Database

1. In the sidebar, click **Firestore Database** → **Create database**
2. Choose **Start in test mode** (we'll update rules next) → Next
3. Choose the closest region (e.g., `asia-south1` for India) → **Enable**

---

## Step 5 — Set Firestore Security Rules

1. In Firestore, click the **Rules** tab
2. Replace the default rules with:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Orders — only the authenticated user who created it can read/write their own
    match /orders/{orderId} {
      allow create: if request.auth != null
                    && request.resource.data.userId == request.auth.uid;
      allow read:   if request.auth != null
                    && resource.data.userId == request.auth.uid;
      allow update, delete: if false; // managed via Firebase Admin only
    }

    // Contact submissions — anyone can submit, no client reads
    match /contactSubmissions/{docId} {
      allow create: if true;
      allow read, update, delete: if false;
    }
  }
}
```

3. Click **Publish**

---

## Step 6 — Run the Site Locally

Firebase Auth (Google Sign-In) requires a proper server — it **won't work** with `file://` URLs.

Run a local dev server:

```bash
npx serve "/Applications/project cursor"
```

Then open: [http://localhost:3000](http://localhost:3000)

---

## Firestore Data Structure

### `orders` collection
Each document stores one order placed by a logged-in customer.

| Field | Type | Description |
|---|---|---|
| `userId` | string | Firebase Auth UID |
| `userEmail` | string | Auth user email |
| `customerName` | string | Full name from form |
| `phone` | string | Phone number |
| `shippingAddress` | map | `{ address, city, zip, country }` |
| `orderNotes` | string | Optional notes |
| `items` | array | `[{ id, name, quantity, price }]` |
| `total` | number | Order total (numeric) |
| `status` | string | `"pending"` on creation |
| `createdAt` | timestamp | Server timestamp |

### `contactSubmissions` collection
Each document stores one contact form submission.

| Field | Type | Description |
|---|---|---|
| `name` | string | Sender name |
| `email` | string | Sender email |
| `subject` | string | Selected subject |
| `message` | string | Message body |
| `createdAt` | timestamp | Server timestamp |

---

## Viewing Your Data

1. Firebase Console → **Firestore Database** → **Data** tab
2. Orders show under the `orders` collection
3. Contact messages show under `contactSubmissions`
