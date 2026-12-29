export const ADMIN_EMAIL = 'mohamedhossamm41@gmail.com';

export type UserRole = 'user' | 'developer' | 'admin';
export type DeveloperStatus = 'none' | 'pending' | 'approved' | 'rejected';
export type AppCategory =
  | 'games'
  | 'tools'
  | 'photo'
  | 'music'
  | 'social'
  | 'education'
  | 'productivity'
  | 'entertainment';
export type AppType = 'app' | 'game';
export type PricingType = 'free' | 'points' | 'paid';
export type ModerationStatus = 'pending' | 'approved' | 'rejected';
export type PointsEntryType = 'welcome' | 'daily' | 'redeem' | 'bonus';
export type MainTab = 'home' | 'games' | 'apps' | 'points' | 'search' | 'developer' | 'admin' | 'pending-dev';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  developerStatus: DeveloperStatus;
  points: number;
  dailyStreak: number;
  lastDailyClaimDate: string;
  ownedAppIds: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DeveloperRequest {
  uid: string;
  name: string;
  email: string;
  status: ModerationStatus;
  adminNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StoreApp {
  id: string;
  name: string;
  shortDescription: string;
  description: string;
  category: AppCategory;
  appType: AppType;
  developerId: string;
  developerName: string;
  iconUrl: string;
  bannerUrl: string;
  screenshots: string[];
  version: string;
  size: string;
  fileName: string;
  downloadUrl: string;
  pricingType: PricingType;
  pointsCost: number;
  priceAmount: number;
  status: ModerationStatus;
  featured: boolean;
  downloadsCount: number;
  ratingAvg: number;
  ratingCount: number;
  adminNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isLocalSeed?: boolean;
}

export interface AppReview {
  appId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PointsLedgerEntry {
  id: string;
  userId: string;
  type: PointsEntryType;
  amount: number;
  title: string;
  appId: string;
  createdAt?: unknown;
}

export const CATEGORY_LABELS: Record<AppCategory | 'all', string> = {
  all: 'الكل',
  games: 'ألعاب',
  tools: 'أدوات',
  photo: 'تصوير وتصميم',
  music: 'صوتيات وموسيقى',
  social: 'تواصل',
  education: 'تعليم',
  productivity: 'إنتاجية',
  entertainment: 'ترفيه',
};

export const DAILY_REWARDS = [10, 15, 20, 25, 30, 40, 100] as const;

export const STORE_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  shortDescMin: 5,
  shortDescMax: 160,
  descMin: 10,
  descMax: 2000,
  emailMax: 160,
  versionMax: 24,
  sizeMax: 24,
  fileNameMax: 120,
  downloadUrlMax: 600,
  commentMax: 500,
  adminNoteMax: 300,
  maxScreenshots: 4,
  maxPointsCost: 50000,
  maxPriceAmount: 10000,
} as const;
