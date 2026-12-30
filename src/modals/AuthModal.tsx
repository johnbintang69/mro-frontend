import React, { useState } from 'react';
import { X, Eye, EyeOff, Loader2 } from 'lucide-react';
import { DEPARTMENTS, type Department, mroApi, deptFromUser } from '../services/mroApi';
import { USE_MOCK, type AuthUser } from '../services/env';
import { CustomSelect } from '../components/CustomSelect';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuth: (dept: Department, email: string, user?: AuthUser) => void;
  t: {
    loginTitle: string;
    emailPlaceholder: string;
    passwordPlaceholder: string;
    signin: string;
    demoMode: string;
    demoHint: string;
    recaptcha: string;
    invalidEmail: string;
    invalidPassword: string;
    loginFailed?: string;
    invalidCredentials?: string;
    networkError?: string;
  };
  theme: 'light' | 'dark';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open, onClose, onAuth, t, theme
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [demoDept, setDemoDept] = useState<Department>('IT');
  const [emailError, setEmailError] = useState(false);
  const [pwdError, setPwdError] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!open) return null;

  const handleSignin = async () => {
    const emailOk = /^\S+@\S+\.\S+$/.test(email);
    const pwdOk = password.length >= 1;
    setEmailError(!emailOk);
    setPwdError(!pwdOk);
    setApiError(null);
    if (!emailOk || !pwdOk) return;

    // Mock mode: role simulation dropdown is honored directly.
    if (USE_MOCK) {
      // Simulasi: dept 'ADMIN-PMC' = PMC Admin; 'PMC' = user PMC biasa (tanpa Item Master).
      const isAdminPmc = demoDept === 'ADMIN-PMC';
      const mockUser: AuthUser = {
        email,
        name: isAdminPmc ? 'Admin PMC' : demoDept,
        department_id: demoDept,
        dept_name: demoDept,
        rbac_role: isAdminPmc ? 'PMC_ADMIN' : (demoDept === 'ADMIN ONLY' ? 'PMC_ADMIN' : 'NORMAL_USER'),
      };
      onAuth(demoDept, email, mockUser);
      return;
    }

    // Real API: role comes solely from the backend response.
    setIsSubmitting(true);
    try {
    const res = await mroApi.login(email, password);
      sessionStorage.setItem('mro-auth-token', res.token);
      onAuth(deptFromUser(res.user), res.user.email, res.user);
    } catch (err: any) {
      const msg = err?.message || '';
      if (msg.includes('401') || msg.toLowerCase().includes('unauthorized')) {
        setApiError(t.invalidCredentials || 'Invalid email or password.');
      } else if (msg.includes('Failed to fetch') || msg.includes('network')) {
        setApiError(t.networkError || 'Failed to connect to server.');
      } else {
        setApiError(msg || t.loginFailed || 'Login failed.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSignin();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto glass-modal-backdrop" data-theme={theme}>
      <div className="fixed inset-0 glass-modal-backdrop" onClick={onClose} />
      <div className="relative w-full max-w-sm max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border shadow-2xl z-10 glass-modal"
           style={{ color: 'var(--color-text-primary)' }}>
        <div className="shrink-0 flex items-center justify-between gap-2 px-6 py-4 border-b border-slate-200/60 dark:border-white/10">
          <h2 className="text-xl font-bold">{t.loginTitle}</h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"><X size={20} /></button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

        <div>
          <label className="block text-[10px] font-bold uppercase mb-1.5 text-slate-700 dark:text-slate-200">{t.emailPlaceholder}</label>
          <input type="email" placeholder="name@company.com"
                 value={email} onChange={e => setEmail(e.target.value)}
                 onKeyDown={handleKey}
                 className="glass-input w-full rounded-xl px-3 py-2.5 border text-sm outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 transition-colors"
                 style={{ color: 'var(--color-text-primary)', ...(emailError ? { borderColor: '#ef4444' } : {}) }} />
          {emailError && <div className="text-[10px] text-red-600 mt-1">{t.invalidEmail}</div>}
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase mb-1.5 text-slate-700 dark:text-slate-200">{t.passwordPlaceholder}</label>
          <div className="relative">
            <input type={showPwd ? 'text' : 'password'} placeholder="password"
                   value={password} onChange={e => setPassword(e.target.value)}
                   onKeyDown={handleKey}
                   className="glass-input w-full rounded-xl px-3 py-2.5 pr-10 border text-sm outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 transition-colors"
                   style={{ color: 'var(--color-text-primary)', ...(pwdError ? { borderColor: '#ef4444' } : {}) }} />
            <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--color-text-secondary)' }}>{showPwd ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </div>
          {pwdError && <div className="text-[10px] text-red-600 mt-1">{t.invalidPassword}</div>}
        </div>

        {/* Role simulation — only in mock (demo/offline) mode. Real API role
            is derived from the backend response (rbac_role + dept_name). */}
        {USE_MOCK && (
        <div>
          <label className="block text-[10px] font-bold uppercase mb-1.5 text-slate-700 dark:text-slate-200">{t.demoMode}</label>
          <CustomSelect
            value={demoDept}
            onChange={val => setDemoDept(val as Department)}
            options={[
              { value: 'IT', label: `${t.demoMode} (IT)` },
              ...DEPARTMENTS.filter(d => d !== 'ADMIN ONLY').map(d => ({
                value: d,
                label: d === 'ADMIN-PMC' ? 'ADMIN-PMC (Admin PMC)' : d === 'PMC' ? 'PMC (User Biasa)' : d,
              }))]}
            placeholder={`${t.demoMode} (IT)`}
            triggerClassName="!rounded-xl !px-3 !py-2.5 !text-sm"
          />
          {t.demoHint && <div className="text-[10px] mt-1" style={{ color: 'var(--color-text-secondary)' }}>{t.demoHint}</div>}
        </div>
        )}

        {apiError && (
          <div className="rounded-lg border px-3 py-2 text-xs text-red-600 dark:text-red-300 border-red-400/40 bg-red-500/10"
               role="alert">{apiError}</div>
        )}

        <div className="text-center text-[10px]" style={{ color: 'var(--color-text-secondary)' }}>
          {t.recaptcha}
        </div>
        </div>
        <div className="shrink-0 flex justify-end px-6 py-4 border-t border-slate-200/60 dark:border-white/10 bg-transparent">
          <button type="button" onClick={handleSignin} disabled={isSubmitting}
                            className="w-full rounded-xl px-4 py-2.5 text-white text-sm font-bold transition-colors bg-sky-600 hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2">
            {isSubmitting && <Loader2 size={16} className="animate-spin" />}
            {t.signin}
          </button>
        </div>
      </div>
    </div>
  );
};
