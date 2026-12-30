# GlobalJob Pilot — Mobile-Friendly Deployment Guide

This guide shows how to deploy **GlobalJob Pilot** straight from your phone or PC with **zero servers to maintain** using free tiers on **GitHub Pages**, **Vercel**, or **Cloudflare Pages** + **Firebase**.

---

## 1. Live GitHub Pages Deployment
This repository uses `base: './'` in `vite.config.ts`, so the built `dist/` bundle works cleanly at:
- `https://lateshko143.github.io/globaljob-pilot/`

To redeploy after making changes:
```bash
npm run build
# GitHub Actions workflow (.github/workflows/deploy.yml) auto-publishes on push to main
```

---

## 2. Set Up Firebase (Multi-User Auth, Firestore & Private Vault Storage)
1. Go to [Firebase Console](https://console.firebase.google.com/) → **Add project** → name it `globaljob-pilot`.
2. **Authentication → Sign-in method → Google → Enable**.
3. **Firestore Database → Create database** → publish [`firestore.rules`](./firestore.rules).
4. **Storage → Get started → Rules:** publish [`storage.rules`](./storage.rules).
5. Copy your `firebaseConfig` values into `.env.local` (or Vercel/Cloudflare/GitHub Actions secrets):
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   VITE_ADMIN_EMAIL=lateshkohad143@gmail.com
   VITE_GEMINI_API_KEY=           # Optional
   VITE_GOOGLE_OAUTH_CLIENT_ID=   # Optional (Gmail readonly/compose)
   ```
6. **Authentication → Settings → Authorized domains:** add `lateshko143.github.io` (and any custom domain).

---

## 3. Install as an Android App (PWA)
1. Open the live HTTPS URL in **Chrome on Android**.
2. Tap **Install App** (or Chrome menu `⋮` → **Install app / Add to Home screen**).
3. Launch **GlobalJob Pilot** full-screen with bottom tab navigation, dark/light theme, and offline-cached shell!

---

## 4. Edit Pricing, Paytm UPI & Payment Links
Edit **`src/config/billing.ts`**:
- **Merchant UPI ID:** `paytmqr11rtew4b9n@paytm`
- **Payee Name:** `Kohad Latesh Nilkanthbhai`
- **25% OFF Launch Offer Pricing:** Basic `₹149` / `$2.99`, Pro `₹299` / `$5.25`, 3-Month Saver `₹749` / `$11.99`
- **Owner Admin Console:** sign in with `lateshkohad143@gmail.com` to approve UTRs and unlock Pro in 1 tap.
