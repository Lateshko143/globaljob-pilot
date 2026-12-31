<div align="center">
  <img src="public/social-preview.png" alt="GlobalJob Pilot v2.0.0 — Find Verified Global & GCC Jobs Safely" width="100%" />

  <h1>GlobalJob Pilot <img src="https://img.shields.io/badge/version-v2.0.0-10b981?style=flat-square" alt="Version v2.0.0" /></h1>
  <p><strong>Find Verified Global &amp; GCC Jobs — Safely.</strong></p>

  <p>
    <a href="https://lateshko143.github.io/globaljob-pilot/">
      <img src="https://img.shields.io/badge/Live_PWA-lateshko143.github.io-0f766e?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Live PWA" />
    </a>
    <img src="https://img.shields.io/badge/React-19-61dafb?style=for-the-badge&logo=react&logoColor=0b1120" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.7-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-6-646cff?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 6" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06b6d4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Firebase-Auth_%2F_Firestore_%2F_Storage-ffca28?style=for-the-badge&logo=firebase&logoColor=0b1120" alt="Firebase" />
    <img src="https://img.shields.io/badge/License-Proprietary_/_Private-334155?style=for-the-badge" alt="License" />
  </p>

  <p>
    <a href="https://lateshko143.github.io/globaljob-pilot/">
      <strong>🚀 Live Demo / Install PWA →</strong>
    </a>
    &nbsp;&nbsp;•&nbsp;&nbsp;
    <a href="./LAUNCH.md">📣 Launch Kit</a>
    &nbsp;&nbsp;•&nbsp;&nbsp;
    <a href="./DEPLOYMENT.md">🛠️ Deployment Guide</a>
  </p>
</div>

---

## Overview

**GlobalJob Pilot** (formerly *GulfJob Pilot*) is a mobile-first, multi-user **SaaS Progressive Web App (PWA)** built for job seekers in **India, GCC/Dubai/Gulf, UK/Europe, USA/Canada, and Australia/APAC** searching for verified local or international jobs — **without falling for recruitment scams**.

It runs smoothly on **Android smartphones** (1-tap Chrome PWA install), **iPhone Safari** (guided Add to Home Screen), and **desktop browsers**, with background auto-updates and **strict per-user data isolation** (`users/{uid}/...`).

> **Zero External AI Subscription Required:** CV parsing, match scoring, Anti-Scam Shield checks, Gmail triage, and tailored cover letters all run cleanly on fast built-in smart rules — no API key required.

---

## Key Features

- **📱 Installable Mobile-First SaaS PWA:** Android Chrome 1-tap `beforeinstallprompt` install, iOS Safari 2-step guide, Dark/Light/System theme, and silent auto-updates.
- **🧭 Dual Profile Builder (`DualProfileBuilder.tsx`):** Auto-fill from PDF/DOCX CV *or* choose country, sector, roles, salary, visa needs, and excluded keywords via editable manual chips/dropdowns.
- **🌍 38+ Global Job Portals (`portals.ts`):** Region-aware links & search connectors across:
  - **Worldwide:** LinkedIn, Indeed (auto-detects country domain), Glassdoor, Monster, ZipRecruiter, Wellfound, RemoteOK, We Work Remotely
  - **India:** Naukri.com, Shine, Foundit, Apna, WorkIndia, Internshala, Thalo.in
  - **GCC / Middle East:** Naukrigulf, GulfTalent, Bayt.com, Dubizzle, Direct Hotel Portals (Marriott/Sheraton, Accor/Fairmont, Hilton, IHG, Jumeirah)
  - **UK / Europe:** Reed, Totaljobs, CWJobs, StepStone, Eurojobs, EURES
  - **USA / Canada:** Job Bank Canada, USAJOBS, Dice, SimplyHired
  - **Australia / APAC:** Seek (AU/NZ), JobStreet, MyCareersFuture (SG)
