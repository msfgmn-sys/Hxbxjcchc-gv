import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { FileArchive, ImagePlus, Plus, Trash2, UploadCloud } from 'lucide-react';
import {
  CATEGORY_LABELS,
  type AppCategory,
  type AppType,
  type PricingType,
  type StoreApp,
  type UserProfile,
} from '../types/store';
import { validateAppSubmission } from '../utils/storeLogic';
import { compressImageFile, formatFileSize } from '../utils/imageUtils';
import { fetchDeveloperApps, removeApp, submitNewApp } from '../lib/storeService';
import { AppIcon } from './AppIcon';

interface DeveloperStudioProps {
  profile: UserProfile;
  onAppChanged: () => void;
}

const CATEGORIES: AppCategory[] = [
  'games',
  'tools',
  'photo',
  'music',
  'social',
  'education',
  'productivity',
  'entertainment',
];

export function DeveloperStudio({ profile, onAppChanged }: DeveloperStudioProps) {
  const [myApps, setMyApps] = useState<StoreApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(true);

  const [name, setName] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<AppCategory>('tools');
  const [appType, setAppType] = useState<AppType>('app');
  const [version, setVersion] = useState('1.0.0');
  const [size, setSize] = useState('25 MB');
  const [fileName, setFileName] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [pricingType, setPricingType] = useState<PricingType>('free');
  const [pointsCost, setPointsCost] = useState(50);
  const [priceAmount, setPriceAmount] = useState(49);
  const [iconUrl, setIconUrl] = useState('');
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [screenshotInputUrl, setScreenshotInputUrl] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadApps = async () => {
    setLoading(true);
    try {
      const list = await fetchDeveloperApps(profile.uid);
      setMyApps(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadApps();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.uid]);

  const handleIconFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 256, 0.78);
      setIconUrl(compressed);
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'تعذر تحميل أيقونة التطبيق.' });
    }
  };

  const handleScreenshotFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || screenshots.length >= 4) return;
    try {
      const compressed = await compressImageFile(file, 640, 0.65);
      setScreenshots((prev) => [...prev, compressed].slice(0, 4));
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'تعذر تحميل الصورة التوضيحية.' });
    }
  };

  const handlePackageFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setSize(formatFileSize(file.size));
  };

  const handleAddScreenshotUrl = () => {
    const url = screenshotInputUrl.trim();
    if (!url || screenshots.length >= 4) return;
    setScreenshots((prev) => [...prev, url].slice(0, 4));
    setScreenshotInputUrl('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const draft = {
      name,
      shortDescription,
      description,
      category,
      appType,
      version,
      size,
      fileName: fileName || `${name.trim().replace(/\s+/g, '-')}.apk`,
      downloadUrl,
      pricingType,
      pointsCost,
      priceAmount,
      iconUrl,
      bannerUrl: screenshots[0] || '',
      screenshots,
    };
    const validationErr = validateAppSubmission(draft);
    if (validationErr) {
      setMessage({ type: 'err', text: validationErr });
      return;
    }

    setSubmitting(true);
    try {
      await submitNewApp(profile, draft);
      setMessage({
        type: 'ok',
        text:
          profile.role === 'admin'
            ? 'تم نشر التطبيق مباشرة في المتجر!'
            : 'تم إرسال طلب نشر التطبيق إلى الإدارة للمراجعة والموافقة.',
      });
      setName('');
      setShortDescription('');
      setDescription('');
      setFileName('');
      setDownloadUrl('');
      setIconUrl('');
      setScreenshots([]);
      await loadApps();
      onAppChanged();
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'تعذر إرسال الطلب.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (appId: string) => {
    try {
      await removeApp(appId);
      setMyApps((prev) => prev.filter((a) => a.id !== appId));
      onAppChanged();
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'تعذر حذف التطبيق.' });
    }
  };

  const approvedCount = myApps.filter((a) => a.status === 'approved').length;
  const pendingCount = myApps.filter((a) => a.status === 'pending').length;
  const totalDownloads = myApps.reduce((s, a) => s + a.downloadsCount, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">لوحة المطورين</h1>
          <p className="text-sm text-slate-600">ارفع تطبيقاتك وألعابك وأضف الصور وملف التحميل ونظام التسعير.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{showForm ? 'إخفاء النموذج' : 'رفع تطبيق جديد'}</span>
        </button>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-3 gap-4">
        <div className="glass-surface rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-semibold text-slate-500">تطبيقات منشورة</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-1 tabular-nums">{approvedCount}</div>
        </div>
        <div className="glass-surface rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-semibold text-slate-500">قيد مراجعة الإدارة</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-amber-600 mt-1 tabular-nums">{pendingCount}</div>
        </div>
        <div className="glass-surface rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-semibold text-slate-500">إجمالي التحميلات</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1 tabular-nums">{totalDownloads}</div>
        </div>
      </div>

      {message && (
        <div
          className={`rounded-2xl px-4 py-3 text-sm font-semibold border ${
            message.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Submission Form */}
      {showForm && (
        <form onSubmit={(e) => void handleSubmit(e)} className="glass-surface rounded-3xl p-6 space-y-6">
          <h2 className="text-xl font-bold text-slate-900">تقديم تطبيق أو لعبة للمراجعة</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="dev-app-name" className="text-xs font-bold text-slate-700">
                اسم التطبيق
              </label>
              <input
                id="dev-app-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: محرر الفيديو الذكي"
                className="w-full rounded-xl bg-white/90 border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="dev-app-type" className="text-xs font-bold text-slate-700">
                  النوع
                </label>
                <select
                  id="dev-app-type"
                  value={appType}
                  onChange={(e) => setAppType(e.target.value as AppType)}
                  className="w-full rounded-xl bg-white/90 border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="app">تطبيق</option>
                  <option value="game">لعبة</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="dev-app-cat" className="text-xs font-bold text-slate-700">
                  الفئة
                </label>
                <select
                  id="dev-app-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AppCategory)}
                  className="w-full rounded-xl bg-white/90 border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="dev-short-desc" className="text-xs font-bold text-slate-700">
              وصف مختصر يظهر تحت اسم التطبيق
            </label>
            <input
              id="dev-short-desc"
              type="text"
              required
              maxLength={160}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="سطر سريع يلخص فكرة التطبيق..."
              className="w-full rounded-xl bg-white/90 border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="dev-full-desc" className="text-xs font-bold text-slate-700">
              الوصف الكامل والمزايا
            </label>
            <textarea
              id="dev-full-desc"
              required
              rows={3}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="اشرح للمستخدمين كل ما يقدمه التطبيق..."
              className="w-full rounded-xl bg-white/90 border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Pricing Selection */}
          <div className="space-y-3 border-t border-slate-200/70 pt-5">
            <span className="block text-xs font-bold text-slate-700">نوع التسعير</span>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'free' as PricingType, label: 'مجاني' },
                { id: 'points' as PricingType, label: 'بالنقاط' },
                { id: 'paid' as PricingType, label: 'مدفوع' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPricingType(opt.id)}
                  className={`py-2.5 rounded-xl text-sm font-bold border transition-colors cursor-pointer ${
                    pricingType === opt.id
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white/80 border-slate-200 text-slate-700 hover:bg-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {pricingType === 'points' && (
              <div className="max-w-xs space-y-1">
                <label htmlFor="dev-points-cost" className="text-xs font-bold text-slate-700">
                  عدد النقاط المطلوبة
                </label>
                <input
                  id="dev-points-cost"
                  type="number"
                  min={1}
                  max={50000}
                  value={pointsCost}
                  onChange={(e) => setPointsCost(Number(e.target.value))}
                  className="w-full rounded-xl bg-white border border-slate-200 px-3.5 py-2 text-sm tabular-nums"
                />
              </div>
            )}
            {pricingType === 'paid' && (
              <div className="max-w-xs space-y-1">
                <label htmlFor="dev-price-amount" className="text-xs font-bold text-slate-700">
                  السعر (ج.م)
                </label>
                <input
                  id="dev-price-amount"
                  type="number"
                  min={1}
                  max={10000}
                  value={priceAmount}
                  onChange={(e) => setPriceAmount(Number(e.target.value))}
                  className="w-full rounded-xl bg-white border border-slate-200 px-3.5 py-2 text-sm tabular-nums"
                />
              </div>
            )}
          </div>

          {/* Icon + Screenshots */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-t border-slate-200/70 pt-5">
            <div className="space-y-2.5">
              <span className="block text-xs font-bold text-slate-700">صورة أيقونة التطبيق</span>
              <div className="flex items-center gap-3">
                <AppIcon src={iconUrl} alt="معاينة الأيقونة" sizeClass="w-16 h-16" />
                <div className="flex-1 space-y-2">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer">
                    <ImagePlus className="w-4 h-4 text-sky-600" aria-hidden="true" />
                    <span>رفع صورة الأيقونة</span>
                    <input type="file" accept="image/*" onChange={(e) => void handleIconFile(e)} className="hidden" />
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    value={iconUrl.startsWith('data:') ? '' : iconUrl}
                    onChange={(e) => setIconUrl(e.target.value)}
                    placeholder="أو رابط الأيقونة https://..."
                    className="w-full rounded-xl bg-white/90 border border-slate-200 px-3 py-1.5 text-xs text-left"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="block text-xs font-bold text-slate-700">
                صور من داخل التطبيق (حتى 4 صور)
              </span>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer">
                  <UploadCloud className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>رفع صورة</span>
                  <input type="file" accept="image/*" onChange={(e) => void handleScreenshotFile(e)} className="hidden" />
                </label>
                <div className="flex flex-1 min-w-[180px] gap-1.5">
                  <input
                    type="url"
                    dir="ltr"
                    value={screenshotInputUrl}
                    onChange={(e) => setScreenshotInputUrl(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 rounded-xl bg-white/90 border border-slate-200 px-2.5 py-1.5 text-xs text-left"
                  />
                  <button
                    type="button"
                    onClick={handleAddScreenshotUrl}
                    className="px-3 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                  >
                    إضافة
                  </button>
                </div>
              </div>
              {screenshots.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pt-1">
                  {screenshots.map((shot, idx) => (
                    <div key={`shot-prev-${idx}`} className="relative w-24 h-14 rounded-lg overflow-hidden shrink-0 border border-slate-200">
                      <img src={shot} alt={`معاينة ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        aria-label={`حذف الصورة ${idx + 1}`}
                        onClick={() => setScreenshots((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-slate-900/75 text-white text-[10px] flex items-center justify-center cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* App File & Metadata */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-200/70 pt-5">
            <div className="space-y-1.5">
              <label htmlFor="dev-version" className="text-xs font-bold text-slate-700">
                رقم الإصدار
              </label>
              <input
                id="dev-version"
                type="text"
                dir="ltr"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="w-full rounded-xl bg-white/90 border border-slate-200 px-3 py-2 text-sm text-left tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="dev-size" className="text-xs font-bold text-slate-700">
                حجم الملف
              </label>
              <input
                id="dev-size"
                type="text"
                dir="ltr"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                className="w-full rounded-xl bg-white/90 border border-slate-200 px-3 py-2 text-sm text-left tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-slate-700">ملف التطبيق (APK / ZIP)</span>
              <label className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-white border border-dashed border-sky-300 px-3 py-2 text-xs font-bold text-sky-700 cursor-pointer hover:bg-sky-50/70">
                <FileArchive className="w-4 h-4" aria-hidden="true" />
                <span className="truncate">{fileName || 'اختر ملف الحزمة'}</span>
                <input type="file" accept=".apk,.aab,.zip,.rar" onChange={handlePackageFile} className="hidden" />
              </label>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="dev-download-url" className="text-xs font-bold text-slate-700">
              رابط تحميل ملف التطبيق المباشر (اختياري)
            </label>
            <input
              id="dev-download-url"
              type="url"
              dir="ltr"
              value={downloadUrl}
              onChange={(e) => setDownloadUrl(e.target.value)}
              placeholder="https://your-host.com/app-v1.apk"
              className="w-full rounded-xl bg-white/90 border border-slate-200 px-3.5 py-2.5 text-sm text-left"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-8 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'جارٍ إرسال الطلب...' : 'إرسال التطبيق للمراجعة والنشر'}
            </button>
          </div>
        </form>
      )}

      {/* Developer's Submitted Apps */}
      <section className="glass-surface rounded-3xl p-6 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">تطبيقاتي المرفوعة</h2>
        {loading ? (
          <p className="text-sm text-slate-500">جارٍ تحميل التطبيقات...</p>
        ) : myApps.length === 0 ? (
          <p className="text-sm text-slate-500">لم تقم برفع أي تطبيقات بعد. ابدأ بملء النموذج أعلاه!</p>
        ) : (
          <div className="divide-y divide-slate-200/70">
            {myApps.map((app) => (
              <div key={app.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <AppIcon src={app.iconUrl} alt={app.name} sizeClass="w-12 h-12" />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{app.name}</div>
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                      <span>{CATEGORY_LABELS[app.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-bold ${
                          app.status === 'approved'
                            ? 'text-emerald-700'
                            : app.status === 'rejected'
                              ? 'text-rose-600'
                              : 'text-amber-700'
                        }`}
                      >
                        {app.status === 'approved'
                          ? 'منشور في المتجر'
                          : app.status === 'rejected'
                            ? 'مرفوض'
                            : 'قيد المراجعة'}
                      </span>
                      {app.adminNote && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-rose-600">{app.adminNote}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDelete(app.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer self-start sm:self-center"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>حذف</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
