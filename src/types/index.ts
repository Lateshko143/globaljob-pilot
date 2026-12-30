export type UserRole = 'admin' | 'user';
export type PlanId = 'trial' | 'basic' | 'pro' | 'saver_3m' | 'lifetime_pro' | 'expired';
export type CurrencyMode = 'INR' | 'USD';
export type LangHintMode = 'en' | 'hi' | 'gu';

export type SupportedCurrency =
  | 'INR'
  | 'AED'
  | 'SAR'
  | 'QAR'
  | 'OMR'
  | 'KWD'
  | 'BHD'
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'CAD'
  | 'AUD'
  | 'SGD';

export type PortalRegion =
  | 'Worldwide'
  | 'India'
  | 'GCC / Middle East'
  | 'UK / Europe'
  | 'USA / Canada'
  | 'Australia / Asia-Pacific';

export type VisaTag =
  | 'Visa Sponsorship'
  | 'Relocation Support'
  | 'Remote Worldwide'
  | 'Local Hiring Only';

export type TabId =
  | 'dashboard'
  | 'jobs'
  | 'tracker'
  | 'scam'
  | 'inbox'
  | 'vault'
  | 'guide'
  | 'profile'
  | 'admin';

export type ScamRiskLevel = 'Low' | 'Medium' | 'High';

export type JobStatus =
  | 'New'
  | 'Queued'
  | 'Applied'
  | 'Talent Pool'
  | 'Assessment'
  | 'Interview'
  | 'Offer'
  | 'Skipped'
  | 'Rejected'
  | 'Not Eligible'
  | 'Scam Quarantined';

export type EmailCategory =
  | 'INTERVIEW'
  | 'ASSESSMENT'
  | 'TALENT POOL'
  | 'REJECTED'
  | 'SCAM ALERT'
  | 'JOB DIGEST';

export type VaultDocType = 'CV' | 'Passport' | 'Driving Licence' | 'Certificate' | 'Other';

export interface ExperienceItem {
  title: string;
  company: string;
  location: string;
  period: string;
  highlights: string[];
}

