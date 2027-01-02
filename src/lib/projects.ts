// The projects shown on /projects/ and counted on the home page (docs/portal/DESIGN.md, section 7).
// Only projects with confirmed ownership are listed here. Each `line` is the project's own words,
// quoted verbatim from `lineSource`. This module is plain data with no imports; /projects/ resolves
// the writtenDown refs against the content collection and fails the build if one does not resolve.

export type ProjectLinkLabel = 'Source' | 'Site' | 'Essay';

export interface ProjectLink {
  label: ProjectLinkLabel;
  href: string;
}

export interface Project {
  /** kebab-case; used as the #anchor */
  id: string;
  name: string;
  /** the project's own words, verbatim */
  line: string;
  /** where the line is quoted from */
  lineSource: { label: string; href: string };
  links: readonly ProjectLink[];
  /** verbatim from the project's own page */
  relation?: string;
  // TODO(owner): the role on each project. Nothing is rendered while it is undefined.
  role?: string;
}

export type WrittenDownRef = { kind: 'series'; slug: string } | { kind: 'post'; slug: string };

export const projects = [
  {
    id: 'derive',
    name: 'Derive',
    line: 'A free, open-source school for AI, from the first vector to the engineering and research behind current language models. Every lesson asks you a question before it explains anything.',
    lineSource: { label: "Derive's README", href: 'https://github.com/rowlandekemezie/derive#readme' },
    links: [
      { label: 'Site', href: 'https://derive.rowlandekemezie.com/' },
      { label: 'Source', href: 'https://github.com/rowlandekemezie/derive' },
    ],
  },
  {
    id: 'swfactory',
    name: 'swfactory',
    line: 'The software factory, daily — news, papers and hands-on lessons on harness engineering.',
    lineSource: { label: 'swfactory.org', href: 'https://swfactory.org/' },
    links: [
      { label: 'Site', href: 'https://swfactory.org/' },
      { label: 'Source', href: 'https://github.com/rowlandekemezie/swfactory' },
    ],
    // TODO(owner): how to credit swfactory (role); confirm the repo is public.
  },
  {
    id: 'proofworks',
    name: 'Proofworks',
    line: 'A factory game about shipping software and proving it works.',
    lineSource: { label: 'play.swfactory.org', href: 'https://play.swfactory.org/' },
    relation: 'Part of swfactory',
    links: [
      { label: 'Site', href: 'https://play.swfactory.org/' },
      { label: 'Source', href: 'https://github.com/rowlandekemezie/proofworks' },
    ],
  },
  {
    id: 'gatechange',
    name: 'Gate Change',
    line: 'Gate Change is a job board for engineering leaders: engineering managers, directors, heads of engineering and VPs of engineering.',
    lineSource: { label: "Gate Change's README", href: 'https://github.com/rowlandekemezie/gatechange#readme' },
    links: [
      { label: 'Site', href: 'https://gatechange.dev/' },
      { label: 'Source', href: 'https://github.com/rowlandekemezie/gatechange' },
    ],
  },
  {
    id: 'object-edge',
    name: 'object-edge',
    line: 'A small TypeScript implementation with S3-compatible object storage as the durable origin, a disk cache at each logical point of presence, and a router that moves the same request through different edge nodes.',
    lineSource: {
      label: 'How Far Can You Get Building a CDN on Top of S3-Compatible Object Storage?',
      href: '/posts/building-a-cdn-on-s3-compatible-object-storage/',
    },
    links: [
      { label: 'Source', href: 'https://github.com/rowlandekemezie/object-edge' },
      { label: 'Essay', href: '/posts/building-a-cdn-on-s3-compatible-object-storage/' },
    ],
  },
] as const satisfies readonly Project[];

export const writtenDown = [
  { kind: 'series', slug: 'building-integration-systems' },
  // TODO(owner): confirm this series belongs here.
  { kind: 'series', slug: 'ai-and-professional-practice' },
  { kind: 'post', slug: 'building-a-cdn-on-s3-compatible-object-storage' },
] as const satisfies readonly WrittenDownRef[];
