import { Award, ChevronLeft, Search, Star } from 'lucide-react';
import {
  CATEGORY_LABELS,
  type AppCategory,
  type AppType,
  type PricingType,
  type StoreApp,
  type UserProfile,
} from '../types/store';
import { formatDownloads, formatPriceLabel } from '../utils/storeLogic';
import { AppIcon } from './AppIcon';

interface StorefrontHomeProps {
  apps: StoreApp[];
  allApprovedCount: number;
  viewMode: 'home' | 'games' | 'apps' | 'search';
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: AppCategory | 'all';
  onCategoryChange: (cat: AppCategory | 'all') => void;
  selectedPricing: PricingType | 'all';
  onPricingChange: (p: PricingType | 'all') => void;
  onSelectApp: (app: StoreApp) => void;
  onOpenPoints: () => void;
  onOpenAuth: () => void;
  profile: UserProfile | null;
}

const FILTER_CATEGORIES: (AppCategory | 'all')[] = [
  'all',
  'games',
  'tools',
  'photo',
  'music',
  'social',
  'education',
  'productivity',
  'entertainment',
];

export function StorefrontHome({
  apps,
  viewMode,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  selectedPricing,
  onPricingChange,
  onSelectApp,
  onOpenPoints,
  onOpenAuth,
  profile,
}: StorefrontHomeProps) {
  const heroApp = apps.find((a) => a.featured && a.bannerUrl) ?? apps[0];
  const topCharts = [...apps].sort((a, b) => b.downloadsCount - a.downloadsCount).slice(0, 6);
  const pointsSelection = apps.filter((a) => a.pricingType === 'points');
  const showHero =
    viewMode === 'home' && !searchQuery.trim() && selectedCategory === 'all' && selectedPricing === 'all' && heroApp;

  const headingText =
    viewMode === 'games'
      ? 'الألعاب'
      : viewMode === 'apps'
        ? 'التطبيقات'
        : viewMode === 'search'
          ? 'البحث في المتجر'
          : 'أبرز التطبيقات والألعاب';

  return (
    <div className="space-y-8">
      {/* Search Bar on Search Tab (and compact quick bar on Home/Games/Apps) */}
      {(viewMode === 'search' || viewMode !== 'home') && (
        <div className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{headingText}</h1>
          <div className="relative max-w-2xl">
            <Search
              className="w-5 h-5 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="ابحث عن لعبة، تطبيق، أو مطور..."
              aria-label="ابحث في المتجر"
              className="w-full glass-surface rounded-2xl pr-12 pl-4 py-3.5 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar" role="tablist" aria-label="التصنيفات">
          {FILTER_CATEGORIES.filter((c) => (viewMode === 'games' ? c === 'all' || c === 'games' : true)).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onCategoryChange(cat)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'glass-surface text-slate-700 hover:bg-white'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl glass-surface self-start shrink-0">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'free', label: 'مجاني' },
              { id: 'points', label: 'بالنقاط' },
              { id: 'paid', label: 'مدفوع' },
            ] as { id: PricingType | 'all'; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onPricingChange(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedPricing === opt.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Flagship Store Hero Banner */}
      {showHero && heroApp && (
        <section className="relative rounded-[28px] overflow-hidden shadow-xl ring-1 ring-white/80 min-h-[300px] sm:min-h-[360px] flex items-end">
          <img
            src={heroApp.bannerUrl}
            alt={heroApp.name}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/68 to-slate-950/25 sm:via-slate-950/42 sm:to-slate-950/10"
          />
          <div className="relative w-full p-5 sm:p-9 flex flex-col md:flex-row md:items-end justify-between gap-5 sm:gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-5 max-w-2xl">
              <AppIcon
                src={heroApp.iconUrl}
                alt={heroApp.name}
                sizeClass="w-16 h-16 sm:w-24 sm:h-24"
                className="ring-2 ring-white/40 shadow-2xl"
              />
              <div className="space-y-1.5 sm:space-y-2 text-white">
                <div className="text-xs font-semibold text-emerald-300">
                  اختيار المحررين · {CATEGORY_LABELS[heroApp.category]}
                </div>
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance">
                  {heroApp.name}
                </h1>
                <p className="text-sm sm:text-base text-slate-100 leading-6 max-w-xl">
                  {heroApp.shortDescription}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-100 tabular-nums pt-0.5">
                  <span className="inline-flex items-center gap-1 font-bold text-white">
                    {heroApp.ratingAvg.toFixed(1)}
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <bdi dir="ltr">{formatDownloads(heroApp.downloadsCount)}</bdi> تحميل
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatPriceLabel(heroApp)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onSelectApp(heroApp)}
                className="px-7 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-extrabold shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {heroApp.pricingType === 'free' ? 'تثبيت الآن' : 'عرض التفاصيل'}
              </button>
              <button
                type="button"
                onClick={profile ? onOpenPoints : onOpenAuth}
                className="px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md text-white border border-white/30 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-2"
              >
                <Award className="w-4 h-4 text-amber-300" aria-hidden="true" />
                <span>مكافأة اليوم</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Ranked Top Charts (Play Store Signature 1-2-3 Grid) */}
      {apps.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              {viewMode === 'home' && !searchQuery ? 'الأكثر تحميلاً اليوم' : `النتائج (${apps.length})`}
            </h2>
            {viewMode === 'home' && (
              <span className="text-xs font-semibold text-slate-500 tabular-nums">
                محدثة باستمرار
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {(viewMode === 'home' && !searchQuery && selectedCategory === 'all' && selectedPricing === 'all'
              ? topCharts
              : apps
            ).map((app, index) => (
              <button
                key={app.id}
                type="button"
                onClick={() => onSelectApp(app)}
                className="glass-card rounded-2xl p-3.5 flex items-center gap-3.5 text-right cursor-pointer group"
              >
                <span className="w-6 text-center text-sm font-extrabold text-slate-400 tabular-nums shrink-0 group-hover:text-emerald-700 transition-colors">
                  {index + 1}
                </span>
                <AppIcon src={app.iconUrl} alt={app.name} sizeClass="w-16 h-16" />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="text-base font-bold text-slate-900 truncate">{app.name}</div>
                  <div className="text-xs text-slate-500 truncate">{CATEGORY_LABELS[app.category]}</div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-600 tabular-nums pt-0.5">
                    <span className="inline-flex items-center gap-0.5 font-semibold text-slate-800">
                      {app.ratingAvg > 0 ? app.ratingAvg.toFixed(1) : 'جديد'}
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                    </span>
                    <span aria-hidden="true">·</span>
                    <bdi dir="ltr">{app.size}</bdi>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-bold ${
                        app.pricingType === 'points'
                          ? 'text-amber-700'
                          : app.pricingType === 'paid'
                            ? 'text-sky-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      {formatPriceLabel(app)}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Editorial Featured Cards */}
      {viewMode === 'home' && apps.length > 0 && !searchQuery && selectedCategory === 'all' && selectedPricing === 'all' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">تطبيقات بالنقاط ومميزة</h2>
            <button
              type="button"
              onClick={onOpenPoints}
              className="text-sm font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>مركز النقاط</span>
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {(pointsSelection.length >= 3 ? pointsSelection : apps).slice(0, 3).map((app) => (
              <button
                key={`feat-${app.id}`}
                type="button"
                onClick={() => onSelectApp(app)}
                className="glass-card rounded-3xl overflow-hidden text-right cursor-pointer flex flex-col"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-slate-200">
                  <img
                    src={app.screenshots[0] || app.bannerUrl}
                    alt={app.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent"
                  />
                </div>
                <div className="p-4 flex items-center gap-3.5">
                  <AppIcon src={app.iconUrl} alt={app.name} sizeClass="w-12 h-12" />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-base font-bold text-slate-900 truncate">{app.name}</div>
                    <div className="text-xs text-slate-500 truncate">{app.shortDescription}</div>
                    <div className="flex items-center gap-2 text-xs tabular-nums pt-0.5">
                      <span className="inline-flex items-center gap-0.5 font-semibold text-slate-800">
                        {app.ratingAvg > 0 ? app.ratingAvg.toFixed(1) : 'جديد'}
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={app.pricingType === 'points' ? 'text-amber-700 font-bold' : 'text-emerald-700 font-bold'}>
                        {formatPriceLabel(app)}
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Empty Search / Filter State */}
      {apps.length === 0 && (
        <div className="glass-surface rounded-3xl p-12 text-center space-y-3">
          <h3 className="text-lg font-bold text-slate-900">لا توجد نتائج مطابقة لبحثك</h3>
          <p className="text-sm text-slate-600">جرب تغيير الفئة أو نوع السعر أو كتابة كلمة بحث مختلفة.</p>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onCategoryChange('all');
              onPricingChange('all');
            }}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            إعادة ضبط الفلاتر
          </button>
        </div>
      )}
    </div>
  );
}
