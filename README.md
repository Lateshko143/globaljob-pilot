# GlobalJob Pilot — Worldwide Job Search & Anti-Scam SaaS PWA

A mobile-first, multi-user **Progressive Web App (PWA)** designed for job seekers in **any country** searching locally or internationally — with region-aware portals, an anti-scam shield, Gmail inbox triage, private documents vault, 13-currency salary converter, and 1-tap assisted apply kits.

## Key Features
- **35+ Global Job Portals (Region-Aware):** LinkedIn, Indeed (auto-switches country domain), Glassdoor, Monster, ZipRecruiter, Wellfound, RemoteOK, We Work Remotely, Naukri.com, Shine, Foundit, Apna, WorkIndia, Internshala, Thalo.in, Naukrigulf, GulfTalent, Bayt, Dubizzle, Direct Hotel Career Sites (Marriott, Accor, Hilton, IHG, Jumeirah), Reed, Totaljobs, CWJobs, StepStone, Eurojobs, EURES, Job Bank Canada, USAJOBS, Dice, SimplyHired, Seek (AU/NZ), JobStreet, and MyCareersFuture (SG).
- **13-Currency Global Salary Converter:** Supports `INR, AED, SAR, QAR, OMR, KWD, BHD, USD, EUR, GBP, CAD, AUD, SGD`.
- **Universal Visa & Relocation Tags:** `Visa Sponsorship`, `Relocation Support`, `Remote Worldwide`, and `Local Hiring Only` filtering.
- **Anti-Scam Shield & Country Verification Registry:** Automatically quarantines advance fees, `.co`/free-email impersonations, fake job blogs, AI posters, and WhatsApp big-brand ads; links directly to official regulators (MEA/eMigrate India, MOHRE UAE, UKVI UK, Qiwa/Musaned Saudi, MADLSA Qatar, IRCC/Job Bank Canada, USCIS USA, MOM Singapore, Home Affairs Australia, Make it in Germany).
- **Private Documents Vault (Zero Auto-Leak):** Per-user isolated Firebase Storage (`users/{uid}/vault/...`) — documents are attached only after explicit user approval.
- **1-Tap Assisted Apply Kit & Gmail Triage:** Truthful screening answers, tailored cover notes, Gmail drafts, `[INTERVIEW]` / `[ASSESSMENT]` / `[TALENT POOL]` / `[REJECTED]` / `[SCAM ALERT]` triage, IST time conversion, and 1-tap Google Calendar reminders.
- **No AI Subscription or API Key Required:** Runs cleanly with fast built-in smart rules (keyword/regex CV auto-fill, domain/red-flag Anti-Scam Shield, rule-based match % scoring, and Gmail keyword triage).
- **Billing, 14-Day Trial, Paytm UPI & PayPal:** 25% OFF launch pricing (`₹149` / `$2.99`, `₹299` / `$5.25`, `₹749` / `$11.99`), India Paytm Business UPI QR (`paytmqr11rtew4b9n@paytm`), Global PayPal (`lateshkohad143@gmail.com`), and owner-only Admin Approvals (`lateshkohad143@gmail.com`).

## Local Development
```bash
npm install
npm run dev
```

## Build & Deploy
```bash
npm run build
```
See [DEPLOYMENT.md](./DEPLOYMENT.md) for Firebase, Vercel, Cloudflare Pages, and GitHub Pages setup instructions.
