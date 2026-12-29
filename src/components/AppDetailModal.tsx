import { useEffect, useState, type FormEvent } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  FileArchive,
  Star,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  type AppReview,
  type StoreApp,
  type UserProfile,
} from '../types/store';
import { formatDownloads, formatPriceLabel } from '../utils/storeLogic';
import { fetchAppReviews, submitAppReview } from '../lib/storeService';
import { AppIcon } from './AppIcon';

interface AppDetailModalProps {
  app: StoreApp;
  profile: UserProfile | null;
  onClose: () => void;
  onAcquire: (app: StoreApp) => Promise<void>;
  onOpenAuth: () => void;
}

export function AppDetailModal({
  app,
  profile,
  onClose,
  onAcquire,
  onOpenAuth,
}: AppDetailModalProps) {
  const [reviews, setReviews] = useState<AppReview[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  const isOwned = Boolean(profile?.ownedAppIds.includes(app.id));

  useEffect(() => {
    if (app.isLocalSeed) return;
    let active = true;
    fetchAppReviews(app.id).then((list) => {
      if (active) setReviews(list);
    });
    return () => {
      active = false;
    };
  }, [app.id, app.isLocalSeed]);

  const handleAction = async () => {
    setFeedback(null);
    if (!profile) {
      onOpenAuth();
      return;
    }
    if (isOwned) {
      if (app.downloadUrl) {
        const link = document.createElement('a');
        link.href = app.downloadUrl;
        link.download = app.fileName || `${app.id}.apk`;
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
      setFeedback({ type: 'ok', text: app.downloadUrl ? 'جارٍ تحميل ملف التطبيق...' : `التطبيق مُثبت في مكتبتك (${app.fileName || app.name}).` });
      return;
    }
    setBusy(true);
    try {
      await onAcquire(app);
      setFeedback({ type: 'ok', text: app.pricingType === 'points' ? `تم استبدال ${app.pointsCost} نقطة وإضافة التطبيق لحسابك!` : 'تم تثبيت التطبيق بنجاح في مكتبتك!' });
    } catch (error) {
      setFeedback({ type: 'err', text: error instanceof Error ? error.message : 'تعذر إتمام العملية.' });
    } finally {
      setBusy(false);
    }
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) {
      onOpenAuth();
      return;
    }
    if (app.isLocalSeed) {
      const localRev: AppReview = {
        appId: app.id,
        userId: profile.uid,
        userName: profile.name,
        rating,
        comment: comment.trim(),
      };
      setReviews((prev) => [localRev, ...prev.filter((r) => r.userId !== profile.uid)]);
      setComment('');
      setFeedback({ type: 'ok', text: 'تمت إضافة تقييمك بنجاح.' });
      return;
    }
    setReviewBusy(true);
    try {
      const created = await submitAppReview({ appId: app.id, profile, rating, comment });
      setReviews((prev) => [created, ...prev.filter((r) => r.userId !== profile.uid)]);
      setComment('');
      setFeedback({ type: 'ok', text: 'تم نشر تقييمك وحفظه في قاعدة البيانات.' });
    } catch (error) {
      setFeedback({ type: 'err', text: error instanceof Error ? error.message : 'تعذر حفظ التقييم.' });
    } finally {
      setReviewBusy(false);
    }
  };

  const displayRating =
    reviews.length > 0
      ? ((reviews.reduce((s, r) => s + r.rating, 0) + app.ratingAvg * Math.min(app.ratingCount, 5)) /
          (reviews.length + Math.min(app.ratingCount, 5))).toFixed(1)
      : app.ratingAvg > 0
        ? app.ratingAvg.toFixed(1)
        : 'جديد';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/40 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-modal rounded-t-3xl sm:rounded-3xl w-full max-w-3xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white/85 backdrop-blur-md border-b border-slate-200/70">
          <span className="text-sm font-bold text-slate-600">{CATEGORY_LABELS[app.category]}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق تفاصيل التطبيق"
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-600 hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* App Identity Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <AppIcon src={app.iconUrl} alt={app.name} sizeClass="w-20 h-20 sm:w-24 sm:h-24" />
              <div className="min-w-0 space-y-1">
                <h2 id="app-detail-title" className="text-2xl font-extrabold text-slate-900 truncate">
                  {app.name}
                </h2>
                <p className="text-sm font-semibold text-emerald-700">{app.developerName}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                    {displayRating}
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <bdi dir="ltr">{formatDownloads(app.downloadsCount)}</bdi> تحميل
                  </span>
                  <span aria-hidden="true">·</span>
                  <bdi dir="ltr">{app.size}</bdi>
                  <span aria-hidden="true">·</span>
                  <span>
                    إصدار <bdi dir="ltr">{app.version}</bdi>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex sm:flex-col gap-2 shrink-0">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleAction()}
                className={`px-7 py-3 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                  isOwned
                    ? 'bg-slate-900 hover:bg-slate-800 text-white'
                    : app.pricingType === 'points'
                      ? 'bg-amber-500 hover:bg-amber-600 text-white'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {isOwned ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>{app.downloadUrl ? 'تحميل الملف' : 'مُثبَّت لديك'}</span>
                  </>
                ) : app.pricingType === 'points' ? (
                  <>
                    <Award className="w-4 h-4" aria-hidden="true" />
                    <span>استبدال بـ {app.pointsCost} نقطة</span>
                  </>
                ) : app.pricingType === 'paid' ? (
                  <>
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>شراء {app.priceAmount} ج.م</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>تثبيت مجاني</span>
                  </>
                )}
              </button>
              <span className="text-center text-xs text-slate-500 tabular-nums">
                {formatPriceLabel(app)}
              </span>
            </div>
          </div>

          {feedback && (
            <div
              className={`rounded-2xl px-4 py-3 text-sm font-medium border ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Screenshots Gallery */}
          {app.screenshots.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-base font-bold text-slate-900">صور من داخل التطبيق</h3>
              <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
                {app.screenshots.map((shot, idx) => (
                  <button
                    key={`${app.id}-shot-${idx}`}
                    type="button"
                    onClick={() => setLightboxSrc(shot)}
                    className="shrink-0 w-72 sm:w-80 aspect-video rounded-2xl overflow-hidden border border-slate-200/80 shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
                    aria-label={`تكبير الصورة ${idx + 1}`}
                  >
                    <img
                      src={shot}
                      alt={`${app.name} لقطة ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* About & Package Details */}
          <div className="space-y-3 border-t border-slate-200/70 pt-5">
            <h3 className="text-base font-bold text-slate-900">حول هذا التطبيق</h3>
            <p className="text-sm text-slate-700 leading-7 whitespace-pre-line">{app.description}</p>
            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <FileArchive className="w-4 h-4 text-sky-600" aria-hidden="true" />
                <span>ملف الحزمة: {app.fileName || `${app.id}.apk`}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                الحجم: <bdi dir="ltr">{app.size}</bdi>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                الإصدار: <bdi dir="ltr">{app.version}</bdi>
              </span>
            </div>
          </div>

          {/* Ratings & Reviews */}
          <div className="space-y-4 border-t border-slate-200/70 pt-5">
            <h3 className="text-base font-bold text-slate-900">التقييمات والآراء</h3>

            <form onSubmit={(e) => void handleReviewSubmit(e)} className="rounded-2xl bg-slate-50/90 border border-slate-200/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-800">أضف تقييمك</span>
                <div className="flex items-center gap-1" role="radiogroup" aria-label="التقييم بالنجوم">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`${star} نجوم`}
                      className="p-0.5 cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={2}
                maxLength={500}
                placeholder="شارك تجربتك مع التطبيق..."
                className="w-full rounded-xl bg-white border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                disabled={reviewBusy}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
              >
                {profile ? (reviewBusy ? 'جارٍ الإرسال...' : 'إرسال التقييم') : 'سجل الدخول لإضافة تقييم'}
              </button>
            </form>

            {reviews.length > 0 ? (
              <div className="space-y-3">
                {reviews.map((rev) => (
                  <div key={rev.userId} className="pb-3 border-b border-slate-200/60 last:border-b-0 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-900">{rev.userName}</span>
                      <span className="inline-flex items-center gap-0.5 text-xs text-amber-600 tabular-nums">
                        {rev.rating}
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                      </span>
                    </div>
                    {rev.comment && <p className="text-sm text-slate-600 leading-6">{rev.comment}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">لا توجد تعليقات إضافية بعد. كن أول من يشارك رأيه!</p>
            )}
          </div>
        </div>
      </div>

      {lightboxSrc && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/85 flex items-center justify-center p-4"
          onClick={() => setLightboxSrc(null)}
        >
          <img
            src={lightboxSrc}
            alt="معاينة الصورة"
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[85vh] rounded-2xl shadow-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
