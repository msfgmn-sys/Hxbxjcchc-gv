import { useEffect, useState } from 'react';
import {
  Check,
  Database,
  MailCheck,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  CATEGORY_LABELS,
  type DeveloperRequest,
  type StoreApp,
  type UserProfile,
} from '../types/store';
import { formatPriceLabel } from '../utils/storeLogic';
import {
  decideAppSubmission,
  decideDeveloperRequest,
  fetchAdminDashboardData,
  removeApp,
  seedStarterAppsToFirestore,
  sendAdminVerificationEmail,
  toggleAppFeatured,
} from '../lib/storeService';
import { AppIcon } from './AppIcon';

interface AdminConsoleProps {
  profile: UserProfile;
  onStoreUpdated: () => void;
}

type AdminSection = 'dev-requests' | 'pending-apps' | 'live-apps' | 'users';

export function AdminConsole({ profile, onStoreUpdated }: AdminConsoleProps) {
  const [section, setSection] = useState<AdminSection>('dev-requests');
  const [devRequests, setDevRequests] = useState<DeveloperRequest[]>([]);
  const [allApps, setAllApps] = useState<StoreApp[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const emailVerified = Boolean(auth.currentUser?.emailVerified);

  const loadAll = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminDashboardData();
      setDevRequests(data.devRequests);
      setAllApps(data.allApps);
      setAllUsers(data.allUsers);
    } catch (error) {
      setNotice(
        error instanceof Error && error.message.includes('insufficient permissions')
          ? 'يرجى تأكيد البريد الإلكتروني للإدارة أولاً لتفعيل صلاحيات المراجعة الكاملة.'
          : 'تعذر تحميل بيانات الإدارة حاليًا.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleDevDecision = async (uid: string, status: 'approved' | 'rejected') => {
    await decideDeveloperRequest(uid, status);
    setNotice(status === 'approved' ? 'تمت الموافقة على حساب المطور بنجاح!' : 'تم رفض طلب المطور.');
    await loadAll();
  };

  const handleAppDecision = async (appId: string, status: 'approved' | 'rejected') => {
    await decideAppSubmission(appId, status);
    setNotice(status === 'approved' ? 'تم اعتماد التطبيق ونشره فورًا في المتجر!' : 'تم رفض التطبيق.');
    await loadAll();
    onStoreUpdated();
  };

  const handleToggleFeatured = async (app: StoreApp) => {
    await toggleAppFeatured(app.id, !app.featured);
    await loadAll();
    onStoreUpdated();
  };

  const handleDeleteApp = async (appId: string) => {
    await removeApp(appId);
    await loadAll();
    onStoreUpdated();
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      const added = await seedStarterAppsToFirestore(profile);
      setNotice(`تم رفع ${added} من التطبيقات الأساسية إلى قاعدة البيانات بنجاح.`);
      await loadAll();
      onStoreUpdated();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'تعذر رفع التطبيقات الأساسية.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSendVerify = async () => {
    await sendAdminVerificationEmail();
    setNotice('تم إرسال رابط تأكيد البريد الإلكتروني إلى بريد الإدارة.');
  };

  const pendingDevs = devRequests.filter((r) => r.status === 'pending');
  const pendingApps = allApps.filter((a) => a.status === 'pending');
  const liveApps = allApps.filter((a) => a.status === 'approved');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-indigo-700 text-sm font-bold">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            <span>لوحة الإدارة</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">مراجعة المطورين والتطبيقات</h1>
        </div>
        <button
          type="button"
          disabled={seeding}
          onClick={() => void handleSeedCatalog()}
          className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
        >
          <Database className="w-4 h-4" aria-hidden="true" />
          <span>{seeding ? 'جارٍ الرفع...' : 'رفع التطبيقات الأساسية لقاعدة البيانات'}</span>
        </button>
      </div>

      {!emailVerified && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-amber-900 font-semibold">
            <MailCheck className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
            <span>لتفعيل صلاحيات الإدارة المحمية في قاعدة البيانات، يرجى تأكيد بريدك الإلكتروني.</span>
          </div>
          <button
            type="button"
            onClick={() => void handleSendVerify()}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
          >
            إرسال رابط التأكيد
          </button>
        </div>
      )}

      {notice && (
        <div className="rounded-2xl px-4 py-3 text-sm font-semibold bg-emerald-50 border border-emerald-200 text-emerald-800">
          {notice}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {[
          { id: 'dev-requests' as AdminSection, label: `طلبات المطورين (${pendingDevs.length})` },
          { id: 'pending-apps' as AdminSection, label: `طلبات التطبيقات (${pendingApps.length})` },
          { id: 'live-apps' as AdminSection, label: `التطبيقات المنشورة (${liveApps.length})` },
          { id: 'users' as AdminSection, label: `المستخدمون (${allUsers.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              section === tab.id
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'glass-surface text-slate-700 hover:bg-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="glass-surface rounded-3xl p-8 text-center text-sm text-slate-500">
          جارٍ تحميل البيانات من قاعدة البيانات...
        </div>
      ) : section === 'dev-requests' ? (
        <section className="glass-surface rounded-3xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">طلبات اعتماد المطورين</h2>
          {devRequests.length === 0 ? (
            <p className="text-sm text-slate-500">لا توجد طلبات مطورين حاليًا.</p>
          ) : (
            <div className="divide-y divide-slate-200/70">
              {devRequests.map((req) => (
                <div key={req.uid} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-slate-900">{req.name}</div>
                    <div className="text-xs text-slate-500 font-mono" dir="ltr">{req.email}</div>
                    <div
                      className={`text-xs font-bold ${
                        req.status === 'approved'
                          ? 'text-emerald-700'
                          : req.status === 'rejected'
                            ? 'text-rose-600'
                            : 'text-amber-700'
                      }`}
                    >
                      {req.status === 'approved' ? 'معتمد' : req.status === 'rejected' ? 'مرفوض' : 'بانتظار الموافقة'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {req.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => void handleDevDecision(req.uid, 'approved')}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>قبول المطور</span>
                      </button>
                    )}
                    {req.status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => void handleDevDecision(req.uid, 'rejected')}
                        className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>رفض</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : section === 'pending-apps' ? (
        <section className="glass-surface rounded-3xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">تطبيقات تنتظر الموافقة</h2>
          {pendingApps.length === 0 ? (
            <p className="text-sm text-slate-500">لا توجد طلبات تطبيقات معلقة حاليًا.</p>
          ) : (
            <div className="space-y-4">
              {pendingApps.map((app) => (
                <div key={app.id} className="rounded-2xl bg-white/80 border border-slate-200/80 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <AppIcon src={app.iconUrl} alt={app.name} sizeClass="w-14 h-14" />
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-base font-bold text-slate-900 truncate">{app.name}</div>
                        <div className="text-xs text-slate-500">
                          {app.developerName} · {CATEGORY_LABELS[app.category]} · {formatPriceLabel(app)} · {app.size}
                        </div>
                        <div className="text-xs text-slate-600 line-clamp-1">{app.shortDescription}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleAppDecision(app.id, 'approved')}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>قبول ونشر</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleAppDecision(app.id, 'rejected')}
                        className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>رفض</span>
                      </button>
                    </div>
                  </div>
                  {app.screenshots.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto pt-1">
                      {app.screenshots.map((shot, idx) => (
                        <img
                          key={`adm-shot-${app.id}-${idx}`}
                          src={shot}
                          alt={`لقطة ${idx + 1}`}
                          className="w-28 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      ) : section === 'live-apps' ? (
        <section className="glass-surface rounded-3xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">التطبيقات المنشورة في قاعدة البيانات</h2>
          {liveApps.length === 0 ? (
            <p className="text-sm text-slate-500">لا توجد تطبيقات منشورة في قاعدة البيانات بعد.</p>
          ) : (
            <div className="divide-y divide-slate-200/70">
              {liveApps.map((app) => (
                <div key={app.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <AppIcon src={app.iconUrl} alt={app.name} sizeClass="w-11 h-11" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">{app.name}</div>
                      <div className="text-xs text-slate-500">
                        {CATEGORY_LABELS[app.category]} · {formatPriceLabel(app)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleToggleFeatured(app)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                        app.featured ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${app.featured ? 'fill-amber-500 text-amber-500' : ''}`} aria-hidden="true" />
                      <span>{app.featured ? 'مميز' : 'تمييز'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteApp(app.id)}
                      aria-label={`حذف ${app.name}`}
                      className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="glass-surface rounded-3xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">المستخدمون المسجلون</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 text-xs text-slate-500">
                  <th className="py-2.5 px-2 font-bold">الاسم</th>
                  <th className="py-2.5 px-2 font-bold">البريد</th>
                  <th className="py-2.5 px-2 font-bold">الدور</th>
                  <th className="py-2.5 px-2 font-bold">النقاط</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60">
                {allUsers.map((u) => (
                  <tr key={u.uid}>
                    <td className="py-3 px-2 font-semibold text-slate-900">{u.name}</td>
                    <td className="py-3 px-2 text-xs font-mono text-slate-600" dir="ltr">{u.email}</td>
                    <td className="py-3 px-2 text-xs font-semibold text-slate-700">
                      {u.role === 'admin' ? 'إدارة' : u.role === 'developer' ? `مطور (${u.developerStatus === 'approved' ? 'معتمد' : 'قيد المراجعة'})` : 'مستخدم'}
                    </td>
                    <td className="py-3 px-2 font-bold text-emerald-700 tabular-nums">{u.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
