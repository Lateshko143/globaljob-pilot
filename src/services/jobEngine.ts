import type {
  EmailCategory,
  JobListing,
  ParsedCvResult,
  ScannedJobResult,
  UserProfile,
} from '../types';
import { analyzeScamRisk, sanitizeEducationDisplay } from './scamEngine';

/**
 * Pure local rule-based job matching, anti-scam checking, CV parsing, and Gmail triage.
 * Zero external AI API calls, zero API keys, zero subscription required.
 */
export function computeLocalMatchScore(
  input: {
    title: string;
    description: string;
    company?: string;
    salaryAedMin?: number;
    benefits?: { visa?: boolean | 'unknown'; accommodation?: boolean | 'unknown' };
  },
  profile: UserProfile,
): { score: number; reasons: string[]; excludedHit?: string; outsideEligible: boolean | 'unknown' } {
  const hay = `${input.title} ${input.description} ${input.company || ''}`.toLowerCase();
  let score = 45;
  const reasons: string[] = [];

  // Priority roles check
  const p1Hit = profile.priorityRoles.p1.find((r) =>
    r
      .toLowerCase()
      .split(/\s+|\/+/)
      .filter((w) => w.length > 3)
      .some((w) => hay.includes(w)),
  );
  const p2Hit = profile.priorityRoles.p2.find((r) =>
    r
      .toLowerCase()
      .split(/\s+|\/+/)
      .filter((w) => w.length > 3)
      .some((w) => hay.includes(w)),
  );
  const p3Hit = profile.priorityRoles.p3.find((r) =>
    r
      .toLowerCase()
      .split(/\s+|\/+/)
      .filter((w) => w.length > 3)
      .some((w) => hay.includes(w)),
  );

  if (p1Hit) {
    score += 32;
    reasons.push(`Matches Priority 1 target role (${p1Hit})`);
  } else if (p2Hit) {
    score += 29;
    reasons.push(`Matches Priority 2 target role (${p2Hit})`);
  } else if (p3Hit) {
    score += 20;
    reasons.push(`Matches Priority 3 target role (${p3Hit})`);
  }

  // Skills bonus
  const skillHits = profile.skills.filter((s) =>
    s
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 4)
      .some((w) => hay.includes(w)),
  );
  if (skillHits.length > 0) {
    score += Math.min(14, skillHits.length * 4);
    reasons.push(`Skill transfer: ${skillHits.slice(0, 3).join(', ')}`);
  }

  // Benefits bonus
  if (input.benefits?.visa === true && input.benefits?.accommodation === true) {
    score += 10;
    reasons.push('Includes Visa + Accommodation');
  }

  // Excluded keywords
  const excludedHit = profile.excludedKeywords.find((kw) => kw && hay.includes(kw.toLowerCase()));
  if (excludedHit) {
    score -= 40;
    reasons.push(`Contains excluded keyword: "${excludedHit}"`);
  }

  // Outside country eligibility
  let outsideEligible: boolean | 'unknown' = 'unknown';
  if (/inside\s*(uae|dubai|country)\s*only|visit\s*visa\s*only|cancelled\s*visa\s*only|local\s*hiring\s*only/i.test(hay)) {
    outsideEligible = false;
    score -= 35;
    reasons.push('Strictly requires applicant to already be inside target country / local authorization');
  } else if (/overseas|india|abroad|relocation|visa\s*provided|employment\s*visa|visa\s*sponsor|outside\s*uae/i.test(hay)) {
    outsideEligible = true;
    score += 5;
  }

  // Salary threshold check
  if (
    input.salaryAedMin &&
    input.salaryAedMin < profile.minSalaryAed &&
    input.benefits?.accommodation === false
  ) {
    score -= 22;
    reasons.push(`Salary AED ${input.salaryAedMin} is below minimum threshold without accommodation`);
  }

  return {
    score: Math.max(5, Math.min(99, score)),
    reasons,
    excludedHit,
    outsideEligible,
  };
}

