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

/**
 * Formats any ISO timestamp into Gulf Standard Time (GST / Asia/Dubai)
 */
export function formatDateTimeGST(iso: string): string {
  try {
    return (
      new Intl.DateTimeFormat('en-AE', {
        timeZone: 'Asia/Dubai',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(new Date(iso)) + ' GST'
    );
  } catch {
    return iso;
  }
}

export const INTERVIEW_PREP_CHECKLIST = [
  'Check internet, camera, and audio 15 minutes early',
  'Keep CV, passport number (verbal only — never email scans before verification), and certificates ready',
  'Prepare truthful answers on experience, notice period, and relocation readiness',
  'Confirm salary, Visa, Accommodation, Transport, and Food allowances before accepting',
  'Verify zero recruitment fee policy and official employer email domain',
];

export function buildRichCalendarDetails(params: {
  company: string;
  role: string;
  startIso: string;
  meetingLink?: string;
  notes?: string;
}): string {
  const ist = formatDateTimeIST(params.startIso);
  const gst = formatDateTimeGST(params.startIso);
  const lines = [
    `Company: ${params.company}`,
    `Role: ${params.role}`,
    `Date & Time (IST): ${ist}`,
    `Date & Time (GST): ${gst}`,
    params.meetingLink ? `Meeting Link: ${params.meetingLink}` : '',
    params.notes ? `\nDetails: ${params.notes}` : '',
    '\nReminders: 60 minutes & 15 minutes before start',
    '\nPreparation Checklist:',
    ...INTERVIEW_PREP_CHECKLIST.map((item) => `- [ ] ${item}`),
  ];
  return lines.filter(Boolean).join('\n');
}

function escapeIcsText(s: string): string {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/**
 * Generates and downloads a standard .ics calendar file with 60-min and 15-min VALARM reminders.
 * Works natively on Android Google Calendar, Apple Calendar, and Outlook without OAuth!
 */
export function downloadInterviewIcs(params: {
  title: string;
  company: string;
  role: string;
  startIso: string;
  durationMinutes?: number;
  location?: string;
  meetingLink?: string;
  notes?: string;
}): void {
  const start = new Date(params.startIso);
  const end = new Date(start.getTime() + (params.durationMinutes || 30) * 60000);
  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '');

  const description = buildRichCalendarDetails({
    company: params.company,
    role: params.role,
    startIso: params.startIso,
    meetingLink: params.meetingLink,
    notes: params.notes,
  });

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GlobalJob Pilot//Interview Reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:gjp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@globaljobpilot`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${escapeIcsText(params.title)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `LOCATION:${escapeIcsText(params.location || params.meetingLink || 'Online Video Call')}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT60M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Reminder (1 hour): ${params.title}`)}`,
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:-PT15M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Starting in 15 min: ${params.title}`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${params.company.replace(/[^a-zA-Z0-9_-]/g, '_')}_interview.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Builds a serverless-safe mailto / Gmail Draft digest summary of the user's pipeline.
 */
export function buildPipelineDigestEmail(params: {
  user: UserProfile;
  jobs: JobListing[];
  unreadInboxCount: number;
  quarantinedCount: number;
  followUpDueCount: number;
}): { subject: string; body: string; mailtoUrl: string; gmailDraftUrl: string } {
  const safeJobs = params.jobs.filter((j) => j.scamRisk !== 'High');
  const topJobs = [...safeJobs]
    .filter((j) => j.status !== 'Skipped' && j.status !== 'Not Eligible' && j.status !== 'Rejected')
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 5);
  const dateLabel = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const subject = `GlobalJob Pilot Summary — ${dateLabel}`;
  const body = [
    `Hi ${params.user.fullName},`,
    '',
    `Here is your GlobalJob Pilot snapshot (${dateLabel}):`,
    `• Verified Openings: ${safeJobs.length}`,
    `• Active 7-Day Follow-Ups Due: ${params.followUpDueCount}`,
    `• Unread Inbox Alerts: ${params.unreadInboxCount}`,
    `• Scams Blocked & Quarantined: ${params.quarantinedCount}`,
    '',
    'Top Matched Openings:',
    ...topJobs.map(
      (j, idx) =>
        `${idx + 1}. ${j.company} — ${j.title} (${j.matchScore}% Match | ${j.scamRisk} Risk | Status: ${j.status})`,
    ),
    '',
    'Open GlobalJob Pilot: https://lateshko143.github.io/globaljob-pilot/',
    'No AI subscription or API key required — runs cleanly with built-in smart rules.',
  ].join('\n');

  const mailtoUrl = `mailto:${encodeURIComponent(params.user.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const gmailDraftUrl = buildGmailDraftUrl({ to: params.user.email, subject, body });
  return { subject, body, mailtoUrl, gmailDraftUrl };
}

/**
 * Pure client-side Gmail REST API scan (requires user's own OAuth access token with gmail.readonly).
 * Never runs unless the user explicitly enables Gmail Read/Triage permission and taps Scan.
 */
export async function fetchRecentJobEmailsClientSide(
  accessToken: string,
  maxResults = 8,
): Promise<Array<{ from: string; fromEmail: string; subject: string; body: string; receivedAt: string }>> {
  const q = encodeURIComponent('(interview OR assessment OR job OR recruitment OR visa OR hiring OR talent OR linkedin OR indeed OR naukrigulf)');
  const listRes = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}&q=${q}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!listRes.ok) {
    throw new Error(`Gmail API returned ${listRes.status}. Reconnect your Google account to refresh access.`);
  }
  const listJson = (await listRes.json()) as { messages?: Array<{ id: string }> };
  const ids = (listJson.messages || []).map((m) => m.id);
  const fetched: Array<{ from: string; fromEmail: string; subject: string; body: string; receivedAt: string }> = [];

  for (const id of ids) {
    const msgRes = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    if (!msgRes.ok) continue;
    const msg = (await msgRes.json()) as {
      snippet?: string;
      internalDate?: string;
      payload?: { headers?: Array<{ name: string; value: string }> };
    };
    const headers = msg.payload?.headers || [];
    const getH = (name: string) =>
      headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';
    const rawFrom = getH('From');
    const emailMatch = rawFrom.match(/<([^>]+)>/);
    const fromEmail = emailMatch ? emailMatch[1].trim() : rawFrom.trim();
    const fromName = emailMatch ? rawFrom.replace(/<[^>]+>/, '').replace(/"/g, '').trim() : rawFrom;
    fetched.push({
      from: fromName || fromEmail || 'Unknown Sender',
      fromEmail: fromEmail || 'unknown@sender.com',
      subject: getH('Subject') || '(No Subject)',
      body: msg.snippet || '',
      receivedAt: msg.internalDate
        ? new Date(Number(msg.internalDate)).toISOString()
        : new Date().toISOString(),
    });
  }
  return fetched;
}
