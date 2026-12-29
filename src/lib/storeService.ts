import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { SEED_APPS } from '../data/seedApps';
import {
  type AppReview,
  type DeveloperRequest,
  type ModerationStatus,
  type PointsLedgerEntry,
  type StoreApp,
  type UserProfile,
} from '../types/store';
import {
  computeNextDailyClaim,
  isAdminEmail,
  makeSafeAppId,
  type AppSubmissionDraft,
} from '../utils/storeLogic';

export function translateAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'تسجيل الدخول بالبريد وكلمة المرور غير مفعّل بعد في لوحة تحكم Firebase (Authentication → Sign-in method → Email/Password). يرجى تفعيله ثم المحاولة مرة أخرى.';
    case 'auth/email-already-in-use':
      return 'هذا البريد الإلكتروني مسجل بالفعل. يمكنك تسجيل الدخول مباشرة.';
    case 'auth/invalid-email':
      return 'صيغة البريد الإلكتروني غير صحيحة.';
    case 'auth/weak-password':
      return 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
    case 'auth/too-many-requests':
      return 'تم تجاوز عدد المحاولات المسموح به. يرجى الانتظار قليلاً ثم المحاولة.';
    default:
      return error instanceof Error ? error.message : 'حدث خطأ غير متوقع أثناء المصادقة.';
  }
}