/**
 * Analyze a pasted job description / email / link using pure rule-based safety & match logic.
 */
export function analyzeJobLocally(
  payload: {
    company: string;
    title: string;
    description: string;
    recruiterEmail?: string;
    recruiterWhatsapp?: string;
    applyUrl?: string;
    salaryAedMax?: number;
  },
  profile: UserProfile,
): ScannedJobResult {
  const localScam = analyzeScamRisk(payload);
  const localMatch = computeLocalMatchScore(payload, profile);

  return {
    matchScore: localMatch.score,
    matchReasons: localMatch.reasons,
    scamRisk: localScam.risk,
    scamScore: localScam.score,
    scamReasons: localScam.reasons,
    outsideCountryEligible: localMatch.outsideEligible,
    suggestedStatus:
      localScam.risk === 'High'
        ? 'Scam Quarantined'
        : localMatch.excludedHit
          ? 'Skipped'
          : localMatch.outsideEligible === false
            ? 'Not Eligible'
            : 'Queued',
    reasonOrNextStep:
      localScam.risk === 'High'
        ? 'BLOCKED — High scam risk quarantined! Do not pay or share Passport.'
        : localMatch.excludedHit
          ? `Skipped: excluded keyword "${localMatch.excludedHit}"`
          : localMatch.outsideEligible === false
            ? 'Not Eligible: Local hiring / inside target country only'
            : 'Ready for Assisted Apply Kit',
    engineUsed: 'local-rules',
  };
}

/**
 * Keyword / regex CV parser — runs instantaneously offline with zero external API calls.
 */
export function parseCvLocally(
  fileName: string,
  extractedText: string,
  currentProfile: UserProfile,
): ParsedCvResult {
  const emailMatch = extractedText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/);
  const phoneMatch = extractedText.match(/\+?\d[\d\s-]{8,14}\d/);
  const lower = `${fileName} ${extractedText}`.toLowerCase();

  const detectedSkills = new Set(currentProfile.skills);
  const suggestedRoles = new Set<string>(currentProfile.priorityRoles.p1.slice(0, 2));
  const skillHints: Array<[string, string]> = [
    ['housekeeping', 'Housekeeping Attendant'],
    ['room attendant', 'Room Attendant'],
    ['kitchen steward', 'Kitchen Steward'],
    ['laundry', 'Laundry Attendant'],
    ['visual quality', 'Visual Quality Checker'],
    ['packaging', 'Table Packaging Associate'],
    ['barcode', 'Sticker / Barcode Labeling'],
    ['warehouse', 'Warehouse Assistant'],
    ['delivery', 'Delivery Executive'],
    ['driver', 'Delivery Driver'],
    ['pantry', 'Pantry Assistant'],
    ['cleaner', 'Office Cleaner'],
    ['cashier', 'Retail Cashier'],
    ['customer support', 'Customer Support'],
    ['data entry', 'Data Entry Operator'],
    ['virtual assistant', 'Virtual Assistant'],
    ['developer', 'Software Developer'],
    ['designer', 'UI/UX Designer'],
  ];

  skillHints.forEach(([hint, role]) => {
    if (lower.includes(hint)) {
      detectedSkills.add(hint.replace(/\b\w/g, (c) => c.toUpperCase()));
      suggestedRoles.add(role);
    }
  });

  if (suggestedRoles.size < 3) {
    currentProfile.priorityRoles.p2.slice(0, 2).forEach((r) => suggestedRoles.add(r));
  }

  let educationDisplay = currentProfile.educationDisplay;
  if (/10th|ssc|gseb/i.test(lower)) {
    educationDisplay = '10th Standard (GSEB)';
  } else if (/12th|hsc/i.test(lower)) {
    educationDisplay = '12th Standard';
  } else if (/diploma/i.test(lower)) {
    educationDisplay = 'Diploma';
  } else if (/bachelor|b\.sc|b\.com|b\.a|b\.tech|graduate/i.test(lower)) {
    educationDisplay = "Bachelor's Degree";
  }

  let noticePeriod = currentProfile.noticePeriod;
  if (/immediate/i.test(lower)) {
    noticePeriod = 'Immediate';
  } else if (/15\s*days?/i.test(lower)) {
    noticePeriod = '15 Days';
  } else if (/30\s*days?|1\s*month/i.test(lower)) {
    noticePeriod = '30 Days';
  }

  const licenses =
    /motorcycle|licence|license|driving|lmv|hmv/i.test(lower)
      ? [...new Set([...currentProfile.licenses, 'Valid Indian Motorcycle Licence (Non-Transport)'])]
      : currentProfile.licenses;

  return {
    fullName: currentProfile.fullName,
    email: emailMatch ? emailMatch[0] : currentProfile.email,
    phone: phoneMatch ? phoneMatch[0].trim() : currentProfile.phone,
    educationDisplay: sanitizeEducationDisplay(educationDisplay),
    experience: currentProfile.experience,
    skills: Array.from(detectedSkills),
    licenses,
    languages: currentProfile.languages,
    noticePeriod,
    suggestedRoles: Array.from(suggestedRoles).slice(0, 8),
    engineUsed: 'local-rules',
  };
}

