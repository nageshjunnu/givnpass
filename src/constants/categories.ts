export type SignalCategoryId = 'All' | 'Food' | 'Transit' | 'Events' | 'Help' | 'Deals' | 'Alerts';

export interface CategoryMeta {
  id: SignalCategoryId;
  label: string;
  icon: string;
  description: string;
  color: string;
  defaultCta: string;
}

export const SIGNAL_CATEGORIES: CategoryMeta[] = [
  {
    id: 'All',
    label: 'All Signals',
    icon: '⚡',
    description: 'Everything happening nearby',
    color: '#4F46E5',
    defaultCta: 'View details',
  },
  {
    id: 'Food',
    label: 'Food',
    icon: '☕',
    description: 'Cafés, Irani chai, street food & pop-ups',
    color: '#F59E0B',
    defaultCta: 'Visit spot',
  },
  {
    id: 'Transit',
    label: 'Transit',
    icon: '🚇',
    description: 'Metro headways, ORR traffic & shuttles',
    color: '#0891B2',
    defaultCta: 'Confirm route',
  },
  {
    id: 'Events',
    label: 'Events',
    icon: '🎉',
    description: 'Meetups, sketch walks & acoustic nights',
    color: '#7C3AED',
    defaultCta: 'Join event',
  },
  {
    id: 'Help',
    label: 'Help',
    icon: '🤝',
    description: 'Lend a hand & tool-sharing',
    color: '#10B981',
    defaultCta: 'Offer help',
  },
  {
    id: 'Deals',
    label: 'Deals',
    icon: '🎟️',
    description: 'Local offers, passes & coupons',
    color: '#EC4899',
    defaultCta: 'Claim deal',
  },
  {
    id: 'Alerts',
    label: 'Alerts',
    icon: '🚨',
    description: 'Safety, power, water & weather alerts',
    color: '#E11D48',
    defaultCta: 'Acknowledge',
  },
];

export const EXPIRY_HOUR_OPTIONS = [1, 3, 6, 12, 24] as const;
