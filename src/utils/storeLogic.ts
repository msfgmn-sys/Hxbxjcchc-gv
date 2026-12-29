import {
  ADMIN_EMAIL,
  DAILY_REWARDS,
  STORE_LIMITS,
  type AppCategory,
  type AppType,
  type PricingType,
  type StoreApp,
  type UserProfile,
} from '../types/store';

export function getTodayDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getYesterdayDateKey(date: Date = new Date()): string {
  const prev = new Date(date.getTime() - 24 * 60 * 60 * 1000);
  return getTodayDateKey(prev);
}

export function canClaimDailyReward(lastDailyClaimDate: string, todayKey: string): boolean {
  return lastDailyClaimDate !== todayKey;
}

export function computeNextDailyClaim(
  currentStreak: number,
  lastDailyClaimDate: string,
  date: Date = new Date(),
): { nextStreak: number; reward: number; todayKey: string; dayIndex: number } | null {
  const todayKey = getTodayDateKey(date);
  if (!canClaimDailyReward(lastDailyClaimDate, todayKey)) {
    return null;
  }
  const yesterdayKey = getYesterdayDateKey(date);
  const continued = lastDailyClaimDate === yesterdayKey;
  const nextStreak = continued ? currentStreak + 1 : 1;
  const dayIndex = (nextStreak - 1) % DAILY_REWARDS.length;
  const reward = DAILY_REWARDS[dayIndex];
  return { nextStreak, reward, todayKey, dayIndex };
}

export function getPointsTier(points: number): { name: string; nextAt: number | null; progress: number } {
  if (points >= 1000) {
    return { name: 'بلاتيني', nextAt: null, progress: 100 };
  }
  if (points >= 500) {
    return { name: 'ذهبي', nextAt: 1000, progress: Math.min(100, Math.round(((points - 500) / 500) * 100)) };
  }
  if (points >= 200) {
    return { name: 'فضي', nextAt: 500, progress: Math.min(100, Math.round(((points - 200) / 300) * 100)) };
  }
  return { name: 'برونزي', nextAt: 200, progress: Math.min(100, Math.round((Math.max(0, points) / 200) * 100)) };
}

export function formatDownloads(count: number): string {
  if (count >= 1_000_000) {
    return `+${(count / 1_000_000).toFixed(count % 1_000_000 === 0 ? 0 : 1)} مليون`;
  }
  if (count >= 1_000) {
    return `+${Math.round(count / 1_000)} ألف`;
  }
  return `${count}`;
}

export function formatPriceLabel(app: Pick<StoreApp, 'pricingType' | 'pointsCost' | 'priceAmount'>): string {
  if (app.pricingType === 'points') {
    return `${app.pointsCost} نقطة`;
  }
  if (app.pricingType === 'paid') {
    return `${app.priceAmount} ج.م`;
  }
  return 'مجاني';
}

export function isAdminEmail(email?: string | null): boolean {
  return (email ?? '').trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

export function filterStoreApps(
  apps: StoreApp[],
  options: {
    search?: string;
    category?: AppCategory | 'all';
    appType?: AppType | 'all';
    pricing?: PricingType | 'all';
    includeNonApproved?: boolean;
  },
): StoreApp[] {
  const q = (options.search ?? '').trim().toLowerCase();
  return apps.filter((app) => {
    if (!options.includeNonApproved && app.status !== 'approved') return false;
    if (options.appType && options.appType !== 'all' && app.appType !== options.appType) return false;
    if (options.category && options.category !== 'all' && app.category !== options.category) return false;
    if (options.pricing && options.pricing !== 'all' && app.pricingType !== options.pricing) return false;
    if (q) {
      const hay = `${app.name} ${app.shortDescription} ${app.description} ${app.developerName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export interface AppSubmissionDraft {
  name: string;
  shortDescription: string;
  description: string;
  category: AppCategory;
  appType: AppType;
  version: string;
  size: string;
  fileName: string;
  downloadUrl: string;
  pricingType: PricingType;
  pointsCost: number;
  priceAmount: number;
  iconUrl: string;
  bannerUrl: string;
  screenshots: string[];
}

export function validateAppSubmission(draft: AppSubmissionDraft): string | null {
  const name = draft.name.trim();
  if (name.length < STORE_LIMITS.nameMin || name.length > STORE_LIMITS.nameMax) {
    return `اسم التطبيق يجب أن يكون بين ${STORE_LIMITS.nameMin} و${STORE_LIMITS.nameMax} حرفًا.`;
  }
  const shortDesc = draft.shortDescription.trim();
  if (shortDesc.length < STORE_LIMITS.shortDescMin || shortDesc.length > STORE_LIMITS.shortDescMax) {
    return `الوصف المختصر يجب أن يكون بين ${STORE_LIMITS.shortDescMin} و${STORE_LIMITS.shortDescMax} حرفًا.`;
  }
  const desc = draft.description.trim();
  if (desc.length < STORE_LIMITS.descMin || desc.length > STORE_LIMITS.descMax) {
    return `الوصف الكامل يجب أن يكون بين ${STORE_LIMITS.descMin} و${STORE_LIMITS.descMax} حرفًا.`;
  }
  if (!draft.version.trim() || draft.version.trim().length > STORE_LIMITS.versionMax) {
    return 'يرجى إدخال رقم إصدار صحيح.';
  }
  if (!draft.size.trim() || draft.size.trim().length > STORE_LIMITS.sizeMax) {
    return 'يرجى إدخال حجم التطبيق (مثل 45 MB).';
  }
  if (draft.downloadUrl.trim() && draft.downloadUrl.trim().length > STORE_LIMITS.downloadUrlMax) {
    return 'رابط ملف التحميل طويل جدًا.';
  }
  if (draft.pricingType === 'points') {
    if (!Number.isFinite(draft.pointsCost) || draft.pointsCost < 1 || draft.pointsCost > STORE_LIMITS.maxPointsCost) {
      return `سعر النقاط يجب أن يكون بين 1 و${STORE_LIMITS.maxPointsCost} نقطة.`;
    }
  }
  if (draft.pricingType === 'paid') {
    if (!Number.isFinite(draft.priceAmount) || draft.priceAmount < 1 || draft.priceAmount > STORE_LIMITS.maxPriceAmount) {
      return `السعر المدفوع يجب أن يكون بين 1 و${STORE_LIMITS.maxPriceAmount} ج.م.`;
    }
  }
  if (draft.screenshots.length > STORE_LIMITS.maxScreenshots) {
    return `الحد الأقصى للصور التوضيحية هو ${STORE_LIMITS.maxScreenshots} صور.`;
  }
  return null;
}

export function canAccessDeveloperStudio(profile: UserProfile | null): boolean {
  if (!profile) return false;
  if (profile.role === 'admin') return true;
  return profile.role === 'developer' && profile.developerStatus === 'approved';
}

export function isValidHttpOrAssetUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/')) return true;
  if (trimmed.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function makeSafeAppId(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${base || 'app'}-${stamp}-${rand}`;
}
