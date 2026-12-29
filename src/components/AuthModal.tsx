import { useState, type FormEvent } from 'react';
import { Code2, Eye, EyeOff, LogIn, User, X } from 'lucide-react';
import { ADMIN_EMAIL, type UserProfile } from '../types/store';
import { loginWithEmail, registerWithEmail, translateAuthError } from '../lib/storeService';
import { BrandMark } from './BrandMark';

interface AuthModalProps {
  onClose: () => void;
  onSuccess: (profile: UserProfile) => void;
}

type AuthMode = 'login' | 'register-user' | 'register-dev';

export function AuthModal({ onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode !== 'login' && name.trim().length < 2) {
      setError('يرجى كتابة الاسم (حرفان على الأقل).');
      return;
    }
    if (!email.trim().includes('@')) {
      setError('يرجى إدخال بريد إلكتروني صحيح.');
      return;
    }
    if (password.length < 6) {
      setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        const profile = await loginWithEmail(email, password);
        onSuccess(profile);
      } else {
        const accountType = mode === 'register-dev' ? 'developer' : 'user';
        const profile = await registerWithEmail({ name, email, password, accountType });
        onSuccess(profile);
      }
    } catch (err) {
      setError(translateAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-modal rounded-3xl w-full max-w-md p-6 sm:p-7 space-y-5 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق نافذة تسجيل الدخول"
          className="absolute top-5 left-5 w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-200/70 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-2">
          <BrandMark compact />
          <h2 id="auth-modal-title" className="text-xl font-extrabold text-slate-900">
            {mode === 'login'
              ? 'تسجيل الدخول بسهولة'
              : mode === 'register-user'
                ? 'إنشاء حساب مستخدم'
                : 'إنشاء حساب مطور'}
          </h2>
          <p className="text-xs text-slate-600 leading-5">
            {mode === 'register-dev'
              ? 'بعد التسجيل كمطور سيتم إرسال طلبك للإدارة للموافقة قبل نشر التطبيقات.'
              : mode === 'register-user'
                ? 'احصل على 50 نقطة ترحيبية فورًا وتصفح التطبيقات والألعاب.'
                : 'أدخل بريدك الإلكتروني وكلمة المرور للدخول لحسابك.'}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-100/90 border border-slate-200/60">
          {[
            { id: 'login' as AuthMode, label: 'دخول', Icon: LogIn },
            { id: 'register-user' as AuthMode, label: 'مستخدم', Icon: User },
            { id: 'register-dev' as AuthMode, label: 'مطور', Icon: Code2 },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMode(id);
                setError(null);
              }}
              className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === id ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {mode !== 'login' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-name" className="block text-xs font-bold text-slate-700">
                الاسم الكامل
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={mode === 'register-dev' ? 'اسمك أو اسم الأستوديو' : 'مثال: أحمد محمد'}
                className="w-full rounded-xl bg-white/90 border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-xs font-bold text-slate-700">
              البريد الإلكتروني
            </label>
            <input
              id="auth-email"
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-xl bg-white/90 border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 text-left focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="block text-xs font-bold text-slate-700">
              كلمة المرور
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPass ? 'text' : 'password'}
                required
                minLength={6}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full rounded-xl bg-white/90 border border-slate-200 px-3.5 py-2.5 pl-10 text-sm text-slate-900 text-left focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700 leading-5">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
          >
            {busy
              ? 'جارٍ المعالجة...'
              : mode === 'login'
                ? 'دخول إلى الحساب'
                : mode === 'register-user'
                  ? 'إنشاء حساب مستخدم'
                  : 'إرسال طلب حساب مطور'}
          </button>
        </form>

        <p className="text-[11px] text-center text-slate-500 leading-5">
          حساب الإدارة المعتمد: <span className="font-mono text-slate-700" dir="ltr">{ADMIN_EMAIL}</span>
        </p>
      </div>
    </div>
  );
}
