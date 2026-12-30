/**
 * GlobalJob Pilot — Automatic Rule-Based Cover Letter Generator (Zero AI / Zero API Key)
 * Sector-matched dynamic templates using the user's real profile data.
 */

import type { JobListing, UserProfile } from '../types';

export type CoverLetterTone = 'standard' | 'short' | 'simple';

export type DetectedSector =
  | 'Hospitality'
  | 'Logistics / Warehouse'
  | 'Quality Check'
  | 'Retail & Support'
  | 'Facilities & Pantry'
  | 'General';

export function detectJobSector(job: JobListing): DetectedSector {
  const hay = `${job.sector} ${job.title} ${job.description}`.toLowerCase();
  if (/quality|inspect|defect|sticker|barcode|label|bench|polish/.test(hay)) {
    return 'Quality Check';
  }
  if (/hospitality|hotel|housekeeping|room attendant|laundry|steward|kitchen|f&b|waiter/.test(hay)) {
    return 'Hospitality';
  }
  if (/warehouse|packing|logistic|courier|delivery|forklift|store\s*keeper|dispatch/.test(hay)) {
    return 'Logistics / Warehouse';
  }
  if (/retail|cashier|store assistant|customer|front desk|shop/.test(hay)) {
    return 'Retail & Support';
  }
  if (/cleaner|pantry|office boy|tea|facilit|janitor/.test(hay)) {
    return 'Facilities & Pantry';
  }
  return 'General';
}

function getSectorStrengthsParagraph(sector: DetectedSector, profile: UserProfile): string {
  const topExp = profile.experience[0];
  const expText = topExp
    ? `my ${topExp.title} experience (${topExp.period})`
    : 'my hands-on work experience';

  switch (sector) {
    case 'Hospitality':
      return `Through ${expText}, I have built strong habits in cleanliness, hygiene discipline, careful room/surface handling, teamwork, and staying energetic during long standing shifts. I follow SOPs strictly and take pride in delivering spotless results for guests and supervisors.`;
    case 'Quality Check':
      return `Through ${expText}, I bring a sharp eye for minor surface defects, accurate visual inspection, careful labeling/barcode checking, and steady hand-eye precision. I consistently hit daily output targets with minimal rework and high safety standards.`;
    case 'Logistics / Warehouse':
      return `Through ${expText}, I am experienced with accurate packing, table sorting, sticker/barcode checking, zero-damage handling, and fast-paced dispatch teamwork. I am physically fit for lifting/standing shifts and punctual on every duty schedule.`;
    case 'Retail & Support':
      return `Through ${expText}, I have developed dependable customer focus, neat presentation habits, organized stock handling, and polite team communication. I learn store routines quickly and maintain calm professionalism during busy hours.`;
    case 'Facilities & Pantry':
      return `Through ${expText}, I maintain spotless workplaces, respectful guest/staff hospitality, neat pantry organization, and reliable attendance. I handle daily routines honestly and follow supervisor instructions accurately.`;
    default:
      return `Through ${expText}, I bring dependable attendance, strong physical stamina, sharp attention to detail, fast learning speed, and respectful teamwork. I am committed to meeting all safety and quality standards from day one.`;
  }
}

