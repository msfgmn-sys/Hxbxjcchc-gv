import { Clock, RefreshCw, ShieldAlert } from 'lucide-react';
import type { UserProfile } from '../types/store';

interface PendingDeveloperViewProps {
  profile: UserProfile;
  onRefresh: () => void;
  onLogout: () => void;
  refreshing: boolean;
}

export function PendingDeveloperView({
  profile,
  onRefresh,
  onLogout,
  refreshing,
}: PendingDeveloperViewProps) {
  const isRejected = profile.developerStatus === 'rejected';

  return (
    <div className="max-w-xl mx-auto py-10 px-4">
      <div className="glass-surface rounded-3xl p-8 text-center space-y-5">
        <div
          className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center ${
            isRejected ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'
          }`}
        >
          {isRejected ? <ShieldAlert className="w-8 h-8" /> : <Clock className="w-8 h-8" />}
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold text-slate-900">
            {isRejected ? 'تم رفض طلب حساب المطور' : 'حساب المطور قيد المراجعة'}
          </h1>
          <p className="text-sm text-slate-600 leading-7">
            مرحبًا <strong>{profile.name}</strong>،{' '}
            {isRejected
              ? 'يرجى التواصل مع الإدارة لمراجعة سبب الرفض وتحديث بيانات حسابك.'
              : 'تم إرسال طلبك بنجاح إلى إدارة المتجر. لن تتمكن من رفع التطبيقات أو الدخول إلى لوحة المطور إلا بعد موافقة الإدارة على حسابك.'}
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50/90 border border-slate-200/80 px-4 py-3 text-xs text-slate-600 space-y-1">
          <div>
            البريد المسجل: <span className="font-mono text-slate-800" dir="ltr">{profile.email}</span>
          </div>
          <div>
            الحالة الحالية:{' '}
            <strong className={isRejected ? 'text-rose-600' : 'text-amber-700'}>
              {isRejected ? 'مرفوض' : 'بانتظار موافقة الإدارة'}
            </strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={refreshing}
            onClick={onRefresh}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>تحديث الحالة</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-bold transition-colors cursor-pointer"
          >
            تسجيل الخروج
          </button>
        </div>
      </div>
    </div>
  );
}
