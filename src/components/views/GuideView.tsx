import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Crown,
  FileLock2,
  Globe,
  Home,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Table2,
  UserCircle,
  Wallet,
} from 'lucide-react';
import {
  BILLING_PLANS,
  LAUNCH_OFFER_BADGE,
  NO_AI_SUBSCRIPTION_NOTE,
  PAYPAL_CONFIG,
  PAYTM_BUSINESS_UPI,
} from '../../config/billing';
import type { LangHintMode, TabId } from '../../types';

interface GuideViewProps {
  langHint: LangHintMode;
  onLangHintChange: (l: LangHintMode) => void;
  onTabChange: (tab: TabId) => void;
  onOpenBilling: () => void;
}

interface GuideSectionItem {
  tab: TabId;
  icon: typeof Home;
  color: string;
  enTitle: string;
  hiTitle: string;
  guTitle: string;
  enDesc: string;
  hiDesc: string;
  guDesc: string;
  bullets: string[];
}

const GUIDE_SECTIONS: GuideSectionItem[] = [
  {
    tab: 'dashboard',
    icon: Home,
    color: 'text-teal-600 dark:text-teal-400 bg-teal-500/15',
    enTitle: 'Home & Live Dashboard',
    hiTitle: 'होम और लाइव डैशबोर्ड',
    guTitle: 'હોમ અને લાઇવ ડેશબોર્ડ',
    enDesc:
      'Your daily summary: top verified matches, 13-currency global salary converter, 7-day follow-up alerts, and live news feed.',
    hiDesc:
      'आपका दैनिक सारांश: टॉप वेरिफाइड जॉब्स, 13 करेंसी सैलरी कन्वर्टर, 7-दिन का फॉलो-अप अलर्ट और लाइव न्यूज़ फीड।',
    guDesc:
      'તમારો દૈનિક સારાંશ: ટોચની વેરિફાઇડ નોકરીઓ, 13 કરન્સી સેલેરી કન્વર્ટર, 7-દિવસનું ફોલો-અપ એલર્ટ અને લાઇવ ન્યૂઝ ફીડ.',
    bullets: [
      'KPI cards jump straight to Jobs, Tracker, Scams & Inbox',
      'Live INR, AED, SAR, QAR, USD, EUR, GBP, CAD, AUD & SGD converter',
      'Sample/demo items are clearly labeled with a "DEMO" badge',
    ],
  },
  {
    tab: 'jobs',
    icon: Briefcase,
    color: 'text-sky-600 dark:text-sky-400 bg-sky-500/15',
    enTitle: 'Jobs & 38+ Global Portals',
    hiTitle: 'जॉब्स और 38+ ग्लोबल पोर्टल्स',
    guTitle: 'જોબ્સ અને 38+ ગ્લોબલ પોર્ટલ્સ',
    enDesc:
      'Region-aware links for 38+ trusted portals, Visa/Relocation filters, Smart Job Scanner, 1-Tap Apply Kit, and Automatic Cover Letter.',
    hiDesc:
      '38+ भरोसेमंद जॉब पोर्टल्स, वीज़ा/रीलोकेशन फ़िल्टर, स्मार्ट स्कैनर, 1-टैप अप्लाई किट और ऑटोमैटिक कवर लेटर।',
    guDesc:
      '38+ વિશ્વસનીય જોબ પોર્ટલ્સ, વિઝા/રીલોકેશન ફિલ્ટર, સ્માર્ટ સ્કેનર, 1-ટેપ એપ્લાય કિટ અને ઓટોમેટિક કવર લેટર.',
    bullets: [
      'Switch between your Target Country or All Countries / Worldwide',
      'Strict filters hide "Inside Country Only" & excluded keywords',
      'Auto-generated sector Cover Letter: Copy, Edit, Download (.txt / PDF)',
    ],
  },
  {
    tab: 'tracker',
    icon: Table2,
    color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/15',
    enTitle: '11-Column Master Tracker',
    hiTitle: '11-कॉलम मास्टर ट्रैकर',
    guTitle: '11-કોલમ માસ્ટર ટ્રેકર',
    enDesc:
      'Full A-to-Z spreadsheet tracking Date, Source, Company, Salary, Benefits, Scam Risk, Match %, Status, and Reason/Next Step.',
    hiDesc:
      'हर आवेदन का पूरा A-to-Z रिकॉर्ड: तारीख, कंपनी, सैलरी, बेनिफिट्स, स्कैम रिस्क, मैच %, स्टेटस और अगला कदम।',
    guDesc:
      'દરેક અરજીનો સંપૂર્ણ A-to-Z રેકોર્ડ: તારીખ, કંપની, સેલેરી, બેનિફિટ્સ, સ્કેમ રિસ્ક, મેચ %, સ્ટેટસ અને આગલું પગલું.',
    bullets: [
      '1-tap CSV export opens cleanly in Excel or Google Sheets',
      'Automatic 7-day follow-up reminder on Applied / Talent Pool rows',
      'Horizontal swipe enabled for Android mobile screens',
    ],
  },
  {
    tab: 'scam',
    icon: ShieldAlert,
    color: 'text-red-600 dark:text-red-400 bg-red-500/15',
    enTitle: 'Anti-Scam Shield',
    hiTitle: 'एंटी-स्कैम शील्ड',
    guTitle: 'એન્ટી-સ્કેમ શીલ્ડ',
    enDesc:
      'Automatically quarantines fake .co / free Gmail domains, advance-fee traps, clickbait blogs, and AI fake WhatsApp posters.',
    hiDesc:
      'फर्जी .co / Gmail ईमेल, एडवांस फीस ठगी, फेक ब्लॉग्स और व्हाट्सएप पोस्टर को तुरंत ब्लॉक और क्वारंटाइन करता है।',
    guDesc:
      'નકલી .co / Gmail ઇમેઇલ, એડવાન્સ ફી છેતરપિંડી, ફેક બ્લોગ્સ અને વોટ્સએપ પોસ્ટરને તરત જ બ્લોક કરે છે.',
    bullets: [
      'Paste any WhatsApp ad, email, or link for instant rule-based risk score',
      'Direct links to eMigrate (MEA), MOHRE, UKVI & global registries',
      'High-risk ads are permanently locked out of your Apply Queue',
    ],
  },
  {
    tab: 'inbox',
    icon: Mail,
    color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/15',
    enTitle: 'Inbox Triage & Google Calendar',
    hiTitle: 'इनबॉक्स ट्राइएज और कैलेंडर',
    guTitle: 'ઇનબોક્સ ટ્રાયેજ અને કેલેન્ડર',
    enDesc:
      'Classifies job emails into [INTERVIEW], [ASSESSMENT], [TALENT POOL], [REJECTED], or [SCAM ALERT] with IST/GST Calendar reminders.',
    hiDesc:
      'जॉब ईमेल को इंटरव्यू, असेसमेंट, टैलेंट पूल, रिजेक्शन या स्कैम अलर्ट में बाँटता है और कैलेंडर रिमाइंडर बनाता है।',
    guDesc:
      'જોબ ઇમેઇલને ઇન્ટરવ્યૂ, એસેસમેન્ટ, ટેલેન્ટ પૂલ, રિજેક્શન અથવા સ્કેમ એલર્ટમાં વહેંચે છે અને કેલેન્ડર રિમાઇન્ડર બનાવે છે.',
    bullets: [
      'Per-user client-side Google OAuth (no server stores your inbox)',
      '1-click .ics Calendar download with 60m & 15m reminders (no OAuth needed)',
      'Paste & triage any email manually anytime',
    ],
  },
  {
    tab: 'vault',
    icon: FileLock2,
    color: 'text-amber-600 dark:text-amber-400 bg-amber-500/15',
    enTitle: 'Private Vault & Profile Setup',
    hiTitle: 'प्राइवेट वॉल्ट और प्रोफ़ाइल',
    guTitle: 'પ્રાઇવેટ વોલ્ટ અને પ્રોફાઇલ',
    enDesc:
      'Store CV, Passport, Licence & Certificates safely. Zero Auto-Leak: documents are NEVER sent unless you explicitly approve each job.',
    hiDesc:
      'अपना CV, पासपोर्ट, लाइसेंस और सर्टिफिकेट सुरक्षित रखें। बिना आपकी अनुमति कोई भी डॉक्यूमेंट कभी नहीं भेजा जाता।',
    guDesc:
      'તમારો CV, પાસપોર્ટ, લાઇસન્સ અને સર્ટિફિકેટ સુરક્ષિત રાખો. તમારી મંજૂરી વગર કોઈ ડોક્યુમેન્ટ ક્યારેય મોકલાતો નથી.',
    bullets: [
      'Dual Profile Setup: Auto-fill from CV OR pick skills/roles manually',
      'Permissions & Privacy Center keeps every consent OFF by default',
      '1-tap Delete Local App Data & Revoke toggles anytime',
    ],
  },
];

