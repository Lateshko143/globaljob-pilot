import type { JobStatus, LangHintMode, ScamRiskLevel } from '../types';

export const STATUS_HINTS: Record<JobStatus, Record<LangHintMode, string>> = {
  New: { en: 'New', hi: 'नया', gu: 'નવી' },
  Queued: { en: 'Queued', hi: 'तैयार (किट)', gu: 'તૈયાર (કિટ)' },
  Applied: { en: 'Applied', hi: 'आवेदन किया', gu: 'અરજી કરી' },
  'Talent Pool': { en: 'Talent Pool', hi: 'टैलेंट पूल', gu: 'ટેલેન્ટ પૂલ' },
  Assessment: { en: 'Assessment', hi: 'टेस्ट आया', gu: 'ટેસ્ટ આવ્યો' },
  Interview: { en: 'Interview', hi: 'इंटरव्यू', gu: 'ઇન્ટરવ્યૂ' },
  Offer: { en: 'Offer', hi: 'ऑफर मिला', gu: 'ઓફર મળી' },
  Skipped: { en: 'Skipped', hi: 'छोड़ा गया', gu: 'છોડી દીધી' },
  Rejected: { en: 'Rejected', hi: 'अस्वीकृत', gu: 'નામંજૂર' },
  'Not Eligible': { en: 'Not Eligible', hi: 'पात्र नहीं', gu: 'લાયક નથી' },
  'Scam Quarantined': { en: 'Scam Blocked', hi: 'फर्जी (रोका)', gu: 'બોગસ (રોક્યું)' },
};

export const RISK_HINTS: Record<ScamRiskLevel, Record<LangHintMode, string>> = {
  Low: { en: 'Low Risk', hi: 'सुरक्षित', gu: 'સુરક્ષિત' },
  Medium: { en: 'Medium Risk', hi: 'जाँच करें', gu: 'તપાસ કરો' },
  High: { en: 'High Scam Risk', hi: 'खतरा / फर्जी', gu: 'જોખમ / બોગસ' },
};

export function getStatusLabel(status: JobStatus, mode: LangHintMode): string {
  if (mode === 'en') return STATUS_HINTS[status].en;
  return `${STATUS_HINTS[status].en} · ${STATUS_HINTS[status][mode]}`;
}

export function getRiskLabel(risk: ScamRiskLevel, mode: LangHintMode): string {
  if (mode === 'en') return RISK_HINTS[risk].en;
  return `${RISK_HINTS[risk].en} · ${RISK_HINTS[risk][mode]}`;
}