export interface LanguageSkill {
  language: string;
  level: 'Native' | 'Fluent' | 'Intermediate' | 'Basic';
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  photoURL?: string;
  role: UserRole;
  plan: PlanId;
  trialEndsAt: string; // ISO string
  planExpiresAt?: string;
  sourceCountry: string;
  sourceCity: string;
  targetCountry: string;
  targetCity: string;
  applyingFromOutside: boolean;
  educationDisplay: string; // Enforced safe label: e.g. "10th Standard (GSEB)"
  experience: ExperienceItem[];
  skills: string[];
  licenses: string[];
  languages: LanguageSkill[];
  noticePeriod: string;
  priorityRoles: {
    p1: string[];
    p2: string[];
    p3: string[];
  };
  excludedKeywords: string[];
  minSalaryAed: number;
  requiredBenefits: {
    visa: boolean;
    accommodation: boolean;
    transport: boolean;
    food: boolean;
  };
  gmailConnected: boolean;
  gmailEmail?: string;
  onboardingComplete: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BenefitsInfo {
  visa: boolean | 'unknown';
  accommodation: boolean | 'unknown';
  transport: boolean | 'unknown';
  food: boolean | 'unknown';
}

export interface JobListing {
  id: string;
  dateFound: string; // YYYY-MM-DD
  source: string;
  portalId: string;
  company: string;
  companyVerification: 'Verified Official' | 'Verified Consultancy' | 'Unverified' | 'Suspicious';
  emigrateRegistered?: boolean;
  mohreRegistered?: boolean;
  countryVerificationAgency?: string;
  title: string;
  sector: string;
  location: string;
  salaryCurrency?: SupportedCurrency;
  salaryAedMin?: number;
  salaryAedMax?: number;
  salaryNote?: string;
  benefits: BenefitsInfo;
  visaTag?: VisaTag;
  outsideCountryEligible: boolean | 'unknown';
  scamRisk: ScamRiskLevel;
  scamScore: number; // 0-100 (higher = riskier)
  scamReasons: string[];
  matchScore: number; // 0-100
  matchReasons: string[];
  status: JobStatus;
  reasonOrNextStep: string;
  skipOrRejectReason?: string;
  applyUrl: string;
  recruiterEmail?: string;
  recruiterWhatsapp?: string;
  contactDomain?: string;
  description: string;
  postedAgo: string;
  appliedDate?: string; // ISO date for 7-day follow-up alert
  followUpDueDate?: string;
  dedupKey: string;
  screeningHints?: {
    question: string;
    answer: string;
  }[];
  requiredExperienceYears?: number;
  requiresDegree?: boolean;
  easyApply?: boolean;
  isQuarantined?: boolean;
  isDemo?: boolean;
}

export interface VaultDocument {
  id: string;
  name: string;
  type: VaultDocType;
  sizeBytes: number;
  mimeType: string;
  uploadedAt: string;
  storagePath?: string; // users/{uid}/vault/{fileName}
  localPreviewUrl?: string;
  notes?: string;
  explicitApprovals: {
    jobId: string;
    company: string;
    approvedAt: string;
    channel: 'Gmail Draft' | 'Manual Official Portal';
  }[];
}

export interface EmailMessage {
  id: string;
  from: string;
  fromEmail: string;
  subject: string;
  snippet: string;
  body: string;
  receivedAt: string; // ISO string
  category: EmailCategory;
  scamRisk: ScamRiskLevel;
  scamReasons: string[];
  company?: string;
  relatedJobId?: string;
  interviewDateIso?: string; // e.g., 2027-01-03T10:30:00+04:00
  meetingLink?: string;
  deadlineIso?: string;
  actionSummary: string;
  isRead: boolean;
  isDemo?: boolean;
}

export interface ActivityEvent {
  id: string;
  timestamp: string; // ISO
  type:
    | 'job_new'
    | 'job_queued'
    | 'job_applied'
    | 'assessment'
    | 'interview'
    | 'rejected'
    | 'scam_blocked'
    | 'vault_approved'
    | 'billing'
    | 'system';
  title: string;
  detail: string;
  source: string;
  read: boolean;
  isDemo?: boolean;
}

export interface PortalInfo {
  id: string;
  name: string;
  region: PortalRegion;
  category: 'Job Board' | 'Direct Hotel' | 'Startup / Remote' | 'Government' | 'Gmail Digest';
  url: string;
  buildSearchUrl?: (query: string, location: string, targetCountry?: string) => string;
  countries?: string[]; // empty/undefined = all countries in region
  badge: string;
  description: string;
  color: string;
}

export interface NewsUpdateItem {
  id: string;
  timestamp: string;
  tag: 'Opening' | 'Status' | 'Scam Alert' | 'Tip';
  title: string;
  summary: string;
  source: string;
  url?: string;
}

export interface PaymentSubmission {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  planId: 'basic' | 'pro' | 'saver_3m';
  planName: string;
  amountInr: number;
  amountUsd: number;
  currency: CurrencyMode;
  method: 'Paytm UPI' | 'PayPal' | 'Razorpay' | 'Gumroad/LemonSqueezy' | 'License Key';
  utr: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
  reviewedAt?: string;
  reviewerEmail?: string;
  note?: string;
}

export interface ManagedUserRecord {
  uid: string;
  name: string;
  email: string;
  plan: PlanId;
  role: UserRole;
  trialEndsAt: string;
  joinedAt: string;
}

export interface ScannedJobResult {
  matchScore: number;
  matchReasons: string[];
  scamRisk: ScamRiskLevel;
  scamScore: number;
  scamReasons: string[];
  outsideCountryEligible: boolean | 'unknown';
  suggestedStatus: JobStatus;
  reasonOrNextStep: string;
  engineUsed: 'local-rules';
}

export interface ParsedCvResult {
  fullName: string;
  email: string;
  phone: string;
  educationDisplay: string;
  experience: ExperienceItem[];
  skills: string[];
  licenses: string[];
  languages: LanguageSkill[];
  noticePeriod: string;
  suggestedRoles?: string[];
  engineUsed: 'local-rules';
}