export function GuideView({
  langHint,
  onLangHintChange,
  onTabChange,
  onOpenBilling,
}: GuideViewProps) {
  const getTitle = (s: GuideSectionItem) =>
    langHint === 'hi' ? `${s.hiTitle} (${s.enTitle})` : langHint === 'gu' ? `${s.guTitle} (${s.enTitle})` : s.enTitle;
  const getDesc = (s: GuideSectionItem) =>
    langHint === 'hi' ? s.hiDesc : langHint === 'gu' ? s.guDesc : s.enDesc;

  return (
    <div className="space-y-5">
      {/* Hero Header */}
      <section className="rounded-2xl bg-gradient-to-r from-teal-700 via-teal-800 to-sky-900 p-5 text-white shadow-md space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Complete User Guide &amp; Plans
          </span>
          <div className="inline-flex rounded-xl bg-black/20 p-0.5 text-[11px] font-bold">
            {([
              { id: 'en', label: 'English' },
              { id: 'hi', label: 'हिंदी' },
              { id: 'gu', label: 'ગુજરાતી' },
            ] as const).map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => onLangHintChange(l.id)}
                className={`rounded-lg px-2.5 py-1 ${
                  langHint === l.id ? 'bg-white text-teal-900 shadow-sm' : 'text-teal-100'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h1 className="text-xl font-extrabold leading-tight">
            {langHint === 'hi'
              ? 'GlobalJob Pilot — पूरी गाइड और प्लान्स'
              : langHint === 'gu'
                ? 'GlobalJob Pilot — સંપૂર્ણ ગાઇડ અને પ્લાન્સ'
                : 'GlobalJob Pilot — App Guide & Plans'}
          </h1>
          <p className="mt-1 text-xs text-teal-100">
            {langHint === 'hi'
              ? 'भारत, दुबई/GCC और दुनिया भर की सुरक्षित नौकरियां — बिना किसी AI सब्सक्रिप्शन या API की के।'
              : langHint === 'gu'
                ? 'ભારત, દુબઈ/GCC અને વિશ્વભરની સુરક્ષિત નોકરીઓ — કોઈપણ AI સબ્સ્ક્રિપ્શન કે API કી વગર.'
                : 'Safe, global job search from India, UAE/GCC, UK, Canada, Europe & beyond — built cleanly for Android & Desktop.'}
          </p>
        </div>

        <p className="rounded-xl border border-emerald-300/35 bg-emerald-950/35 px-3 py-2 text-[11px] font-semibold text-emerald-100">
          {NO_AI_SUBSCRIPTION_NOTE}
        </p>
      </section>

      {/* Section-by-Section App Guide */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--text-primary)]">
            <Sparkles className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
            Section-by-Section Guide
          </h2>
          <button
            type="button"
            onClick={() => onTabChange('profile')}
            className="text-xs font-bold text-[var(--brand)] hover:underline"
          >
            Permissions Center →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {GUIDE_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            return (
              <article key={sec.tab} className="card-surface flex flex-col gap-2.5 rounded-2xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${sec.color}`}>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
                        {getTitle(sec)}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{getDesc(sec)}</p>
                    </div>
                  </div>
                </div>
                <ul className="space-y-1 rounded-xl bg-[var(--surface-muted)] p-2.5 text-[11px] text-[var(--text-primary)]">
                  {sec.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => onTabChange(sec.tab)}
                  className="mt-auto inline-flex items-center gap-1 self-start text-xs font-bold text-[var(--brand)] hover:underline"
                >
                  Open {sec.tab === 'dashboard' ? 'Home' : sec.tab === 'jobs' ? 'Jobs' : sec.tab === 'tracker' ? 'Tracker' : sec.tab === 'scam' ? 'Scams' : sec.tab === 'inbox' ? 'Inbox' : 'Vault'}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </article>
            );
          })}
        </div>

        {/* Profile quick link */}
        <div className="muted-surface flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3.5 text-xs">
          <span className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
            <UserCircle className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
            Manage Google Connect, Privacy Toggles, Test Notifications &amp; Email Digests in Profile.
          </span>
          <button
            type="button"
            onClick={() => onTabChange('profile')}
            className="touch-target rounded-xl bg-[var(--brand)] px-3 py-1.5 text-xs font-bold text-white"
          >
            Open Profile &amp; Settings
          </button>
        </div>
      </section>

      {/* Plans & Benefits Comparison Guide */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--text-primary)]">
              <Crown className="h-4 w-4 text-amber-500" aria-hidden="true" />
              Plans &amp; Benefits Comparison ({LAUNCH_OFFER_BADGE})
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">{NO_AI_SUBSCRIPTION_NOTE}</p>
          </div>
          <button
            type="button"
            onClick={onOpenBilling}
            className="touch-target rounded-xl bg-[var(--brand)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
          >
            Open Billing &amp; Pay Now
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {/* 14-Day Free Trial */}
          <article className="card-surface flex flex-col gap-2.5 rounded-2xl border-emerald-500/35 p-4">
            <span className="self-start rounded-full bg-[var(--ok-soft)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--ok-text)]">
              Start Free
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-[var(--text-primary)]">14-Day Free Trial</h3>
              <p className="mt-0.5 text-2xl font-extrabold text-[var(--text-primary)]">
                ₹0 <span className="text-xs font-semibold text-[var(--text-muted)]">/ $0</span>
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">Full trial for every new Google sign-in</p>
            </div>
            <ul className="space-y-1.5 text-[11px] text-[var(--text-primary)]">
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
                38+ global portals &amp; Anti-Scam Shield
              </li>
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
                13-currency salary converter &amp; Tracker
              </li>
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
                Rule-based Cover Letter &amp; Apply Kit
              </li>
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
                No credit card required
              </li>
            </ul>
          </article>

          {BILLING_PLANS.map((plan) => (
            <article
              key={plan.id}
              className={`card-surface flex flex-col gap-2.5 rounded-2xl p-4 ${
                plan.highlight ? 'border-2 border-[var(--brand)]' : ''
              }`}
            >
              <span
                className={`self-start rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  plan.highlight
                    ? 'bg-[var(--brand)] text-white'
                    : 'bg-[var(--warn-soft)] text-[var(--warn-text)]'
                }`}
              >
                {plan.badge || LAUNCH_OFFER_BADGE}
              </span>
              <div>
                <h3 className="text-sm font-extrabold text-[var(--text-primary)]">{plan.name}</h3>
                <div className="mt-0.5 flex flex-wrap items-baseline gap-1.5">
                  <span className="text-2xl font-extrabold text-[var(--text-primary)]">
                    ₹{plan.inrPrice}
                  </span>
                  <span className="text-xs text-[var(--text-muted)] line-through">
                    ₹{plan.inrOriginal}
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--brand)]">
                    | ${plan.usdPrice.toFixed(2)}
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] line-through">
                    ${plan.usdOriginal.toFixed(2)}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Billed once for {plan.durationDays} days
                </p>
              </div>
              <ul className="space-y-1.5 text-[11px] text-[var(--text-primary)]">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={onOpenBilling}
                className={`mt-auto touch-target w-full rounded-xl px-3 py-2 text-xs font-bold ${
                  plan.highlight
                    ? 'bg-[var(--brand)] text-white hover:bg-[var(--brand-hover)]'
                    : 'border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'
                }`}
              >
                Choose {plan.name}
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Step-by-Step Payment & Approval Guide */}
      <section className="card-surface rounded-2xl p-4 space-y-3">
        <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--text-primary)]">
          <Wallet className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
          Step-by-Step Payment &amp; Approval Guide
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="muted-surface rounded-xl p-3.5 space-y-1.5 text-xs">
            <p className="flex items-center gap-1.5 font-extrabold text-[var(--text-primary)]">
              <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              India Users (INR) — Paytm Business UPI
            </p>
            <ol className="list-decimal space-y-1 pl-4 text-[11px] text-[var(--text-secondary)]">
              <li>Open <strong>Billing &amp; Upgrade</strong> and choose INR (₹149 / ₹299 / ₹749).</li>
              <li>
                Scan the live dynamic QR or tap <strong>Pay via UPI App</strong> to pay{' '}
                <code className="font-bold text-[var(--text-primary)]">{PAYTM_BUSINESS_UPI.upiId}</code>{' '}
                ({PAYTM_BUSINESS_UPI.payeeName}).
              </li>
              <li>Enter your <strong>12-digit UTR / Transaction ID</strong> and tap Submit Proof.</li>
              <li>Owner verifies in Paytm Business app and unlocks your plan in 1 tap.</li>
            </ol>
          </div>
          <div className="muted-surface rounded-xl p-3.5 space-y-1.5 text-xs">
            <p className="flex items-center gap-1.5 font-extrabold text-[var(--text-primary)]">
              <Globe className="h-4 w-4 text-sky-500" aria-hidden="true" />
              Global Users (USD / AED / GBP / EUR) — PayPal
            </p>
            <ol className="list-decimal space-y-1 pl-4 text-[11px] text-[var(--text-secondary)]">
              <li>Open <strong>Billing &amp; Upgrade</strong> and switch currency to USD ($2.99 / $5.25 / $11.99).</li>
              <li>
                Tap <strong>Pay with PayPal</strong> to pay{' '}
                <code className="font-bold text-[var(--text-primary)]">{PAYPAL_CONFIG.businessEmail}</code>{' '}
                securely.
              </li>
              <li>Enter your <strong>PayPal Transaction ID or Email</strong> and submit proof.</li>
              <li>Owner confirms in PayPal and unlocks your account in 1 tap.</li>
            </ol>
          </div>
        </div>
        <p className="text-[11px] text-[var(--text-muted)]">
          <strong>Hindi / ગુજરાતી Quick Tip:</strong> पेमेंट के बाद 12-अंक का UTR / Transaction ID जरूर डालें। પેમેન્ટ કર્યા પછી 12-અંકનો UTR / Transaction ID સબમિટ કરવો જરૂરી છે.
        </p>
      </section>
    </div>
  );
}
