import type { SignalCategoryId } from '../constants/categories';

const UNSAFE_TERMS = [
  'nude',
  'nudity',
  'nsfw',
  'explicit',
  'porn',
  'xxx',
  'adult',
  'naked',
  'erotic',
  'sexual',
  'gore',
  'violence',
  'weapon',
  'scam',
];

export interface ModerationResult {
  safe: boolean;
  reason?: string;
  suggestedCategory: Exclude<SignalCategoryId, 'All'>;
  suggestedTags: string[];
}

export function scanSignalBeforePublish(input: {
  title: string;
  body: string;
  mediaNames?: string[];
}): ModerationResult {
  const combined = `${input.title} ${input.body} ${(input.mediaNames || []).join(' ')}`.toLowerCase();
  const flagged = UNSAFE_TERMS.find((term) => combined.includes(term));

  if (flagged || /\bsex\b/i.test(combined)) {
    return {
      safe: false,
      reason: 'Upload blocked: Unsafe or explicit content is not allowed on GivNpass.',
      suggestedCategory: 'Alerts',
      suggestedTags: [],
    };
  }

  let suggestedCategory: Exclude<SignalCategoryId, 'All'> = 'Events';
  if (/chai|coffee|biryani|food|cafe|biscuit|tiffin/i.test(combined)) suggestedCategory = 'Food';
  else if (/metro|orr|traffic|bus|shuttle|cab|road/i.test(combined)) suggestedCategory = 'Transit';
  else if (/help|borrow|pump|blood|lost|found|volunteer/i.test(combined)) suggestedCategory = 'Help';
  else if (/deal|discount|pass|offer|coupon|free/i.test(combined)) suggestedCategory = 'Deals';
  else if (/alert|water|power|rain|flood|safety|outage/i.test(combined)) suggestedCategory = 'Alerts';

  const tags = new Set<string>(['#Hyderabad', `#${suggestedCategory}`]);
  if (/jubilee/i.test(combined)) tags.add('#JubileeHills');
  if (/gachibowli/i.test(combined)) tags.add('#Gachibowli');
  if (/hitech|raidurg/i.test(combined)) tags.add('#HitechCity');
  if (/madhapur/i.test(combined)) tags.add('#Madhapur');
  if (/kondapur/i.test(combined)) tags.add('#Kondapur');
  if (/banjara/i.test(combined)) tags.add('#BanjaraHills');

  return {
    safe: true,
    suggestedCategory,
    suggestedTags: Array.from(tags),
  };
}
