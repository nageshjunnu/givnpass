import type { SignalCategoryId } from '../constants/categories';

export type UserRole = 'user' | 'trusted' | 'moderator' | 'admin';

export interface NotificationPreferences {
  alerts: boolean;
  events: boolean;
  deals: boolean;
  messages: boolean;
  digest: boolean;
  quietHoursEnabled?: boolean;
  quietStart?: string;
  quietEnd?: string;
}

export interface WalletActivityItem {
  id: string;
  label: string;
  delta: number;
  createdAt: number;
}

export interface ClaimedPerk {
  perkId: string;
  title: string;
  partner: string;
  voucherCode: string;
  claimedAt: number;
}

export interface User {
  id: string;
  name: string;
  username: string;
  mobile: string;
  role: UserRole;
  zone: string;
  areas: string[];
  radiusKm: number;
  interests: string[];
  bio: string;
  avatar: string;
  followerCount: number;
  followingCount: number;
  privateAccount: boolean;
  presenceOptIn: boolean;
  online: boolean;
  walletCredits: number;
  claimedPerks: ClaimedPerk[];
  walletActivity: WalletActivityItem[];
  notificationPrefs: NotificationPreferences;
  isFollowing?: boolean;
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  deviceId?: string;
}

export interface DeviceSession {
  id: string;
  name: string;
  lastActiveAt: number;
}

export interface OnboardingDraft {
  step: number;
  name: string;
  username: string;
  mobile: string;
  accepted: boolean;
  otpVerified: boolean;
  photo: string;
  bio: string;
  areas: string[];
  radiusKm: number;
  interests: string[];
  notificationPrefs: NotificationPreferences;
}

export interface PollOption {
  id: string;
  label: string;
  votes: string[];
}

export interface PollData {
  question: string;
  options: PollOption[];
}

export interface SignalComment {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  text: string;
  parentId: string | null;
  createdAt: number;
}

export interface PostMedia {
  uri: string;
  type: 'image' | 'gif' | 'video';
}

export interface SignalPost {
  id: string;
  authorId: string;
  author: User | null;
  zone: string;
  category: Exclude<SignalCategoryId, 'All'>;
  title: string;
  body: string;
  tags: string[];
  mediaType: 'text' | 'image' | 'carousel' | 'video';
  mediaItems?: PostMedia[];
  imageUrls: string[];
  videoUrl: string | null;
  aspectRatio: '1:1' | '4:3';
  lat: number;
  lng: number;
  expiresAt: number;
  scheduledAt?: number | null;
  createdAt: number;
  likeCount: number;
  isLiked: boolean;
  isBookmarked: boolean;
  isConfirmed: boolean;
  isFollowingAuthor: boolean;
  ctaLabel: string;
  poll: PollData | null;
  comments: SignalComment[];
  moderationStatus: 'approved' | 'pending_review' | 'rejected';
}

export interface StorySlide {
  imageUrl?: string;
  videoUrl?: string | null;
  id: string;
  tag: string;
  timeLabel: string;
  palette: [string, string, string];
  caption: string;
}

export interface StoryGroup {
  preview?: boolean;
  id: string;
  authorId: string;
  author: User | null;
  zone: string;
  expiresAt: number;
  seen: boolean;
  slides: StorySlide[];
}

export interface RadarSignalBlip {
  id: string;
  kind: 'signal';
  category: Exclude<SignalCategoryId, 'All'>;
  title: string;
  body: string;
  zone: string;
  expiresAt: number;
  distanceKm: number;
  bearingDeg: number;
  authorName: string;
}

export interface RadarNeighborBlip {
  id: string;
  userId: string;
  kind: 'neighbor';
  user: User;
  zone: string;
  distanceKm: number;
  bearingDeg: number;
}

export type RadarBlip = RadarSignalBlip | RadarNeighborBlip;

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  mediaUrl: string | null;
  readBy: string[];
  createdAt: number;
}

export interface Thread {
  id: string;
  type: 'direct' | 'group';
  title: string | null;
  participantIds: string[];
  participants: User[];
  isRequest: boolean;
  unreadCount: number;
  lastMessage: ChatMessage | null;
  messages: ChatMessage[];
}

export interface Perk {
  id: string;
  partner: string;
  title: string;
  zone: string;
  cost: number;
  codePrefix: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: 'alert' | 'reply' | 'deal' | 'event' | 'message';
  title: string;
  body: string;
  targetSignalId?: string;
  read: boolean;
  createdAt: number;
}

export interface ReportItem {
  id: string;
  signalId: string;
  commentId: string | null;
  reporterId: string;
  reason: string;
  status: 'open' | 'actioned';
  createdAt: number;
  actionedAt: number | null;
  decision: string | null;
}

export interface AdminDashboard {
  kpis: {
    totalUsers: number;
    onlineNeighbors: number;
    activeSignals: number;
    openReports: number;
    openGrievances: number;
    medianActionMinutes: number;
  };
  reports: ReportItem[];
  grievances: Array<{
    id: string;
    subject: string;
    description: string;
    status: string;
    officer: string;
    createdAt: number;
  }>;
  localities: Array<{ id: string; name: string; lat: number; lng: number; active: boolean }>;
}

export interface DraftSignal {
  id: string;
  title: string;
  body: string;
  zone: string;
  category: Exclude<SignalCategoryId, 'All'>;
  expiryHours: number;
  ctaLabel: string;
  mediaItems?: PostMedia[];
  imageUrls: string[];
  videoUrl: string | null;
  aspectRatio: '1:1' | '4:3';
  shareToStory: boolean;
  scheduledAt: number | null;
  pollQuestion: string;
  pollOptions: string[];
  updatedAt: number;
}

export type FeedMode = 'for-you' | 'following' | 'nearby';
export type FeedSort = 'latest' | 'popular' | 'expiring';
export type AppLanguage = 'en' | 'te' | 'hi';
