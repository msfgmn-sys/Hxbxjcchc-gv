import {
  Award,
  Code2,
  Gamepad2,
  Home,
  LayoutGrid,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react';
import type { MainTab, UserProfile } from '../types/store';
import { BrandMark } from './BrandMark';

interface HeaderProps {
  activeTab: MainTab;
  onTabChange: (tab: MainTab) => void;
  profile: UserProfile | null;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export function Header({ activeTab, onTabChange, profile, onOpenAuth, onLogout }: HeaderProps) {
  const isAdmin = profile?.role === 'admin';
  const isApprovedDev = profile?.role === 'developer' && profile.developerStatus === 'approved';
  const isPendingDev = profile?.role === 'developer' && profile.developerStatus !== 'approved';

  const navItems: { id: MainTab; label: string }[] = [
    { id: 'home', label: 'الرئيسية' },
    { id: 'games', label: 'الألعاب' },
    { id: 'apps', label: 'التطبيقات' },
    { id: 'points', label: 'النقاط' },
    { id: 'search', label: 'البحث' },
  ];

  const handleAccountClick = () => {
    if (!profile) {
      onOpenAuth();
      return;
    }
    if (isAdmin) {
      onTabChange('admin');
    } else if (isApprovedDev) {
      onTabChange('developer');
    } else if (isPendingDev) {
      onTabChange('pending-dev');
    } else {
      onTabChange('points');
    }
  };

  return (
    <>
      <header className="glass-header sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => onTabChange('home')}
            className="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg"
            aria-label="العودة إلى الرئيسية - أب بلاي"
          >
            <BrandMark />
          </button>

          {/* Zone 2: Primary nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold" aria-label="التنقل الرئيسي">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`relative py-5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-emerald-700' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute bottom-0 inset-x-0 h-[3px] rounded-t-full bg-emerald-600" />
                  )}
                </button>
              );
            })}
            {isApprovedDev && (
              <button
                type="button"
                onClick={() => onTabChange('developer')}
                className={`relative py-5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'developer' ? 'text-sky-700' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                لوحة المطور
                {activeTab === 'developer' && (
                  <span className="absolute bottom-0 inset-x-0 h-[3px] rounded-t-full bg-sky-600" />
                )}
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => onTabChange('admin')}
                className={`relative py-5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'admin' ? 'text-indigo-700' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                الإدارة
                {activeTab === 'admin' && (
                  <span className="absolute bottom-0 inset-x-0 h-[3px] rounded-t-full bg-indigo-600" />
                )}
              </button>
            )}
          </nav>

          {/* Zone 3: Primary action */}
          <div className="flex items-center gap-2.5 shrink-0">
            {profile ? (
              <>
                <button
                  type="button"
                  onClick={() => onTabChange('points')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50/90 border border-amber-200/80 text-amber-800 text-xs font-bold tabular-nums hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  aria-label="عرض رصيد النقاط"
                >
                  <Award className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                  <span>{profile.points}</span>
                  <span>نقطة</span>
                </button>
                <button
                  type="button"
                  onClick={handleAccountClick}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-900 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[160px]"
                >
                  {isAdmin ? (
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                  ) : isApprovedDev || isPendingDev ? (
                    <Code2 className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                  ) : (
                    <User className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">{profile.name}</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="hidden sm:inline-flex px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  خروج
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                تسجيل الدخول
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Compact mobile bottom navigation (<= 10% viewport height) */}
      <nav
        aria-label="التنقل السريع"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 glass-header border-t border-slate-200/70 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-16">
          {[
            { id: 'home' as MainTab, label: 'الرئيسية', Icon: Home },
            { id: 'games' as MainTab, label: 'الألعاب', Icon: Gamepad2 },
            { id: 'apps' as MainTab, label: 'التطبيقات', Icon: LayoutGrid },
            { id: 'points' as MainTab, label: 'النقاط', Icon: Award },
            { id: 'search' as MainTab, label: 'البحث', Icon: Search },
          ].map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                  active ? 'text-emerald-700' : 'text-slate-500'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.5]' : 'stroke-[1.9]'}`} aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
