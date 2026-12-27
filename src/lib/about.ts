import { site } from './site';

// The About page's copy, shared by src/pages/about.astro and the Markdown
// version at /about.md so the two cannot drift apart.

export const aboutIntro =
  'I build software systems and engineering organizations for products where reliability, integrations, payments, data flow, and operational clarity matter. I write to make the tradeoffs behind that work explicit and useful.';

export const howIWork = [
  'Turn ambiguous business problems into maintainable software with clear architecture and explicit tradeoffs.',
  'Build systems that are boring in production, elegant under the hood, and easy for teams to operate.',
  'Lead distributed teams with ownership, clarity, and leverage over busyness.',
];

export const whatIWriteAbout = [
  'Backend architecture, multi-tenant systems, and developer-friendly design.',
  'Financial infrastructure across payroll, accounting, and payments.',
  'AI-enabled operations, workflow automation, and engineering leadership.',
];

/**
 * Experience, compressed from the owner's CVs (2026-12-19): roles, dates and lines are theirs,
 * word for word. GitStart's "six Engineering Managers" / "six Technical Leads" differs between
 * CV versions, so the site leaves the number out.
 */
export const experience = [
  {
    role: 'Engineering Manager, Travel & Ticketing',
    org: 'Cover Genius',
    place: 'Vancouver, BC',
    dates: 'Jan 2026 – Jun 2026',
    line: 'Led four engineering squads across partner-facing insurance products, customer workflows, supplier integrations, Developer Experience, observability and shared platform concerns.',
  },
  {
    role: 'VP, Engineering',
    org: 'Circus Technologies Inc. (acquired by GreenSlate)',
    place: 'Vancouver, BC',
    dates: 'Jul 2021 – Sep 2025',
    line: 'Led product engineering across payroll, accounting and contractor payment products where quality, trust, reliability and deadline performance were essential to customer success. Introduced PR-based ephemeral environments and stronger CI/CD, reducing QA and UAT feedback cycles by more than 50% while improving release confidence.',
  },
  {
    role: 'Director (Advisory)',
    org: 'Stackflo',
    place: 'Hong Kong / Remote',
    dates: 'Jun 2021 – Dec 2023',
    line: 'Advised startup teams on engineering organization design, hiring, architecture, delivery practices and distributed collaboration.',
  },
  {
    role: 'Software Development Lead',
    org: 'GitStart Community (YC S19)',
    place: 'San Francisco Bay Area / Remote',
    dates: 'Apr 2018 – May 2021',
    line: 'Helped scale a fully distributed engineering organization to more than 50 developers across five continents.',
  },
];

export const experienceEarlier = 'Earlier: hands-on engineering at 2U, Catholic Singles and Andela.';
export const education = 'BSc, Computer Science, Nnamdi Azikiwe University, First Class Honors.';

export function renderAboutMarkdown() {
  const absolute = (href: string) => (href.startsWith('http') ? href : new URL(href, site.url).toString());
  // The email address is obfuscated on the HTML page, so point to the contact page instead.
  const links = site.author.links
    .filter((link) => link.label !== 'Email')
    .map((link) => `- [${link.label}](${absolute(link.url)})`);

  return [
    `# ${site.author.name}`,
    `> ${site.positioning}`,
    `- Canonical URL: ${new URL('/about/', site.url).toString()}`,
    `- Location: ${site.author.location}`,
    `- Contact: ${new URL('/contact/', site.url).toString()}`,
    site.author.summary,
    aboutIntro,
    `## How I work\n\n${howIWork.map((item) => `- ${item}`).join('\n')}`,
    `## Experience\n\n${experience
      .map((job) => `- **${job.role}**, ${job.org} (${job.place}), ${job.dates}. ${job.line}`)
      .join('\n')}\n\n${experienceEarlier} ${education}`,
    `## What I write about\n\n${whatIWriteAbout.map((item) => `- ${item}`).join('\n')}`,
    `## Elsewhere\n\n${links.join('\n')}`,
    `---\n\nFor writing, start at ${site.url}/writing/ or ${site.url}/llms.txt.`,
  ]
    .join('\n\n')
    .concat('\n');
}
