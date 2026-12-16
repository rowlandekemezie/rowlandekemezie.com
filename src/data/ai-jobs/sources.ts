// Every number on /ai-jobs/ points at one of these.
//   primary   read on the publisher's own page or downloaded from its dataset
//   excerpt   the publisher's own wording, captured from a search index; not yet
//             re-read on the live page (shown as "pending check")
//   secondary another outlet's account of the publisher's figure (shown as "as reported")

export type Verification = 'primary' | 'excerpt' | 'secondary';

export interface Source {
  id: string;
  publisher: string;
  title: string;
  url: string;
  /** ISO date or YYYY-MM of publication or data vintage. */
  published: string;
  verification: Verification;
  note?: string;
}

export interface NumberedSource extends Source {
  n: number;
}

export const verificationLabel: Record<Verification, string | null> = {
  primary: null,
  excerpt: 'pending check',
  secondary: 'as reported',
};
