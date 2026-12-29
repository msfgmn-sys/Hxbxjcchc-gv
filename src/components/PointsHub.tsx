import { useEffect, useState } from 'react';
import { Award, CalendarCheck, Check, Gift, Star } from 'lucide-react';
import {
  DAILY_REWARDS,
  type PointsLedgerEntry,
  type StoreApp,
  type UserProfile,
} from '../types/store';
import { canClaimDailyReward, getPointsTier, getTodayDateKey } from '../utils/storeLogic';
import { fetchPointsLedger } from '../lib/storeService';
import { AppIcon } from './AppIcon';

interface PointsHubProps {
  profile: UserProfile | null;
  pointsApps: StoreApp[];
  onClaimDaily: () => Promise<number>;
  onSelectApp: (app: StoreApp) => void;
  onOpenAuth: () => void;
}

export function PointsHub({
  profile,
  pointsApps,
  onClaimDaily,
  onSelectApp,
  onOpenAuth,
}: PointsHubProps) {
  const [ledger, setLedger] = useState<PointsLedgerEntry[]>([]);
  const [claiming, setClaiming] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const todayKey = getTodayDateKey();
  const canClaim = profile ? canClaimDailyReward(profile.lastDailyClaimDate, todayKey) : false;
  const currentPoints = profile?.points ?? 0;
  const currentStreak = profile?.dailyStreak ?? 0;
  const tier = getPointsTier(currentPoints);
  const claimedTodayIndex = !canClaim && currentStreak > 0 ? (currentStreak - 1) % DAILY_REWARDS.length : -1;
  const nextClaimIndex = canClaim ? currentStreak % DAILY_REWARDS.length : -1;

  useEffect(() => {
    if (!profile) {
      setLedger([]);
      return;
    }
    let active = true;
    fetchPointsLedger(profile.uid).then((items) => {
      if (active) setLedger(items);
    });
    return () => {
      active = false;
    };
  }, [profile]);

  const handleClaim = async () => {
    if (!profile) {
      onOpenAuth();
      return;
    }
    setClaiming(true);
    setNotice(null);
    try {
      const gained = await onClaimDaily();
      if (gained > 0) {
        setNotice(`رائع! تم إضافة +${gained} نقطة مكافأة اليوم إلى رصيدك.`);
        const refreshed = await fetchPointsLedger(profile.uid);
        setLedger(refreshed);
      } else {
        setNotice('لقد استلمت مكافأة اليوم بالفعل. عُد غدًا للمكافأة التالية!');
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'تعذر استلام المكافأة حاليًا.');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Balance Hero Card */}
      <section className="rounded-3xl p-6 sm:p-8 bg-gradient-to-l from-emerald-700 via-teal-700 to-sky-700 text-white shadow-xl relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute -left-20 -bottom-24 w-80 h-80 rounded-full bg-amber-300/20 blur-3xl pointer-events-none"
        />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-emerald-100 text-sm font-semibold">
              <Award className="w-5 h-5 text-amber-300" aria-hidden="true" />
              <span>مركز النقاط والمكافآت</span>
            </div>
            <div className="flex items-baseline gap-3">
              <span className="text-4xl sm:text-5xl font-extrabold tabular-nums">
                <bdi dir="ltr">{profile ? profile.points : '+50'}</bdi>
              </span>
              <span className="text-lg text-emerald-100 font-semibold">
                {profile ? 'نقطة متاحة' : 'نقطة هدية عند التسجيل'}
              </span>
            </div>
            <p className="text-sm text-emerald-50/90 max-w-xl">
              اجمع نقاطك يوميًا واستبدلها بتطبيقات وألعاب مميزة مباشرة من المتجر. المستوى الحالي: <strong>{tier.name}</strong>
            </p>
            {profile && tier.nextAt && (
              <div className="pt-2 max-w-sm space-y-1.5">
                <div className="flex justify-between text-xs text-emerald-100 tabular-nums">
                  <span>التقدم للمستوى التالي</span>
                  <span>
                    {currentPoints} / {tier.nextAt}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-300 transition-all duration-300"
                    style={{ width: `${tier.progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="shrink-0">
            {profile ? (
              <button
                type="button"
                disabled={!canClaim || claiming}
                onClick={() => void handleClaim()}
                className={`px-7 py-3.5 rounded-2xl text-sm font-extrabold flex items-center gap-2.5 shadow-lg transition-all cursor-pointer disabled:cursor-not-allowed ${
                  canClaim
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                    : 'bg-white/20 text-white/90'
                }`}
              >
                {canClaim ? (
                  <>
                    <Gift className="w-5 h-5" aria-hidden="true" />
                    <span>{claiming ? 'جارٍ الاستلام...' : `استلم مكافأة اليوم (+${DAILY_REWARDS[nextClaimIndex >= 0 ? nextClaimIndex : 0]})`}</span>
                  </>
                ) : (
                  <>
                    <CalendarCheck className="w-5 h-5" aria-hidden="true" />
                    <span>تم استلام مكافأة اليوم</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-7 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-extrabold shadow-lg transition-colors cursor-pointer"
              >
                سجّل الدخول واستلم 50 نقطة
              </button>
            )}
          </div>
        </div>
      </section>

      {notice && (
        <div className="rounded-2xl px-4 py-3 text-sm font-semibold bg-emerald-50 border border-emerald-200 text-emerald-800">
          {notice}
        </div>
      )}

      {/* 7-Day Daily Streak Strip */}
      <section className="glass-surface rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900">مكافآت الدخول اليومي</h2>
            <p className="text-sm text-slate-600">سجّل دخولك يوميًا لزيادة سلسلة الأيام ومضاعفة نقاطك.</p>
          </div>
          <span className="text-sm font-bold text-emerald-700 tabular-nums">
            السلسلة الحالية: {currentStreak} {currentStreak === 1 ? 'يوم' : 'أيام'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {DAILY_REWARDS.map((amount, idx) => {
            const isPast = idx < claimedTodayIndex || (canClaim && idx < (currentStreak % DAILY_REWARDS.length));
            const isTodayClaimed = idx === claimedTodayIndex;
            const isNext = idx === nextClaimIndex;

            return (
              <div
                key={`day-${idx + 1}`}
                className={`rounded-2xl p-4 text-center border transition-colors ${
                  isTodayClaimed || isPast
                    ? 'bg-emerald-50/90 border-emerald-300 text-emerald-900'
                    : isNext
                      ? 'bg-amber-50/95 border-amber-400 text-amber-950 ring-2 ring-amber-300/60'
                      : 'bg-white/60 border-slate-200/80 text-slate-700'
                }`}
              >
                <div className="text-xs font-semibold opacity-80">اليوم {idx + 1}</div>
                <div className="text-xl font-extrabold mt-1 tabular-nums">
                  <bdi dir="ltr">+{amount}</bdi>
                </div>
                <div className="text-xs mt-1.5 font-semibold flex items-center justify-center gap-1">
                  {isTodayClaimed || isPast ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      <span>تم</span>
                    </>
                  ) : isNext ? (
                    <span className="text-amber-700">متاحة اليوم</span>
                  ) : (
                    <span className="text-slate-400">قادمة</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Apps purchasable with points */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">استبدل نقاطك بالتطبيقات</h2>
          <span className="text-xs text-slate-500 tabular-nums">{pointsApps.length} تطبيقات متاحة</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pointsApps.map((app) => {
            const owned = Boolean(profile?.ownedAppIds.includes(app.id));
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => onSelectApp(app)}
                className="glass-card rounded-2xl p-4 flex items-center gap-4 text-right cursor-pointer"
              >
                <AppIcon src={app.iconUrl} alt={app.name} sizeClass="w-16 h-16" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-base font-bold text-slate-900 truncate">{app.name}</div>
                  <div className="text-xs text-slate-500 truncate">{app.developerName}</div>
                  <div className="flex items-center gap-2 text-xs tabular-nums">
                    <span className="inline-flex items-center gap-0.5 text-slate-700 font-semibold">
                      {app.ratingAvg.toFixed(1)}
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={owned ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>
                      {owned ? 'مُقتنى لديك' : `${app.pointsCost} نقطة`}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Points Ledger */}
      {profile && (
        <section className="glass-surface rounded-3xl p-6 space-y-4">
          <h2 className="text-xl font-bold text-slate-900">سجل النقاط</h2>
          {ledger.length === 0 ? (
            <p className="text-sm text-slate-500">لا توجد حركات نقاط إضافية بعد. استلم مكافأتك اليومية لتبدأ!</p>
          ) : (
            <div className="divide-y divide-slate-200/70">
              {ledger.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{item.title}</div>
                    <div className="text-xs text-slate-500">
                      {item.type === 'daily'
                        ? 'مكافأة يومية'
                        : item.type === 'welcome'
                          ? 'مكافأة ترحيبية'
                          : item.type === 'redeem'
                            ? 'استبدال تطبيق'
                            : 'مكافأة'}
                    </div>
                  </div>
                  <span
                    className={`text-sm font-extrabold tabular-nums shrink-0 ${
                      item.amount >= 0 ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {item.amount >= 0 ? `+${item.amount}` : item.amount} نقطة
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
