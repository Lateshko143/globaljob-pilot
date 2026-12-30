import type {
  EmailCategory,
  JobListing,
  ParsedCvResult,
  ScannedJobResult,
  UserProfile,
} from '../types';
import { analyzeScamRisk, sanitizeEducationDisplay } from './scamEngine';

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

export const isGeminiConfigured = Boolean(
  GEMINI_API_KEY && !String(GEMINI_API_KEY).includes('your_gemini'),
);

async function callGeminiJson<T>(prompt: string): Promise<T | null> {
  if (!isGeminiConfigured) return null;
  try {
    const res = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(GEMINI_API_KEY)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.15,
        },
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;
    return JSON.parse(rawText) as T;
  } catch {
    return null;
  }
}

/**
 * Local deterministic match scorer (used as instant fallback when Gemini API key is absent)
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
  if (/inside\s*(uae|dubai|country)\s*only|visit\s*visa\s*only|cancelled\s*visa\s*only/i.test(hay)) {
    outsideEligible = false;
    score -= 35;
    reasons.push('Strictly requires applicant to already be inside target country / visit visa');
  } else if (/overseas|india|abroad|relocation|visa\s*provided|employment\s*visa|outside\s*uae/i.test(hay)) {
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
 * Analyze a pasted job description / email / link using Gemini API (with deterministic fallback)
 */
export async function analyzeJobWithAI(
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
): Promise<ScannedJobResult> {
  const localScam = analyzeScamRisk(payload);
  const localMatch = computeLocalMatchScore(payload, profile);

  const aiResult = await callGeminiJson<{
    matchScore: number;
    matchReasons: string[];
    scamRisk: 'Low' | 'Medium' | 'High';
    scamScore: number;
    scamReasons: string[];
    outsideCountryEligible: boolean | 'unknown';
    reasonOrNextStep: string;
  }>(
    `You are an anti-scam GCC job verification assistant. Never mention "10th fail".
Candidate: ${JSON.stringify({
      from: `${profile.sourceCity}, ${profile.sourceCountry}`,
      to: `${profile.targetCity}, ${profile.targetCountry}`,
      education: profile.educationDisplay,
      priorityRoles: profile.priorityRoles,
      excludedKeywords: profile.excludedKeywords,
      applyingFromOutside: profile.applyingFromOutside,
    })}
Job to evaluate: ${JSON.stringify(payload)}
Return JSON: { matchScore (0-100), matchReasons (string[]), scamRisk ("Low"|"Medium"|"High"), scamScore (0-100), scamReasons (string[]), outsideCountryEligible (true|false|"unknown"), reasonOrNextStep (string) }.`,
  );

  if (aiResult) {
    const combinedScore = Math.max(localScam.score, aiResult.scamScore);
    const combinedRisk = combinedScore >= 60 ? 'High' : combinedScore >= 30 ? 'Medium' : 'Low';
    const combinedReasons = [...new Set([...localScam.reasons, ...(aiResult.scamReasons || [])])];

    return {
      matchScore: Math.max(0, Math.min(100, aiResult.matchScore)),
      matchReasons: aiResult.matchReasons?.length ? aiResult.matchReasons : localMatch.reasons,
      scamRisk: combinedRisk,
      scamScore: combinedScore,
      scamReasons: combinedReasons,
      outsideCountryEligible: aiResult.outsideCountryEligible ?? localMatch.outsideEligible,
      suggestedStatus:
        combinedRisk === 'High'
          ? 'Scam Quarantined'
          : aiResult.outsideCountryEligible === false
            ? 'Not Eligible'
            : 'Queued',
      reasonOrNextStep:
        combinedRisk === 'High'
          ? 'BLOCKED — High scam risk detected by AI + Safety Engine'
          : aiResult.reasonOrNextStep || 'Review Apply Kit before submitting',
      aiEngineUsed: 'gemini',
    };
  }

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
            ? 'Not Eligible: Inside target country only'
            : 'Ready for Assisted Apply Kit',
    aiEngineUsed: 'local-engine',
  };
}

/**
 * Parse uploaded CV text / filename into structured JSON profile
 */
export async function parseCvWithAI(
  fileName: string,
  extractedText: string,
  currentProfile: UserProfile,
): Promise<ParsedCvResult> {
  const aiParsed = await callGeminiJson<Omit<ParsedCvResult, 'aiEngineUsed'>>(
    `Extract structured candidate profile JSON from this CV text.
Rule: Never output "10th fail" — always output "10th Standard (GSEB)" or equivalent clean wording.
Filename: ${fileName}
Text: ${extractedText.slice(0, 6000)}
Return JSON: { fullName, email, phone, educationDisplay, experience: [{title, company, location, period, highlights}], skills: string[], licenses: string[], languages: [{language, level}], noticePeriod, suggestedRoles: string[] }`,
  );

  if (aiParsed?.fullName) {
    return {
      ...aiParsed,
      educationDisplay: sanitizeEducationDisplay(aiParsed.educationDisplay || currentProfile.educationDisplay),
      suggestedRoles: aiParsed.suggestedRoles?.length
        ? aiParsed.suggestedRoles
        : currentProfile.priorityRoles.p1.slice(0, 4),
      aiEngineUsed: 'gemini',
    };
  }

  // Realistic local extraction fallback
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
    ['support', 'Customer Support'],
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

  return {
    fullName: currentProfile.fullName,
    email: emailMatch ? emailMatch[0] : currentProfile.email,
    phone: phoneMatch ? phoneMatch[0].trim() : currentProfile.phone,
    educationDisplay: sanitizeEducationDisplay(
      lower.includes('10th') || lower.includes('gseb') ? '10th Standard (GSEB)' : currentProfile.educationDisplay,
    ),
    experience: currentProfile.experience,
    skills: Array.from(detectedSkills),
    licenses: lower.includes('motorcycle') || lower.includes('licence') || lower.includes('license')
      ? [...new Set([...currentProfile.licenses, 'Valid Indian Motorcycle Licence (Non-Transport)'])]
      : currentProfile.licenses,
    languages: currentProfile.languages,
    noticePeriod: lower.includes('immediate') ? 'Immediate' : currentProfile.noticePeriod,
    suggestedRoles: Array.from(suggestedRoles).slice(0, 8),
    aiEngineUsed: 'local-engine',
  };
}

/**
 * Triage an incoming email snippet into [INTERVIEW], [ASSESSMENT], [TALENT POOL], [REJECTED], or [SCAM ALERT]
 */
export function triageEmailLocally(params: {
  from: string;
  fromEmail: string;
  subject: string;
  body: string;
}): { category: EmailCategory; scamRisk: 'Low' | 'Medium' | 'High'; scamReasons: string[]; actionSummary: string } {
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