- **💱 13-Currency Global Salary Converter:** Real-time comparisons across `INR, AED, SAR, QAR, OMR, KWD, BHD, USD, EUR, GBP, CAD, AUD, SGD`, plus Visa/Accommodation/Transport/Food benefit flags.
- **🛡️ Anti-Scam Shield (Quarantined Tab):** Blocks fake `.co` / free Gmail impersonations, clickbait job blogs, advance-fee traps, passport-before-interview requests, and fake WhatsApp posters — linked directly to official registries (**MEA/eMigrate, MOHRE, UKVI, Qiwa/Musaned, IRCC, USCIS, MOM**).
- **🔒 Private Documents Vault (Zero Auto-Leak):** Per-user storage locked by default; CV, Passport, Licence & Certificates are **never** attached automatically without explicit per-job user approval.
- **✉️ 1-Tap Assisted Apply Kit & Cover Letter Generator:** Truthful screening answers, editable sector-matched Cover Letters (`Standard`, `Short Note`, `Simple`, Copy / `.txt` / Printable PDF), Gmail drafts, and ToS-safe official apply links.
- **📬 Gmail Triage, Calendar & 11-Column Master Tracker:** Classifies `[INTERVIEW]`, `[ASSESSMENT]`, `[TALENT POOL]`, `[REJECTED]`, `[SCAM ALERT]`, displays IST & GST times, downloads 1-click `.ics` reminders (60m & 15m alerts), exports CSV, and tracks 7-day follow-ups.
- **🔐 Permissions & Privacy Center (Default-OFF):** Browser Notifications, Gmail Read/Triage, Google Calendar Auto-Add, and Vault Attachment all start **OFF** until explicitly enabled, with 1-tap revoke and tenant-safe **Delete Local App Data**.
- **📖 Guide & Plans + `DEMO` Tagging:** Built-in app guide in EN / हिंदी / ગુજરાતી, clear `DEMO` badges on pre-loaded sample data, rich test notifications, and serverless email summary digests (`mailto:` / Gmail Draft / optional EmailJS placeholder).
- **💳 Built-In Multi-User Billing & Admin Approvals:** 14-day free trial, Launch Offer **25% OFF**, **India Paytm Business UPI QR + 12-digit UTR**, **Global PayPal + Transaction ID**, and owner-only 1-tap Admin Approvals.

---

## Screenshots (Mobile Portrait Preview)

| Home, KPIs & Currency Converter | 38+ Portals & Anti-Scam Shield | Guide, Privacy & Billing |
| :---: | :---: | :---: |
| ![Home Dashboard Placeholder](https://placehold.co/260x560/0b1120/34d399?text=Home+%26+13+Currencies) | ![Portals & Scam Shield Placeholder](https://placehold.co/260x560/0b1120/38bdf8?text=38%2B+Portals+%26+Scam+Shield) | ![Guide & Plans Placeholder](https://placehold.co/260x560/0b1120/fbbf24?text=Guide%2C+Privacy+%26+UPI%2FPayPal) |

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 5.7, Vite 6, Tailwind CSS v4, Lucide Icons |
| **PWA & Offline** | `vite-plugin-pwa` (Workbox service worker, auto-updates, web manifest) |
| **Auth & Database** | Firebase Auth (Google OAuth 2.0), Cloud Firestore (`users/{uid}/...` isolation), Firebase Storage |
| **Smart Logic** | Pure client-side rule engine (zero external AI API key / zero subscription required) |
| **Google Direct Connect** | Client-side OAuth (`gmail.readonly`, `gmail.compose`, `calendar.events`) + `.ics` fallback |
| **Payments** | Paytm Business UPI QR (`qrcode`) + PayPal Checkout + Admin Verification Console |
| **Hosting & CI/CD** | GitHub Pages via GitHub Actions (`.github/workflows/deploy.yml`, `.github/workflows/social-release.yml`) |

---

## Pricing / 25% OFF Launch Offer

Every new Google sign-in includes a **14-day free trial**. *No AI subscription or API key required — runs cleanly with built-in smart rules.*

| Plan | India (INR) — Paytm Business UPI | Global (USD) — PayPal | Duration |
| :--- | :---: | :---: | :---: |
| **14-Day Free Trial** | ₹0 | $0 | 14 days |
| **Basic Plan** | **₹149** ~~₹199~~ | **$2.99** ~~$3.99~~ | 30 days |
| **Pro Plan** *(Most Popular)* | **₹299** ~~₹399~~ | **$5.25** ~~$6.99~~ | 30 days |
| **3-Month Saver** *(Best Value)* | **₹749** ~~₹999~~ | **$11.99** ~~$15.99~~ | 90 days |

- **India Payments:** Dynamic Paytm Business UPI QR + 12-digit UTR verification.
- **International Payments:** Direct PayPal checkout + Transaction ID / email verification.
- **Activation:** Verified manually in 1 tap from the owner-only **Admin Approvals** tab.

---

## Languages Supported

- **English (`EN`)** — Default full UI, cover letters, guides, and tracker
- **Hindi (`हिंदी`)** — Quick-read status/risk labels and Guide & Plans explanations
- **Gujarati (`ગુજરાતી`)** — Quick-read status/risk labels and Guide & Plans explanations

---

## Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/Lateshko143/globaljob-pilot.git
cd globaljob-pilot

# 2. Install dependencies
npm install

# 3. Optional: configure Firebase environment variables
cp .env.example .env

# 4. Run local dev server (works immediately with sample demo data!)
npm run dev

# 5. Type-check & build production PWA
npx tsc --noEmit && npm run build
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for Firebase, GitHub Pages, Vercel, and Cloudflare Pages deployment steps, and [LAUNCH.md](./LAUNCH.md) for Product Hunt, Reddit, and X launch templates.

---

<div align="center">
  Built for safe, scam-free global job hunting • <a href="https://lateshko143.github.io/globaljob-pilot/">lateshko143.github.io/globaljob-pilot</a>
</div>
