import type { JobListing, UserProfile } from '../types';

/**
 * Formats any ISO timestamp into Indian Standard Time (IST / Asia/Kolkata)
 */
export function formatDateTimeIST(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(iso)) + ' IST';
  } catch {
    return iso;
  }
}

export function formatRelativeDate(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(ms / 60000);
  if (mins < 2) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

/**
 * Generates a one-tap Google Calendar reminder URL (works on Android & Desktop with zero backend!)
 */
export function buildGoogleCalendarUrl(params: {
  title: string;
  startIso: string;
  durationMinutes?: number;
  details: string;
  location?: string;
}): string {
  const start = new Date(params.startIso);
  const end = new Date(start.getTime() + (params.durationMinutes || 30) * 60000);
  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '');

  const url = new URL('https://calendar.google.com/calendar/render');
  url.searchParams.set('action', 'TEMPLATE');
  url.searchParams.set('text', params.title);
  url.searchParams.set('dates', `${fmt(start)}/${fmt(end)}`);
  url.searchParams.set('details', params.details);
  if (params.location) url.searchParams.set('location', params.location);
  url.searchParams.set('ctz', 'Asia/Kolkata');
  return url.toString();
}

/**
 * Generates a 1-Tap Gmail Compose URL for verified direct-email employers
 * (ToS-safe; opens directly in Gmail Android app or browser with draft pre-filled!)
 */
export function buildGmailDraftUrl(params: {
  to: string;
  subject: string;
  body: string;
}): string {
  const url = new URL('https://mail.google.com/mail/');
  url.searchParams.set('view', 'cm');
  url.searchParams.set('fs', '1');
  url.searchParams.set('to', params.to);
  url.searchParams.set('su', params.subject);
  url.searchParams.set('body', params.body);
  return url.toString();
}

/**
 * Calculates whether a 7-day follow-up reminder is due for an "Applied" job
 */
export function getFollowUpStatus(job: JobListing): {
  isDue: boolean;
  daysSinceApplied: number;
  dueDateIso?: string;
} {
  if (job.status !== 'Applied' && job.status !== 'Talent Pool') {
    return { isDue: false, daysSinceApplied: 0 };
  }
  if (!job.appliedDate) return { isDue: false, daysSinceApplied: 0 };
  const appliedMs = new Date(job.appliedDate).getTime();
  const days = Math.floor((Date.now() - appliedMs) / 86400000);
  const dueDateIso = job.followUpDueDate || new Date(appliedMs + 7 * 86400000).toISOString();
  return {
    isDue: days >= 7,
    daysSinceApplied: Math.max(0, days),
    dueDateIso,
  };
}

/**
 * Builds a truthful, tailored screening Q&A kit from the user's structured JSON profile
 */
export function buildScreeningAnswers(
  job: JobListing,
  profile: UserProfile,
): { question: string; answer: string }[] {
  const isHospitality = /hospitality|hotel|housekeeping|steward|laundry|room/i.test(
    `${job.sector} ${job.title}`,
  );
  const hasHotelExp = profile.experience.some((e) => /hotel|marriott|hilton|accor|fairmont/i.test(`${e.company} ${e.title}`));

  const answers: { question: string; answer: string }[] = [
    ...(job.screeningHints || []),
    {
      question: `Are you currently in ${profile.targetCity}, ${profile.targetCountry}?`,
      answer: profile.applyingFromOutside
        ? `No, I am currently in ${profile.sourceCity}, ${profile.sourceCountry}, with a valid passport ready to relocate for employer-sponsored visa processing.`
        : `Yes, I am currently located in ${profile.targetCity}, ${profile.targetCountry}.`,
    },
    ...(isHospitality && !hasHotelExp
      ? [
          {
            question: 'Do you have prior 4/5-star hotel experience?',
            answer:
              'No prior 4/5-star hotel experience. I bring 10+ years of strict cleanliness, precision, physical stamina, and shift discipline, and I am eager to follow your hotel SOPs.',
          },
        ]
      : []),
    {
      question: 'What is your reliability, teamwork, and physical fitness level?',
      answer:
        'Yes — strong physical fitness for long standing shifts, proven 10-year attendance reliability, careful attention to detail, and cooperative teamwork.',
    },
    {
      question: 'Education & Language Details',
      answer: `${profile.educationDisplay}. Languages: ${profile.languages.map((l) => `${l.language} (${l.level})`).join(', ')}.`,
    },
    {
      question: 'Notice Period / Joining Availability',
      answer: `${profile.noticePeriod}. Ready to proceed immediately after interview selection.`,
    },
  ];

  // Deduplicate by question
  const seen = new Set<string>();
  return answers.filter((a) => {
    const key = a.question.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function buildTailoredCoverNote(
  job: JobListing,
  profile: UserProfile,
  approvedDocNames: string[] = [],
): string {
  const topExp = profile.experience[0];
  const attachmentNote =
    approvedDocNames.length > 0
      ? `\n\nAttached (explicitly approved): ${approvedDocNames.join(', ')}`
      : '\n\n(Note: I will attach my CV & required documents once confirmed.)';

  return `Dear ${job.company} Hiring Team,

I am applying for the ${job.title} position in ${job.location}.

I am based in ${profile.sourceCity}, ${profile.sourceCountry} with ${topExp ? `${topExp.title} experience (${topExp.period})` : 'hands-on operational experience'}. My core strengths are precision, visual quality checking, hygiene discipline, teamwork, and physical stamina for standing shifts.

• Education: ${profile.educationDisplay}
• Languages: ${profile.languages.map((l) => `${l.language} (${l.level})`).join(', ')}
• Licences: ${profile.licenses.join(', ') || 'Available on request'}
• Notice Period: ${profile.noticePeriod} (ready for employer-sponsored relocation)${attachmentNote}

Thank you for your time and consideration.

Best regards,
${profile.fullName}
Phone/WhatsApp: ${profile.phone}
Email: ${profile.email}`;
}
