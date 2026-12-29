import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './lib/firebase';
import {
  acquireApp,
  claimDailyPoints,
  ensureUserProfile,
  fetchApprovedApps,
  logoutAccount,
} from './lib/storeService';
import { SEED_APPS } from './data/seedApps';
import {
  type AppCategory,
  type MainTab,
  type PricingType,
  type StoreApp,
  type UserProfile,
} from './types/store';
import { canAccessDeveloperStudio, filterStoreApps } from './utils/storeLogic';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { StorefrontHome } from './components/StorefrontHome';
import { PointsHub } from './components/PointsHub';
import { AppDetailModal } from './components/AppDetailModal';
import { AuthModal } from './components/AuthModal';
import { PendingDeveloperView } from './components/PendingDeveloperView';
import { DeveloperStudio } from './components/DeveloperStudio';
import { AdminConsole } from './components/AdminConsole';
import { BrandMark } from './components/BrandMark';

function StoreAppShell() {
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [remoteApps, setRemoteApps] = useState<StoreApp[]>([]);
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<AppCategory | 'all'>('all');
  const [selectedPricing, setSelectedPricing] = useState<PricingType | 'all'>('all');
  const [selectedApp, setSelectedApp] = useState<StoreApp | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [refreshingProfile, setRefreshingProfile] = useState(false);

  const loadStoreCatalog = useCallback(async () => {
    const approved = await fetchApprovedApps();
    setRemoteApps(approved);
  }, []);

  useEffect(() => {
    void loadStoreCatalog();
  }, [loadStoreCatalog]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      try {
        if (fbUser) {
          const loaded = await ensureUserProfile(fbUser);
          setProfile(loaded);
          if (loaded.role === 'developer' && loaded.developerStatus !== 'approved') {
            setActiveTab('pending-dev');
          }
        } else {
          setProfile(null);
        }
      } catch (err) {
        console.warn('Auth profile sync warning:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  // Merge Firestore approved apps with starter catalog (remote takes precedence on matching ID)
  const mergedApps = useMemo(() => {
    const map = new Map<string, StoreApp>();
    for (const seed of SEED_APPS) map.set(seed.id, seed);
    for (const app of remoteApps) map.set(app.id, app);
    return Array.from(map.values());
  }, [remoteApps]);

  const filteredApps = useMemo(() => {
    const appType =
      activeTab === 'games' ? 'game' : activeTab === 'apps' ? 'app' : 'all';
    return filterStoreApps(mergedApps, {
      search: searchQuery,
      category: selectedCategory,
      appType,
      pricing: selectedPricing,
    });
  }, [mergedApps, activeTab, searchQuery, selectedCategory, selectedPricing]);

  const pointsApps = useMemo(
    () => mergedApps.filter((a) => a.status === 'approved' && a.pricingType === 'points'),
    [mergedApps],
  );

  const handleAuthSuccess = (signedIn: UserProfile) => {
    setProfile(signedIn);
    setAuthOpen(false);
    if (signedIn.role === 'admin') {
      setActiveTab('admin');
    } else if (signedIn.role === 'developer' && signedIn.developerStatus === 'approved') {
      setActiveTab('developer');
    } else if (signedIn.role === 'developer') {
      setActiveTab('pending-dev');
    }
  };

  const handleLogout = async () => {
    await logoutAccount();
    setProfile(null);
    if (activeTab === 'developer' || activeTab === 'admin' || activeTab === 'pending-dev') {
      setActiveTab('home');
    }
  };

  const handleRefreshProfile = async () => {
    if (!auth.currentUser) return;
    setRefreshingProfile(true);
    try {
      const updated = await ensureUserProfile(auth.currentUser);
      setProfile(updated);
      if (updated.role === 'admin') {
        setActiveTab('admin');
      } else if (canAccessDeveloperStudio(updated)) {
        setActiveTab('developer');
      }
    } finally {
      setRefreshingProfile(false);
    }
  };

  const handleClaimDaily = async (): Promise<number> => {
    if (!profile) return 0;
    const res = await claimDailyPoints(profile);
    if (!res) return 0;
    setProfile(res.updatedProfile);
    return res.reward;
  };

  const handleAcquireApp = async (app: StoreApp) => {
    if (!profile) {
      setAuthOpen(true);
      return;
    }
    const updated = await acquireApp(profile, app);
    setProfile(updated);
    if (!app.isLocalSeed) {
      void loadStoreCatalog();
    }
  };

  const handleTabChange = (tab: MainTab) => {
    if (tab === 'games' || tab === 'apps' || tab === 'home') {
      setSelectedCategory('all');
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isPendingDev = profile?.role === 'developer' && profile.developerStatus !== 'approved';

  return (
    <div className="min-h-screen store-backdrop flex flex-col pb-20 md:pb-8">
      <Header
        activeTab={activeTab}
        onTabChange={handleTabChange}
        profile={profile}
        onOpenAuth={() => setAuthOpen(true)}
        onLogout={() => void handleLogout()}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {!authReady ? (
          <div className="glass-surface rounded-3xl p-12 text-center text-sm font-semibold text-slate-500">
            جارٍ تحميل المتجر...
          </div>
        ) : activeTab === 'pending-dev' && isPendingDev && profile ? (
          <PendingDeveloperView
            profile={profile}
            onRefresh={() => void handleRefreshProfile()}
            onLogout={() => void handleLogout()}
            refreshing={refreshingProfile}
          />
        ) : activeTab === 'admin' && profile?.role === 'admin' ? (
          <AdminConsole profile={profile} onStoreUpdated={() => void loadStoreCatalog()} />
        ) : activeTab === 'developer' && profile && canAccessDeveloperStudio(profile) ? (
          <DeveloperStudio profile={profile} onAppChanged={() => void loadStoreCatalog()} />
        ) : activeTab === 'points' ? (
          <PointsHub
            profile={profile}
            pointsApps={pointsApps}
            onClaimDaily={handleClaimDaily}
            onSelectApp={setSelectedApp}
            onOpenAuth={() => setAuthOpen(true)}
          />
        ) : (
          <StorefrontHome
            apps={filteredApps}
            allApprovedCount={mergedApps.length}
            viewMode={
              activeTab === 'games'
                ? 'games'
                : activeTab === 'apps'
                  ? 'apps'
                  : activeTab === 'search'
                    ? 'search'
                    : 'home'
            }
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            selectedPricing={selectedPricing}
            onPricingChange={setSelectedPricing}
            onSelectApp={setSelectedApp}
            onOpenPoints={() => handleTabChange('points')}
            onOpenAuth={() => setAuthOpen(true)}
            profile={profile}
          />
        )}
      </main>

      <footer className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 pb-8 border-t border-slate-200/70">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <BrandMark compact />
          <div className="flex flex-wrap items-center justify-center gap-5 font-semibold">
            <button type="button" onClick={() => handleTabChange('apps')} className="hover:text-emerald-700 cursor-pointer">
              التطبيقات
            </button>
            <button type="button" onClick={() => handleTabChange('games')} className="hover:text-emerald-700 cursor-pointer">
              الألعاب
            </button>
            <button type="button" onClick={() => handleTabChange('points')} className="hover:text-emerald-700 cursor-pointer">
              نظام النقاط
            </button>
            <button
              type="button"
              onClick={() => {
                if (!profile) setAuthOpen(true);
                else if (profile.role === 'admin') handleTabChange('admin');
                else if (canAccessDeveloperStudio(profile)) handleTabChange('developer');
                else if (isPendingDev) handleTabChange('pending-dev');
                else setAuthOpen(true);
              }}
              className="hover:text-emerald-700 cursor-pointer"
            >
              بوابة المطورين
            </button>
          </div>
          <span>© 2026 أب بلاي</span>
        </div>
      </footer>

      {selectedApp && (
        <AppDetailModal
          app={selectedApp}
          profile={profile}
          onClose={() => setSelectedApp(null)}
          onAcquire={handleAcquireApp}
          onOpenAuth={() => {
            setSelectedApp(null);
            setAuthOpen(true);
          }}
        />
      )}

      {authOpen && (
        <AuthModal
          onClose={() => setAuthOpen(false)}
          onSuccess={handleAuthSuccess}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreAppShell />
    </ErrorBoundary>
  );
}