export async function ensureUserProfile(
  fbUser: User,
  intent?: { name?: string; accountType?: 'user' | 'developer' },
): Promise<UserProfile> {
  const userPath = `users/${fbUser.uid}`;
  let snap;
  try {
    snap = await getDoc(doc(db, 'users', fbUser.uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (snap.exists()) {
    return snap.data() as UserProfile;
  }

  const email = fbUser.email ?? '';
  const isVerifiedAdmin = isAdminEmail(email) && fbUser.emailVerified;
  const requestedDev = intent?.accountType === 'developer';
  const role = isVerifiedAdmin ? 'admin' : requestedDev ? 'developer' : 'user';
  const developerStatus = isVerifiedAdmin ? 'approved' : requestedDev ? 'pending' : 'none';
  const name = (intent?.name || fbUser.displayName || email.split('@')[0] || 'مستخدم').trim().slice(0, 80);

  const profileData: UserProfile = {
    uid: fbUser.uid,
    name,
    email,
    role,
    developerStatus,
    points: isVerifiedAdmin ? 500 : 50,
    dailyStreak: 0,
    lastDailyClaimDate: '',
    ownedAppIds: [],
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', fbUser.uid), {
      ...profileData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (requestedDev && !isVerifiedAdmin) {
      batch.set(doc(db, 'developerRequests', fbUser.uid), {
        uid: fbUser.uid,
        name,
        email,
        status: 'pending',
        adminNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const ledgerRef = doc(collection(db, 'pointsLedger'));
    batch.set(ledgerRef, {
      userId: fbUser.uid,
      type: 'welcome',
      amount: isVerifiedAdmin ? 500 : 50,
      title: isVerifiedAdmin ? 'رصيد الإدارة الترحيبي' : 'مكافأة ترحيبية عند إنشاء الحساب',
      appId: '',
      createdAt: serverTimestamp(),
    });

    if (isVerifiedAdmin) {
      batch.set(doc(db, 'admins', fbUser.uid), {
        uid: fbUser.uid,
        email,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return profileData;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function registerWithEmail(params: {
  name: string;
  email: string;
  password: string;
  accountType: 'user' | 'developer';
}): Promise<UserProfile> {
  const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
  await updateProfile(cred.user, { displayName: params.name.trim() });
  if (isAdminEmail(params.email) && !cred.user.emailVerified) {
    await sendEmailVerification(cred.user).catch(() => {});
  }
  return ensureUserProfile(cred.user, { name: params.name.trim(), accountType: params.accountType });
}

export async function loginWithEmail(email: string, password: string): Promise<UserProfile> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return ensureUserProfile(cred.user);
}

export async function sendAdminVerificationEmail(): Promise<void> {
  if (!auth.currentUser) return;
  await sendEmailVerification(auth.currentUser);
}

export async function logoutAccount(): Promise<void> {
  await signOut(auth);
}

export async function fetchApprovedApps(): Promise<StoreApp[]> {
  try {
    const q = query(
      collection(db, 'apps'),
      where('status', '==', 'approved'),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as StoreApp);
  } catch (error) {
    console.warn('Could not load remote approved apps yet:', error);
    return [];
  }
}

export async function fetchDeveloperApps(developerId: string): Promise<StoreApp[]> {
  const path = 'apps';
  try {
    const q = query(
      collection(db, path),
      where('developerId', '==', developerId),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as StoreApp);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitNewApp(profile: UserProfile, draft: AppSubmissionDraft): Promise<StoreApp> {
  const appId = makeSafeAppId(draft.name);
  const path = `apps/${appId}`;
  const isAdmin = profile.role === 'admin';
  const payload: StoreApp = {
    id: appId,
    name: draft.name.trim(),
    shortDescription: draft.shortDescription.trim(),
    description: draft.description.trim(),
    category: draft.category,
    appType: draft.appType,
    developerId: profile.uid,
    developerName: profile.name.slice(0, 80),
    iconUrl: draft.iconUrl.trim(),
    bannerUrl: draft.bannerUrl.trim(),
    screenshots: draft.screenshots.slice(0, 4),
    version: draft.version.trim(),
    size: draft.size.trim(),
    fileName: draft.fileName.trim(),
    downloadUrl: draft.downloadUrl.trim(),
    pricingType: draft.pricingType,
    pointsCost: draft.pricingType === 'points' ? Math.round(draft.pointsCost) : 0,
    priceAmount: draft.pricingType === 'paid' ? Math.round(draft.priceAmount) : 0,
    status: isAdmin ? 'approved' : 'pending',
    featured: false,
    downloadsCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    adminNote: '',
  };

  try {
    await setDoc(doc(db, 'apps', appId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeApp(appId: string): Promise<void> {
  const path = `apps/${appId}`;
  try {
    await deleteDoc(doc(db, 'apps', appId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function claimDailyPoints(profile: UserProfile): Promise<{
  updatedProfile: UserProfile;
  reward: number;
} | null> {
  const next = computeNextDailyClaim(profile.dailyStreak, profile.lastDailyClaimDate);
  if (!next) return null;

  const newPoints = profile.points + next.reward;
  const userPath = `users/${profile.uid}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', profile.uid), {
      points: newPoints,
      dailyStreak: next.nextStreak,
      lastDailyClaimDate: next.todayKey,
      updatedAt: serverTimestamp(),
    });
    const entryRef = doc(collection(db, 'pointsLedger'));
    batch.set(entryRef, {
      userId: profile.uid,
      type: 'daily',
      amount: next.reward,
      title: `مكافأة الدخول اليومي (اليوم ${next.nextStreak})`,
      appId: '',
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return {
      updatedProfile: {
        ...profile,
        points: newPoints,
        dailyStreak: next.nextStreak,
        lastDailyClaimDate: next.todayKey,
      },
      reward: next.reward,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function acquireApp(profile: UserProfile, app: StoreApp): Promise<UserProfile> {
  if (profile.ownedAppIds.includes(app.id)) {
    return profile;
  }

  const cost = app.pricingType === 'points' ? app.pointsCost : 0;
  if (cost > profile.points) {
    throw new Error(`رصيدك الحالي (${profile.points} نقطة) غير كافٍ. تحتاج ${cost} نقطة.`);
  }

  const nextPoints = profile.points - cost;
  const nextOwned = [...profile.ownedAppIds, app.id].slice(0, 100);
  const userPath = `users/${profile.uid}`;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', profile.uid), {
      points: nextPoints,
      ownedAppIds: nextOwned,
      updatedAt: serverTimestamp(),
    });

    if (cost > 0) {
      const entryRef = doc(collection(db, 'pointsLedger'));
      batch.set(entryRef, {
        userId: profile.uid,
        type: 'redeem',
        amount: -cost,
        title: `استبدال تطبيق: ${app.name}`,
        appId: app.id,
        createdAt: serverTimestamp(),
      });
    }

    if (!app.isLocalSeed) {
      batch.update(doc(db, 'apps', app.id), {
        downloadsCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return {
      ...profile,
      points: nextPoints,
      ownedAppIds: nextOwned,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function fetchPointsLedger(userId: string): Promise<PointsLedgerEntry[]> {
  const path = 'pointsLedger';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PointsLedgerEntry, 'id'>) }));
  } catch (error) {
    console.warn('Points ledger query note:', error);
    return [];
  }
}

export async function fetchAppReviews(appId: string): Promise<AppReview[]> {
  const path = `apps/${appId}/reviews`;
  try {
    const q = query(collection(db, path), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AppReview);
  } catch {
    return [];
  }
}

export async function submitAppReview(params: {
  appId: string;
  profile: UserProfile;
  rating: number;
  comment: string;
}): Promise<AppReview> {
  const path = `apps/${params.appId}/reviews/${params.profile.uid}`;
  const review: AppReview = {
    appId: params.appId,
    userId: params.profile.uid,
    userName: params.profile.name,
    rating: Math.max(1, Math.min(5, Math.round(params.rating))),
    comment: params.comment.trim().slice(0, 500),
  };
  try {
    await setDoc(doc(db, 'apps', params.appId, 'reviews', params.profile.uid), {
      ...review,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return review;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Admin Console Operations ----
export async function fetchAdminDashboardData(): Promise<{
  devRequests: DeveloperRequest[];
  allApps: StoreApp[];
  allUsers: UserProfile[];
}> {
  try {
    const [reqSnap, appsSnap, usersSnap] = await Promise.all([
      getDocs(query(collection(db, 'developerRequests'), limit(50))),
      getDocs(query(collection(db, 'apps'), limit(80))),
      getDocs(query(collection(db, 'users'), limit(80))),
    ]);
    return {
      devRequests: reqSnap.docs.map((d) => d.data() as DeveloperRequest),
      allApps: appsSnap.docs.map((d) => d.data() as StoreApp),
      allUsers: usersSnap.docs.map((d) => d.data() as UserProfile),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin-dashboard');
  }
}

export async function decideDeveloperRequest(
  uid: string,
  status: Exclude<ModerationStatus, 'pending'>,
  adminNote = '',
): Promise<void> {
  const path = `developerRequests/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'developerRequests', uid), {
      status,
      adminNote: adminNote.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', uid), {
      developerStatus: status,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function decideAppSubmission(
  appId: string,
  status: Exclude<ModerationStatus, 'pending'>,
  adminNote = '',
): Promise<void> {
  const path = `apps/${appId}`;
  try {
    await updateDoc(doc(db, 'apps', appId), {
      status,
      adminNote: adminNote.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleAppFeatured(appId: string, featured: boolean): Promise<void> {
  const path = `apps/${appId}`;
  try {
    await updateDoc(doc(db, 'apps', appId), {
      featured,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function seedStarterAppsToFirestore(adminProfile: UserProfile): Promise<number> {
  let count = 0;
  for (const seed of SEED_APPS) {
    const ref = doc(db, 'apps', seed.id);
    const existsSnap = await getDoc(ref);
    if (!existsSnap.exists()) {
      await setDoc(ref, {
        id: seed.id,
        name: seed.name,
        shortDescription: seed.shortDescription,
        description: seed.description,
        category: seed.category,
        appType: seed.appType,
        developerId: adminProfile.uid,
        developerName: seed.developerName,
        iconUrl: seed.iconUrl,
        bannerUrl: seed.bannerUrl,
        screenshots: seed.screenshots,
        version: seed.version,
        size: seed.size,
        fileName: seed.fileName,
        downloadUrl: seed.downloadUrl,
        pricingType: seed.pricingType,
        pointsCost: seed.pointsCost,
        priceAmount: seed.priceAmount,
        status: 'approved',
        featured: seed.featured,
        downloadsCount: seed.downloadsCount,
        ratingAvg: seed.ratingAvg,
        ratingCount: seed.ratingCount,
        adminNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    }
  }
  return count;
}
