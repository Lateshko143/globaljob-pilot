import type { ScamRiskLevel } from '../types';

export interface ScamAnalysisInput {
  company: string;
  title: string;
  description: string;
  recruiterEmail?: string;
  recruiterWhatsapp?: string;
  applyUrl?: string;
  salaryAedMax?: number;
  emigrateRegistered?: boolean;
  mohreRegistered?: boolean;
}

export interface ScamAnalysisResult {
  score: number; // 0-100
  risk: ScamRiskLevel;
  reasons: string[];
}

const FREE_EMAIL_DOMAINS = [
  'gmail.com',
  'yahoo.com',
  'yahoo.in',
  'hotmail.com',
  'outlook.com',
  'rediffmail.com',
  'ymail.com',
];

const BLOCKED_BLOG_DOMAINS = [
  'searcheureka.com',
  'blogspot.com',
  'wordpress.com',
  'wixsite.com',
  'tinyurl.com',
  'bit.ly',
];

const BIG_BRANDS = [
  'adnoc',
  'emirates',
  'etihad',
  'aramco',
  'qatar airways',
  'marriott',
  'sheraton',
  'hilton',
  'accor',
  'fairmont',
  'jumeirah',
  'emaar',
  'lulu',
  'dp world',
  'noon',
  'amazon',
];

const ADVANCE_FEE_PATTERNS = [
  /registration\s*(fee|charge|amount)/i,
  /medical\s*(fee|charge|deposit|cost)/i,
  /visa\s*(fee|processing\s*fee|deposit|advance)/i,
  /refundable\s*(deposit|charge|fee)/i,
  /file\s*(charge|opening)/i,
  /pay\s*(rs\.?|₹|inr|aed|usd|\$)\s*\d/i,
  /advance\s*(payment|fee|transfer)/i,
  /security\s*deposit/i,
  /offer\s*letter\s*(fee|charge)/i,
];

const PASSPORT_BEFORE_INTERVIEW_PATTERNS = [
  /send\s*(your\s*)?(passport|aadhaar|id\s*copy)/i,
  /passport\s*(front|back|copy|scan).*(urgent|confirm|today|whatsapp|fast)/i,
  /share\s*passport\s*(on|via)\s*whatsapp/i,
];

const AI_POSTER_PATTERNS = [
  /ai[\s-]*generated/i,
  /cruise\s*ship.*(free\s*ticket|instant\s*visa)/i,
  /click\s*\d+\s*ads/i,
  /message\s*personal\s*whatsapp/i,
  /instant\s*selection.*zero\s*interview/i,
  /direct\s*visa\s*ready/i,
];

export function analyzeScamRisk(input: ScamAnalysisInput): ScamAnalysisResult {
  let score = 5;
  const reasons: string[] = [];

  const text = `${input.company} ${input.title} ${input.description} ${input.applyUrl || ''}`.toLowerCase();
  const email = (input.recruiterEmail || '').trim().toLowerCase();
  const emailDomain = email.includes('@') ? email.split('@')[1] : '';
  const urlLower = (input.applyUrl || '').toLowerCase();

  // 1. Suspicious .co domain impersonation or corporate mismatch
  if (emailDomain.endsWith('.co') && !emailDomain.endsWith('.co.uk') && !emailDomain.endsWith('.co.in')) {
    score += 42;
    reasons.push(`Suspicious .co corporate-impersonation domain detected: ${email}`);
  }
  if (emailDomain === 'alenjazgroup.co' || text.includes('alenjazgroup.co')) {
    score = Math.max(score, 94);
    if (!reasons.some((r) => r.includes('alenjazgroup.co'))) {
      reasons.push('Known scam impersonation domain: info@alenjazgroup.co');
    }
  }

  // 2. Free webmail used for corporate recruitment
  if (emailDomain && FREE_EMAIL_DOMAINS.includes(emailDomain)) {
    score += 28;
    reasons.push(`Free email provider (${emailDomain}) used instead of official company domain`);
  }

  // 3. Ad-heavy fake job blogs & link shorteners
  for (const blog of BLOCKED_BLOG_DOMAINS) {
    if (urlLower.includes(blog) || text.includes(blog)) {
      score += 48;
      reasons.push(`Ad-heavy or unverified job blog/shortener detected: ${blog}`);
    }
  }

  // 4. Advance fee / visa / medical / registration charges
  for (const rx of ADVANCE_FEE_PATTERNS) {
    if (rx.test(text)) {
      score += 45;
      reasons.push('Advance fee, visa, medical, or registration charge requested (strictly illegal for UAE/MEA rules)');
      break;
    }
  }

  // 5. Passport/ID requested before verified interview
  for (const rx of PASSPORT_BEFORE_INTERVIEW_PATTERNS) {
    if (rx.test(text)) {
      score += 32;
      reasons.push('Requests Passport / ID copy before a verified interview or official offer');
      break;
    }
  }

  // 6. AI-generated poster / fake big brand + personal WhatsApp
  const mentionsBigBrand = BIG_BRANDS.some((b) => text.includes(b));
  const usesWhatsapp = Boolean(input.recruiterWhatsapp) || /whatsapp|wa\.me/i.test(text);
  if (mentionsBigBrand && usesWhatsapp) {
    score += 52;
    reasons.push('Personal WhatsApp number used to impersonate a major brand (official companies never hire via personal WhatsApp)');
  } else if (usesWhatsapp && /urgent|visa\s*ready|no\s*interview/i.test(text)) {
    score += 26;
    reasons.push('Relies on personal WhatsApp for "urgent / no-interview" visa promises');
  }

  for (const rx of AI_POSTER_PATTERNS) {
    if (rx.test(text)) {
      score += 30;
      reasons.push('Shows AI-generated poster or clickbait ad-redirect recruitment wording');
      break;
    }
  }

  // 7. Unrealistic salary for entry-level roles
  const isEntryRole = /helper|cleaner|steward|attendant|packing|label|warehouse|pantry/i.test(input.title);
  if (isEntryRole && input.salaryAedMax && input.salaryAedMax >= 2800) {
    score += 22;
    reasons.push(
      `Unusually high advertised pay (AED ${input.salaryAedMax.toLocaleString()}/mo) for an entry-level role — typical verified range is AED 1,200–2,200`,
    );
  }

  // 8. Missing legal entity / eMigrate / MOHRE flags
  if (input.emigrateRegistered === false && input.mohreRegistered === false) {
    score += 20;
    reasons.push('No verifiable eMigrate (MEA India) or MOHRE (UAE) registration number found');
  }
  if (!input.company || /unknown|urgent\s*hiring|direct\s*walk/i.test(input.company.trim())) {
    score += 18;
    reasons.push('Missing verifiable legal company name');
  }

  const clampedScore = Math.min(100, Math.max(0, score));
  const risk: ScamRiskLevel = clampedScore >= 60 ? 'High' : clampedScore >= 30 ? 'Medium' : 'Low';

  return {
    score: clampedScore,
    risk,
    reasons: [...new Set(reasons)],
  };
}

/** Ensures safe education label — strictly never emits "10th fail" */
export function sanitizeEducationDisplay(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return '10th Standard (GSEB)';
  if (/10th\s*fail|ssc\s*fail|tenth\s*fail|failed\s*10/i.test(cleaned)) {
    return '10th Standard (GSEB)';
  }
  return cleaned;
}