/**
 * Rule-based keyword triage for incoming Gmail messages.
 */
export function triageEmailLocally(params: {
  from: string;
  fromEmail: string;
  subject: string;
  body: string;
}): {
  category: EmailCategory;
  scamRisk: 'Low' | 'Medium' | 'High';
  scamReasons: string[];
  actionSummary: string;
} {
  const scam = analyzeScamRisk({
    company: params.from,
    title: params.subject,
    description: params.body,
    recruiterEmail: params.fromEmail,
  });

  if (scam.risk === 'High') {
    return {
      category: 'SCAM ALERT',
      scamRisk: 'High',
      scamReasons: scam.reasons,
      actionSummary: 'QUARANTINED — Do NOT reply, pay money, or send Passport scan.',
    };
  }

  const hay = `${params.subject} ${params.body}`.toLowerCase();
  if (/assessfirst|assessment|aptitude|online\s*test|psychometric/i.test(hay)) {
    return {
      category: 'ASSESSMENT',
      scamRisk: scam.risk,
      scamReasons: scam.reasons,
      actionSummary: 'Complete free online assessment before deadline.',
    };
  }
  if (/interview|teams|zoom|google\s*meet|video\s*call|screening\s*call/i.test(hay)) {
    return {
      category: 'INTERVIEW',
      scamRisk: scam.risk,
      scamReasons: scam.reasons,
      actionSummary: 'Review time in IST and add one-tap Google Calendar reminder.',
    };
  }
  if (/talent\s*pool|future\s*opportunit|profile\s*kept/i.test(hay)) {
    return {
      category: 'TALENT POOL',
      scamRisk: scam.risk,
      scamReasons: scam.reasons,
      actionSummary: 'Active in employer Talent Pool — monitor for HR outreach.',
    };
  }
  if (/unfortunately|regret|not\s*selected|moved\s*forward\s*with\s*other|rejected/i.test(hay)) {
    return {
      category: 'REJECTED',
      scamRisk: scam.risk,
      scamReasons: scam.reasons,
      actionSummary: 'Logged in tracker with reason so similar filters improve.',
    };
  }
  return {
    category: 'JOB DIGEST',
    scamRisk: scam.risk,
    scamReasons: scam.reasons,
    actionSummary: 'Digest email — verify links before opening.',
  };
}

export function buildDedupKey(company: string, title: string): string {
  return `${company}-${title}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

export function deduplicateJobs(jobs: JobListing[]): { unique: JobListing[]; removedCount: number } {
  const seen = new Set<string>();
  const unique: JobListing[] = [];
  for (const j of jobs) {
    const k = j.dedupKey || buildDedupKey(j.company, j.title);
    if (seen.has(k)) continue;
    seen.add(k);
    unique.push(j);
  }
  return { unique, removedCount: jobs.length - unique.length };
}
