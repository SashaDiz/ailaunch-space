/**
 * Why a submission is turned down: the options in the admin's reject dialog and
 * the text the owner gets by email. One source for both, so the preview in the
 * dialog is what is sent. No imports: used by client, server and tests.
 *
 * `fixable` decides how the email ends. A rejected website cannot be submitted
 * again (its URL is taken) or edited by the owner, so a fixable email asks for a
 * reply and the admin uses "Restore & publish".
 */
export type RejectionReason = {
  code: string;
  /** Shown to the admin in the dialog. */
  label: string;
  /** Sent to the owner. Empty for `other`, where the admin's note is the text. */
  message: string;
  fixable: boolean;
  /** Adds the badge embed code to the email. */
  showBadgeCode?: boolean;
};

export const REJECTION_NOTE_MAX = 1000;

export const REJECTION_REASONS: RejectionReason[] = [
  {
    code: 'missing_badge',
    label: 'No badge / backlink',
    message: 'We could not find our badge with a link back to us on your website. Free listings need the badge, with a clickable link that is not marked nofollow.',
    fixable: true,
    showBadgeCode: true,
  },
  {
    code: 'not_working',
    label: 'Website does not work or is not ready',
    message: 'The website did not work when we checked it, or the product is not available yet. We only list working products that anyone can open, not placeholder, waitlist or "coming soon" pages.',
    fixable: true,
  },
  {
    code: 'poor_listing',
    label: 'Incomplete or misleading listing',
    message: 'The name, description or images are incomplete, or do not match what the website offers.',
    fixable: true,
  },
  {
    code: 'adult',
    label: 'Adult / NSFW content',
    message: 'The project contains or promotes adult or NSFW content. We do not list such projects, including AI companions and AI girlfriend or boyfriend apps.',
    fixable: false,
  },
  {
    code: 'prohibited',
    label: 'Other prohibited category',
    message: 'The project falls into a category our submission policy does not allow, such as gambling, crypto, fake engagement, deepfakes or piracy.',
    fixable: false,
  },
  {
    code: 'not_a_fit',
    label: 'Niche does not fit the directory',
    message: 'The project is outside the topics we cover, so it is not a good fit for our directory.',
    fixable: false,
  },
  { code: 'other', label: 'Other (write your own)', message: '', fixable: true },
];

/** The chosen reason plus the admin's note, or null when the choice is not complete. */
export function resolveRejection(code: unknown, note?: unknown) {
  const reason = REJECTION_REASONS.find((item) => item.code === code);
  if (!reason) return null;
  const extra = typeof note === 'string' ? note.trim().slice(0, REJECTION_NOTE_MAX) : '';
  const text = [reason.message, extra].filter(Boolean).join('\n\n');
  if (!text) return null;
  return { text, fixable: reason.fixable, showBadgeCode: reason.showBadgeCode === true };
}
