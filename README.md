# Negotiator BD

Community-driven price transparency platform for Bangladesh. Built with **Next.js 15**, **TypeScript**, **Tailwind CSS**, and **Firebase (Auth + Firestore + Storage)**.

---

## Step-by-Step: How to Build & Run This Website

### Step 1 — Install Node.js

Download and install **Node.js 20 LTS** from [https://nodejs.org](https://nodejs.org).

Verify installation:

```bash
node -v
npm -v
```

---

### Step 2 — Install Project Dependencies

Open a terminal in the project folder and run:

```bash
cd C:\Users\Abidur.R\Desktop\negotiator-bd
npm install
```

---

### Step 3 — Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click **Add project** → name it `negotiator-bd`
3. Disable Google Analytics (optional) → **Create project**

---

### Step 4 — Enable Firebase Authentication

1. In Firebase Console → **Build → Authentication**
2. Click **Get started**
3. Enable **Email/Password** provider
4. Enable **Google** provider (add a support email when prompted)

---

### Step 5 — Create Firestore Database

1. Firebase Console → **Build → Firestore Database**
2. Click **Create database**
3. Choose **Start in test mode** (we'll deploy proper rules later)
4. Select a region close to Bangladesh (e.g. `asia-south1`)

---

### Step 6 — Enable Firebase Storage

1. Firebase Console → **Build → Storage**
2. Click **Get started**
3. Accept default security rules for now

---

### Step 7 — Get Firebase Config Keys

1. Firebase Console → **Project Settings** (gear icon)
2. Under **Your apps**, click the **Web** icon (`</>`)
3. Register app name: `negotiator-bd-web`
4. Copy the `firebaseConfig` values

Create a `.env.local` file in the project root:

```bash
copy .env.example .env.local
```

Fill in your values:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=AIza...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=negotiator-bd.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=negotiator-bd
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=negotiator-bd.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123
```

---

### Step 8 — Deploy Firestore Security Rules

Install Firebase CLI:

```bash
npm install -g firebase-tools
firebase login
firebase init firestore
```

When prompted:
- Select your `negotiator-bd` project
- Use existing `firestore.rules` and `firestore.indexes.json`

Deploy rules:

```bash
firebase deploy --only firestore:rules
```

---

### Step 9 — Create Your First Admin User

1. Run the dev server (Step 10)
2. Register a normal account at `/auth/login`
3. In Firebase Console → **Firestore Database**
4. Find your user document in the `users` collection
5. Edit the `role` field from `"member"` to `"admin"`
6. Now you can log in at `/auth/admin`

---

### Step 10 — Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

### Step 11 — Build for Production

```bash
npm run build
npm start
```

For deployment, use **Vercel** (recommended for Next.js):

```bash
npm install -g vercel
vercel
```

Add your `.env.local` variables in the Vercel dashboard under **Settings → Environment Variables**.

---

## Project Structure

```
negotiator-bd/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── page.tsx            # Market Hub (main dashboard)
│   │   ├── auth/login/         # Community member login
│   │   ├── auth/admin/         # Admin portal login
│   │   ├── settings/           # User settings panel
│   │   ├── team/               # Our Team (makers page)
│   │   ├── popular/            # Popular markets
│   │   ├── saved/              # Saved items
│   │   ├── leaderboard/        # Global leaderboard
│   │   └── admin/              # Admin command center
│   ├── components/
│   │   ├── layout/             # TopNav, Sidebars, Footer
│   │   ├── dashboard/          # Metrics, Trends, Listings, Modal
│   │   └── ui/                 # Reusable UI components
│   ├── contexts/               # Auth & theme providers
│   ├── lib/                    # Firebase & Firestore helpers
│   └── types/                  # TypeScript interfaces
├── firestore.rules             # Firestore security rules
├── firestore.indexes.json      # Firestore composite indexes
└── .env.example                # Environment variable template
```

---

## Pages & Routes

| Route | Description |
|-------|-------------|
| `/` | Market Hub — main dashboard with price feeds |
| `/auth/login` | Community member login (Google + Email) |
| `/auth/admin` | Admin portal login |
| `/settings` | User profile, security, notifications, dark mode |
| `/popular` | Popular markets ranking |
| `/saved` | Saved price reports |
| `/leaderboard` | Global contributor leaderboard |
| `/team` | Our Team credits page |
| `/admin` | Admin dashboard overview |
| `/admin/users` | User management & role assignment |
| `/admin/moderation` | Approve/reject price reports |
| `/admin/shops` | Shop & market management |
| `/admin/reviews` | Review moderation |
| `/admin/settings` | Platform config, roles, security |
| `/admin/donations` | Payment gateways & donation tiers |
| `/admin/wallet` | Platform wallet balance |

---

## Firestore Collections

| Collection | Purpose |
|------------|---------|
| `users` | User profiles, roles, reputation |
| `priceReports` | Community-submitted price data |
| `donations` | Donation transaction records |
| `platform/settings` | Admin platform configuration |
| `platform/wallet` | Internal wallet balance |

---

## Key Features Implemented

- Light/dark mode toggle
- Google + Email/Password authentication
- Price report submission with photo upload
- Verified vs unverified data feed tabs
- Community voting on price reports
- Admin moderation workflow
- Role-based access (member, moderator, admin)
- Regional leaderboard
- Market trend visualizations
- Responsive layout with sidebar navigation

---

## Team

Built by the Community, For the Community:

- Md. Abidur Rahman Neloy
- Md. Ahnaf Hasan Rhythm
- Shoumen Das Joy
- Swarna Akter
- Israt Jahan

© 2026 Negotiator BD