export function generateRuleBasedCoverLetter(
  job: JobListing,
  profile: UserProfile,
  opts: {
    tone?: CoverLetterTone;
    approvedDocNames?: string[];
  } = {},
): { sector: DetectedSector; subject: string; body: string } {
  const tone = opts.tone ?? 'standard';
  const sector = detectJobSector(job);
  const topExp = profile.experience[0];
  const langList = profile.languages.map((l) => `${l.language} (${l.level})`).join(', ') || 'English';
  const licenceText = profile.licenses.length > 0 ? profile.licenses.join(', ') : '';
  const approvedDocs = opts.approvedDocNames ?? [];
  const docLine =
    approvedDocs.length > 0
      ? `\nApproved documents ready: ${approvedDocs.join(', ')}`
      : '\n(Documents remain safely locked — ready to share once verified.)';
  const relocationLine = profile.applyingFromOutside
    ? `I am currently based in ${profile.sourceCity}, ${profile.sourceCountry}, and hold a valid passport ready to relocate to ${job.location} under employer-sponsored visa processing.`
    : `I am currently located in ${profile.targetCity}, ${profile.targetCountry}, and available for immediate in-person coordination.`;

  const subject = `Application for ${job.title} — ${profile.fullName}`;

  if (tone === 'short') {
    const body = `Hello ${job.company} Hiring Team,

I am applying for the ${job.title} role in ${job.location}.
${topExp ? `Background: ${topExp.title} (${topExp.period}). ` : ''}${relocationLine}
Education: ${profile.educationDisplay} | Notice: ${profile.noticePeriod} | Languages: ${langList}${licenceText ? ` | Licence: ${licenceText}` : ''}.${docLine}

Thank you — I am ready for a brief interview anytime.
${profile.fullName} | ${profile.phone} | ${profile.email}`;
    return { sector, subject, body };
  }

  if (tone === 'simple') {
    const body = `Dear Hiring Manager at ${job.company},

My name is ${profile.fullName}. I want to apply for the job of ${job.title} at ${job.location}.

• Current Work: ${topExp ? `${topExp.title} (${topExp.period})` : 'Experienced & hardworking worker'}
• Education: ${profile.educationDisplay}
• Languages: ${langList}${licenceText ? `\n• Driving Licence: ${licenceText}` : ''}
• Joining Time: ${profile.noticePeriod}
• Location: ${profile.sourceCity}, ${profile.sourceCountry}

I am honest, punctual, physically fit, and ready to work hard in any shift.${docLine}

Please contact me on Phone/WhatsApp or Email for an interview.

Thank you,
${profile.fullName}
Phone/WhatsApp: ${profile.phone}
Email: ${profile.email}`;
    return { sector, subject, body };
  }

  // Standard Professional
  const strengthsPara = getSectorStrengthsParagraph(sector, profile);
  const skillsLine =
    profile.skills.length > 0 ? profile.skills.slice(0, 6).join(', ') : 'Reliability, Teamwork, Quality Discipline';
  const body = `Dear ${job.company} Hiring Team,

I am writing to apply for the ${job.title} position (${sector}) in ${job.location}.

${strengthsPara}

${relocationLine}

Key Profile Summary:
• Education: ${profile.educationDisplay}
• Current / Recent Role: ${topExp ? `${topExp.title}, ${topExp.company} (${topExp.period})` : 'Hands-on operational experience'}
• Core Skills: ${skillsLine}
• Languages: ${langList}${licenceText ? `\n• Licences: ${licenceText}` : ''}
• Notice Period / Availability: ${profile.noticePeriod}${docLine}

Thank you for reviewing my application. I would welcome the opportunity to discuss how my reliability and hands-on skills can support ${job.company}.

Sincerely,
${profile.fullName}
Phone/WhatsApp: ${profile.phone}
Email: ${profile.email}`;

  return { sector, subject, body };
}

export function downloadCoverLetterTxt(filename: string, text: string): void {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName.endsWith('.txt') ? safeName : `${safeName}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export function printCoverLetterPdf(subject: string, body: string, applicantName: string): void {
  const escapeHtml = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(subject)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 40px auto; max-width: 720px; line-height: 1.65; padding: 0 24px; }
  header { border-bottom: 2px solid #0f766e; padding-bottom: 12px; margin-bottom: 24px; }
  h1 { font-size: 20px; margin: 0 0 4px 0; color: #0f172a; }
  p.sub { font-size: 12px; color: #475569; margin: 0; }
  pre { white-space: pre-wrap; font-family: inherit; font-size: 14px; margin: 0; }
  footer { margin-top: 32px; border-top: 1px solid #cbd5e1; padding-top: 10px; font-size: 11px; color: #64748b; }
  @media print { body { margin: 20px; } }
</style>
</head>
<body>
  <header>
    <h1>${escapeHtml(applicantName)}</h1>
    <p class="sub">${escapeHtml(subject)}</p>
  </header>
  <pre>${escapeHtml(body)}</pre>
  <footer>Generated with GlobalJob Pilot (rule-based cover letter — no AI subscription required).</footer>
</body>
</html>`;

  const win = window.open('', '_blank', 'noopener,noreferrer');
  if (!win) {
    // Fallback to .txt download if popup blocker denies printing window
    downloadCoverLetterTxt(`${applicantName}_cover_letter.txt`, `${subject}\n\n${body}`);
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 250);
}
